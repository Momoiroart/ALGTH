import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { STAFF_PASSWORD_PATH, locationPath, needsStaffPassword, useAuth, useAuthCopy, type Role } from './AuthProvider';
import { RoleSwitcher } from '../shell/RoleSwitcher';
import './auth.css';

export function RoleGate({ roles, children, allowPasswordChange = false, allowOnboarding = false }: { roles?: Role[]; children: ReactNode; allowPasswordChange?: boolean; allowOnboarding?: boolean }) {
  const auth = useAuth(); const t = useAuthCopy();
  if (auth.status === 'loading') return <div className="auth-state" role="status">{t.loading}</div>;
  if (auth.status === 'error') return <div className="auth-state"><p role="alert">{t.network}</p><button onClick={() => void auth.refresh().catch(() => {})}>{t.retry}</button></div>;
  if (!auth.session) return <Navigate to="/login" replace />;
  if (!auth.profile || !auth.roles.length || (auth.roles.includes('student') && !auth.student)) return <Blocked title={t.setupTitle} body={t.setupBody}/>;
  if (auth.profile.status !== 'active') return <Blocked title={t.frozenTitle} body={t.frozenBody}/>;
  // C4: a teacher or admin with the card password goes to the forced first change from every page except that one.
  const staffRoute = !!roles?.some(role => role === 'teacher' || role === 'admin');
  if (needsStaffPassword(auth.profile, auth.roles) && !(allowPasswordChange && staffRoute)) return <StaffPasswordRedirect/>;
  if (auth.student?.must_change_password && !allowPasswordChange) return <Navigate to="/first-password" replace />;
  if (auth.student && !auth.student.must_change_password && !auth.student.onboarding_complete && !allowOnboarding && !allowPasswordChange) return <Navigate to="/onboarding" replace />;
  if (roles && !roles.some(role => auth.roles.includes(role))) return <Blocked title={t.accessTitle} body={t.accessBody} switcher/>;
  return children;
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
