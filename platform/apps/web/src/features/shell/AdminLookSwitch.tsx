import { useId, useState } from 'react';
import { useLocation } from 'react-router';
import { History, LayoutDashboard } from 'lucide-react';
import { staffPasswordStep, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { useSharedAdminWorkspace } from '../operations/admin-v2/useAdminWorkspace';
import './admin-look.css';

export const onAdminPage = (pathname: string) => pathname === '/admin' || pathname.startsWith('/admin/');

/** Y3: the one Old look / New look switch, in the top bar beside Sign out, on admin pages only. The full label is the
 * button's name (it starts with the visible short text); below 1440 px only the short text shows, below 1024 px the icon. */
export function AdminLookSwitch({ saving }: { saving: boolean }) {
  const auth = useAuth(), t = useAuthCopy().adminLook, workspace = useSharedAdminWorkspace(), { pathname } = useLocation();
  const [said, setSaid] = useState(''), noteId = useId();
  if (!onAdminPage(pathname) || !auth.roles.includes('admin')) return null;
  const label = workspace.enabled ? t.toOld : t.toNew, Icon = workspace.enabled ? History : LayoutDashboard;
  return <>
    <button type="button" className="admin-look-switch" aria-label={label.short + label.rest} title={label.short + label.rest}
      aria-describedby={noteId} aria-disabled={saving || undefined}
      onClick={() => { if (saving) return; setSaid(workspace.enabled ? t.nowOld : t.nowNew); workspace.toggle(); }}>
      <Icon size={18} aria-hidden="true"/><span><span>{label.short}</span><span className="admin-look-rest">{label.rest}</span></span>
    </button>
    <span id={noteId} hidden>{t.note}</span>
    <span className="admin-look-hidden" role="status">{said}</span>
  </>;
}

// When the browser store is blocked, "Got it" still holds until the page is reloaded.
const seenHere = new Set<string>();
const hintKey = (userId: string) => `algorithmics:admin-switch-hint:${userId}`;

/** One time per admin and browser: tells that the switch moved to the top bar. */
export function AdminLookHint() {
  const auth = useAuth(), t = useAuthCopy().adminLook, workspace = useSharedAdminWorkspace(), { pathname } = useLocation();
  const [, setSeen] = useState(0), userId = auth.session?.user.id;
  if (!userId || !workspace.enabled || !onAdminPage(pathname) || staffPasswordStep(auth) || seenHere.has(userId)) return null;
  try { if (window.localStorage.getItem(hintKey(userId)) === 'seen') return null; } catch { /* Storage blocked: show it. */ }
  const done = () => {
    seenHere.add(userId);
    try { window.localStorage.setItem(hintKey(userId), 'seen'); } catch { /* Kept in memory instead. */ }
    setSeen(n => n + 1);
    document.querySelector<HTMLElement>('.admin-look-switch')?.focus();
  };
  return <div className="admin-look-hint" role="note"><p>{t.hint}</p><button type="button" onClick={done}>{t.gotIt}</button></div>;
}
