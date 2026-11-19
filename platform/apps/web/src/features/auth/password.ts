import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { cancelableTokenCheck, signOutWithoutNetwork } from '../../lib/auth-token-check';
import { timedSignal } from '../../lib/timedSignal';

/**
 * One password rule for every role (students, parents, teachers, admins). Hosted Auth (GoTrue) has a
 * single minimum for the whole project (MIGRATION_PLAN 8.1: 10), and platform/supabase/config.toml keeps
 * the local stack the same. The page, the provider and the input's minLength all read this constant.
 */
export const MIN_PASSWORD_LENGTH = 10;
/** GoTrue hashes with bcrypt, which takes at most 72 bytes. A Thai letter is 3 bytes in UTF-8. */
export const MAX_PASSWORD_BYTES = 72;
/** The top of the strength meter: at this length the password is "nice and long". */
export const LONG_PASSWORD_LENGTH = 16;
/** The change-student-password Edge Function refuses U+0000-U+001F (auth-core.mjs password()). A typed
 * password never has one, but a pasted one can keep a tab, so the page says so before sending it. */
const CONTROL_CHARACTER = /[\u0000-\u001f]/;

/** Each problem is also the auth copy key for its message. */
export type PasswordProblem = 'empty' | 'short' | 'long' | 'hiddenCharacter' | 'mismatch' | 'pwned' | 'weak' | 'passwordPending';
/** The field an error belongs to: its message sits under that field, and focus moves there. */
export type PasswordField = 'password' | 'confirm' | 'form';

export const passwordProblemField: Record<PasswordProblem, PasswordField> = {
  empty: 'password', short: 'password', long: 'password', hiddenCharacter: 'password', pwned: 'password', weak: 'password',
  mismatch: 'confirm', passwordPending: 'form',
};

/**
 * Whether editing a box makes the message on screen out of date, so the page removes it (the meter must
 * never contradict it). The new password clears its own problems and a mismatch (either box can fix a
 * mismatch); the second box clears only a mismatch. "Not confirmed" stays until the next Save.
 */
export function clearsProblem(edited: 'password' | 'confirm', problem: PasswordProblem): boolean {
  if (problem === 'mismatch') return true;
  return edited === 'password' && passwordProblemField[problem] === 'password';
}

/** A failed password change. `message` is the problem too, so older `error.message` checks still work. */
export class PasswordChangeError extends Error {
  readonly problem: PasswordProblem;
  constructor(problem: PasswordProblem) { super(problem); this.name = 'PasswordChangeError'; this.problem = problem; }
}

const bytes = (value: string) => new TextEncoder().encode(value).length;

/** The rules checked before any network call, in the order a person meets them. Code units are never more
 * than UTF-8 bytes, so a password this accepts is never "too short" for GoTrue (which counts bytes). */
export function passwordRuleProblem(password: string): 'empty' | 'short' | 'long' | 'hiddenCharacter' | null {
  if (!password) return 'empty';
  if (password.length < MIN_PASSWORD_LENGTH) return 'short';
  if (bytes(password) > MAX_PASSWORD_BYTES) return 'long';
  if (CONTROL_CHARACTER.test(password)) return 'hiddenCharacter';
  return null;
}

/** The first-password form check: the new password's rules first, then the second box. */
export function firstPasswordProblem(password: string, confirm: string): PasswordProblem | null {
  return passwordRuleProblem(password) ?? (password === confirm ? null : 'mismatch');
}

/** The meter's state, by length only. Each state except 'empty' is also the key of its word in the copy. */
export type PasswordStrength = 'empty' | 'tooShort' | 'enough' | 'nice' | 'tooLong';
/** Meter value (min 0, max 3, low 2, high 2.5, optimum 3): 1 is red, 2 amber, 3 green. Too long is red
 * again, so the meter never shows green for a password the page will refuse. */
export const strengthMeterValue: Record<PasswordStrength, 0 | 1 | 2 | 3> = { empty: 0, tooShort: 1, enough: 2, nice: 3, tooLong: 1 };

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return 'empty';
  if (password.length < MIN_PASSWORD_LENGTH) return 'tooShort';
  if (bytes(password) > MAX_PASSWORD_BYTES) return 'tooLong';
  return password.length < LONG_PASSWORD_LENGTH ? 'enough' : 'nice';
}

