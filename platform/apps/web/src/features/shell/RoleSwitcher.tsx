import { NavLink } from 'react-router';
import { rolePaths, useAuth, useAuthCopy } from '../auth/AuthProvider';
export function RoleSwitcher() { const auth = useAuth(); const t = useAuthCopy(); return <nav className="auth-role-switcher" aria-label={t.switchRole}>{auth.roles.map(role => <NavLink key={role} to={rolePaths[role]}>{t.roles[role]}</NavLink>)}</nav>; }
