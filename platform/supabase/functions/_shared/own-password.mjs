// change-own-password (C4, contract K20; Claude's function, reviewed by Relief). A teacher or an admin changes the
// own password: the forced first change (the password on the card) and "Change my password" later.
//
// Why an Edge function and not the browser's auth.updateUser: with secure password change on (MIGRATION_PLAN 8.1) a
// session older than 24 hours needs an emailed reauthentication code, and staff get no email; updateUser never checks
// the current password; and it cannot clear profiles.must_change_password. The admin update used here skips
// reauthentication and still runs GoTrue's password-strength check (minimum length, leaked-password list when on);
// this function checks the minimum of 10 itself as well.
//
// Order (every refusal makes no later call):
//  1. CORS, POST only (405), Bearer token verified with getUser (401), JSON (400, 413, 415), exactly
//     {current_password, new_password}, both strings, the current one 1-72 UTF-8 bytes (400 invalid_request).
//  2. An active profile (403 active_account_required) with the teacher or admin role (403 staff_required).
//  3. A verified MFA factor needs an aal2 token (403 mfa_required; ready for Phase 2 TOTP).
//  4. The new password: under 10 characters 422 {error:'weak_password', reasons:['length']}; over 72 UTF-8 bytes or a
//     control character U+0000-U+001F 400 invalid_request; equal to the current one 422 same_password.
//  5. own_password_gate, under the account lock: 42501 -> 403 staff_required; per person in 15 minutes and since the
//     newest admin reset, 5 wrong current passwords or 10 tries (requests the gate let go on) -> 429
//     too_many_attempts; an admin's reset still PENDING (reset-staff-password has not confirmed its Auth update yet,
//     at most 10 minutes) -> 409 try_again, because the password the card replaces may still pass step 6; a reply of
//     another shape -> 409 operation_failed. When it lets the request go on it has already written the try row
//     itself, so concurrent requests are counted one after another (at most 10 password checks per 15 minutes). It
//     also says whether a change is OPEN: started by this function (just before its Auth update) within the hour, and
//     not recorded, failed or reset since; and names the newest reset (migration 20260930050000).
//  6. The current password, checked by a password sign-in on a NEW anon client per check (never persisted, never
//     refreshed, never shared between requests), which must return the caller; that session is signed out (scope
//     local) in a finally. GoTrue 429 -> 429 too_many_attempts; anything but a right or wrong password -> 409
//     operation_failed. A wrong current password: only while a change is open is the new password tried the same
//     way, because a correct one may mean that the reply of that change was lost (go to 8: the resend). A wrong one
//     there is one own_password_refused row, counted by the gate (also when that second check got GoTrue's 429), then
//     403 current_password_incorrect (429 after a 429; 409 if the row cannot be written); a technical failure of that
//     second check (a network error, a 500) is 409 operation_failed with no row, like the first check's. With no open
//     change: one refusal row and 403.
//  7. own_password_change_started(caller, the gate's reset) opens the change (409 if it cannot be written; Auth is then
//     not called). 55000 -> 409 try_again: an admin reset the password after the gate, so the check of 6 may have
//     passed with the password the card replaces, and this change must not race the card in Auth. Then
//     auth.admin.updateUserById(caller, {password}). weak_password -> own_password_change_failed (best effort; it
//     closes the change) and 422 with the reasons limited to length, characters and pwned (the provider's message is
//     never passed on); any other error -> 409 operation_failed, and the change stays open because Auth may have
//     applied the password before failing. The flag is untouched.
//  8. own_password_changed, only after Auth succeeded (K20); the database records only an open change whose Auth
//     password hash differs from the one kept at its start (55000 otherwise), so a change is completed only when the
//     Auth password really changed. An error -> 409 changed_not_recorded: Auth holds the new password, and sending the
//     same form again completes the change through the resend of 6. In the resend, 55000 means that no change of this
//     function is waiting, or that its Auth update never applied (a failed update leaves the change open), and the
//     "new" password is simply the account's password (the card, for example): that is a wrong current password, so
//     one own_password_refused row and 403 current_password_incorrect. The flag never clears so (Relief's 08:05 P2 #1:
//     {card -> N1} whose Auth update failed without applying, then {current: any text, new: the card}).
//  9. auth.admin.signOut(<caller's token>, 'others'), best effort: other devices lose their refresh tokens (their
//     access tokens work until they expire, at most 1 hour). GoTrue's admin password update may already have ended
//     every session of the user, the caller's included; then the caller's session is gone and this sign-out finds
//     no session (AuthSessionMissingError): every other session has ended as well, so that also counts as signed out.
// 10. 200 {ok:true, others_signed_out}.
// Passwords are never logged, stored or sent back. Provider and database messages are never sent back.
import { ApiError, requireValue, boundedJson, cors } from './auth-core.mjs';

