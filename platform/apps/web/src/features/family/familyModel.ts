// Pure helpers for the family page, kept apart so the per-child scoping can be unit tested.

export type ClassCourse = { class_id: string; course_id: string };
export type LessonAccess = { class_id: string; lesson_id: string; state: string; open_at: string | null };
export type LessonRow = { id: string; course_id: string };
export type ProgressRow = { lesson_id: string; status: string; completed_at: string | null };

/**
 * Courses and open lessons for one child only. A parent can read the courses of every linked child,
 * so the totals must come from this child's own classes, not from everything the parent may see.
 */
export function childCourseTotals(classIds: string[], classCourses: ClassCourse[], access: LessonAccess[], lessons: LessonRow[], progress: ProgressRow[], readableCourseIds: string[], now = Date.now()) {
  const classes = new Set(classIds); const readable = new Set(readableCourseIds);
  // A course the parent may not read (e.g. unpublished) has no title to show, so it is left out.
  const courseIds = [...new Set(classCourses.filter(row => classes.has(row.class_id) && readable.has(row.course_id)).map(row => row.course_id))];
  const open = new Set(access.filter(row => classes.has(row.class_id) && row.state === 'open' && (!row.open_at || new Date(row.open_at).getTime() <= now)).map(row => row.lesson_id));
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
