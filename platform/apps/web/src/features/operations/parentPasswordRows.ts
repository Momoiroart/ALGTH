import type { OpsData } from './useOps';
export function parentPasswordRows(data: OpsData, actor: string | undefined, org: string | undefined) {
  if (!actor || !org) return [];
  return data.profiles.filter(person => person.id !== actor && person.org_id === org
    && ['active', 'frozen'].includes(person.status)
    && data.user_roles.some(role => role.user_id === person.id && role.org_id === org && role.role === 'parent')
    && !data.user_roles.some(role => role.user_id === person.id && ['teacher', 'admin', 'student'].includes(role.role)));
}

export type ParentLink = {guardian_id: string; student_id: string; org_id: string; verified_at: string | null};
export function parentPasswordIdentity(data: OpsData, links: readonly ParentLink[], parent: string, org: string): string | null {
  const children = links.filter(link => link.guardian_id === parent && link.org_id === org && link.verified_at)
    .map(link => data.profiles.find(person => person.id === link.student_id && person.org_id === org)).filter(Boolean);
  const labels = children.map(child => {
    const classes = data.class_members.filter(member => member.student_id === child!.id && member.org_id === org)
      .map(member => data.classes.find(cls => cls.id === member.class_id && cls.org_id === org))
      .filter(Boolean).map(cls => String(cls!.code || cls!.name || ''));
    const name = String(child!.display_name || '').trim();
    return name ? `${name}${classes.length ? ` (${[...new Set(classes)].join(', ')})` : ''}` : '';
  }).filter(Boolean);
  return labels.length ? [...new Set(labels)].join('; ') : null;
}