export const MIN_PASSWORD_LENGTH = 10, MAX_PASSWORD_BYTES = 72;
const WEAK_REASONS = ['length', 'characters', 'pwned'];
const CONTROL_CHARACTER = /[\u0000-\u001f]/;
const bytes = value => new TextEncoder().encode(value).length;

/** GoTrue's weak_password reasons, the known words only, once each, in a fixed order. */
export function weakReasons(value) {
  return Array.isArray(value) ? WEAK_REASONS.filter(reason => value.includes(reason)) : [];
}
function weakPassword(reasons) { const error = new ApiError(422, 'weak_password'); error.reasons = reasons; return error; }
const checked = result => { if (result.error) throw new ApiError(409, 'operation_failed'); return result.data; };

/** The payload of a JWT that Auth has already verified (getUser), or {} when it cannot be read. */
export function tokenClaims(token) {
  try {
    const part = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')), c => c.charCodeAt(0))));
    return claims && typeof claims === 'object' ? claims : {};
  } catch { return {}; }
}

/**
 * @param client  service-role supabase-js client (getUser, admin API, rpc, from); never sent a password except in
 *                admin.updateUserById.
 * @param settings {origins, verifier}: verifier() returns a NEW supabase-js client made with the anon key and
 *                {persistSession:false, autoRefreshToken:false}, used once for one password check.
 */
