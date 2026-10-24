// reset-staff-password (C4, contract K20; Claude's function, reviewed by Relief). An admin gives a teacher or parent a new card:
// a new temporary password, shown once, which the recipient must replace at the next sign-in (the forced change of
// change-own-password). For a forgotten password or a lost card; an admin account never gets one here (Owner's (a),
// 30 Sep: admins are never paused, resumed or reset in the app).
//
// Order (every refusal makes no later call; nothing is written before step 5):
//  1. CORS (403 origin_not_allowed; OPTIONS 204), POST only (405). Then, on every POST, the card generator (auth-core
//     cardPassword(), 12 characters, DATA_RULES 26) must exist, else 500 server_configuration with no call:
//     cardPassword arrives with relief/migration-edge (58b7c7e). Then the Bearer token verified with getUser (401
//     authentication_required), JSON (415 json_required, 413 request_too_large, 400 invalid_json).
//  2. The caller: an active profile holding the admin role in its school, else 403 admin_required. A verified MFA
//     factor needs an aal2 token (403 mfa_required; ready for Phase 2 TOTP, like change-own-password).
//  3. The body: exactly {user_id}, a UUID, else 400 invalid_request.
//  4. The target, read only. One refusal for every case, 403 account_not_eligible, so the reply says nothing about the
//     account: the caller; no profile in the caller's school; a status other than active or frozen (roster_only); no
//     teacher role or parent-only role in that school; the admin or the student role in any school; an Auth user without an email (the
//     card's sign-in name), or banned while the profile is active. A read that fails: 409 operation_failed.
//     A PAUSED teacher (profile 'frozen'; freeze-account also bans the Auth user for 876000h) may get a new card too
//     (Claude's decision, TEAM_CHAT 30 Sep 07:50: for a lost phone the admin pauses, gives a new card, then resumes).
//     The ban stays: step 6 sends the password only, and GoTrue's admin update changes the ban only when ban_duration
//     is sent, so the card cannot sign in until Resume (freeze-account {frozen:false}) lifts the ban; the raised flag
//     then sends the teacher to the forced change with the card.
//  5. mark_staff_password_temporary(p_actor, p_user), BEFORE Auth: it checks the same rules again under the account
//     lock (42501 -> 403 account_not_eligible). One password operation per account at a time: while an own-password
//     change of the teacher started within the last 10 minutes is still open, its Auth update may be in flight, so the
//     reset is refused with 55006 -> 409 try_again and nothing is written (the admin presses New card again shortly).
//     Otherwise it raises profiles.must_change_password, writes account.password_reset (which also closes an older
//     open change) and returns that row's ID: the reset is PENDING, and change-own-password starts no change, until
//     step 6b (or for at most 10 minutes). Any other error, or no ID: 409 operation_failed, and Auth is not called.
//  6. auth.admin.updateUserById(target, {password: cardPassword()}), the password and nothing else (never
//     ban_duration: a paused teacher stays banned until Resume). Any error, weak_password included: 409
//     operation_failed. The flag stays raised, which is safe: the old password still signs in and leads to the
//     password page, where the change waits (409 try_again) until the reset stops being pending (10 minutes) or a new
//     card succeeds. GoTrue's admin password update (v2.197.0: api/admin.go -> models.User.UpdatePassword(tx, nil) ->
//     models.Logout) deletes every auth.sessions row of the user in the same transaction as the new password, and
//     auth.refresh_tokens rows go with them (ON DELETE CASCADE): no device of the teacher can refresh. An access
//     token already issued works until it expires (jwt_expiry, at most 1 hour), and the web's flag gate sends that
//     session to the password page.
//  6b. staff_password_reset_done(p_actor, p_user, <the ID>), best effort: account.password_reset_done {reset: <ID>},
//     which ends the pending state (and shows in the audit that the card reached Auth). If it fails, the card is still
//     the password: the reply is still 200, and the teacher's forced change waits until the 10 minutes are over.
//  7. 200 {ok:true, card:{user_id, email, temporary_password}}, the same card as provision-teacher's. This reply is
//     the only place the password appears: it is never logged, stored or sent anywhere else.
// Known limit: two admins pressing New card for the same teacher at the same moment both get a card, and only the card
// of the later Auth update works.
// Provider and database messages are never sent back.
import * as core from './auth-core.mjs';
import { tokenClaims } from './own-password.mjs';

const { ApiError, requireValue, boundedJson, cors, uuid } = core;
const checked = result => { if (result.error) throw new ApiError(409, 'operation_failed'); return result.data; };
const notEligible = condition => requireValue(condition, 403, 'account_not_eligible');

