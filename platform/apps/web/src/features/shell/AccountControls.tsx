import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth, useAuthCopy } from '../auth/AuthProvider';
import { RoleSwitcher } from './RoleSwitcher';
import '../auth/auth.css';

export function AccountControls() {
  const auth = useAuth(); const t = useAuthCopy(); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  if (!auth.session) return null;
  return <div className="account-controls"><RoleSwitcher/><button className="account-signout" disabled={busy} onClick={async () => { setBusy(true); setError(false); try { await auth.signOut(); } catch { setError(true); } finally { setBusy(false); } }}><LogOut size={18} aria-hidden="true" />{t.signOut}</button>{error && <p role="alert">{t.network}</p>}</div>;
}
