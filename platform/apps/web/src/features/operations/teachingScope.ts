import { bangkokDay } from './calendarModel';
import { hasClassTeacherAccess } from './classTeacherAccess';
import type { Area } from './areaPairs';
import type { OpsData, Row } from './useOps';

/**
 * Owner 14b (plan G-14b-1): in Teaching, a person who is also an admin sees what a teacher-only account sees.
 * The database lets admins read the whole school, so this helper mirrors a teacher's row rules on the client:
 *  - classes: the classes they teach now (handover dates included), their dec‍lined urgent classes, and classes
 *    where they taught a meeting (the history get_teaching_context adds for teachers);
 *  - meetings: their own, plus meetings in classes they teach now;
 *  - reports and pay: their own; attendance: of those reports;
 *  - roster, lesson access and progress: their classes only; profiles: themselves, their pupils and the teachers
 *    of the meetings and classes left;
 *  - office-only data (audit history, pupil refs, school switches, pay periods) is dropped.
 * Rooms, pay rates and the course catalogue are shared teaching data and stay. Tables the caller did not load stay
 * absent. Presentation only: Office-only reads are also skipped at load time (see loadOpsData).
 */
export function teachingScope<T extends Partial<OpsData>>(data: T, me: string | undefined, day = bangkokDay(Date.now())): T {
  const rows = (table: keyof OpsData) => (data[table] as Row[] | undefined) ?? [];
  const has = (table: keyof OpsData) => Array.isArray(data[table]);
  const own = (value: unknown) => !!me && value === me;

  const teachNow = new Set(rows('classes').filter(c => hasClassTeacherAccess(c, me, day)).map(c => c.id));
  const sessions = rows('sessions').filter(s => own(s.teacher_id) || teachNow.has(s.class_id));
  const taughtIn = new Set(rows('sessions').filter(s => own(s.teacher_id)).map(s => s.class_id));
  const classes = rows('classes').filter(c => teachNow.has(c.id) || taughtIn.has(c.id) || (!!c.dec‍lined_at && own(c.teacher_id)));
  const classIds = new Set(classes.map(c => c.id));
  const members = rows('class_members').filter(m => classIds.has(m.class_id));
  const pupils = new Set(members.map(m => m.student_id));
  const logs = rows('teaching_logs').filter(l => own(l.author_id));
  const logIds = new Set(logs.map(l => l.id));
  const people = new Set<unknown>([me, ...pupils]);
  for (const s of sessions) people.add(s.teacher_id);
  for (const c of classes) for (const id of [c.teacher_id, c.previous_teacher_id, c.class_target_teacher_id]) people.add(id);
  people.delete(null); people.delete(undefined);

  const scoped: Partial<OpsData> = {
    classes, sessions, class_members: members, teaching_logs: logs,
    attendance: rows('attendance').filter(a => logIds.has(a.log_id)),
    payouts: rows('payouts').filter(p => own(p.teacher_id)),
    class_courses: rows('class_courses').filter(c => classIds.has(c.class_id)),
    class_lesson_access: rows('class_lesson_access').filter(a => classIds.has(a.class_id)),
    student_profiles: rows('student_profiles').filter(p => pupils.has(p.user_id)),
    lesson_progress: rows('lesson_progress').filter(p => pupils.has(p.student_id)),
    profiles: rows('profiles').filter(p => people.has(p.id)),
    user_roles: rows('user_roles').filter(r => own(r.user_id)),
    audit_log: [],
  };
  const out: Record<string, unknown> = { ...data };
  for (const [table, value] of Object.entries(scoped)) if (has(table as keyof OpsData)) out[table] = value;
  delete out.person_refs; delete out.ops_settings; delete out.pay_periods;
  return out as T;
}

/** True when a page in this area must be cut down to the person's own teaching rows. */
export const needsTeachingScope = (area: Area, roles: readonly string[]) => area === 'teaching' && roles.includes('admin');

/** The roles a load acts on in this area: Teaching never loads office-only data. */
export const rolesForArea = (area: Area, roles: readonly string[]) => area === 'teaching' ? roles.filter(r => r !== 'admin') : roles;
