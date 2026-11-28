import { Link } from 'react-router';
import { heldWhileSaving, rolePaths, useAuth, useAuthCopy } from '../auth/AuthProvider';
// While a staff password change is on its way, its links are held (C4: the page stays to show the result).
// The folded account list uses the same held links and closes only when a permitted link is chosen.
// Plain links (Part 2 fix pass 11, r13 defect 7): a space switcher names spaces, not pages; the side menu marks the page
// you are on, so the learner's Learn pill no longer looked current on Home.
export function RoleSwitcher({ className = 'auth-role-switcher', onPick }: { className?: string; onPick?: () => void } = {}) {
  const auth = useAuth(); const t = useAuthCopy(); const held = heldWhileSaving(auth.passwordSaving);
  return <nav className={className} aria-label={t.switchRole}>{auth.roles.map(role => <Link key={role} to={rolePaths[role]} onClick={held.onClick ?? onPick} aria-disabled={held['aria-disabled']}>{t.roles[role]}</Link>)}</nav>;
}