/**
 * @param client   service-role supabase-js client (getUser, admin API, rpc, from).
 * @param settings {origins}. `cardPassword` is for the unit tests only: the Edge entry leaves it out, so auth-core's
 *                 cardPassword() makes every card.
 */
export function createStaffResetHandler(client, settings) {
  const makeCard = settings.cardPassword ?? core.cardPassword;
  return async request => {
    let headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    try {
      headers = cors(request, settings.origins);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      requireValue(request.method === 'POST', 405, 'method_not_allowed');
      requireValue(typeof makeCard === 'function', 500, 'server_configuration');
      const authorization = request.headers.get('authorization') || '';
      requireValue(/^Bearer [^\s]+$/.test(authorization), 401, 'authentication_required');
      const token = authorization.slice(7);
      const identity = await client.auth.getUser(token);
      requireValue(!identity.error && identity.data?.user?.id, 401, 'authentication_required');
      const user = identity.data.user;
      const body = await boundedJson(request);

      // 2. An active admin of a school.
      const actor = checked(await client.from('profiles').select('id,org_id,status').eq('id', user.id).maybeSingle());
      requireValue(actor?.status === 'active' && actor.org_id, 403, 'admin_required');
      const roles = checked(await client.from('user_roles').select('role').eq('user_id', user.id).eq('org_id', actor.org_id));
      requireValue(Array.isArray(roles), 409, 'operation_failed');
      requireValue(roles.some(row => row?.role === 'admin'), 403, 'admin_required');
      const verifiedFactor = Array.isArray(user.factors) && user.factors.some(factor => factor?.status === 'verified');
      requireValue(!verifiedFactor || tokenClaims(token).aal === 'aal2', 403, 'mfa_required');

      // 3. Exactly {user_id}.
      const keys = Object.keys(body);
      requireValue(keys.length === 1 && keys[0] === 'user_id');
      const target = uuid(body.user_id).toLowerCase();

      // 4. The target, before any write. The database checks the same rules again in step 5.
      notEligible(target !== user.id.toLowerCase());
      const person = checked(await client.from('profiles').select('id,org_id,status').eq('id', target).maybeSingle());
      // Active, or paused (frozen): a paused teacher gets a new card before Resume (lost phone). Never roster_only.
      notEligible(person?.org_id === actor.org_id && (person.status === 'active' || person.status === 'frozen'));
      const targetRoles = checked(await client.from('user_roles').select('role,org_id').eq('user_id', target));
      requireValue(Array.isArray(targetRoles), 409, 'operation_failed');
      const teacherHere = targetRoles.some(row => row?.role === 'teacher' && row.org_id === actor.org_id);
      const parentOnly = targetRoles.some(row => row?.role === 'parent' && row.org_id === actor.org_id)
        && !targetRoles.some(row => row?.role === 'teacher');
      notEligible(teacherHere || parentOnly);
      notEligible(!targetRoles.some(row => row?.role === 'admin' || row?.role === 'student'));
      const account = checked(await client.auth.admin.getUserById(target))?.user;
      requireValue(account?.id === target, 409, 'operation_failed');
      notEligible(typeof account.email === 'string' && account.email.length > 0);
      // A ban is a pause (freeze-account): expected for a paused teacher, and it stays (step 6). An active profile with a
      // ban in force is an unfinished pause or resume, so it is refused as before.
      notEligible(person.status === 'frozen' || !account.banned_until || !(Date.parse(account.banned_until) > Date.now()));

      // 5. The flag first (fail closed). A change of the teacher's own still on its way to Auth: try again shortly.
      const marked = await client.rpc('mark_staff_password_temporary', { p_actor: user.id, p_user: target });
      if (marked.error?.code === '42501') throw new ApiError(403, 'account_not_eligible');
      if (marked.error?.code === '55006') throw new ApiError(409, 'try_again');
      const reset = checked(marked);
      requireValue(Number.isSafeInteger(reset) && reset > 0, 409, 'operation_failed');

      // 6. The new card password, and nothing else: a paused teacher's ban stays until Resume. Ends every session of the
      // teacher (see above).
      const card = makeCard();
      const updated = await client.auth.admin.updateUserById(target, { password: card });
      if (updated.error) throw new ApiError(409, 'operation_failed');

      // 6b. The card reached Auth: the reset is no longer pending (best effort; see above).
      try { await client.rpc('staff_password_reset_done', { p_actor: user.id, p_user: target, p_reset: reset }); } catch { /* best effort */ }

      // 7. Shown once.
      return Response.json({ ok: true, card: { user_id: target, email: account.email, temporary_password: card } }, { headers });
    } catch (error) {
      const known = error instanceof ApiError;
      return Response.json({ error: known ? error.message : 'operation_failed' }, { status: known ? error.status : 500, headers });
    }
  };
}
