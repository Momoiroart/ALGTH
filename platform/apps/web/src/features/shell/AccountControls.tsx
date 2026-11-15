import { useEffect, useId, useRef, useState, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { NavLink, useLocation } from 'react-router';
import { CircleUserRound, LockKeyhole, LogOut, ShieldCheck, Undo2 } from 'lucide-react';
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

// Match the approved shell folds; Classes keeps the same account rules for its bottom More sheet.
const MENU_FOLDS = '(max-width: 639px)';
const MENU_FOLDS_WITH_ROLES = '(max-width: 1100px)';

export function AccountControls() {
  const auth = useAuth(); const t = useAuthCopy(); const location = useLocation(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  const { flagged, passwordLink, linkState, twoStepLink, twoStepState, saving } = useAccountLinks();
  const [menuOpen, setMenuOpen] = useState(false); const menuButton = useRef<HTMLButtonElement>(null); const menuWrap = useRef<HTMLDivElement>(null); const menuId = useId();
  const closeMenu = () => setMenuOpen(false);
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onPress = (event: PointerEvent) => { if (!menuWrap.current?.contains(event.target as Node)) setMenuOpen(false); };
    document.addEventListener('pointerdown', onPress);
    return () => { document.removeEventListener('pointerdown', onPress); };
  }, [menuOpen]);
  // Widening past its button closes the list; narrowing again never reopens it on its own.
  useEffect(() => {
    if (!menuOpen || typeof window.matchMedia !== 'function') return;
    const folded = window.matchMedia(menuWrap.current?.hasAttribute('data-roles') ? MENU_FOLDS_WITH_ROLES : MENU_FOLDS);
    const onChange = () => setMenuOpen(false);
    folded.addEventListener('change', onChange);
    return () => { folded.removeEventListener('change', onChange); };
  }, [menuOpen]);
  // Escape is scoped to this wrapper and leaves already-handled events elsewhere alone.
  const onMenuKey = (event: ReactKeyboardEvent) => { if (event.key !== 'Escape' || !menuOpen || event.defaultPrevented) return; event.preventDefault(); setMenuOpen(false); menuButton.current?.focus(); };
  const onMenuFocusOut = (event: ReactFocusEvent) => { const next = event.relatedTarget as Node | null; if (menuOpen && next && !menuWrap.current?.contains(next)) setMenuOpen(false); };
  if (!auth.session) return null;
  const password = passwordLink && <NavLink className="account-password" to={STAFF_PASSWORD_PATH} state={linkState} title={t.changePassword} onClick={closeMenu} {...heldWhileSaving(saving)}><LockKeyhole size={18} aria-hidden="true"/><span>{t.changePassword}</span></NavLink>;
  const twoStep = twoStepLink && <NavLink className="account-password account-two-step" to={TWO_STEP_PATH} state={twoStepState} title={t.twoStep.link} onClick={closeMenu} {...heldWhileSaving(saving)}><ShieldCheck size={18} aria-hidden="true"/><span>{t.twoStep.link}</span></NavLink>;
  const multiRole = !flagged && auth.roles.length > 1;
  const accountLinks = (password && twoStep) || multiRole ? <div ref={menuWrap} className="account-menu-wrap" data-roles={multiRole || undefined} onKeyDown={onMenuKey} onBlur={onMenuFocusOut}><button ref={menuButton} type="button" className="account-menu-toggle" aria-expanded={menuOpen} aria-controls={menuId} aria-label={t.accountMenu} title={t.accountMenu} onClick={() => setMenuOpen(open => !open)}><CircleUserRound size={18} aria-hidden="true"/></button><div id={menuId} className="account-menu" data-open={menuOpen || undefined}>{multiRole && <RoleSwitcher className="account-menu-roles" onPick={closeMenu}/>}{password}{twoStep}</div></div> : <>{password}{twoStep}</>;
  return <div className="account-controls">{!flagged && <RoleSwitcher/>}{accountLinks}{!flagged && <AdminLookSwitch saving={saving}/>}<button className="account-signout" disabled={busy} aria-disabled={saving || undefined} onClick={async () => { if (saving) return; setBusy(true); setError(false); try { await auth.signOut(); } catch { setError(true); } finally { setBusy(false); } }}><LogOut size={18} aria-hidden="true" />{t.signOut}</button>{error && <p role="alert">{t.signOutRetry}</p>}</div>;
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
