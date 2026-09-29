import { useState } from 'react';
import { NavLink } from 'react-router';
import { LockKeyhole, LogOut } from 'lucide-react';
import { STAFF_PASSWORD_PATH, isStaff, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { RoleSwitcher } from './RoleSwitcher';
import '../auth/auth.css';

export function AccountControls() {
  const auth = useAuth(); const t = useAuthCopy(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  if (!auth.session) return null;
  // C4: "Change my password" for teachers and admins, hidden while the card password still has to be replaced (the
  // page is then the only place to go). Below 640 px it is icon-only like Sign out: the text stays the link's name.
  const passwordLink = isStaff(auth.roles) && auth.profile?.status === 'active' && !auth.profile.must_change_password;
  return <div className="account-controls"><RoleSwitcher/>{passwordLink && <NavLink className="account-password" to={STAFF_PASSWORD_PATH} title={t.changePassword}><LockKeyhole size={18} aria-hidden="true"/><span>{t.changePassword}</span></NavLink>}<button className="account-signout" disabled={busy} onClick={async () => { setBusy(true); setError(false); try { await auth.signOut(); } catch { setError(true); } finally { setBusy(false); } }}><LogOut size={18} aria-hidden="true" />{t.signOut}</button>{error && <p role="alert">{t.network}</p>}</div>;
}