export function createOwnPasswordHandler(client, settings) {
  return async request => {
    let headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    try {
      headers = cors(request, settings.origins);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      requireValue(request.method === 'POST', 405, 'method_not_allowed');
      const authorization = request.headers.get('authorization') || '';
      requireValue(/^Bearer [^\s]+$/.test(authorization), 401, 'authentication_required');
      const token = authorization.slice(7);
      const identity = await client.auth.getUser(token);
      requireValue(!identity.error && identity.data?.user?.id, 401, 'authentication_required');
      const user = identity.data.user;
      const body = await boundedJson(request);
      const keys = Object.keys(body).sort();
      requireValue(keys.length === 2 && keys[0] === 'current_password' && keys[1] === 'new_password');
      const current = body.current_password, next = body.new_password;
      requireValue(typeof current === 'string' && typeof next === 'string' && current.length > 0 && bytes(current) <= MAX_PASSWORD_BYTES);

      // 2. Staff only: students keep change-student-password (their teachers reset them); parents have no week-1 login.
      const actor = checked(await client.from('profiles').select('id,org_id,status').eq('id', user.id).single());
      requireValue(actor?.status === 'active', 403, 'active_account_required');
      const roles = checked(await client.from('user_roles').select('role').eq('user_id', user.id).eq('org_id', actor.org_id)).map(row => row.role);
      requireValue(roles.includes('teacher') || roles.includes('admin'), 403, 'staff_required');
      // 3. Phase 2 TOTP: a person with a verified factor changes the password only from an aal2 session.
      const verifiedFactor = Array.isArray(user.factors) && user.factors.some(factor => factor?.status === 'verified');
      requireValue(!verifiedFactor || tokenClaims(token).aal === 'aal2', 403, 'mfa_required');

      // 4. The new password, before any other call.
      if (next.length < MIN_PASSWORD_LENGTH) throw weakPassword(['length']);
      requireValue(bytes(next) <= MAX_PASSWORD_BYTES && !CONTROL_CHARACTER.test(next));
      requireValue(next !== current, 422, 'same_password');

      // 5. The gate.
      const gate = await client.rpc('own_password_gate', { p_user: user.id });
      if (gate.error?.code === '42501') throw new ApiError(403, 'staff_required');
      if (gate.error || typeof gate.data?.allowed !== 'boolean' || typeof gate.data.reset_pending !== 'boolean' || typeof gate.data.change_open !== 'boolean'
        || !(gate.data.reset === null || (Number.isSafeInteger(gate.data.reset) && gate.data.reset > 0))) throw new ApiError(409, 'operation_failed');
      requireValue(gate.data.allowed, 429, 'too_many_attempts');
      // An admin's reset is still on its way to Auth: no change may start until it has landed (at most 10 minutes).
      requireValue(!gate.data.reset_pending, 409, 'try_again');

      // 6. The current password. A staff Auth user always has an email (provision-teacher creates it with one).
      requireValue(typeof user.email === 'string' && user.email.length > 0, 409, 'operation_failed');
      const check = async password => {
        const verifier = settings.verifier();
        let result;
        try {
          result = await verifier.auth.signInWithPassword({ email: user.email, password });
          if (result.error) {
            if (result.error.status === 429) return 'busy';
            return result.error.code === 'invalid_credentials' ? 'wrong' : 'failed';
          }
          return result.data?.user?.id === user.id ? 'ok' : 'failed';
        } catch { return 'failed'; }
        finally {
          if (result?.data?.session) { try { await verifier.auth.signOut({ scope: 'local' }); } catch { /* best effort */ } }
        }
      };
      // A wrong current password, counted by the gate. Fail closed: a guess that could not be counted is not confirmed
      // as wrong either (409).
      const refuse = async (status = 403, code = 'current_password_incorrect') => {
        checked(await client.rpc('own_password_refused', { p_user: user.id }));
        throw new ApiError(status, code);
      };
      const currentCheck = await check(current);
      requireValue(currentCheck !== 'busy', 429, 'too_many_attempts');
      requireValue(currentCheck !== 'failed', 409, 'operation_failed');
      let resend = false;
      if (currentCheck === 'wrong') {
        // Only an open change can have lost its reply; without one the new password is not even tried.
        const nextCheck = gate.data.change_open ? await check(next) : 'wrong';
        if (nextCheck === 'ok') resend = true;
        else if (nextCheck === 'busy') await refuse(429, 'too_many_attempts');
        // Not told either way (a network error or a 500): like the first check, 409 and no refusal row. The gate has
        // already counted this request as a try, so this cannot be used to guess without limit.
        else if (nextCheck === 'failed') throw new ApiError(409, 'operation_failed');
        else await refuse();
      }

      // 7. The change itself, opened in the database first. Nothing else in the database moves unless Auth succeeds.
      if (!resend) {
        // The gate's reset: a newer (or pending) one means an admin reset the password after the gate (55000).
        const started = await client.rpc('own_password_change_started', { p_user: user.id, p_reset: gate.data.reset });
        if (started.error?.code === '55000') throw new ApiError(409, 'try_again');
        checked(started);
        const updated = await client.auth.admin.updateUserById(user.id, { password: next });
        if (updated.error) {
          if (updated.error.code === 'weak_password' || updated.error.name === 'AuthWeakPasswordError') {
            // Nothing changed, so the change is closed (best effort: the reply is 422 either way).
            try { await client.rpc('own_password_change_failed', { p_user: user.id }); } catch { /* best effort */ }
            throw weakPassword(weakReasons(updated.error.reasons));
          }
          throw new ApiError(409, 'operation_failed');
        }
      }
      // 8. K20: the flag is cleared only now, and only for a change this function started and Auth really applied.
      const recorded = await client.rpc('own_password_changed', { p_user: user.id });
      if (recorded.error) {
        if (resend && recorded.error.code === '55000') await refuse();
        throw new ApiError(409, 'changed_not_recorded');
      }
      // 9. Other devices.
      let othersSignedOut = false;
      try {
        const ended = await client.auth.admin.signOut(token, 'others');
        othersSignedOut = !ended.error || ended.error.name === 'AuthSessionMissingError';
      } catch { othersSignedOut = false; }
      return Response.json({ ok: true, others_signed_out: othersSignedOut }, { headers });
    } catch (error) {
      const known = error instanceof ApiError;
      const reply = { error: known ? error.message : 'operation_failed' };
      if (known && Array.isArray(error.reasons)) reply.reasons = error.reasons;
      return Response.json(reply, { status: known ? error.status : 500, headers });
    }
  };
}
