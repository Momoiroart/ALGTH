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
/** New catalog-bound bookings always inherit the catalog inputs on the server.
 * Classes without a catalog keep their existing manual-pay controls. */
export const inheritedCoursePay = (course: OperationalCourse | undefined) => course && hasCoursePay(course)
  ? { kind: course.default_pay_kind ?? 'regular', levels: course.default_course_levels ?? [], pending: course.default_pay_kind == null } : null;
