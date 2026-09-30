import { NavLink } from 'react-router';
import { heldWhileSaving, rolePaths, useAuth, useAuthCopy } from '../auth/AuthProvider';
// While a staff password change is on its way, its links are held (C4: the page stays to show the result).
export function RoleSwitcher() { const auth = useAuth(); const t = useAuthCopy(); return <nav className="auth-role-switcher" aria-label={t.switchRole}>{auth.roles.map(role => <NavLink key={role} to={rolePaths[role]} {...heldWhileSaving(auth.passwordSaving)}>{t.roles[role]}</NavLink>)}</nav>; }
