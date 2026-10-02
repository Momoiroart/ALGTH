import type { PendingOwnChange } from './password';

/**
 * C4 (K20): what the staff password page remembers about a change whose outcome it could not confirm ("not confirmed").
 * - The form (both passwords) lives in this module's memory only, never in storage: it outlives leaving the page (the
 *   SPA keeps the module), not a reload. It lasts at most OWN_PASSWORD_MEMORY_MS, 55 minutes: the server keeps a lost
 *   change open for an hour, and a form tested after that hour could only be refused (Relief's 09:18 P2 (a); the 5
 *   minutes cover a Save's own steps). It goes when the person signs out or another person's session loads
 *   (AuthProvider calls forgetOwnPasswordMemory; security review of 31f699e: a shared classroom PC keeps the tab).
 * - After a reload only a sessionStorage marker survives: the person's ID, when, and whether the change was the forced
 *   one; never a password.
 * - The 55 minutes count from the first time a form is kept: the same form kept again (a Save that tested it and still
 *   could not confirm it) keeps its time, and so does its marker (review of 3c59802), also when that Save ends after
 *   minute 55: the form and the marker then go at once (Relief's 11:23 P3 #4).
 * - One exception (Relief's 18:36 P3 #3): a "too many tries" form is marked `knownWorks` — its new password already
 *   signed in, so time cannot make it wrong — and is kept until the next Save tests it, however long the wait. It is
 *   still dropped at sign-out, when another person's session loads, and by a reload (the form is never stored, and
 *   the marker alone cannot restore it: after a reload past the hour a forced teacher types the boxes again, and a
 *   card that no longer matches sends them to an admin — the documented residual). A Save that tests THAT kept form
 *   and still cannot confirm it (no reply) keeps it again WITH the mark: nothing learned since says the password
 *   stopped working. The marks follow the kept object, not equal values (Relief's 00:44 P3 #4): boxes typed equal to
 *   it are a new form, which the same Save may just have shown stale, so they start without a mark.
 * - `unrecorded` (Relief's 00:44 P3 #5): a change that may have reached Auth (changed_not_recorded or operation_failed)
 *   and is not recorded yet keeps that mark the same way, so the next Save, once the new password signs in, sends the
 *   recording resend even when the flag already reads false. The mark has its own hour, from when its change was sent:
 *   the time the kept form OBJECT was first kept (`objectAt`), not the form's inherited time (Relief's 15:54 P3 #1).
 * - Only the person signed in now can have a form kept: a Save that ends after that person signed out, or after another
 *   person's session loaded (another tab, or auth-js dropping the session), keeps nothing (review of 3c59802).
 * Storage can be missing or throw (a private window, blocked site data): every access is guarded, and the in-memory
 * copy still works until a reload.
 */
export const OWN_PASSWORD_MEMORY_MS = 55 * 60_000;
const RELOAD_MARKER = 'c4.staffPasswordUnconfirmed';
export type ReloadMarker = { userId: string; forced: boolean };

/** `at`: the form's first time, which equal boxes typed anew inherit; `objectAt`: when this form object was first kept,
 * the start of its mark's hour. */
let unconfirmed: (PendingOwnChange & { at: number; objectAt: number }) | null = null;
/** The person the provider loaded last (forgetOwnPasswordMemory): null when nobody is signed in, undefined before. */
let signedInNow: string | null | undefined;

/** The unconfirmed change, if it is younger than OWN_PASSWORD_MEMORY_MS (an older one is dropped) — except a
 * `knownWorks` form, which waits for the next Save however long (Relief's 18:36 P3 #3). */
export function readUnconfirmed(now = Date.now()): PendingOwnChange | null {
  const fresh = !!unconfirmed && now - unconfirmed.at < OWN_PASSWORD_MEMORY_MS;
  if (unconfirmed && !unconfirmed.knownWorks && !fresh) unconfirmed = null;
  // The mark's hour runs from when its change was sent: when the kept form object was first kept (Relief's 02:09 P3 #2,
  // 12:15 P3 #3, 15:54 P3 #1-2). Equal boxes typed anew keep the form's first time, which can be older than that change.
  const unrecordedFresh = !!unconfirmed?.unrecorded && now - unconfirmed.objectAt < OWN_PASSWORD_MEMORY_MS;
  // `unrecorded` lapses with the server's hour even while knownWorks keeps the form: after it the change is closed, so a
  // recording resend could only be refused, writing a false refusal row that counts toward the tries gate (Relief's
  // 01:35 P3 #2).
  return unconfirmed ? {
    userId: unconfirmed.userId, form: unconfirmed.form,
    ...(unconfirmed.knownWorks ? { knownWorks: true } : {}), ...(unrecordedFresh ? { unrecorded: true } : {}),
  } : null;
}