const REASONS = ['length', 'characters', 'pwned'] as const;
type WeakReason = (typeof REASONS)[number];
const knownReasons = (value: unknown): WeakReason[] =>
  Array.isArray(value) ? value.filter((item): item is WeakReason => (REASONS as readonly unknown[]).includes(item)) : [];

/**
 * GoTrue's weak_password reasons, or null when the failure is something else. Two shapes:
 * - supabase-js AuthWeakPasswordError (code 'weak_password', `reasons`), from a direct Auth call;
 * - an Edge Function reply `{ error: 'weak_password', reasons: [...] }` (supabase-js keeps the Response
 *   on the FunctionsHttpError's `context`).
 * Only the known reason words are kept; provider messages are never read or shown.
 */
export async function weakPasswordReasons(error: unknown): Promise<WeakReason[] | null> {
  if (!error || typeof error !== 'object') return null;
  const record = error as { code?: unknown; name?: unknown; reasons?: unknown; context?: unknown };
  if (record.code === 'weak_password' || record.name === 'AuthWeakPasswordError') return knownReasons(record.reasons);
  const context = record.context as { clone?: () => { json: () => Promise<unknown> } } | undefined;
  if (typeof context?.clone !== 'function') return null;
  try {
    const body = await context.clone().json() as { error?: unknown; reasons?: unknown } | null;
    return body?.error === 'weak_password' ? knownReasons(body.reasons) : null;
  } catch { return null; }
}

/**
 * What to tell the person after a refused change. Anything that is not a weak password stays "pending".
 * Its text also suggests choosing another password: until the Edge Function passes GoTrue's reasons
 * through, a leaked password arrives here as a plain 409 operation_failed.
 */
export async function passwordFailure(error: unknown): Promise<PasswordProblem> {
  if (error instanceof PasswordChangeError) return error.problem;
  const reasons = await weakPasswordReasons(error);
  if (!reasons) return 'passwordPending';
  if (reasons.includes('length')) return 'short';
  if (reasons.includes('pwned')) return 'pwned';
  return 'weak';
}

/**
 * The first-password change: the rules first (no network call on a refusal), then the
 * change-student-password Edge Function, then a read-back that the first-login flag is cleared.
 * Refusals throw a PasswordChangeError; passwordFailure() reads anything else as "pending".
 */
export async function changeFirstPassword(getClient: () => Promise<SupabaseClient>, userId: string, password: string): Promise<void> {
  const problem = passwordRuleProblem(password);
  if (problem) throw new PasswordChangeError(problem);
  const client = await getClient();
  const { data, error } = await client.functions.invoke('change-student-password', { body: { password } });
  if (error) throw new PasswordChangeError(await passwordFailure(error));
  if (data?.ok !== true) throw new PasswordChangeError('passwordPending');
  const verified = await client.from('student_profiles').select('must_change_password').eq('user_id', userId).maybeSingle();
  if (verified.error || verified.data?.must_change_password !== false) throw new PasswordChangeError('passwordPending');
}

/* ---------- Staff: change-own-password (C4, K20) ---------- */

/** What can go wrong on the staff password page. The rule keys keep their first-password texts; the staff keys are also
 * auth copy keys (several have a card version for the forced first change). The pupil's "not confirmed" is replaced by
 * staffPending, whose text never suggests another password: for staff the change may already be in Auth. staffBlocked:
 * a refusal that no second Save would change (the account paused, no longer staff, MFA needed, a request the function
 * cannot take, or an admin's new card on its way). earlierIsCurrent: the new password of an earlier unconfirmed Save
 * signs in, but that change can no longer be completed (Relief's 09:18 P2): that password is now the current one. */
export type OwnPasswordProblem = Exclude<PasswordProblem, 'passwordPending'> | 'currentEmpty' | 'currentWrong' | 'samePassword' | 'tooManyTries'
  | 'staffPending' | 'sessionEnded' | 'staffBlocked' | 'earlierIsCurrent';
export type OwnPasswordField = 'current' | PasswordField;

export const ownPasswordProblemField: Record<OwnPasswordProblem, OwnPasswordField> = {
  empty: 'password', short: 'password', long: 'password', hiddenCharacter: 'password', pwned: 'password', weak: 'password', samePassword: 'password',
  mismatch: 'confirm', currentEmpty: 'current', currentWrong: 'current', tooManyTries: 'form', staffPending: 'form', sessionEnded: 'form', staffBlocked: 'form',
  earlierIsCurrent: 'current',
};

/** A Save's two passwords. */
export type OwnPasswordForm = { current: string; password: string };

