import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { LockKeyhole, LogOut } from 'lucide-react';
import { STAFF_PASSWORD_PATH, isStaff, needsStaffPassword, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { RoleSwitcher } from './RoleSwitcher';
import '../auth/auth.css';

export function AccountControls() {
  const auth = useAuth(); const t = useAuthCopy(); const location = useLocation(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  if (!auth.session) return null;
  // C4: while the card password still has to be replaced, the password page is the only place to go: no space
  // switcher (its links would only lead back there) and no "Change my password". Otherwise "Change my password" for
  // teachers and admins, below 768 px icon-only like Sign out (the text stays the link's name). It passes the page it
  // was opened from, so Cancel and Back return there.
  const flagged = needsStaffPassword(auth.profile, auth.roles);
  const passwordLink = isStaff(auth.roles) && auth.profile?.status === 'active' && !flagged;
  const from = location.pathname === STAFF_PASSWORD_PATH ? (location.state as { from?: unknown } | null)?.from : location.pathname;
  return <div className="account-controls">{!flagged && <RoleSwitcher/>}{passwordLink && <NavLink className="account-password" to={STAFF_PASSWORD_PATH} state={{ from }} title={t.changePassword}><LockKeyhole size={18} aria-hidden="true"/><span>{t.changePassword}</span></NavLink>}<button className="account-signout" disabled={busy} onClick={async () => { setBusy(true); setError(false); try { await auth.signOut(); } catch { setError(true); } finally { setBusy(false); } }}><LogOut size={18} aria-hidden="true" />{t.signOut}</button>{error && <p role="alert">{t.network}</p>}</div>;
}
