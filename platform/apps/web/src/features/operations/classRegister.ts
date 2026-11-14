import { dedupeAuditEvents } from './auditHistory';
import type { getSupabaseClient } from '../../lib/backend-client';
import { readAllRows, uuidKeys } from './pagedRead';
import { calendarCourseCatalog, loadOperationalLabels, type OperationalLabels } from './operationalCourses';
import { NO_BRANCH, NO_TEACHER } from './classBrowserModel';
import type { Row } from './useOps';

export type ClassLife = 'active' | 'planned' | 'paused' | 'ended' | 'discontinued' | 'declined';
export type RegisterFilter = { query: string; life: 'all' | ClassLife; branch: string; teacher: string; course: string };
export const EMPTY_REGISTER_FILTER: RegisterFilter = { query: '', life: 'all', branch: '', teacher: '', course: '' };
export interface ClassRegisterData extends OperationalLabels {
  classes: Row[]; profiles: Row[]; rooms: Row[]; courses: Row[]; class_courses: Row[]; class_members: Row[]; pay_rates: Row[];
}
export interface ClassRecord { sessions: Row[]; reports: Row[]; events: Row[] }
type Client = Awaited<ReturnType<typeof getSupabaseClient>>;

/** Lifecycle is a view of existing facts, never a status mutation or a new draft workflow. */
export function classLife(row: Row, today: string): ClassLife {
  if (row.declined_at) return 'declined';
  if (row.status === 'archived') return 'discontinued';
  if (row.status === 'paused') return 'paused';
  if (row.starts_on && row.starts_on > today) return 'planned';
  if (row.ends_on && row.ends_on < today) return 'ended';
  return 'active';
}

export function registerRows(data: ClassRegisterData, filter: RegisterFilter, today: string, locale: 'en' | 'th') {
  const teachers = new Map(data.profiles.map(row => [row.id, row.display_name ?? '']));
  const catalog = calendarCourseCatalog(data);
  const names = new Map(catalog.courses.map(row => [row.id, row.title?.[locale] ?? row.title?.en ?? row.slug ?? '']));
  const classCourses = new Map<string, string[]>();
  for (const link of catalog.links) classCourses.set(link.class_id, [...(classCourses.get(link.class_id) ?? []), link.course_id]);
  const words = filter.query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  return data.classes.filter(row => {
    if (filter.life !== 'all' && classLife(row, today) !== filter.life) return false;
    if (filter.branch === NO_BRANCH ? !!row.branch : filter.branch && row.branch !== filter.branch) return false;
    if (filter.teacher === NO_TEACHER ? !!row.teacher_id : filter.teacher && row.teacher_id !== filter.teacher) return false;
    const courses = classCourses.get(row.id) ?? [];
    if (filter.course && !courses.includes(filter.course)) return false;
    const haystack = [row.code, row.name, row.branch, teachers.get(row.teacher_id), ...courses.map(id => names.get(id))].join(' ').toLocaleLowerCase(locale);
    return words.every(word => haystack.includes(word));
  }).sort((a, b) => String(a.code || a.name).localeCompare(String(b.code || b.name), locale, { numeric: true }) || String(a.id).localeCompare(String(b.id)));
}

/** The directory does not download school-wide sessions, pupil profiles, progress, reports or payouts. It reads the
 * school's pay rates only to show each course's rate (card a3-classes). */
