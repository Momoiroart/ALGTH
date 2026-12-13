// Pure course-map logic (no React, no network) so it can be unit tested.
import { CONTENT_VERSION as luauVersion, lessonSlugs as luauSlugs } from '@algorithmics/luau/catalog';
import { POSN_CONTENT_VERSION as posnVersion, lessonSlugs as posnSlugs, HKICO_PAPERS_COURSE, HKICO_PAPERS_VERSION, hkicoPaperSlugs, paperFor, SUPPLIED_SCRATCH_COURSE, SUPPLIED_SCRATCH_VERSION, suppliedScratchSlugs } from '@algorithmics/posn/catalog';
import { MARS_M1_VERSION, marsLessons } from '@algorithmics/posn/mars';

type Text = Record<string, string>;
export type LessonState = 'mastered' | 'completed' | 'current' | 'ready' | 'locked';
export type MapLesson = { id: string; slug: string; title: Text; courseId: string; moduleId: string; sortOrder: number; state: LessonState;
  /** The lesson's content version from its map row (HARBOR-10328: banner scenes match course + lesson + version). */
  contentVersion?: string };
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
export type ProgressRow = { lesson_id: string; status: 'started' | 'completed'; answer_revealed: boolean; clean_retry_at?: string | null };
/**
 * A completed lesson is mastered when it was passed without "Show one answer" first, or when a later retry was passed
 * cleanly (clean_retry_at, migration 20261005140000: the Owner's 5 Oct 14:24 decision, full practice points back). The
 * one rule for the map, the scorecard, the trap deck and LessonPage.
 */
export const isMastered = (progress: Pick<ProgressRow, 'answer_revealed' | 'clean_retry_at'>) => !progress.answer_revealed || progress.clean_retry_at != null;

export type ClassRow = { id: string; name: string; learning_platform?: string | null; branch?: string | null };
/** Splits the student's classes by where they learn. A row without learning_platform comes from a backend before
 * migration 20260930010000, where every class learns here. The class's own branch is kept when it was read (My schedule
 * colours a meeting with no room by it). */
