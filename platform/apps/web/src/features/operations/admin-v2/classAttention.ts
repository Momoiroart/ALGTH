import { courseNameFor } from '../operationalCourses';
import type { OpsData, Row } from '../useOps';

export type ClassProblem = 'review' | 'teacher' | 'pupils' | 'course';
export interface ClassAttention { row: Row; problems: ClassProblem[] }

/** Classes that need the admin, from rows already loaded: waiting review first, then by start date. */
export function classAttention(classes: readonly Row[], data: OpsData): ClassAttention[] {
  const pupils = new Set(data.class_members.map(m => m.class_id));
  // An older backend without the course catalog cannot say "no course" reliably.
  const catalog = data.operational_courses != null;
  return classes
    .filter(row => !row.declined_at && (row.needs_admin_review === true || row.status === 'active'))
    .map(row => ({ row, problems: ([
      row.needs_admin_review === true && 'review',
      !row.teacher_id && 'teacher',
      !pupils.has(row.id) && 'pupils',
      catalog && !courseNameFor(data, row.id, 'en') && 'course',
    ] as const).filter((p): p is ClassProblem => !!p) }))
    .filter(item => item.problems.length > 0)
    .sort((a, b) => Number(b.problems[0] === 'review') - Number(a.problems[0] === 'review')
      || String(a.row.starts_on ?? '9999').localeCompare(String(b.row.starts_on ?? '9999')));
}