/** A refused staff password change. `form`: with "not confirmed", the form whose outcome is still unknown. */
export class OwnPasswordChangeError extends Error {
  readonly problem: OwnPasswordProblem;
  readonly form?: OwnPasswordForm;
  /** The form's change may have reached Auth (changed_not_recorded or operation_failed) and is not recorded yet, so the
   * next Save, once the new password signs in, sends the recording resend even when the flag already reads false (a
   * voluntary change; Relief's 00:44 P3 #5, 12:15 P3 #4). */
  readonly unrecorded?: boolean;
  constructor(problem: OwnPasswordProblem, form?: OwnPasswordForm, unrecorded?: boolean) {
    super(problem); this.name = 'OwnPasswordChangeError'; this.problem = problem; this.form = form;
    if (unrecorded) this.unrecorded = true;
  }
}

/**
 * The checks before any network call, in this order: the current password is typed (a current password over 72 bytes
 * cannot be anyone's password, so it is simply wrong), the new password's rules, different from the current one,
 * then the second box (skipped when `confirm` is undefined, for the provider call).
 */
export function ownPasswordProblem(current: string, password: string, confirm?: string): OwnPasswordProblem | null {
  if (!current) return 'currentEmpty';
  if (bytes(current) > MAX_PASSWORD_BYTES) return 'currentWrong';
  const rule = passwordRuleProblem(password);
  if (rule) return rule;
  if (password === current) return 'samePassword';
  return confirm === undefined || password === confirm ? null : 'mismatch';
}

/**
 * Whether editing a box makes the message on screen out of date. The current box clears its own problems and "same
 * as current"; the new password clears its own problems (same as current included) and a mismatch; the second box
 * only a mismatch. The form-level messages ("too many tries", "not confirmed", "sign-in ended", "ask an admin") stay
 * until the next Save, and so does earlierIsCurrent: it sits under the current box, but it says what to type in all
 * three boxes, so it must not go at the first key.
 */
export function clearsOwnProblem(edited: 'current' | 'password' | 'confirm', problem: OwnPasswordProblem): boolean {
  if (problem === 'earlierIsCurrent') return false;
  if (edited === 'current') return ownPasswordProblemField[problem] === 'current' || problem === 'samePassword';
  if (problem === 'samePassword') return edited === 'password';
  if (ownPasswordProblemField[problem] !== 'password' && ownPasswordProblemField[problem] !== 'confirm') return false;
  return clearsProblem(edited, problem as PasswordProblem);
}

/** The error code of an Edge Function reply (supabase-js keeps the Response on the error's `context`), or null. */
async function edgeErrorCode(error: unknown): Promise<string | null> {
  const context = (error as { context?: { clone?: () => { json: () => Promise<unknown> } } } | null)?.context;
  if (typeof context?.clone !== 'function') return null;
  try {
    const body = await context.clone().json() as { error?: unknown } | null;
    return typeof body?.error === 'string' ? body.error : null;
  } catch { return null; }
}

/** change-own-password refusals that a second Save never changes (Relief's P3 #7): the account was paused while the page
 * was open (403 active_account_required), it no longer has an adult role (403 adult_required), it needs an MFA session
 * (403 mfa_required), the function could not take the request (400 invalid_request), or an admin's new card is on its
 * way to Auth (409 try_again: nothing changed, and the password typed as the current one is being replaced). */
const STAFF_BLOCKED = new Set(['active_account_required', 'adult_required', 'staff_required', 'mfa_required', 'invalid_request', 'try_again']);

/** What to tell a member of staff after a refused change. Anything unknown, a network error included, is "not
 * confirmed" (staffPending). */
export async function ownPasswordFailure(error: unknown): Promise<OwnPasswordProblem> {
  if (error instanceof OwnPasswordChangeError) return error.problem;
  if (error instanceof PasswordChangeError) return error.problem === 'passwordPending' ? 'staffPending' : error.problem;
  const code = await edgeErrorCode(error);
  if (code === 'current_password_incorrect') return 'currentWrong';
  if (code === 'same_password') return 'samePassword';
  if (code === 'too_many_attempts') return 'tooManyTries';
  if (code !== null && STAFF_BLOCKED.has(code)) return 'staffBlocked';
  const reasons = await weakPasswordReasons(error);
  if (!reasons) return 'staffPending';
  if (reasons.includes('length')) return 'short';
  if (reasons.includes('pwned')) return 'pwned';
  return 'weak';
}

