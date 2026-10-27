import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { History, LayoutDashboard } from 'lucide-react';
import { staffPasswordStep, useAuth, useAuthCopy } from '../auth/AuthProvider';
import { hintKey } from '../operations/admin-v2/preference';
import { useSharedAdminWorkspace } from '../operations/admin-v2/useAdminWorkspace';
import './admin-look.css';

export const onAdminPage = (pathname: string) => pathname === '/admin' || pathname.startsWith('/admin/');

// The look the last press led to, shared by the top-bar switch and the Calendar's own switch. The words come from the
// copy at render time, so the status follows a language change (Relief's 17:57 P3 #4).
let said: 'old' | 'new' | '' = '';
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** One press of either switch: held while a password change is on its way; says which look now shows. `focusTopBar`
 * moves focus to the top-bar switch, for a switch that disappears with the look it leaves (the Calendar's). */
export function useAdminLookToggle(saving: boolean) {
  const workspace = useSharedAdminWorkspace();
  return (focusTopBar = false) => {
    if (saving) return;
    said = workspace.enabled ? 'old' : 'new';
    listeners.forEach(listener => listener());
    workspace.toggle();
    if (focusTopBar) document.querySelector<HTMLElement>('.admin-look-switch')?.focus();
  };
}

/** Y3: the one Old look / New look switch, in the top bar beside Sign out, on admin pages only. The full label is the
 * button's name (it starts with the visible short text); below 1440 px only the short text shows, below 1024 px the icon. */
export function AdminLookSwitch({ saving }: { saving: boolean }) {
  const auth = useAuth(), t = useAuthCopy().adminLook, workspace = useSharedAdminWorkspace(), { pathname } = useLocation();
  const now = useSyncExternalStore(subscribe, () => said, () => said), noteId = useId(), toggle = useAdminLookToggle(saving);
  // A new sign-in starts with no status (this unmounts with the account controls on sign out).
  useEffect(() => () => { said = ''; }, []);
  if (!onAdminPage(pathname) || !auth.roles.includes('admin')) return null;
  const label = workspace.enabled ? t.toOld : t.toNew, Icon = workspace.enabled ? History : LayoutDashboard;
  return <>
    <button type="button" className="admin-look-switch" aria-label={label.short + label.rest} title={label.short + label.rest}
      aria-describedby={noteId} aria-disabled={saving || undefined} onClick={() => toggle()}>
      <Icon size={18} aria-hidden="true"/><span><span>{label.short}</span><span className="admin-look-rest">{label.rest}</span></span>
    </button>
    <span id={noteId} hidden>{t.note}</span>
    <span className="admin-look-hidden" role="status">{now === 'old' ? t.nowOld : now === 'new' ? t.nowNew : ''}</span>
  </>;
}

// When the browser store is blocked, "Got it" still holds until the page is reloaded.
const seenHere = new Set<string>();

/** One time per admin and browser: tells that the switch moved to the top bar. A named region, so a landmark pass finds it. */
export function AdminLookHint() {
  const auth = useAuth(), t = useAuthCopy().adminLook, workspace = useSharedAdminWorkspace(), { pathname } = useLocation();
  const [, setSeen] = useState(0), userId = auth.session?.user.id, textId = useId();
  if (!userId || !workspace.enabled || !onAdminPage(pathname) || staffPasswordStep(auth) || seenHere.has(userId)) return null;
  try { if (window.localStorage.getItem(hintKey(userId)) === 'seen') return null; } catch { /* Storage blocked: show it. */ }
  const done = () => {
    seenHere.add(userId);
    try { window.localStorage.setItem(hintKey(userId), 'seen'); } catch { /* Kept in memory instead. */ }
    setSeen(n => n + 1);
    document.querySelector<HTMLElement>('.admin-look-switch')?.focus();
  };
  return <section className="admin-look-hint" aria-labelledby={textId}><p id={textId}>{t.hint}</p><button type="button" onClick={done}>{t.gotIt}</button></section>;
}
