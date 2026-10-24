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

/** True when the child has no course here and every class of theirs learns on learn.algonova.id (ops-first: such a
 * class has no courses or lessons in this app). The page then says where the child learns, not "no course yet". A class
 * here, or classes that could not be read, keep the usual text. */
export function childLearnsElsewhere(classes: { learning_platform?: string | null; status?: string | null }[], courseCount: number) {
  // Only running classes decide it, as on the child's own course map (courseMap.ts reads active and paused classes).
  const running = classes.filter(row => !row.status || row.status === 'active' || row.status === 'paused');
  return courseCount === 0 && running.length > 0 && running.every(row => row.learning_platform === 'algonova');
}

export type ChildStatus = 'active' | 'starting' | 'quiet' | 'waiting' | 'elsewhere';

/** One word for a busy parent: is the child learning this week? */
export function childStatus({ openLessons, completedTotal, completedWeek, runsWeek, learnsElsewhere = false }: { openLessons: number; completedTotal: number; completedWeek: number; runsWeek: number; learnsElsewhere?: boolean }): ChildStatus {
  if (completedWeek > 0 || runsWeek > 0) return 'active';
  if (learnsElsewhere) return 'elsewhere';
  if (openLessons === 0) return 'waiting';
  if (completedTotal === 0) return 'starting';
  return 'quiet';
}

/** The first open lesson of a course the child has not finished yet, in course order. */
export function nextOpenLesson<T extends LessonRow & { sort_order: number; module_sort?: number }>(courseId: string, lessons: T[], openIds: Set<string>, completedIds: Set<string>) {
  return lessons.filter(lesson => lesson.course_id === courseId && openIds.has(lesson.id) && !completedIds.has(lesson.id)).sort((a, b) => (a.module_sort ?? 0) - (b.module_sort ?? 0) || a.sort_order - b.sort_order)[0];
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

// Calendar maths in Bangkok time (UTC+7, no daylight saving), so a class at 06:30 Bangkok is on the right day.
const DAY_MS = 24 * 60 * 60 * 1000;
/** 'YYYY-MM-DD' of an instant in Bangkok. */
export const bangkokDay = (value: string | Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));

/** The last 7 Bangkok days, oldest first, each marked when the child learned that day (any of the given instants). */
export function weekDays(learnedAt: (string | null | undefined)[], now = Date.now()) {
  const learned = new Set(learnedAt.filter((value): value is string => !!value).map(bangkokDay));
  return Array.from({ length: 7 }, (_, index) => { const key = bangkokDay(new Date(now - (6 - index) * DAY_MS)); return { key, learned: learned.has(key), today: index === 6 }; });
}

export type CalendarDay = { key: string; day: number; inMonth: boolean };
/** Weeks (Monday first) covering a month; month is 0-11. Only weeks that touch the month are kept. */
export function monthGrid(year: number, month: number): CalendarDay[][] {
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const start = Date.UTC(year, month, 1 - offset);
  const weeks: CalendarDay[][] = [];
  for (let w = 0; w < 6; w++) {
    const week = Array.from({ length: 7 }, (_, d) => { const date = new Date(start + (w * 7 + d) * DAY_MS); return { key: date.toISOString().slice(0, 10), day: date.getUTCDate(), inMonth: date.getUTCMonth() === month }; });
    if (week.some(day => day.inMonth)) weeks.push(week);
  }
  return weeks;
}
/** The instants to query for a grid: Bangkok midnight of its first day up to midnight after its last day. */
export function gridRange(weeks: CalendarDay[][]) {
  const first = weeks[0][0].key; const last = weeks[weeks.length - 1][6].key;
  const after = new Date(Date.parse(`${last}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  return { from: new Date(`${first}T00:00:00+07:00`).toISOString(), to: new Date(`${after}T00:00:00+07:00`).toISOString() };
}

/** Owner 28 Sep: a teacher or admin account can never also be a parent (the database enforces it). */
export const isStaffAccount = (roles: readonly string[]) => roles.some(role => role === 'teacher' || role === 'admin');

/** Why accept-parent-invite failed, from its JSON error body: 'staff' when the account is a staff account. */
export const inviteFailure = (body: unknown): 'staff' | 'other' =>
  typeof body === 'object' && body !== null && (body as { error?: unknown }).error === 'staff_account' ? 'staff' : 'other';
