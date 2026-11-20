/**
 * T1 P4·C, wizard step 1: ONE "Course" (Owner 20 Nov: "it let you pick the one from couse list. not the real course that
 * contain lesson"). Each card is a lesson course (public.courses, Claude's read contract 20 Nov 07:19: published, with
 * lessons, title in the page language, never the slug) in the Owner's order (courseRank: HKICO -> fastx POSN -> POSN ->
 * Luau, robotics last). The sold-course record (operational_courses: teachers allowed, pay) is found through its
 * lesson_course_id and never shown as a second "course". Pure: no reads, no React.
 */
import type { OperationalCourse } from '../operationalCourses';
import type { Row } from '../useOps';
import { courseRank } from '../../student/chart/CourseChart';

export interface LessonCourseChoice {
  /** public.courses.id: the card's value. */
  id: string;
  slug: string;
  title: string;
  lessonCount: number;
  /** The active sold course that teaches it; undefined = pay and teachers are not set up yet. */
  sold?: OperationalCourse;
}

const titleIn = (title: unknown, locale: 'en' | 'th'): string => {
  const t = (title && typeof title === 'object' ? title : {}) as Record<string, unknown>;
  const own = t[locale], other = t[locale === 'en' ? 'th' : 'en'];
  return typeof own === 'string' && own.trim() ? own.trim() : typeof other === 'string' ? other.trim() : '';
};

/** Published lesson courses with at least one lesson, each with its active sold course (if any). */
export function lessonCourseChoices(courses: readonly Row[], lessons: readonly Row[], sold: readonly OperationalCourse[] | null,
  locale: 'en' | 'th'): LessonCourseChoice[] {
  const count = new Map<string, number>();
  for (const lesson of lessons) count.set(String(lesson.course_id), (count.get(String(lesson.course_id)) ?? 0) + 1);
  const active = (sold ?? []).filter(course => course.status === 'active' && course.lesson_course_id);
  return courses
    .filter(course => course.published === true && (count.get(String(course.id)) ?? 0) > 0)
    .map((course, index) => ({ index, choice: {
      id: String(course.id), slug: String(course.slug ?? ''), title: titleIn(course.title, locale),
      lessonCount: count.get(String(course.id)) ?? 0,
      // Two sold courses on one lesson course: the older name wins (stable); the catalog page shows both.
      sold: active.filter(s => s.lesson_course_id === course.id).sort((a, b) => a.name.localeCompare(b.name))[0],
    } }))
    .filter(({ choice }) => choice.title)
    .sort((a, b) => courseRank(a.choice.slug) - courseRank(b.choice.slug) || a.index - b.index)
    .map(({ choice }) => choice);
}
