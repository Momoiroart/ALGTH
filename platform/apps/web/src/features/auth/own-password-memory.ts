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
 * Storage can be missing or throw (a private window, blocked site data): every access is guarded, and the in-memory
 * copy still works until a reload.
 */
export const OWN_PASSWORD_MEMORY_MS = 55 * 60_000;
const RELOAD_MARKER = 'c4.staffPasswordUnconfirmed';
export type ReloadMarker = { userId: string; forced: boolean };

let unconfirmed: (PendingOwnChange & { at: number }) | null = null;

/** The unconfirmed change, if it is younger than OWN_PASSWORD_MEMORY_MS (an older one is dropped). */
export function readUnconfirmed(now = Date.now()): PendingOwnChange | null {
  if (unconfirmed && !(now - unconfirmed.at < OWN_PASSWORD_MEMORY_MS)) unconfirmed = null;
  return unconfirmed ? { userId: unconfirmed.userId, form: unconfirmed.form } : null;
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

/** Keep an unconfirmed change (the form in memory, the marker in sessionStorage), or forget both (null). */
export function rememberUnconfirmed(pending: PendingOwnChange | null, forced: boolean, now = Date.now()) {
  unconfirmed = pending ? { ...pending, at: now } : null;
  if (!pending) { forgetReloadMarker(); return; }
  try { window.sessionStorage.setItem(RELOAD_MARKER, JSON.stringify({ userId: pending.userId, at: now, forced })); } catch { /* memory only */ }
}

/** Sign-out (no one signed in) or another person's session: the form and the marker of anyone else go. */
export function forgetOwnPasswordMemory(signedIn: string | null) {
  if (!signedIn || unconfirmed?.userId !== signedIn) unconfirmed = null;
  const marker = readReloadMarker();
  if (!signedIn || (marker && marker.userId !== signedIn)) forgetReloadMarker();
}
