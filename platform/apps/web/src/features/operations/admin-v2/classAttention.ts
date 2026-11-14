import { confirmedCourseRate, coursePayDraft, hasCoursePay } from '../coursePayDefaults';
import { courseNameFor, operationalCourseFor, type OperationalLabels } from '../operationalCourses';
import type { Row } from '../useOps';

export type ClassProblem = 'review' | 'teacher' | 'times' | 'course' | 'pay' | 'pupils';
export interface ClassAttention { row: Row; problems: ClassProblem[] }
/** One row of class_meeting_dates(): scheduled meetings only, null when none. */
export interface MeetingDates { first_at: string | null; last_at: string | null; next_at: string | null }
export type AttentionData = OperationalLabels & { courses: Row[]; class_courses: Row[]; class_members: Row[]; pay_rates?: Row[] };

/** The course's confirmed rate today, or the problem that stops it being paid; null when the course has no pay columns. */
export function classPay(data: AttentionData, classId: string, today: string) {
  const course = operationalCourseFor(data, classId);
  if (!course || !hasCoursePay(course) || !data.pay_rates) return null;
  const rate = course.default_pay_kind ? confirmedCourseRate(coursePayDraft(course), data.pay_rates, today) : undefined;
  return { course, rate };
}

/** Classes that need the admin, from rows already loaded: waiting review first, then by start date. Ended classes
 * never need a fix. `meetings` = class_meeting_dates(); without it nobody can say "no meetings booked". */
export function classAttention(classes: readonly Row[], data: AttentionData, today: string, meetings?: ReadonlyMap<string, MeetingDates>): ClassAttention[] {
  const pupils = new Set(data.class_members.map(m => m.class_id));
  // An older backend without the course catalog cannot say "no course" reliably.
  const catalog = data.operational_courses != null;
  return classes
    .filter(row => !row.declined_at && (row.needs_admin_review === true || (row.status === 'active' && !(row.ends_on && row.ends_on < today))))
    .map(row => {
      const pay = classPay(data, row.id, today);
      return { row, problems: ([
        row.needs_admin_review === true && 'review',
        !row.teacher_id && 'teacher',
        // Chosen-date classes have no weekly pattern, so only a missing next meeting counts.
        meetings && !(Array.isArray(row.weekly_pattern) && row.weekly_pattern.length) && !meetings.get(row.id)?.next_at && 'times',
        catalog && !courseNameFor(data, row.id, 'en') && 'course',
        pay && !pay.rate && 'pay',
        !pupils.has(row.id) && 'pupils',
      ] as const).filter((p): p is ClassProblem => !!p) };
    })
    .filter(item => item.problems.length > 0)
    .sort((a, b) => Number(b.problems[0] === 'review') - Number(a.problems[0] === 'review')
      || String(a.row.starts_on ?? '9999').localeCompare(String(b.row.starts_on ?? '9999')));
}

/** "Ended more than 90 days ago": the Classes list hides these; the Register keeps them in their own group. */
export const longEnded = (row: Row, today: string) => typeof row.ends_on === 'string'
  && row.ends_on < new Date(Date.parse(`${today}T00:00:00Z`) - 90 * 86_400_000).toISOString().slice(0, 10);
