import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Navigate, useLocation } from 'react-router';
import { STAFF_PASSWORD_PATH, locationPath, needsStaffPassword, useAuth, useAuthCopy, type Role } from './AuthProvider';
import { RoleSwitcher } from '../shell/RoleSwitcher';
import { ADMIN_CODE_PATH } from './totp';
import './auth.css';

/**
 * `opening` is what a page shows while the person's space loads instead of the plain words, when the page already knows
 * its own shape (P1-B: an HKICO lesson shows its 3-zone frame from the first paint). The failure view never changes.
 */
export function RoleGate({ roles, children, allowPasswordChange = false, allowOnboarding = false, allowCode = false, opening }: { roles?: Role[]; children: ReactNode; allowPasswordChange?: boolean; allowOnboarding?: boolean; allowCode?: boolean; opening?: ReactNode }) {
  const auth = useAuth(); const t = useAuthCopy();
  if (auth.status === 'loading' || auth.status === 'error') return <OpeningSpace opening={opening}/>;
  if (!auth.session) return <Navigate to="/login" replace />;
  if (!auth.profile || !auth.roles.length || (auth.roles.includes('student') && !auth.student)) return <Blocked title={t.setupTitle} body={t.setupBody}/>;
  if (auth.profile.status !== 'active') return <Blocked title={t.frozenTitle} body={t.frozenBody}/>;
  // O52: an admin who added an authenticator app types its code before anything else; the code page is the only one open.
  // An admin without one (and every other role) never has codeNeeded, so nothing changes for them.
  if (auth.codeNeeded) return allowCode ? children : <AdminCodeRedirect/>;
  // C4: a teacher or admin with the card password goes to the forced first change from every page except that one.
  const staffRoute = !!roles?.some(role => role === 'teacher' || role === 'admin' || role === 'parent');
  if (needsStaffPassword(auth.profile, auth.roles) && !(allowPasswordChange && staffRoute)) return <StaffPasswordRedirect/>;
  if (auth.student?.must_change_password && !allowPasswordChange) return <Navigate to="/first-password" replace />;
  if (auth.student && !auth.student.must_change_password && !auth.student.onboarding_complete && !allowOnboarding && !allowPasswordChange) return <Navigate to="/onboarding" replace />;
  if (roles && !roles.some(role => auth.roles.includes(role))) return <Blocked title={t.accessTitle} body={t.accessBody} switcher/>;
  return children;
}
/**
 * While the person's space loads, or could not be loaded (Relief's 2 Oct 03:38 review: a failed Try again said nothing).
 * A try that opens the space takes this view away, so a try that ends with the view still here failed, and is counted.
 * One component for both states, so the count lasts through a try; it starts again when the space opens. During a try
 * the failure view stays, though the try's own load passes through 'loading': swapping in the loading view would
 * remove the focused Try again (Relief's 15:37 P2 #1). A refresh that failed stays failed for 60 s in auth-js
 * (REFRESH_FAILURE_COOLDOWN_MS).
 */
export function OpeningSpace({ opening }: { opening?: ReactNode } = {}) {
  const auth = useAuth(); const t = useAuthCopy();
  const [failedTries, setFailedTries] = useState(0); const [trying, setTrying] = useState(false);
  const button = useRef<HTMLButtonElement>(null); const inFlight = useRef(false);
  if (auth.status !== 'error' && !trying) return opening ?? <AuthLoading/>;
  const retry = async () => {
    // Try again stays focusable while it tries (aria-disabled), so a second press must do nothing.
    if (inFlight.current) return;
    inFlight.current = true; setTrying(true);
    await auth.refresh().catch(() => {});
    inFlight.current = false; setTrying(false); setFailedTries(count => count + 1);
    // Still here, so the try failed. If the focus fell to the page, Try again takes it back: Enter tries again, and a
    // screen reader keeps its place. A focus the person moved elsewhere stays where it is.
    const node = button.current; const doc = node?.ownerDocument;
    if (node && doc && (!doc.activeElement || doc.activeElement === doc.body)) node.focus();
  };
  return <LoadFailed t={t} failedTries={failedTries} trying={trying} onRetry={() => void retry()} buttonRef={button}/>;
}
/** The plain wait while the person's space loads (a page with its own `opening` can still show this for its other cases). */
export function AuthLoading() { const t = useAuthCopy(); return <div className="auth-state" role="status">{t.loading}</div>; }
/**
 * The view while the person's space could not be loaded. Each failed Try again is said in a NEW alert (keyed by the
 * count), so a screen reader reads every failed try and the line visibly comes back, saying "in a minute" (signOutRetry).
 * While it tries, Try again is aria-disabled, not disabled, so it keeps the focus; OpeningSpace's guard then ignores presses.
 * It is the view's one action (auth-retry: the primary colours), and it keeps them while it tries, with a spinner.
 */
export function LoadFailed({ t, failedTries, trying, onRetry, buttonRef }: { t: ReturnType<typeof useAuthCopy>; failedTries: number; trying: boolean; onRetry: () => void; buttonRef?: RefObject<HTMLButtonElement | null> }) {
  return <div className="auth-state">{failedTries ? <p role="alert" key={failedTries} className="auth-retry-failed">{t.signOutRetry}</p> : <p role="alert">{t.network}</p>}<button ref={buttonRef} className="auth-retry" aria-disabled={trying || undefined} aria-busy={trying || undefined} onClick={onRetry}>{t.retry}</button></div>;
}
/**
 * The forced step, remembering the page that was opened (path, query and hash) so Continue leads there (Relief's P3
 * #11: a teacher who opens a link to a day in the calendar lands on that day after choosing the new password). The
 * redirect replaces the page, so the browser's Back does not return to a page that only redirects again.
 */
export function staffPasswordRedirect(location: { pathname: string; search?: string; hash?: string }) {
  return { to: STAFF_PASSWORD_PATH, replace: true, state: { from: locationPath(location) } } as const;
}
export function StaffPasswordRedirect() { return <Navigate {...staffPasswordRedirect(useLocation())}/>; }
/** O52: the sign-in code page, remembering the page that was opened so the code leads there. */
export function adminCodeRedirect(location: { pathname: string; search?: string; hash?: string }) {
  return { to: ADMIN_CODE_PATH, replace: true, state: { from: locationPath(location) } } as const;
}
export function AdminCodeRedirect() { return <Navigate {...adminCodeRedirect(useLocation())}/>; }
/**
 * A view that replaces the page (setup missing, paused, no access). Its heading takes the focus when it appears, so a
 * screen reader hears what replaced the page: a paused account is sent here straight from the staff password form
 * (C4; review of 31f699e), as the password page itself focuses its heading.
 */
function Blocked({ title, body, switcher = false }: { title: string; body: string; switcher?: boolean }) {
  const auth = useAuth(); const t = useAuthCopy();
  const [failed, setFailed] = useState(false); const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [title]);
  return <section className="auth-state"><h1 ref={heading} tabIndex={-1}>{title}</h1><p>{body}</p>{switcher && <RoleSwitcher/>}<button disabled={busy} onClick={async () => { setBusy(true); setFailed(false); try { await auth.signOut(); } catch { setFailed(true); } finally { setBusy(false); } }}>{t.signOut}</button>{failed && <p role="alert">{t.signOutRetry}</p>}</section>;
}
