import type { OpsData, Row } from './useOps';
import { auditEntityLabel, auditMeetingTitle } from './auditHistory';
import { reportHref } from './meetingReportsModel';
import { parentPasswordRows } from './parentPasswordRows';
import { auditPageEn, auditPageTh } from './admin-v2/log-audit.i18n';

/** Only current, visible records get links. Audit snapshots are not live identities. */
export function auditRecord(event: Row, data: OpsData, locale: 'en' | 'th', actor?: string, org?: string, workspace = false): { label: string; href?: string } | null {
  const id = typeof event.entity_id === 'string' ? event.entity_id : '';
  const copy = locale === 'en' ? auditPageEn : auditPageTh;
  const unavailable = (name?: string) => ({ label: copy.recordUnavailable(name || `${auditEntityLabel(event.entity, locale)}${id ? ` · ${id}` : ''}`) });
  if (event.entity === 'classes' || event.entity === 'sessions') {
    const classId = event.entity === 'classes' ? id : data.sessions.find(s => s.id === id)?.class_id;
    const cls = classId ? data.classes.find(c => c.id === classId) : undefined;
    return cls ? { label: cls.name, href: `/admin/classes?class=${encodeURIComponent(cls.id)}` } : null;
  }
  if (event.entity === 'teaching_logs') {
    const report = id && data.teaching_logs?.find(row => row.id === id);
    if (!report) return unavailable();
    const session = data.sessions.find(row => row.id === report.session_id);
    const title = session && Number.isFinite(Date.parse(session.starts_at)) ? auditMeetingTitle(session.id, data, locale) : id;
    return { label: `${auditEntityLabel(event.entity, locale)} · ${title}`, href: reportHref(id) };
  }
  if (event.entity !== 'profiles') return null;
  const person = id && data.profiles.find(row => row.id === id);
  if (!person) return unavailable();
  const name = person.display_name || id;
  const query = `account=${encodeURIComponent(id)}`;
  const roles = data.user_roles?.filter(row => row.user_id === id) ?? [];
  if (['active', 'frozen'].includes(person.status) && roles.some(row => row.role === 'teacher')) {
    return { label: name, href: `/admin/classes?${query}#staff-accounts` };
  }
  if (parentPasswordRows(data, actor, org).some(row => row.id === id)) {
    return { label: name, href: workspace ? `/admin/families?${query}` : `/admin/classes?${query}#families` };
  }
  const member = data.class_members?.find(row => row.student_id === id && data.classes.some(cls => cls.id === row.class_id && !cls.declined_at));
  if (member && data.student_profiles?.some(row => row.user_id === id)) {
    return { label: name, href: `/admin/classes?class=${encodeURIComponent(member.class_id)}&${query}#accounts` };
  }
  return unavailable(name);
}