export async function loadClassRegister(client: Client, orgId: string): Promise<ClassRegisterData> {
  const [classes, staff, rooms, courses, class_courses, class_members, pay_rates, labels] = await Promise.all([
    readAllRows<Row>(() => client.from('classes').select('id,org_id,code,name,branch,teacher_id,status,starts_on,ends_on,created_at,declined_at,needs_admin_review,learning_platform,weekly_pattern').eq('org_id', orgId), uuidKeys('id')),
    readAllRows<Row>(() => client.from('user_roles').select('user_id,role,org_id').eq('org_id', orgId).in('role', ['teacher', 'admin']), [...uuidKeys('user_id'), { column: 'role', kind: 'text' }, ...uuidKeys('org_id')]),
    readAllRows<Row>(() => client.from('rooms').select('id,name,branch').eq('org_id', orgId), uuidKeys('id')),
    readAllRows<Row>(() => client.from('courses').select('id,title,slug').eq('org_id', orgId), uuidKeys('id')),
    readAllRows<Row>(() => client.from('class_courses').select('org_id,class_id,course_id').eq('org_id', orgId), uuidKeys('class_id', 'course_id', 'org_id')),
    readAllRows<Row>(() => client.from('class_members').select('org_id,class_id,student_id').eq('org_id', orgId), uuidKeys('class_id', 'student_id', 'org_id')),
    readAllRows<Row>(() => client.from('pay_rates').select('id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_at').eq('org_id', orgId), uuidKeys('id')),
    loadOperationalLabels(client),
  ]);
  const ids = [...new Set([...staff.map(row => row.user_id), ...classes.map(row => row.teacher_id).filter(Boolean)])];
  const profiles = await forIds(ids, batch => readAllRows<Row>(() => client.from('profiles').select('id,display_name').eq('org_id', orgId).in('id', batch), uuidKeys('id')));
  return { classes, profiles, rooms, courses, class_courses, class_members, pay_rates, ...labels };
}

async function forIds(ids: string[], read: (ids: string[]) => Promise<Row[]>) {
  const rows: Row[] = [];
  // Keep request URLs bounded, with at most one batch in flight per stream.
  for (let offset = 0; offset < ids.length; offset += 100) rows.push(...await read(ids.slice(offset, offset + 100)));
  return rows;
}

/** Complete recorded history for this authorized class, independent of calendar month and current round. */
export async function loadClassRecord(client: Client, orgId: string, classId: string): Promise<ClassRecord> {
  const sessions = await readAllRows<Row>(() => client.from('sessions')
    .select('id,class_id,teacher_id,room_id,starts_at,ends_at,status,kind,created_at')
    .eq('org_id', orgId).eq('class_id', classId), uuidKeys('id'));
  // The reason column is closed to signed-in users (Relief T); the function returns it only to the school's admin or
  // the meeting's teacher, so a cancelled meeting simply shows no reason to anyone else.
  const reasons = await forIds(sessions.filter(row => row.status === 'cancelled').map(row => row.id), async ids => {
    const result = await client.rpc('session_cancel_reasons', { p_ids: ids });
    if (result.error) throw new Error('load');
    return (result.data ?? []) as Row[];
  });
  for (const row of reasons) { const session = sessions.find(item => item.id === row.id); if (session) session.cancel_reason = row.cancel_reason; }
  const reports = await forIds(sessions.map(row => row.id), ids => readAllRows<Row>(() => client.from('teaching_logs')
    .select('id,session_id,author_id,status,lessons,present,total,guests,note,review_reason,created_at,submitted_at,reviewed_at')
    .eq('org_id', orgId).in('session_id', ids), uuidKeys('id')));
  const audit = (entity: string, ids: string[]) => forIds(ids, batch => readAllRows<Row>(() => client.from('audit_log')
    .select('id,created_at,actor_id,action,entity,entity_id,detail,before:detail->before,after:detail->after').eq('org_id', orgId).eq('entity', entity).in('entity_id', batch), [{ column: 'id', kind: 'number' }]));
  const events = (await Promise.all([audit('classes', [classId]), audit('sessions', sessions.map(row => row.id)), audit('teaching_logs', reports.map(row => row.id))])).flat();
  return {
    sessions: sessions.sort((a, b) => String(b.starts_at).localeCompare(String(a.starts_at)) || String(a.id).localeCompare(String(b.id))),
    reports,
    events: dedupeAuditEvents(events).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || b.id - a.id),
  };
}
