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
import { confirmedCourseRate, coursePayDraft } from '../coursePayDefaults';
import { allowedTeachers } from './classWizardChoices';

interface CourseSetup {
  day: string;
  rates: Row[];
  links: readonly Row[];
  teachers: readonly Row[];
}
const NO_SETUP: CourseSetup = { day: '', rates: [], links: [], teachers: [] };

export interface LessonCourseChoice {
  /** public.courses.id: the card's value. */
  id: string;
  slug: string;
  title: string;
  lessonCount: number;
  /** The active sold course explicitly linked to this lesson course. */
  sold?: OperationalCourse;
  rate?: Row;
  teacherCount: number;
}

export const lessonCourseId = (value: unknown): string | undefined =>
  typeof value === 'string' && value !== '' ? value
    : typeof value === 'number' && Number.isFinite(value) ? String(value) : undefined;

/** A backend without the link column cannot safely offer the link action. */
export const canLinkCourseLessons = (course: OperationalCourse): boolean =>
  course.status === 'active' && course.lesson_course_id === null;

const titleIn = (title: unknown, locale: 'en' | 'th'): string => {
  const t = (title && typeof title === 'object' ? title : {}) as Record<string, unknown>;
  const own = t[locale], other = t[locale === 'en' ? 'th' : 'en'];
  return typeof own === 'string' && own.trim() ? own.trim() : typeof other === 'string' ? other.trim() : '';
};

/** Published lesson courses with lessons and their explicitly linked, active catalog entries. */
export function lessonCourseChoices(courses: readonly Row[], lessons: readonly Row[], sold: readonly OperationalCourse[] | null,
  locale: 'en' | 'th', setup: CourseSetup = NO_SETUP): LessonCourseChoice[] {
  const count = new Map<string, number>();
  for (const lesson of lessons) {
    const id = lessonCourseId(lesson.course_id);
    if (id !== undefined) count.set(id, (count.get(id) ?? 0) + 1);
  }
  const matches = new Map<string, { sold: OperationalCourse; rate: Row | undefined; teacherCount: number }>();
  for (const entry of sold ?? []) {
    const id = lessonCourseId(entry.lesson_course_id);
    if (entry.status !== 'active' || id === undefined) continue;
    const rate = confirmedCourseRate(coursePayDraft(entry), setup.rates, setup.day);
    const allowed = allowedTeachers(entry, setup.links);
    const teacherCount = setup.teachers.filter(t => t.available === true && (!allowed || allowed.includes(String(t.id)))).length;
    const previous = matches.get(id);
    // Prefer a confirmed rate and at least one eligible teacher, then break ties by name and ID.
    if (!previous || (Number(!!previous.rate) - Number(!!rate)
      || Number(previous.teacherCount > 0) - Number(teacherCount > 0)
      || entry.name.localeCompare(previous.sold.name, 'en') || entry.id.localeCompare(previous.sold.id, 'en')) < 0) {
      matches.set(id, { sold: entry, rate, teacherCount });
    }
  }
  return courses.flatMap((course, index) => {
    const id = lessonCourseId(course.id);
    if (course.published !== true || id === undefined) return [];
    const lessonCount = count.get(id), title = titleIn(course.title, locale);
    if (!lessonCount || !title) return [];
    const match = matches.get(id);
    return [{ index, choice: { id, slug: String(course.slug ?? ''), title, lessonCount, sold: match?.sold, rate: match?.rate, teacherCount: match?.teacherCount ?? 0 } }];
  })
    .sort((a, b) => courseRank(a.choice.slug) - courseRank(b.choice.slug) || a.index - b.index)
    .map(({ choice }) => choice);
}