/** The reload marker, if it is younger than OWN_PASSWORD_MEMORY_MS (its "type the same passwords again" also needs the
 * server's hour). */
export function readReloadMarker(now = Date.now()): ReloadMarker | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(RELOAD_MARKER) ?? 'null') as { userId?: unknown; at?: unknown; forced?: unknown } | null;
    if (typeof stored?.userId !== 'string' || !stored.userId || typeof stored.at !== 'number' || !(now - stored.at < OWN_PASSWORD_MEMORY_MS)) return null;
    return { userId: stored.userId, forced: stored.forced === true };
  } catch { return null; }
}

export function forgetReloadMarker() {
  try { window.sessionStorage.removeItem(RELOAD_MARKER); } catch { /* no storage: nothing was kept */ }
}

/** Keep an unconfirmed change (the form in memory, the marker in sessionStorage), or forget both (null). The same form
 * of the same person keeps the time it was first kept; a change of anyone but the person signed in now is not kept.
 * "The same form" is compared with the entry still in memory, expired or not: a Save that tested the kept form before
 * minute 55 and ends after it keeps the first time, so that form goes at once instead of starting 55 new minutes
 * (Relief's 11:23 P3 #4). An entry dropped by an earlier read is gone, so the next form kept starts its own time. */
export function rememberUnconfirmed(pending: PendingOwnChange | null, forced: boolean, now = Date.now()) {
  if (!pending) { unconfirmed = null; forgetReloadMarker(); return; }
  if (signedInNow !== undefined && signedInNow !== pending.userId) return;
  const kept = unconfirmed;
  const same = kept !== null && kept.userId === pending.userId && kept.form.current === pending.form.current && kept.form.password === pending.form.password;
  const at = same ? kept.at : now;
  // A knownWorks form (Relief's 18:36 P3 #3) is kept whatever its age. Its marks stay only when the kept form object
  // itself is kept again (a later Save that tested it and could not reach the server learned nothing against it);
  // equal boxes typed anew are a different object and start without marks (Relief's 00:44 P3 #4).
  const again = kept !== null && kept.userId === pending.userId && kept.form === pending.form;
  const knownWorks = pending.knownWorks === true || (again && kept.knownWorks === true);
  // `unrecorded` is never inherited: every error that leaves a change unrecorded says so (settle), so an inherited mark
  // could only bring back one that a resend has since settled (Relief's 02:46 P3 #2).
  const unrecorded = pending.unrecorded === true;
  // When this form object was first kept: the change it stands for was sent then, so its mark's hour runs from then,
  // whether the mark came with that first keep, a later Save of the same object stated it first (a resend that answered
  // changed_not_recorded), or stated it again (Relief's 12:15 P3 #3, 15:54 P3 #1-2). Equal boxes typed anew inherit the
  // form's time (at) but are a new change, sent when they were kept: they start their own objectAt.
  const objectAt = again ? kept.objectAt : now;
  if (!knownWorks && !(now - at < OWN_PASSWORD_MEMORY_MS)) { unconfirmed = null; forgetReloadMarker(); return; }
  unconfirmed = { userId: pending.userId, form: pending.form, ...(knownWorks ? { knownWorks: true } : {}), ...(unrecorded ? { unrecorded: true } : {}), at, objectAt };
  try { window.sessionStorage.setItem(RELOAD_MARKER, JSON.stringify({ userId: pending.userId, at, forced })); } catch { /* memory only */ }
}

/** Sign-out (no one signed in) or another person's session: the form and the marker of anyone else go. The provider
 * calls this at every load, so it also names the person signed in now (rememberUnconfirmed keeps nothing of others). */
export function forgetOwnPasswordMemory(signedIn: string | null) {
  signedInNow = signedIn;
  if (!signedIn || unconfirmed?.userId !== signedIn) unconfirmed = null;
  // The stored marker whatever its age (Relief's 00:44 P3 #4): an expired marker of person A still names A, so it goes
  // when B loads too; a malformed one goes as well.
  let stored: string | null = null;
  try { stored = window.sessionStorage.getItem(RELOAD_MARKER); } catch { /* no storage: nothing was kept */ }
  if (stored === null) return;
  let owner: unknown;
  try { owner = (JSON.parse(stored) as { userId?: unknown } | null)?.userId; } catch { owner = undefined; }
  if (!signedIn || owner !== signedIn) forgetReloadMarker();
}
