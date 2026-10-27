import { confirmedCourseRate, coursePayDraft, hasCoursePay } from '../coursePayDefaults';
import type { OperationalCourse } from '../operationalCourses';
import type { Row } from '../useOps';

export type CourseProblem = 'teachers' | 'pay';
/** Active courses no teacher can book, or whose pay type has no confirmed rate on `day`. Archived courses never need attention. */
export function courseAttention(courses: OperationalCourse[], links: Row[], rates: Row[], day: string) {
  return courses.filter(course => course.status === 'active').flatMap(course => {
    const problems: CourseProblem[] = [];
    if (course.restrict_teachers && !links.some(link => link.course_id === course.id)) problems.push('teachers');
    // Only a chosen pay type can lack a rate; an unmapped course lets each booking choose its pay.
    if (hasCoursePay(course) && course.default_pay_kind && !confirmedCourseRate(coursePayDraft(course), rates, day)) problems.push('pay');
    return problems.length ? [{ course, problems }] : [];
  });
}