/** Edge replies after which Auth may already hold the new password: a 409 (an Auth error, or the record failed), and a
 * 401 (an earlier change ended this device's session). No reply at all (a network error, a timeout) is read the same way. */
const MAYBE_CHANGED = new Set(['operation_failed', 'changed_not_recorded', 'authentication_required']);

/** How long a Save waits for each network step (the Edge call, the read-back of the flag, the sign-in with the new
 * password) before it counts that step as lost, so the lost-reply path takes over and "Saving…" never hangs (P3 #6). */
export const OWN_PASSWORD_TIMEOUT_MS = 20000;
/** How long the handover watch stays on after the session landed (Relief's 18:36 P3 #2): long enough for another
 * tab's Sign out or sign-in broadcast from just before the landing to arrive, without keeping a listener for good. */
export const OWN_PASSWORD_LATE_WATCH_MS = 2000;

/** The step's result, or a rejection once `ms` have passed (the step itself may still finish later). */
function withinTime<T>(step: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    step.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}

/** What the page asks of a Save, from ownPasswordSavePlan. */
export type OwnPasswordPlan = { earlier?: OwnPasswordForm | null; readBackFirst?: boolean; earlierUnrecorded?: boolean };
/** A confirmed change. `earlier`: the new password saved is an earlier Save's, not the one typed last (a fix of the
 * current password box alone saves the password typed last, so it is not "earlier"; review of 31f699e). */
export type OwnPasswordResult = { othersSignedOut: boolean; earlier: boolean };
/**
 * The clients of a staff change (Relief's 09:18 P1). `app`: the app's own client, for the Edge call, the flag read and
 * the session a probe hands over. `probe`: a NEW throwaway client for each sign-in with the new password
 * (backend-client createProbeClient: nothing stored, no refresh, its own storage key). auth-js signInWithPassword saves
 * the session it gets and announces SIGNED_IN whenever the reply comes, and the app loads any session an event brings,
 * so a probe on the app's client that answered after the page stopped waiting would sign the account in again: after
 * Sign out on a shared PC, or over the next person who signed in.
 */
export type OwnPasswordClients = { app: () => Promise<SupabaseClient>; probe: () => Promise<SupabaseClient> };

/**
 * The staff change: the checks first (no network call on a refusal), then change-own-password, then a read-back that
 * the flag is false. GoTrue's admin password update can end every session of the account, this one included, so the
 * page signs in again with the new password (best effort) and this device stays signed in. Returns whether the
 * function says other devices were signed out. Every network step gives up after OWN_PASSWORD_TIMEOUT_MS.
 *
 * Signing in with the new password always happens on a throwaway probe client (OwnPasswordClients). Its session is
 * handed to the app's client (setSession) only when the probe answered in time and this person is still the one signed
 * in there; a later answer stays in the probe and is dropped (and that session ended). setSession checks the token over
 * the network, so a handover can be on its way after the Save gave up waiting for it: if the person signs out, or another
 * person signs in, meanwhile, that check is cancelled at once (auth-token-check.ts), so the handover never lands, and
 * the probe's session is ended (review of 3c59802). Every probe client is disposed when it is finished with. Before each
 * step on the app's client, the Save checks that this person is still the one signed in there; if not (another tab, or
 * auth-js dropped the session), it stops with 'sessionEnded' and keeps nothing.
 *
 * When the outcome is unknown (no reply, a 409 or a 401), the new password is tried at once: if it signs in, Auth has
 * it, and a change whose flag is still raised or unreadable, or that is marked unrecorded (a 409 changed_not_recorded or
 * operation_failed), is completed by sending the same form once more (the function's resend; it never makes a second
 * Auth update, and it records only a change that Auth really applied). If it does not sign in, nothing changed. If that cannot be told either, the page says "not
 * confirmed" (the error carries that form), and the next Save passes it as `plan.earlier`: that earlier change is
 * tested first, whatever the boxes hold now, so a change that already went through is never followed by a new one
 * with a password that no longer works. Two outcomes of that test are known (Relief's 09:18 P2): the resend is
 * refused as a wrong current password (403) while the flag stays raised, so the earlier new password works but that
 * change is no longer open (the server keeps a lost change open for an hour): earlierIsCurrent, the form is forgotten,
 * and the page says to type that password as the current one and choose a new one; and 429 is "too many tries" (the
 * form is kept for the Save after the wait). A current password typed equal to the earlier new password shows that
 * the person knows that change went through, so the boxes are sent as a new change (Relief's P3 #3). After a reload
 * only `plan.readBackFirst` is left (the forced change; no password is ever kept): a flag that already reads false
 * means the earlier change went through and was recorded.
 */
