import { COURSE_RATES } from './domain';
import type { OperationalCourse } from './operationalCourses';
import type { Row } from './useOps';

export const COURSE_PAY_KEYS = Object.keys(COURSE_RATES);
export type CoursePayKind = 'regular' | 'IL' | 'CUD';
export const hasCoursePay = (course: OperationalCourse) => Object.hasOwn(course, 'default_pay_kind');
export interface CoursePayDraft { courseId: string; revision: number; kind: CoursePayKind | ''; levels: string[] }
export function coursePayDraft(course: OperationalCourse): CoursePayDraft {
  return { courseId: course.id, revision: course.revision, kind: (course.default_pay_kind as CoursePayKind | null) ?? '',
    levels: Array.isArray(course.default_course_levels) ? [...course.default_course_levels] : [] };
}
export const coursePayArgs = (draft: CoursePayDraft) => ({ p_course: draft.courseId, p_revision: draft.revision,
  p_pay_kind: draft.kind || null, p_course_levels: draft.kind === 'regular' ? [...draft.levels].sort() : [] });
export const validCoursePayDraft = (draft: CoursePayDraft) => ['', 'regular', 'IL', 'CUD'].includes(draft.kind)
  && (draft.kind !== 'regular' || (draft.levels.length > 0 && draft.levels.length <= 4
  && new Set(draft.levels).size === draft.levels.length && draft.levels.every(key => COURSE_PAY_KEYS.includes(key))));

export const validRateDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day)
  && Number.isFinite(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day;

/** Display the existing SQL rule: latest confirmed date for each matching key,
 * then the highest base amount. No frontend constants become prices. */
export function confirmedCourseRate(draft: CoursePayDraft, rates: Row[], day: string): Row | undefined {
  if (!draft.kind || !validCoursePayDraft(draft) || !validRateDay(day)) return undefined;
  const latest = new Map<string, Row>();
  for (const rate of rates) {
    if (!rate.confirmed_at || rate.pay_kind !== draft.kind || typeof rate.valid_from !== 'string' || !validRateDay(rate.valid_from) || rate.valid_from > day
      || (draft.kind === 'regular' ? !draft.levels.includes(rate.course_level) : rate.course_level !== '')
      || !Number.isFinite(Number(rate.amount)) || Number(rate.amount) <= 0 || ![60, 90].includes(rate.per_minutes)) continue;
    const previous = latest.get(rate.course_level);
    if (!previous || previous.valid_from < rate.valid_from) latest.set(rate.course_level, rate);
  }
  return [...latest.values()].sort((a,b) => Number(b.amount) - Number(a.amount) || String(a.id).localeCompare(String(b.id)))[0];
}
/** An unmapped catalog is not a pay instruction. Teacher extras keep their template. */
export const inheritedCoursePay = (course: OperationalCourse | undefined) => course?.default_pay_kind
  ? { kind: course.default_pay_kind as CoursePayKind, levels: Array.isArray(course.default_course_levels) ? course.default_course_levels.map(String) : [], pending: false } : null;

export interface BookingPayChoice { kind: CoursePayKind; levels: string[]; useCourse: boolean }
/** Special or cancelled meetings must not become the next term's weekly pay. */
export function latestPayTemplate(sessions: Row[], classId: string) {
  return sessions.filter(s => s.class_id === classId && s.kind === 'weekly' && s.status === 'scheduled' && !s.unscheduled)
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at) || String(b.id).localeCompare(String(a.id)))[0];
}
export function bookingPayChoice(course: OperationalCourse | undefined, template?: Row): BookingPayChoice {
  const inherited = inheritedCoursePay(course);
  if (inherited) return { kind: inherited.kind, levels: [...inherited.levels], useCourse: true };
  const kind = ['regular', 'IL', 'CUD'].includes(template?.pay_kind) ? template!.pay_kind as CoursePayKind : 'regular';
  return { kind, levels: kind === 'regular' && Array.isArray(template?.course_levels) ? [...template!.course_levels] : [], useCourse: false };
}
/** NULL means use the current catalog default. A supplied kind is an explicit
 * admin choice and survives the INSERT trigger, even for catalog-bound classes. */
export const bookingPayArgs = (choice: BookingPayChoice) => ({ p_pay_kind: choice.useCourse ? null : choice.kind,
  p_course_levels: choice.kind === 'regular' ? [...choice.levels] : [] });
