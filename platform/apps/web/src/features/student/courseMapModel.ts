// Pure course-map logic (no React, no network) so it can be unit tested.
import { CONTENT_VERSION as luauVersion, lessonSlugs as luauSlugs } from '@algorithmics/luau/catalog';
import { POSN_CONTENT_VERSION as posnVersion, lessonSlugs as posnSlugs } from '@algorithmics/posn/catalog';

type Text = Record<string, string>;
export type LessonState = 'mastered' | 'completed' | 'current' | 'ready' | 'locked';
export type MapLesson = { id: string; slug: string; title: Text; courseId: string; moduleId: string; sortOrder: number; state: LessonState };
export type MapModule = { id: string; courseId: string; title: Text; sortOrder: number };
export type CourseMap = {
  /** The student's classes that learn here. */
  classes: { id: string; name: string; courseIds: string[] }[];
  /** The student's classes that learn on learn.algonova.id: no courses or lessons here, only the note saying where. */
  elsewhere: { id: string; name: string }[];
  courses: { id: string; slug: string; title: Text }[];
  modules: MapModule[];
  /** Every class together: a lesson is open when any of the student's classes opened it. */
  lessons: MapLesson[];
  /** Each class on its own, with that class's unlocks only. */
  byClass: Map<string, MapLesson[]>;
};
export type MapRow = { id: string; slug: string; title: Text; course_id: string; course_slug: string; module_id: string; sort_order: number; content_version: string; class_id: string; access_state: 'open' | 'locked' };
export type ProgressRow = { lesson_id: string; status: 'started' | 'completed'; answer_revealed: boolean };

export type ClassRow = { id: string; name: string; learning_platform?: string | null };
/** Splits the student's classes by where they learn. A row without learning_platform comes from a backend before
 * migration 20260930010000, where every class learns here. */
export function splitClasses(rows: ClassRow[]) {
  const pick = ({ id, name }: ClassRow) => ({ id, name });
  return {
    here: rows.filter(row => (row.learning_platform ?? 'ours') === 'ours').map(pick),
    elsewhere: rows.filter(row => row.learning_platform === 'algonova').map(pick),
  };
}

/** True when the course map is empty only because every class of the student learns on learn.algonova.id: the page
 * then says where the lessons are instead of promising that a lesson is coming. A class here, even one with no lesson
 * open yet, keeps the usual "a lesson is coming" text. */
export function learnsElsewhere(map: Pick<CourseMap, 'classes' | 'elsewhere' | 'lessons'>) {
  return !map.lessons.length && !map.classes.length && map.elsewhere.length > 0;
}

// Course content ships with the app build. Only lessons whose content this build carries are
// offered; other rows (placeholder records, another course version) are not shown. Keys are courses.slug.
const shipped: Record<string, { version: string; slugs: ReadonlySet<string> }> = {
  luau: { version: luauVersion, slugs: luauSlugs },
  posn: { version: posnVersion, slugs: posnSlugs },
};
export const isPlayable = (row: Pick<MapRow, 'course_slug' | 'slug' | 'content_version'>) => {
  const course = shipped[row.course_slug];
  return !!course && course.version === row.content_version && course.slugs.has(row.slug);
};

/** Only the server's safe map decides what exists: locked lessons arrive as titles, never content. */
export function lessonState(access: 'open' | 'locked', progress?: ProgressRow): LessonState {
  if (progress?.status === 'completed') return progress.answer_revealed ? 'completed' : 'mastered';
  if (access === 'locked') return 'locked';
  return progress ? 'current' : 'ready';
}

/** Turns per-class map rows into lessons, merged across classes or for one class. */
export function buildLessons(rows: MapRow[], progress: ProgressRow[], moduleOrder: Map<string, number>, classId?: string): MapLesson[] {
  const done = new Map(progress.map(row => [row.lesson_id, row]));
  const access = new Map<string, MapRow>();
  for (const row of rows) {
    if (!isPlayable(row) || (classId && row.class_id !== classId)) continue;
    const seen = access.get(row.id);
    if (!seen || (seen.access_state === 'locked' && row.access_state === 'open')) access.set(row.id, row);
  }
  const lessons = [...access.values()].map(row => ({ id: row.id, slug: row.slug, title: row.title, courseId: row.course_id, moduleId: row.module_id, sortOrder: row.sort_order, state: lessonState(row.access_state, done.get(row.id)) }));
  // Units in order, then lessons within each unit.
  return lessons.sort((a, b) => a.courseId.localeCompare(b.courseId) || (moduleOrder.get(a.moduleId) ?? 0) - (moduleOrder.get(b.moduleId) ?? 0) || a.sortOrder - b.sortOrder);
}

/** The lesson "Keep building" opens: carry on a started lesson first, else the next one to start. */
export function nextLesson(lessons: MapLesson[]) {
  return lessons.find(lesson => lesson.state === 'current') ?? lessons.find(lesson => lesson.state === 'ready');
}

/** The next few lessons in course order, starting with the one "Keep building" opens. */
export function upcomingPath(lessons: MapLesson[], size = 5) {
  const next = nextLesson(lessons); if (!next) return [];
  const start = lessons.indexOf(next);
  return lessons.slice(start, start + size).map((lesson, offset) => ({ lesson, position: start + offset + 1 }));
}

/** Finished lessons, most advanced first. */
export function finishedLessons(lessons: MapLesson[], size = 4) {
  return lessons.filter(lesson => lesson.state === 'mastered' || lesson.state === 'completed').reverse().slice(0, size);
}

export function countLessons(lessons: MapLesson[]) {
  return {
    total: lessons.length,
    learning: lessons.filter(lesson => lesson.state === 'current').length,
    completed: lessons.filter(lesson => lesson.state === 'mastered' || lesson.state === 'completed').length,
    locked: lessons.filter(lesson => lesson.state === 'locked').length,
  };
}
