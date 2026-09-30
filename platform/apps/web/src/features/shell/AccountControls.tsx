import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { LockKeyhole, LogOut } from 'lucide-react';
import { STAFF_PASSWORD_PATH, isStaff, locationPath, needsStaffPassword, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { RoleSwitcher } from './RoleSwitcher';
import '../auth/auth.css';

export function AccountControls() {
  const auth = useAuth(); const t = useAuthCopy(); const location = useLocation(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  if (!auth.session) return null;
  // C4: while the card password still has to be replaced, the password page is the only place to go: no space
  // switcher (its links would only lead back there) and no "Change my password". Otherwise "Change my password" for
  // teachers and admins, below 768 px icon-only like Sign out (the text stays the link's name). It passes the page it
  // was opened from, with its query and hash, and that it was pushed (back: true), so Cancel and Back return there with
  // one step back (Relief's P3 #11); on the password page itself the link keeps the state it has.
  // While a password change is on its way, Sign out waits for its answer (aria-disabled, so it keeps the focus; P3 #9).
  const flagged = needsStaffPassword(auth.profile, auth.roles);
  const passwordLink = isStaff(auth.roles) && auth.profile?.status === 'active' && !flagged;
  const linkState = location.pathname === STAFF_PASSWORD_PATH ? location.state : { from: locationPath(location), back: true };
  const saving = auth.passwordSaving === true;
  return <div className="account-controls">{!flagged && <RoleSwitcher/>}{passwordLink && <NavLink className="account-password" to={STAFF_PASSWORD_PATH} state={linkState} title={t.changePassword}><LockKeyhole size={18} aria-hidden="true"/><span>{t.changePassword}</span></NavLink>}<button className="account-signout" disabled={busy} aria-disabled={saving || undefined} onClick={async () => { if (saving) return; setBusy(true); setError(false); try { await auth.signOut(); } catch { setError(true); } finally { setBusy(false); } }}><LogOut size={18} aria-hidden="true" />{t.signOut}</button>{error && <p role="alert">{t.network}</p>}</div>;
}