export async function changeOwnPassword(
  clients: OwnPasswordClients, user: { id: string; email?: string | null }, current: string, password: string, plan: OwnPasswordPlan = {},
): Promise<OwnPasswordResult> {
  const problem = ownPasswordProblem(current, password);
  if (problem) throw new OwnPasswordChangeError(problem);
  const client = await clients.app();
  const typed: OwnPasswordForm = { current, password };
  // Every step on the app's client first checks that this person is still the one signed in there (review of 3c59802).
  // The app's client can change person during a Save: Sign out or another person's sign-in in another tab (the tabs
  // share its storage), or auth-js dropping the session after a failed refresh. The Save then stops at once, and nothing
  // is sent or read under anyone else's token (or none): 'sessionEnded' carries no form, so nothing of it is kept. A
  // check that cannot tell (no reply) lets the step go on: its own request reads the same session.
  const stillHere = async () => {
    let now: string | null | undefined;
    try {
      const { data, error } = await withinTime(client.auth.getSession(), OWN_PASSWORD_TIMEOUT_MS);
      now = error ? undefined : data.session?.user.id ?? null;
    } catch { now = undefined; }
    if (now !== undefined && now !== user.id) throw new OwnPasswordChangeError('sessionEnded');
  };
  const send = async (form: OwnPasswordForm) => {
    await stillHere();
    return client.functions.invoke('change-own-password', {
      body: { current_password: form.current, new_password: form.password }, timeout: OWN_PASSWORD_TIMEOUT_MS,
    });
  };
  const readFlag = async (): Promise<boolean | null> => {
    await stillHere();
    // Not AbortSignal.timeout: older school browsers lack it, and the throw read as "cannot tell" (Relief 19 Nov 11:05).
    const timed = timedSignal(undefined, OWN_PASSWORD_TIMEOUT_MS);
    try {
      const verified = await client.from('profiles').select('must_change_password').eq('id', user.id)
        .abortSignal(timed.signal).maybeSingle();
      return verified.error || typeof verified.data?.must_change_password !== 'boolean' ? null : verified.data.must_change_password;
    } catch { return null; } finally { timed.done(); }
  };
  // A probe client is disposed as soon as it is finished with, and FIRST: auth-js adds a window 'visibilitychange'
  // listener for every client, and only dispose() removes it, so a call that never answers (a sign-in, a handover, a
  // /logout) must not keep it (review of 3c59802; Relief's 11:23 P3 #3). dispose() leaves the probe's session in its
  // memory, so that session can still be ended on the server afterwards (scope local: that session only) when nobody
  // will use it. Each probe is disposed once, and its session ended at most once; best effort.
  const dispose = (probe: SupabaseClient) => {
    try { void probe.auth.dispose?.()?.catch(() => {}); } catch { /* best effort */ }
  };
  const endSession = (probe: SupabaseClient) => {
    try { void probe.auth.signOut({ scope: 'local' }).catch(() => {}); } catch { /* best effort */ }
  };
  const release = (probe: SupabaseClient, end: boolean) => { dispose(probe); if (end) endSession(probe); };
  /**
   * 'moved': the app's client holds another person or nobody, so nothing was handed over (or it was cancelled).
   *
   * The tabs share the app's stored session, and another tab's Sign out or sign-in reaches this tab as an event a
   * moment later (auth-js's BroadcastChannel). The watch acts at three moments, until it ends: when this tab sees the
   * event while the handover is on its way, the handover is cancelled; in the instant between the token check's answer
   * and the saving, the session is taken back at once; and for OWN_PASSWORD_LATE_WATCH_MS after the session landed, a
   * late event is taken back the same way (Relief's 18:36 P3 #2). This device is cleared without the network only while
   * the shared storage still holds the handed-over token (another person's later session is left alone), and the probe
   * ends that session on the server either way.
   *
   * Known limit (functions README, change-own-password; FOUNDATION-CONTRACT K20): an event this tab handles only after
   * its handover finished (the session saved and announced) and after that watch ended. On a phone that takes
   * switching apps or locking the phone while "Saving…" shows, which can freeze this tab past the watch. After another
   * tab's Sign out, that tab then shows the staff account signed in again, and a reload keeps it; after another
   * person's sign-in, it is that person's tab that shows the staff account; Sign out there ends it. Cancelling the
   * handover when the tab turns hidden would close even that, but it is not done: opening the password manager during
   * Save hides the page, and GoTrue's password update has ended this device's session, so a cancelled handover would
   * sign the person out within the hour, which is far more likely than the race.
   */
  const handOver = async (probe: SupabaseClient, session: Session): Promise<'done' | 'moved'> => {
    // From here on the probe is only needed to end its session, which works after dispose().
    dispose(probe);
    let signedInNow: string | null;
    try { signedInNow = (await withinTime(client.auth.getSession(), OWN_PASSWORD_TIMEOUT_MS)).data.session?.user.id ?? null; } catch {
      endSession(probe); return 'done';
    }
    if (signedInNow !== user.id) { endSession(probe); return 'moved'; }
    // From here on, a sign-out or another person's session on the app's client means the handover must not land. auth-js
    // setSession checks the token over the network before it saves the session and announces SIGNED_IN, so that check is
    // cancelled at once (auth-token-check.ts: the app's client sends it through withCancelableTokenChecks); auth-js then
    // neither saves nor announces anything, and the probe's session is ended on the server (review of 3c59802: taking it
    // back after it landed let the account show, and replace the other person's session, until a /logout answered).
    let moved = false;
    const cancel = new AbortController();
    const { data: watch } = client.auth.onAuthStateChange((_event, next) => {
      if (moved || (next && next.user.id === user.id)) return;
      moved = true; cancel.abort(); endSession(probe);
    });
    const tokenCheck = cancelableTokenCheck(session.access_token, cancel.signal);
    // The late watch (Relief's 18:36 P3 #2): after the session landed, a move seen within OWN_PASSWORD_LATE_WATCH_MS
    // is taken back like one seen in the instant before the saving. One take-back only; the probe ends the staff
    // session on the server either way, and the shared storage is cleared only while it still holds the handed-over
    // token, so another person who signed in after the landing keeps their session.
    const lateWatch = () => {
      let late = false;
      const { data: watching } = client.auth.onAuthStateChange((_event, next) => {
        if (late || (next && next.user.id === user.id)) return;
        late = true;
        watching.subscription.unsubscribe();
        endSession(probe);
        void (async () => {
          try {
            const now = await client.auth.getSession();
            if (now.data.session?.access_token !== session.access_token) return;
            const release = signOutWithoutNetwork(session.access_token);
            try { await client.auth.signOut({ scope: 'local' }); } finally { release(); }
          } catch { /* best effort: the probe has ended the session on the server */ }
        })();
      });
      setTimeout(() => { if (!late) { late = true; watching.subscription.unsubscribe(); } }, OWN_PASSWORD_LATE_WATCH_MS);
    };
    const landed = client.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token }).then(async result => {
      watch.subscription.unsubscribe(); tokenCheck();
      if (!moved) { if (result.error) endSession(probe); else lateWatch(); return; }
      // The move was seen after the check had answered but before the session landed: the session that landed is taken
      // back. This device is cleared first, at once and without the network: its /logout is refused locally, and auth-js
      // then removes the stored session and announces SIGNED_OUT anyway (auth-token-check.ts), so a /logout that never
      // answers cannot keep the account stored and announced (Relief's 11:23 P3 #2). The session is ended on the server
      // by the probe, which holds the same session (started when the move was seen).
      if (result.error) return;
      const now = await client.auth.getSession();
      if (now.data.session?.access_token !== session.access_token) return;
      const done = signOutWithoutNetwork(session.access_token);
      try { await client.auth.signOut({ scope: 'local' }); } finally { done(); }
    }, () => { watch.subscription.unsubscribe(); tokenCheck(); });
    try { await withinTime(landed, OWN_PASSWORD_TIMEOUT_MS); } catch {
      // Best effort: the password is changed either way. A handover still on its way is left to land or be cancelled.
    }
    return moved ? 'moved' : 'done';
  };
  const newPasswordWorks = async (value: string): Promise<'yes' | 'no' | 'unknown' | 'moved'> => {
    if (!user.email) return 'unknown';
    let probe: SupabaseClient;
    try { probe = await clients.probe(); } catch { return 'unknown'; }
    let answer: ReturnType<SupabaseClient['auth']['signInWithPassword']>;
    try { answer = probe.auth.signInWithPassword({ email: user.email, password: value }); } catch { release(probe, false); return 'unknown'; }
    let signedIn: Awaited<typeof answer>;
    try { signedIn = await withinTime(answer, OWN_PASSWORD_TIMEOUT_MS); } catch {
      // Too late, or no reply: the probe is disposed now (the reply may never come); a later answer lands in it and is
      // dropped with it, and a session that answer brings is ended.
      dispose(probe);
      void answer.then(late => { if (late?.data?.session) endSession(probe); }, () => {});
      return 'unknown';
    }
    if (signedIn.error) { release(probe, false); return signedIn.error.code === 'invalid_credentials' ? 'no' : 'unknown'; }
    const session = signedIn.data.session;
    if (!session || session.user?.id !== user.id) { release(probe, !!session); return 'unknown'; }
    return await handOver(probe, session) === 'moved' ? 'moved' : 'yes';
  };
  const settle = async (form: OwnPasswordForm, unrecorded: boolean, isEarlier: boolean): Promise<{ othersSignedOut: boolean } | 'no' | 'unknown'> => {
    await stillHere();
    const works = await newPasswordWorks(form.password);
    // The app's client changed person meanwhile: the Save stops (see stillHere).
    if (works === 'moved') throw new OwnPasswordChangeError('sessionEnded');
    if (works !== 'yes') return works;
    let othersSignedOut = false;
    let refusedAsWrong = false;
    // An unrecorded change is settled only by its recording resend: an ok, or a refused current password (the server
    // holds no open change for it any more, so nothing is left to record). Until then every exit keeps the mark, and a
    // voluntary change, whose flag is false all along, is never shown saved on that flag alone (Relief's 01:35 P3 #1).
    let recorded = !unrecorded;
    let flag = await readFlag();
    if (flag !== false || unrecorded) {
      const again = await send(form);
      if (!again.error && again.data?.ok === true) { othersSignedOut = again.data.others_signed_out === true; recorded = true; }
      if (again.error) {
        const code = await edgeErrorCode(again.error);
        if (code !== null && STAFF_BLOCKED.has(code)) throw new OwnPasswordChangeError('staffBlocked');
        // As on the first send (Relief's 09:18 P2 (c)); the new password works, so the form stays for the Save after the wait.
        // A change still unrecorded keeps saying so, so the Save after the wait sends the recording resend even when the
        // flag already reads false (a voluntary change; Relief's 00:44 P3 #5).
        if (code === 'too_many_attempts') throw new OwnPasswordChangeError('tooManyTries', form, !recorded);
        refusedAsWrong = code === 'current_password_incorrect';
        if (refusedAsWrong) recorded = true;
        // The resend itself could not record the change (it is in Auth and still open): it stays unrecorded, also for a
        // Save that began without the mark (Relief's 03:31 P3 #1).
        if (code === 'changed_not_recorded') recorded = false;
      }
      const before = flag;
      flag = await readFlag();
      // A flag that went from raised to clear proves the record: only own_password_changed clears it (Relief's 02:09
      // P3 #1), so a forced change whose resend reply was lost is done, not "not confirmed". The proof covers one Save:
      // a flag that cleared between two Saves (both reads failed offline) reads false from the next one's start and
      // proves nothing; its resend is then refused, which counts as done but writes one refusal row (Relief's 02:46 P3 #4).
      if (before === true && flag === false) recorded = true;
    }
    if (flag === false && recorded) return { othersSignedOut };
    // The earlier new password signs in, and the resend is refused as a wrong current password: that change is no
    // longer open (it went through and was never recorded, and the server's hour is over), so it cannot be completed;
    // its new password is the current one now (Relief's 09:18 P2 (b); without this every Save repeated the same).
    if (refusedAsWrong && isEarlier) throw new OwnPasswordChangeError('earlierIsCurrent');
    throw new OwnPasswordChangeError('staffPending', form, !recorded);
  };

  if (plan.readBackFirst && await readFlag() === false) return { othersSignedOut: false, earlier: true };
  // Typed as the current password, the earlier new password is known to work: the boxes are a new change (P3 #3).
  const earlier = plan.earlier && plan.earlier.password !== current ? plan.earlier : null;
  if (earlier) {
    const settled = await settle(earlier, plan.earlierUnrecorded === true, true);
    if (typeof settled === 'object') return { ...settled, earlier: earlier.password !== password };
    if (settled === 'unknown') throw new OwnPasswordChangeError('staffPending', earlier, plan.earlierUnrecorded === true);
    // 'no': the earlier new password does not sign in, so that change never happened: the boxes are a new change.
  }
  const { data, error } = await send(typed);
  if (error) {
    const code = await edgeErrorCode(error);
    if (code !== null && !MAYBE_CHANGED.has(code)) throw new OwnPasswordChangeError(await ownPasswordFailure(error));
    // A 409 changed_not_recorded or operation_failed may have left the change in Auth, unrecorded and still open
    // (operation_failed has several sources before the record). The error carries the mark, which acts only once the new
    // password signs in, as only an applied Auth update allows; its recording resend then completes the change (Relief's
    // 02:46 P3 #1, 12:15 P3 #4).
    const maybeUnrecorded = code === 'changed_not_recorded' || code === 'operation_failed';
    const settled = await settle(typed, maybeUnrecorded, false);
    if (typeof settled === 'object') return { ...settled, earlier: false };
    throw settled === 'no' && code === 'authentication_required' ? new OwnPasswordChangeError('sessionEnded')
      : new OwnPasswordChangeError('staffPending', typed, maybeUnrecorded);
  }
  if (data?.ok !== true) throw new OwnPasswordChangeError('staffPending', typed);
  if (await readFlag() !== false) throw new OwnPasswordChangeError('staffPending', typed);
  await newPasswordWorks(password);
  return { othersSignedOut: data.others_signed_out === true, earlier: false };
}