export function splitClasses(rows: ClassRow[]) {
  const pick = ({ id, name, branch }: ClassRow) => ({ id, name, ...(branch === undefined ? {} : { branch }) });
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

// Coding Knight (Owner 24 Nov): Lessons 1-12 across Modules 1, 2 & 3.
const codingKnightVersions: ReadonlyMap<string, string> = new Map([
  ['ck-l1', 'ck-l1-2026-11-v2'],
  ['ck-l2', 'ck-l2-2026-11-v1'],
  ['ck-l3', 'ck-l3-2026-11-v1'],
  ['ck-l4', 'coding-knight-plan-v1'],
  ['ck-l5', 'coding-knight-guardians-v1'],
  ['ck-l6', 'ck-l6-2026-11-v1'],
  ['ck-l7', 'ck-l7-2026-11-v1'],
  ['ck-l8', 'ck-l8-2026-11-v1'],
  ['ck-l9', 'ck-ws-2026-11-v1'],
  ['ck-l10', 'ck-ws-2026-11-v1'],
  ['ck-l11', 'ck-ws-2026-11-v1'],
  ['ck-l12', 'ck-ws-2026-11-v1'],
  // CK8 appended World 1 (Owner 2 Dec 2026): twelve new stage lessons, no old id reused.
  ...Array.from({ length: 12 }, (_, i) => [`ck8-w1-s${String(i + 1).padStart(2, '0')}`, 'ck8-world1-v1'] as const),
]);

// Course content ships with the app build. Only lessons whose content this build carries are
// offered; other rows (placeholder records, another course version) are not shown. Keys are courses.slug.
const shipped: Record<string, { version: string; slugs: ReadonlySet<string> }> = {
  luau: { version: luauVersion, slugs: luauSlugs },
  posn: { version: posnVersion, slugs: posnSlugs },
  // POSN Python (the Owner 16 Oct: its own course): its lessons carry POSN's content version and ship in the POSN package.
  'posn-python': { version: posnVersion, slugs: posnSlugs },
  // HKICO Python (the Owner 19 Oct: its own course) ships in the POSN package the same way.
  'hkico-python': { version: posnVersion, slugs: posnSlugs },
  'hkico-blockly': { version: posnVersion, slugs: posnSlugs },
  'hkico-scratch': { version: posnVersion, slugs: posnSlugs },
  [SUPPLIED_SCRATCH_COURSE]: { version: SUPPLIED_SCRATCH_VERSION, slugs: suppliedScratchSlugs },
  // The nine HKICO paper sets (Director 11:33 / 13:56): their own course and version, delivered by the restricted path.
  [HKICO_PAPERS_COURSE]: { version: HKICO_PAPERS_VERSION, slugs: hkicoPaperSlugs },
  // Mars Academy M1 (Owner #11811 "ก": the game lessons replace the e8bffe4a pack; v2): open to the org without a class.
  mars: { version: MARS_M1_VERSION, slugs: new Set(Object.keys(marsLessons)) },
};
export const isPlayable = (row: Pick<MapRow, 'course_slug' | 'slug' | 'content_version'>) => {
  if (row.course_slug === 'coding-knight') {
    return codingKnightVersions.get(row.slug) === row.content_version;
  }
  const course = shipped[row.course_slug];
  return !!course && course.version === row.content_version && course.slugs.has(row.slug);
};

/** Only the server's safe map decides what exists: locked lessons arrive as titles, never content. */
export function lessonState(access: 'open' | 'locked', progress?: ProgressRow): LessonState {
  if (progress?.status === 'completed') return isMastered(progress) ? 'mastered' : 'completed';
  if (access === 'locked') return 'locked';
  return progress ? 'current' : 'ready';
}

/** Owner 2 Dec 2026: the old Coding Knight Module 3 theatre leaves the active catalogue. Its lessons keep their ids,
 *  saved answers (ck-ws-2026-11-v1), completion and XP, and still load by a direct lesson link; only the catalogue hides
 *  them, so no learner data is remapped or deleted. */
export const CATALOGUE_HIDDEN_KNIGHT_SLUGS: ReadonlySet<string> = new Set(['ck-l9', 'ck-l10', 'ck-l11', 'ck-l12']);
/** A direct link to one of those old lessons opens an archived notice, never the old player. */
export const isArchivedKnightLesson = (slug: string) => CATALOGUE_HIDDEN_KNIGHT_SLUGS.has(slug);

/** Turns per-class map rows into lessons, merged across classes or for one class. */
export function buildLessons(rows: MapRow[], progress: ProgressRow[], moduleOrder: Map<string, number>, classId?: string): MapLesson[] {
  const done = new Map(progress.map(row => [row.lesson_id, row]));
  const access = new Map<string, MapRow>();
  for (const row of rows) {
    if (row.course_slug === 'coding-knight' && CATALOGUE_HIDDEN_KNIGHT_SLUGS.has(row.slug)) continue;
    if (!isPlayable(row) || (classId && row.class_id !== classId)) continue;
    const seen = access.get(row.id);
    if (!seen || (seen.access_state === 'locked' && row.access_state === 'open')) access.set(row.id, row);
  }
  const lessons = [...access.values()].map(row => ({ id: row.id, slug: row.slug, title: row.title, courseId: row.course_id, moduleId: row.module_id, sortOrder: row.sort_order, contentVersion: row.content_version, state: lessonState(row.access_state, done.get(row.id)) }));
  // Units in order, then lessons within each unit.
  return lessons.sort((a, b) => a.courseId.localeCompare(b.courseId) || (moduleOrder.get(a.moduleId) ?? 0) - (moduleOrder.get(b.moduleId) ?? 0) || a.sortOrder - b.sortOrder);
}

/** The lesson "Keep building" opens: carry on a started lesson first, else the next one to start. */
export function nextLesson(lessons: MapLesson[]) {
  return lessons.find(lesson => lesson.state === 'current') ?? lessons.find(lesson => lesson.state === 'ready');
}

/**
 * What the finish banner offers (the Owner's finding on the preview, 2 Oct; Relief's 10:46 request). 'pending' is the
 * page's own answer while the course map loads; finishNext never gives it.
 */
export type FinishNext = { kind: 'next'; lesson: MapLesson } | { kind: 'waiting' } | { kind: 'courseDone' } | { kind: 'unknown' } | { kind: 'pending' };
/**
 * After a lesson is finished: in that lesson's course, the first open, unfinished lesson after it in course order (unit
 * order, then lesson order); if none follows, the first such lesson before it (one that was skipped). With none open:
 * 'waiting' while a lesson of the course is still locked on the map, and 'courseDone' only when every lesson of the
 * course on the map is finished. Both speak of this course only: another course may still have open lessons (Relief
 * 11:47). Locked lessons are never offered, and the map only holds lessons this build can play. 'unknown' when the map
 * does not hold the finished lesson: the banner then offers no next step of its own, rather than a wrong one.
 */
export function finishNext(lessons: MapLesson[] | undefined, finishedId: string): FinishNext {
  const at = lessons ? lessons.findIndex(lesson => lesson.id === finishedId) : -1;
  if (!lessons || at < 0) return { kind: 'unknown' };
  const courseId = lessons[at]!.courseId;
  const open = (lesson: MapLesson) => lesson.courseId === courseId && lesson.id !== finishedId && (lesson.state === 'current' || lesson.state === 'ready');
  const lesson = lessons.slice(at + 1).find(open) ?? lessons.slice(0, at).find(open);
  if (lesson) return { kind: 'next', lesson };
  return lessons.some(other => other.courseId === courseId && other.state === 'locked') ? { kind: 'waiting' } : { kind: 'courseDone' };
}

/**
 * The lesson top bar's Next lesson (P1, mock/t1-lesson.png): locked until the lesson is finished, whatever the map knows
 * (before the finish the next lesson is locked on the map, or the map is not asked for at all). After the finish it opens
 * on a next lesson, stays locked while the map loads or the next lesson waits, and goes when the course is done or the
 * map does not hold this lesson (Relief 14 Nov 07:51 P1 #1).
 */
export function topBarNext(finished: boolean, next: FinishNext): 'open' | 'locked' | null {
  if (!finished) return 'locked';
  if (next.kind === 'next') return 'open';
  return next.kind === 'courseDone' || next.kind === 'unknown' ? null : 'locked';
}

/**
 * The course map the next step may use. After a finish on this visit (finishedAt: when complete_lesson answered), only a
 * map loaded since then, never the map from before the finish (>=: a coarse browser clock can stamp both in the same
 * tick). Once there, it stays in use through later refetches and after a failed one, so the next step does not blink
 * out (Relief 11:47). With no finish on this visit (finishedAt 0), whatever map has loaded.
 */
export function freshMap<T>(query: { data?: T; dataUpdatedAt: number }, finishedAt = 0) {
  return query.dataUpdatedAt >= finishedAt ? query.data : undefined;
}

/**
 * The lesson page's next step from the course-map query (and the finished lesson's row, `topic`): from a map loaded since the finish (freshMap), in the picked
 * class (finishScope). 'pending' while there is no such map yet, also while a refetch runs after an earlier failure;
 * 'unknown' only once a load has failed and none is running (Relief 15:03 P3 #4). classId: the class its links keep.
 */
export function finishStep(query: { data?: Pick<CourseMap, 'lessons' | 'byClass'>; dataUpdatedAt: number; isError: boolean; isFetching: boolean }, finishedAt: number, picked: string, finishedId: string): { next: FinishNext; classId: string; topic?: MapLesson } {
  const fresh = freshMap(query, finishedAt);
  if (!fresh) return { next: query.isError && !query.isFetching ? { kind: 'unknown' } : { kind: 'pending' }, classId: '' };
  const scope = finishScope(fresh, picked, finishedId);
  // topic: the finished lesson's row, for the link to every lesson of its topic (CP-B).
  return { next: finishNext(scope.lessons, finishedId), classId: scope.classId, topic: scope.lessons.find(lesson => lesson.id === finishedId) };
}

/** Back from a lesson (Owner 20 Oct e2, 21:46): its own topic's lesson list when the map knows the lesson, else the topic
 * its link carried (a reload, before the map loads), else the map start. The courses page drops ids it does not know. */
export function backLink(map: Pick<CourseMap, 'lessons' | 'byClass'> | undefined, picked: string, lessonId: string, from: { course?: string | null; unit?: string | null } = {}) {
  const scope = map && finishScope(map, picked, lessonId);
  const row = scope?.lessons.find(lesson => lesson.id === lessonId);
  return row ? mapLink(scope!.classId, row.moduleId, row.courseId) : from.unit ? mapLink(picked, from.unit, from.course ?? '') : mapLink(picked);
}

/** The query key of the student's course map: useCourseMap reads it and a finished lesson refreshes it. */
export const courseMapKey = (userId: string | undefined) => ['student-lessons', userId] as const;

/** Student v2 P1: the finished lesson's module once every lesson of it in these lessons is done (none locked or still
 * open), with its lesson count and stars (mastered); null otherwise. */
export function moduleFinish(lessons: MapLesson[], finishedId: string) {
  const done = lessons.find(lesson => lesson.id === finishedId);
  if (!done) return null;
  const own = lessons.filter(lesson => lesson.courseId === done.courseId && lesson.moduleId === done.moduleId);
  return own.every(lesson => lesson.state === 'mastered' || lesson.state === 'completed')
    ? { moduleId: done.moduleId, total: own.length, stars: own.filter(lesson => lesson.state === 'mastered').length } : null;
}

/** The course map's search after a class is picked: ?class= set, or gone for every class; the unit and the rest stay. */
export function withClass(params: URLSearchParams, classId: string) {
  const next = new URLSearchParams(params);
  if (classId) next.set('class', classId); else next.delete('class');
  return next;
}

/**
 * The lessons the finish banner looks in: the class picked on the course map (?class=), when it is one of the student's
 * classes here and holds the finished lesson; otherwise every class together, as the map shows by default. classId is
 * the class the banner's links keep ('' for every class).
 */
export function finishScope(map: Pick<CourseMap, 'lessons' | 'byClass'>, classId: string, finishedId: string) {
  const own = classId ? map.byClass.get(classId) : undefined;
  return own?.some(lesson => lesson.id === finishedId) ? { lessons: own, classId } : { lessons: map.lessons, classId: '' };
}

/**
 * The class a full test (restricted lesson) asks for (Relief 18 Nov 22:55, OWNER APPROVAL 23:01): the class in the link
 * (?class=) when there is one; else the one class on the student's course map that holds this lesson, because a student
 * with one class gets links with no ?class=. Two or more classes holding it, none, or a failed map: '' (the closed card),
 * never a guess. undefined while the map is still loading. The server (authorize_restricted_lesson) stays the real check.
 */
export function restrictedClass(picked: string, lessonId: string, map: Pick<CourseMap, 'byClass'> | undefined, failed = false): string | undefined {
  if (picked) return picked;
  // HKICO papers (Director 13:56; QA 14:19): with no class in the link they use the class-free path, never a guessed
  // (possibly locked) class row. A link that names a class keeps the class check.
  if (paperFor(lessonId)?.contentVersion === HKICO_PAPERS_VERSION) return '';
  if (!map) return failed ? '' : undefined;
  const holders = [...map.byClass].filter(([, lessons]) => lessons.some(lesson => lesson.id === lessonId)).map(([classId]) => classId);
  return holders.length === 1 ? holders[0]! : '';
}

/** Links that keep the class picked on the course map, so a lesson's next step stays in that class. */
/** A lesson's address; `from` (its course and topic) rides along so Back and a reload still know the lesson list (Owner 20 Oct e2). */
export function lessonLink(lessonId: string, classId = '', from?: Pick<MapLesson, 'courseId' | 'moduleId'>) {
  const query = new URLSearchParams();
  if (classId) query.set('class', classId);
  if (from) { query.set('course', from.courseId); query.set('unit', from.moduleId); }
  const text = query.toString();
  return `/learn/lesson/${lessonId}${text ? `?${text}` : ''}`;
}
export function mapLink(classId = '', unit = '', course = '') {
  const query = new URLSearchParams();
  if (course) query.set('course', course);
  if (unit) query.set('unit', unit);
  if (classId) query.set('class', classId);
  const text = query.toString();
  return text ? `/learn/courses?${text}` : '/learn/courses';
}

/** Retain the selected class even when it does not offer the current course. */
export function withQuestClass(map: CourseMap, params: URLSearchParams, classId: string) {
  const next = withClass(params, classId);
  const { course, activeModule } = courseSelection(map, next);
  if (!activeModule) next.delete('unit');
  if (!course) next.delete('course');
  return next;
}

/** Course → module → lessons, using only the chosen class's visible map rows. Legacy unit links infer their course;
 * an explicit course always wins, so a conflicting/invalid unit cannot expose another course's lessons. */
const PREFERRED_QUEST_COURSES = ['coding-knight', 'mars', 'hkico-papers'] as const;

/** Default course when /learn/courses opens without ?course= (and not ?view=3d): matches Harbor's primary card. */
export function defaultQuestCourse(courses: CourseMap['courses'], lessons: MapLesson[]) {
  const lobby = PREFERRED_QUEST_COURSES.flatMap(slug => courses.filter(course => course.slug === slug));
  const pool = lobby.length ? lobby : courses;
  const nextId = nextLesson(lessons)?.courseId;
  return pool.find(course => course.id === nextId) ?? pool[0];
}

/** Resolves the course to open when /learn/courses has no explicit ?course= (and is not ?view=3d). */
export function questEntryCourse(map: CourseMap, params: URLSearchParams) {
  if (params.has('course') || params.get('view') === '3d') return undefined;
  const picked = courseSelection(map, params);
  if (picked.course) return picked.course;
  const scoped = (picked.classId ? map.byClass.get(picked.classId) ?? [] : map.lessons)
    .filter(lesson => picked.courses.some(course => course.id === lesson.courseId));
  return defaultQuestCourse(picked.courses, scoped);
}

export function courseSelection(map: CourseMap, params: URLSearchParams) {
  const pickedClass = params.get('class') ?? '';
  const classId = map.classes.length > 1 && map.classes.some(item => item.id === pickedClass) ? pickedClass : '';
  const courseIds = classId ? map.classes.find(item => item.id === classId)!.courseIds : map.courses.map(course => course.id);
  const scoped = (classId ? map.byClass.get(classId) ?? [] : map.lessons).filter(lesson => courseIds.includes(lesson.courseId));
  const courses = map.courses.filter(course => scoped.some(lesson => lesson.courseId === course.id));
  const visibleModules = map.modules.filter(module => scoped.some(lesson => lesson.moduleId === module.id && lesson.courseId === module.courseId));
  const requestedUnit = visibleModules.find(module => module.id === params.get('unit'));
  const course = courses.find(item => item.id === (params.has('course') ? params.get('course') : requestedUnit?.courseId));
  const modules = course ? visibleModules.filter(module => module.courseId === course.id) : [];
  const activeModule = modules.some(module => module.id === requestedUnit?.id) ? requestedUnit!.id : '';
  const source = course ? scoped.filter(lesson => lesson.courseId === course.id) : [];
  return { classId, courses, course, modules, activeModule, source };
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
