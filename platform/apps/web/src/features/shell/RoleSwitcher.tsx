import { NavLink } from 'react-router';
import { heldWhileSaving, rolePaths, useAuth, useAuthCopy } from '../auth/AuthProvider';
// While a staff password change is on its way, its links are held (C4: the page stays to show the result).
// The folded account list uses the same held links and closes only when a permitted link is chosen.
export function RoleSwitcher({ className = 'auth-role-switcher', onPick }: { className?: string; onPick?: () => void } = {}) {
  const auth = useAuth(); const t = useAuthCopy(); const held = heldWhileSaving(auth.passwordSaving);
  return <nav className={className} aria-label={t.switchRole}>{auth.roles.map(role => <NavLink key={role} to={rolePaths[role]} onClick={held.onClick ?? onPick} aria-disabled={held['aria-disabled']}>{t.roles[role]}</NavLink>)}</nav>;
}