/* The page's submit and retry decisions (Relief's P3 #8 and #13), as pure functions. */

/** The page's memory of an unconfirmed change: whose it is and the form (in memory only, never stored).
 * `knownWorks`: the form's new password already signed in (a "too many tries" refusal of the resend), so the memory
 * keeps it until the next Save tests it, not only 55 minutes (Relief's 18:36 P3 #3).
 * `unrecorded`: that change may have reached Auth (changed_not_recorded or operation_failed) and is not recorded yet, so
 * the next Save, once the new password signs in, sends the recording resend even when the flag reads false (Relief's
 * 00:44 P3 #5, 12:15 P3 #4). Both marks are present only when true. */
export type PendingOwnChange = { userId: string; form: OwnPasswordForm; knownWorks?: boolean; unrecorded?: boolean };

/**
 * What a Save asks of changeOwnPassword. While an earlier change of this person is unconfirmed, that change is tested
 * first, whatever the boxes hold now (edited, or the page left and opened again), unless the current password typed is
 * that change's new password (changeOwnPassword then sends the boxes as a new change). After a reload only a marker
 * with the person's ID survives (never a password): the forced change then reads the flag back first. Otherwise the
 * form is a new change.
 */
export function ownPasswordSavePlan(pending: PendingOwnChange | null, reloadMarker: string | null, userId: string, forced: boolean):
  Required<Omit<OwnPasswordPlan, 'earlierUnrecorded'>> & Pick<OwnPasswordPlan, 'earlierUnrecorded'> {
  if (pending && pending.userId === userId) return { earlier: pending.form, readBackFirst: false, ...(pending.unrecorded ? { earlierUnrecorded: true } : {}) };
  return { earlier: null, readBackFirst: forced && !!userId && reloadMarker === userId };
}

