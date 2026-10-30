import { useId, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { LockKeyhole, LogOut, ShieldCheck, Undo2 } from 'lucide-react';
import { TWO_STEP_PATH } from '../auth/totp';
import { STAFF_PASSWORD_PATH, heldWhileSaving, canChangeOwnPassword, locationPath, staffPasswordStep, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { RoleSwitcher } from './RoleSwitcher';
import { AdminLookSwitch, useAdminLookToggle } from './AdminLookSwitch';
import '../auth/auth.css';

function useAccountLinks() {
  const auth = useAuth(); const location = useLocation();
  // C4: while the card password still has to be replaced, the password page is the only place to go: no space
  // switcher (its links would only lead back there) and no "Change my password". Otherwise "Change my password" for
  // teachers and admins, below 768 px icon-only like Sign out (the text stays the link's name). It passes the page it
  // was opened from, with its query and hash, and that it was pushed (back: true), so Cancel and Back return there with
  // one step back (Relief's P3 #11); on the password page itself the link keeps the state it has.
  // While a password change is on its way, Sign out and the link wait for its answer (aria-disabled, so they keep the
  // focus; P3 #9). Before migration 20260930050000 (no flag column) there is no password change to offer. A forced change
  // on its way still counts as the forced step (Relief's 09:18 P3 #4), so the switcher never comes back before its result.
  // O52: until an admin with an authenticator app types its code, only Sign out shows (the code page is the only place).
  const flagged = staffPasswordStep(auth) || auth.codeNeeded === true;
  const passwordLink = canChangeOwnPassword(auth.roles) && auth.profile?.status === 'active' && !flagged && auth.passwordChangeAvailable !== false;
  const linkState = location.pathname === STAFF_PASSWORD_PATH ? location.state : { from: locationPath(location), back: true };
  // O52: "Two-step sign-in" for admins only, beside "Change my password" and in its style (icon-only below 1100 px: the Thai label is long; O52-5).
  const twoStepLink = auth.roles.includes('admin') && auth.profile?.status === 'active' && !flagged;
  const twoStepState = location.pathname === TWO_STEP_PATH ? location.state : { from: locationPath(location), back: true };
  const saving = auth.passwordSaving === true;
  return { flagged, passwordLink, linkState, twoStepLink, twoStepState, saving };
}

export function AccountControls() {
  const auth = useAuth(); const t = useAuthCopy(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  const { flagged, passwordLink, linkState, twoStepLink, twoStepState, saving } = useAccountLinks();
  if (!auth.session) return null;
  return <div className="account-controls">{!flagged && <RoleSwitcher/>}{passwordLink && <NavLink className="account-password" to={STAFF_PASSWORD_PATH} state={linkState} title={t.changePassword} {...heldWhileSaving(saving)}><LockKeyhole size={18} aria-hidden="true"/><span>{t.changePassword}</span></NavLink>}{twoStepLink && <NavLink className="account-password account-two-step" to={TWO_STEP_PATH} state={twoStepState} title={t.twoStep.link} {...heldWhileSaving(saving)}><ShieldCheck size={18} aria-hidden="true"/><span>{t.twoStep.link}</span></NavLink>}{!flagged && <AdminLookSwitch saving={saving}/>}<button className="account-signout" disabled={busy} aria-disabled={saving || undefined} onClick={async () => { if (saving) return; setBusy(true); setError(false); try { await auth.signOut(); } catch { setError(true); } finally { setBusy(false); } }}><LogOut size={18} aria-hidden="true" />{t.signOut}</button>{error && <p role="alert">{t.signOutRetry}</p>}</div>;
}

/** The admin phone's More sheet: the top bar keeps one row (Help, language, Sign out), so "Change my password",
 * "Two-step sign-in" and the Old look switch move here, with the same rules as in the bar. */
export function AccountMenuLinks({ label }: { label: string }) {
  const t = useAuthCopy(); const { flagged, passwordLink, linkState, twoStepLink, twoStepState, saving } = useAccountLinks();
  const toggle = useAdminLookToggle(saving), look = t.adminLook.toOld, noteId = useId();
  if (flagged) return null;
  // The sheet closes with the new look, so focus goes to the top bar's switch once it is drawn (Relief 14:47).
  const switchLook = () => { toggle(); requestAnimationFrame(() => document.querySelector<HTMLElement>('.admin-look-switch')?.focus()); };
  return <div className="admin-v2-sheet-account" role="group" aria-label={label}>{passwordLink && <NavLink to={STAFF_PASSWORD_PATH} state={linkState} {...heldWhileSaving(saving)}><LockKeyhole size={22} aria-hidden="true"/><span>{t.changePassword}</span></NavLink>}{twoStepLink && <NavLink to={TWO_STEP_PATH} state={twoStepState} {...heldWhileSaving(saving)}><ShieldCheck size={22} aria-hidden="true"/><span>{t.twoStep.link}</span></NavLink>}<button type="button" className="admin-v2-sheet-look" aria-label={look.short + look.rest} aria-describedby={noteId} aria-disabled={saving || undefined} onClick={switchLook}><Undo2 size={22} aria-hidden="true"/><span>{look.short}</span></button><span id={noteId} hidden>{t.adminLook.note}</span></div>;
}
