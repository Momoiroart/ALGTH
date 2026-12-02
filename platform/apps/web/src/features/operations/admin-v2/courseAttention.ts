import { confirmedCourseRate, coursePayDraft, hasCoursePay } from '../coursePayDefaults';
import type { OperationalCourse } from '../operationalCourses';
import type { Row } from '../useOps';
import { canLinkCourseLessons } from './lessonCourseChoices';

/** Catalog setup needs attention even before a class uses this sold course. */
export const pricedUnlinkedCourses = (courses: readonly OperationalCourse[], rates: Row[], day: string): OperationalCourse[] =>
  courses.filter(course => canLinkCourseLessons(course) && confirmedCourseRate(coursePayDraft(course), rates, day));

export type CourseProblem = 'catalog' | 'teachers' | 'payType' | 'pay' | 'lessons' | 'lessonLink';
export interface CourseUsage { classIds: string[]; lessons: number; payDiffers: number }
export interface CourseIssue { key: string; name: string; problems: CourseProblem[]; course?: OperationalCourse; classIds: string[] }

const sameLevels = (a: unknown, b: unknown) => JSON.stringify([...(Array.isArray(a) ? a : [])].sort()) === JSON.stringify([...(Array.isArray(b) ? b : [])].sort());
/** Lessons belong to a class's lesson courses, so a catalog course reaches them only through its classes.
 * `sessions` = scheduled future meetings; one whose pay inputs differ from the default keeps them (never repriced). */
export function courseUsage(courses: OperationalCourse[], classLinks: Row[], classCourses: Row[], lessons: Row[], sessions: Row[]) {
  const usage = new Map<string, CourseUsage>();
  for (const course of courses) {
    const classIds = classLinks.filter(link => link.course_id === course.id).map(link => String(link.class_id));
    const lessonCourses = new Set(classCourses.filter(link => classIds.includes(link.class_id)).map(link => link.course_id));
    const payDiffers = course.default_pay_kind ? sessions.filter(s => classIds.includes(s.class_id)
      && (s.pay_kind !== course.default_pay_kind || !sameLevels(s.course_levels, course.default_course_levels))).length : 0;
    usage.set(course.id, { classIds, lessons: lessons.filter(lesson => lessonCourses.has(lesson.course_id)).length, payDiffers });
  }
  return usage;
}

/** Problems first: lesson courses taught in classes with no catalog course, then active catalog courses that cannot be
 * booked, paid or learned. A course no class uses may stay unpriced; each booking then chooses its pay. Archived courses never need attention.
 * Callers pass only running classes' links (see loadCourseCatalog), so archived or declined classes never raise a problem. */
export function courseAttention(courses: OperationalCourse[], links: Row[], rates: Row[], day: string,
  usage: Map<string, CourseUsage>, classLinks: Row[], classCourses: Row[], lessonCourseName: (id: string) => string): CourseIssue[] {
  const cataloged = new Set(classLinks.map(link => link.class_id)), missing = new Map<string, string[]>();
  for (const link of classCourses) if (!cataloged.has(link.class_id)) missing.set(link.course_id, [...(missing.get(link.course_id) ?? []), link.class_id]);
  const uncataloged = [...missing].map(([id, classIds]): CourseIssue => ({ key: `catalog:${id}`, name: lessonCourseName(id), problems: ['catalog'], classIds }));
  const unlinked = new Set(pricedUnlinkedCourses(courses, rates, day).map(course => course.id));
  return [...uncataloged, ...courses.filter(course => course.status === 'active').flatMap(course => {
    const problems: CourseProblem[] = [], use = usage.get(course.id) ?? { classIds: [], lessons: 0, payDiffers: 0 };
    if (course.restrict_teachers && !links.some(link => link.course_id === course.id)) problems.push('teachers');
    if (hasCoursePay(course) && use.classIds.length) {
      if (!course.default_pay_kind) problems.push('payType');
      else if (!confirmedCourseRate(coursePayDraft(course), rates, day)) problems.push('pay');
    }
    if (unlinked.has(course.id)) problems.push('lessonLink');
    if (use.classIds.length && !use.lessons) problems.push('lessons');
    return problems.length ? [{ key: course.id, name: course.name, problems, course, classIds: use.classIds }] : [];
  })];
}