/**
 * After a failed Save: what the page keeps and whether it reloads the account. "Not confirmed" keeps the form whose
 * outcome is unknown, for the next Save to test first, and so does "too many tries" when it carries a form (a resend
 * blocked by the tries limit while that form's new password already works: after the wait that change is tested and
 * completed first). A "too many tries" form is marked `knownWorks`, so the memory keeps it until that next Save
 * instead of 55 minutes: a forced teacher who waits out the tries past the memory hour is still told that password
 * is the current one (earlierIsCurrent), not that the card does not match (Relief's 18:36 P3 #3). A refusal that no
 * Save changes (staffBlocked) forgets it and reloads the account, so a paused account shows the paused view;
 * anything else forgets it (its outcome is known; earlierIsCurrent included).
 */
export function ownPasswordAfterFailure(problem: OwnPasswordProblem, userId: string, form: OwnPasswordForm | undefined, unrecorded = false): { pending: PendingOwnChange | null; refresh: boolean } {
  if ((problem === 'staffPending' || problem === 'tooManyTries') && form && userId) {
    return { pending: { userId, form, ...(problem === 'tooManyTries' ? { knownWorks: true } : {}), ...(unrecorded ? { unrecorded: true } : {}) }, refresh: false };
  }
  return { pending: null, refresh: problem === 'staffBlocked' };
}
