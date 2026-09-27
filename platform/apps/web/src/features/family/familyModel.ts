// Pure helpers for the family page, kept apart so the per-child scoping can be unit tested.

export type ClassCourse = { class_id: string; course_id: string };
export type LessonAccess = { class_id: string; lesson_id: string; state: string; open_at: string | null };
export type LessonRow = { id: string; course_id: string };
export type ProgressRow = { lesson_id: string; status: string; completed_at: string | null };

/** Lessons open right now in any of the child's classes. */
export function openLessonIds(classIds: string[], access: LessonAccess[], now = Date.now()) {
  const classes = new Set(classIds);
  return new Set(access.filter(row => classes.has(row.class_id) && row.state === 'open' && (!row.open_at || new Date(row.open_at).getTime() <= now)).map(row => row.lesson_id));
}

/**
 * Courses and open lessons for one child only. A parent can read the courses of every linked child,
 * so the totals must come from this child's own classes, not from everything the parent may see.
 */
export function childCourseTotals(classIds: string[], classCourses: ClassCourse[], access: LessonAccess[], lessons: LessonRow[], progress: ProgressRow[], readableCourseIds: string[], now = Date.now()) {
  const classes = new Set(classIds); const readable = new Set(readableCourseIds);
  // A course the parent may not read (e.g. unpublished) has no title to show, so it is left out.
  const courseIds = [...new Set(classCourses.filter(row => classes.has(row.class_id) && readable.has(row.course_id)).map(row => row.course_id))];
  const open = openLessonIds(classIds, access, now);
  const completed = new Set(progress.filter(row => row.status === 'completed').map(row => row.lesson_id));
  return courseIds.map(courseId => {
    const openLessons = lessons.filter(lesson => lesson.course_id === courseId && open.has(lesson.id));
    return { courseId, open: openLessons.length, completed: openLessons.filter(lesson => completed.has(lesson.id)).length };
  });
}

/** Lessons completed in the last 7 days. */
export function completedThisWeek(progress: ProgressRow[], now = Date.now()) {
  const since = now - 7 * 24 * 60 * 60 * 1000;
  return progress.filter(row => row.status === 'completed' && row.completed_at && new Date(row.completed_at).getTime() >= since).length;
}

export type ChildStatus = 'active' | 'starting' | 'quiet' | 'waiting';

/** One word for a busy parent: is the child learning this week? */
export function childStatus({ openLessons, completedTotal, completedWeek, runsWeek }: { openLessons: number; completedTotal: number; completedWeek: number; runsWeek: number }): ChildStatus {
  if (completedWeek > 0 || runsWeek > 0) return 'active';
  if (openLessons === 0) return 'waiting';
  if (completedTotal === 0) return 'starting';
  return 'quiet';
}

/** The first open lesson of a course the child has not finished yet, in course order. */
export function nextOpenLesson<T extends LessonRow & { sort_order: number }>(courseId: string, lessons: T[], openIds: Set<string>, completedIds: Set<string>) {
  return lessons.filter(lesson => lesson.course_id === courseId && openIds.has(lesson.id) && !completedIds.has(lesson.id)).sort((a, b) => a.sort_order - b.sort_order)[0];
}

/** Back-to-back events of the same kind on the same lesson become one line with a count ("Tried their code ×4"). */
export function groupMoments<T extends { kind: string; lesson_id: string | null }>(events: T[]) {
  const groups: { event: T; count: number }[] = [];
  for (const event of events) {
    const last = groups[groups.length - 1];
    if (last && last.event.kind === event.kind && last.event.lesson_id === event.lesson_id) last.count++;
    else groups.push({ event, count: 1 });
  }
  return groups;
}
