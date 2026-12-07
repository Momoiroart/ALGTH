import { QueryClient } from '@tanstack/react-query';
import { describe, expect, test } from 'vitest';
import { backLink, buildLessons, countLessons, courseMapKey, finishNext, finishScope, finishStep, finishedLessons, freshMap, isMastered, isPlayable, lessonLink, mapLink, nextLesson, restrictedClass, upcomingPath, withClass, type LessonState, type MapLesson, type MapRow, type ProgressRow } from './courseMapModel';
import { practiceShare } from './practiceScorecard';
import { collects } from './trapDeckModel';

import { SUPPLIED_SCRATCH_COURSE, SUPPLIED_SCRATCH_VERSION, suppliedScratchSlugs } from '@algorithmics/posn/catalog';

const version = 'luau-2026-09-v1';
const row = (slug: string, classId: string, access: 'open' | 'locked', extra: Partial<MapRow> = {}): MapRow => ({
  id: `lesson-${slug}`, slug, title: { en: slug }, course_id: 'luau-course', course_slug: 'luau', module_id: 'module-1',
  sort_order: ['find-the-platform', 'use-a-variable', 'make-it-solid'].indexOf(slug) + 1, content_version: version,
  class_id: classId, access_state: access, ...extra,
});
const order = new Map([['module-1', 1]]);

// HARBOR-10328 CK-02..05: the Lobby picks a lesson's banner scene by course + lesson + content version, so the
// map keeps each lesson's content version from the server row (a recut lesson never shows an old scene).
test('lessons keep the content version from their map row', () => {
  const lessons = buildLessons([row('find-the-platform', 'class-a', 'open')], [], order);
  expect(lessons[0]!.contentVersion).toBe(version);
});

describe('course map per class', () => {
  // Same course in two classes; class B's teacher has opened one more lesson than class A's.
  const rows = [
    row('find-the-platform', 'class-a', 'open'), row('use-a-variable', 'class-a', 'locked'),
    row('find-the-platform', 'class-b', 'open'), row('use-a-variable', 'class-b', 'open'),
  ];
  test('each class shows only its own unlocks', () => {
    expect(buildLessons(rows, [], order, 'class-a').map(l => [l.slug, l.state])).toEqual([['find-the-platform', 'ready'], ['use-a-variable', 'locked']]);
    expect(buildLessons(rows, [], order, 'class-b').map(l => [l.slug, l.state])).toEqual([['find-the-platform', 'ready'], ['use-a-variable', 'ready']]);
  });
  test('all classes together: open when any class opened it, one card per lesson', () => {
    const all = buildLessons(rows, [], order);
    expect(all.map(l => [l.slug, l.state])).toEqual([['find-the-platform', 'ready'], ['use-a-variable', 'ready']]);
    expect(countLessons(all)).toEqual({ total: 2, learning: 0, completed: 0, locked: 0 });
  });
  test('progress sets mastered, completed-with-answer and current states', () => {
    const progress = [
      { lesson_id: 'lesson-find-the-platform', status: 'completed' as const, answer_revealed: false },
      { lesson_id: 'lesson-use-a-variable', status: 'started' as const, answer_revealed: false },
    ];
    const all = buildLessons(rows, progress, order);
    expect(all.map(l => l.state)).toEqual(['mastered', 'current']);
    expect(nextLesson(all)?.slug).toBe('use-a-variable');
    expect(buildLessons(rows, [{ ...progress[0], answer_revealed: true }], order)[0].state).toBe('completed');
  });
  // The Owner, 5 Oct 14:24: a clean retry (clean_retry_at, migration 20261005140000) brings the star back.
  test('mastered = completed and (no answer shown first, or a clean retry since); a clean mark alone never finishes a lesson', () => {
    const done = { lesson_id: 'lesson-find-the-platform', status: 'completed' as const };
    const state = (row: Omit<ProgressRow, 'lesson_id' | 'status'> & { status?: 'started' | 'completed' }) => buildLessons(rows, [{ ...done, ...row }], order)[0].state;
    expect(state({ answer_revealed: true, clean_retry_at: '2026-10-05T14:30:00.000Z' })).toBe('mastered');
    expect(state({ answer_revealed: true, clean_retry_at: null })).toBe('completed');
    expect(state({ answer_revealed: true })).toBe('completed');
    expect(state({ answer_revealed: false, clean_retry_at: null })).toBe('mastered');
    expect(state({ answer_revealed: false, clean_retry_at: '2026-10-05T14:30:00.000Z' })).toBe('mastered');
    expect(state({ answer_revealed: true, clean_retry_at: '2026-10-05T14:30:00.000Z', status: 'started' })).toBe('current');
    expect([isMastered({ answer_revealed: true, clean_retry_at: '' }), isMastered({ answer_revealed: true, clean_retry_at: undefined })], 'any server time counts; none does not').toEqual([true, false]);
  });
  test('the clean mark reaches the practice scorecard and the stars through the map state', () => {
    const lessons = buildLessons(rows, [{ lesson_id: 'lesson-find-the-platform', status: 'completed', answer_revealed: true, clean_retry_at: '2026-10-05T14:30:00.000Z' }], order);
    expect(countLessons(lessons).completed).toBe(1);
    expect(lessons.filter(lesson => lesson.state === 'mastered').map(lesson => lesson.slug)).toEqual(['find-the-platform']);
    expect(practiceShare[lessons[0].state], 'full practice points').toBe(1);
    expect(collects[lessons[0].state], 'the trap card stays collected').toBe(true);
  });
  test('lessons this app build cannot play are never offered', () => {
    const extra = [
      row('placeholder-demo', 'class-a', 'open'),
      row('find-the-platform', 'class-a', 'open', { id: 'old-version', content_version: 'demo-v1' }),
      row('find-the-platform', 'class-a', 'open', { id: 'other-course', course_slug: 'robotics' }),
    ];
    expect(buildLessons([...rows, ...extra], [], order).map(l => l.id)).toEqual(['lesson-find-the-platform', 'lesson-use-a-variable']);
  });
});

describe('supplied Scratch test catalog isolation', () => {
  test('accepts only the two new sessions in their own course and version', () => {
    for (const slug of suppliedScratchSlugs) {
      const test = row(slug, 'class-a', 'open', { course_slug: SUPPLIED_SCRATCH_COURSE, content_version: SUPPLIED_SCRATCH_VERSION });
      expect(isPlayable(test)).toBe(true);
      expect(isPlayable({ ...test, content_version: 'posn-2026-09-v1' })).toBe(false);
      for (const course_slug of ['hkico-scratch', 'hkico-python', 'posn']) expect(isPlayable({ ...test, course_slug })).toBe(false);
    }
    expect(isPlayable(row('hkico-sc1-l1', 'class-a', 'open', { course_slug: SUPPLIED_SCRATCH_COURSE, content_version: SUPPLIED_SCRATCH_VERSION }))).toBe(false);
    expect(isPlayable(row('hkico-scratch-set8-final', 'class-a', 'open', { course_slug: SUPPLIED_SCRATCH_COURSE, content_version: SUPPLIED_SCRATCH_VERSION }))).toBe(false);
  });
});

describe('home path and discoveries', () => {
  const make = (states: LessonState[]): MapLesson[] => states.map((state, index) => ({ id: `l${index + 1}`, slug: `s${index + 1}`, title: { en: `L${index + 1}` }, courseId: 'c', moduleId: 'm', sortOrder: index + 1, state }));
  test('the path starts at the lesson Keep building opens and numbers lessons in course order', () => {
    const lessons = make(['mastered', 'completed', 'ready', 'ready', 'locked', 'locked', 'locked', 'locked']);
    expect(upcomingPath(lessons).map(step => [step.lesson.id, step.position])).toEqual([['l3', 3], ['l4', 4], ['l5', 5], ['l6', 6], ['l7', 7]]);
  });
  test('a started lesson comes first even when an earlier one is ready', () => {
    expect(upcomingPath(make(['ready', 'current', 'ready']), 2).map(step => step.lesson.id)).toEqual(['l2', 'l3']);
  });
  test('no path when nothing is open to do', () => {
    expect(upcomingPath(make(['mastered', 'locked']))).toEqual([]);
  });
  test('finished lessons list the most advanced first', () => {
    expect(finishedLessons(make(['mastered', 'completed', 'ready', 'mastered'])).map(lesson => lesson.id)).toEqual(['l4', 'l2', 'l1']);
  });
});

describe('POSN written-test lessons', () => {
  const posn = (extra: Partial<MapRow> = {}): MapRow => ({
    id: 'f1300000-0000-4000-8000-000025600001', slug: 'posn-2560-q1', title: { en: 'POSN 2560 · Question 1: find the output' },
    course_id: 'posn-course', course_slug: 'posn', module_id: 'posn-2560', sort_order: 1, content_version: 'posn-2026-09-v1',
    class_id: 'class-a', access_state: 'locked', ...extra,
  });
  test('a shipped POSN lesson is offered (locked until the teacher opens it)', () => {
    expect(isPlayable(posn())).toBe(true);
    expect(buildLessons([posn()], [], new Map([['posn-2560', 10]])).map(lesson => [lesson.slug, lesson.state])).toEqual([['posn-2560-q1', 'locked']]);
  });
  test('another POSN version, an unknown slug or the wrong course is never offered', () => {
    expect(isPlayable(posn({ content_version: 'posn-2026-01-v0' }))).toBe(false);
    expect(isPlayable(posn({ slug: 'posn-2599-q1' }))).toBe(false);
    expect(isPlayable(posn({ course_slug: 'luau' }))).toBe(false);
    expect(isPlayable(posn({ content_version: version }))).toBe(false);
  });
  test('the POSN Python course (its own course since 16 Oct) offers its shipped lessons, in unit order', () => {
    const py = (slug: string, module_id: string, sort_order: number) => posn({ id: slug, slug, course_id: 'posn-python-course', course_slug: 'posn-python', module_id, sort_order });
    const rows = [py('posn-py2568-q33', 'py-loops', 401), py('posn-py1-final', 'py-values', 106), py('posn-py1-l3', 'py-values', 103), py('posn-py1-l1', 'py-values', 101)];
    expect(rows.every(isPlayable)).toBe(true);
    expect(isPlayable(py('posn-pyc1-write1', 'py-values', 104))).toBe(false);
    const units = new Map([['py-values', 210], ['py-loops', 240]]);
    expect(buildLessons(rows, [], units).map(lesson => lesson.slug)).toEqual(['posn-py1-l1', 'posn-py1-l3', 'posn-py1-final', 'posn-py2568-q33']);
  });
});

test('Coding Knight accepts only the content version for the specific lesson', () => {
  const row = { course_slug: 'coding-knight', slug: 'ck-l1', content_version: 'ck-l1-2026-11-v2' };
  expect(isPlayable(row)).toBe(true);
  expect(isPlayable({ ...row, content_version: 'ck-l2-2026-11-v1' })).toBe(false);
});

// The finish banner's next step (the Owner's finding on the preview, 2 Oct; Relief 10:46, GPT 10:48 acceptance notes).
describe('the next step after a finished lesson', () => {
  // Lessons in course order, as buildLessons returns them: course, then unit, then lesson.
  const at = (id: string, state: LessonState, courseId = 'luau', moduleId = 'unit-1'): MapLesson => ({ id, slug: id, title: { en: id }, courseId, moduleId, sortOrder: Number(id.replace(/\D/g, '')) || 1, state });
  const pick = (lessons: MapLesson[], finished: string) => { const next = finishNext(lessons, finished); return next.kind === 'next' ? next.lesson.id : next.kind; };
  test('the next open, unfinished lesson after the finished one, across units, past finished and locked ones', () => {
    const lessons = [at('a1', 'mastered'), at('a2', 'mastered'), at('a3', 'completed'), at('a4', 'locked'), at('b5', 'ready', 'luau', 'unit-2'), at('b6', 'current', 'luau', 'unit-2')];
    expect(pick(lessons, 'a2')).toBe('b5');
    expect(pick(lessons, 'b5')).toBe('b6');
    expect(pick([at('a1', 'mastered'), at('a2', 'current'), at('a3', 'ready')], 'a1')).toBe('a2');
  });
  test('a later lesson first; with none after, the first one skipped before it', () => {
    expect(pick([at('a1', 'ready'), at('a2', 'mastered'), at('a3', 'ready')], 'a2')).toBe('a3');
    expect(pick([at('a1', 'completed'), at('a2', 'ready'), at('a3', 'current'), at('a4', 'mastered'), at('a5', 'locked')], 'a4')).toBe('a2');
  });
  test('never the finished lesson itself, even where the map still shows it open', () => {
    expect(pick([at('a1', 'current'), at('a2', 'mastered')], 'a1')).toBe('courseDone');
    expect(pick([at('a1', 'ready')], 'a1')).toBe('courseDone');
  });
  test('stays in the finished lesson’s course: done means this course only, while other courses may still be open', () => {
    expect(pick([at('p1', 'ready', 'posn'), at('a1', 'mastered'), at('z1', 'ready', 'zz')], 'a1')).toBe('courseDone');
    expect(pick([at('p1', 'ready', 'posn'), at('a1', 'mastered'), at('a2', 'ready'), at('z1', 'ready', 'zz')], 'a1')).toBe('a2');
  });
  test('two courses, as on the hosted preview: the only Luau lesson finished while POSN lessons are open (Relief 11:47 P2 #2)', () => {
    const posn = Array.from({ length: 17 }, (_, i) => at(`p${i + 1}`, 'ready', 'posn', 'posn-2560'));
    const lessons = [at('l1', 'mastered', 'luau'), ...posn];
    expect(finishNext(lessons, 'l1'), 'this course is done; no POSN lesson is offered as its next').toEqual({ kind: 'courseDone' });
    expect(nextLesson(lessons)?.id, 'Home still offers POSN through Keep building').toBe('p1');
    expect(pick(lessons, 'p1'), 'and finishing a POSN lesson goes on within POSN').toBe('p2');
  });
  test('waiting while a lesson of the course is still locked; done only when every lesson of the course is finished', () => {
    expect(pick([at('a1', 'mastered'), at('a2', 'locked')], 'a1')).toBe('waiting');
    expect(pick([at('a1', 'locked'), at('a2', 'mastered')], 'a2')).toBe('waiting');
    expect(pick([at('a1', 'completed'), at('a2', 'mastered')], 'a2')).toBe('courseDone');
    expect(pick([at('a1', 'mastered'), at('p1', 'locked', 'posn')], 'a1')).toBe('courseDone');
  });
  test('no next step of its own without the map, or when the map does not hold the lesson', () => {
    expect(finishNext(undefined, 'a1')).toEqual({ kind: 'unknown' });
    expect(finishNext([at('a1', 'ready')], 'a9')).toEqual({ kind: 'unknown' });
    expect(finishNext([], 'a1')).toEqual({ kind: 'unknown' });
  });

  test('after a finish on this visit, only a map loaded since then; with no finish, whatever map has loaded', () => {
    const query = (dataUpdatedAt: number) => ({ data: 'map', dataUpdatedAt });
    expect(freshMap(query(1000))).toBe('map');
    expect(freshMap({ data: undefined, dataUpdatedAt: 0 }), 'nothing loaded yet').toBeUndefined();
    expect(freshMap(query(999), 1000), 'the map from before the finish').toBeUndefined();
    expect(freshMap(query(1000), 1000), 'the same tick of a coarse clock').toBe('map');
    expect(freshMap(query(1001), 1000)).toBe('map');
  });
  test('once loaded since the finish, the map stays in use through a later refetch and after a failed one (Relief 11:47 P2 #3)', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const key = courseMapKey('synthetic-student');
    const finishedAt = Date.now();
    await client.fetchQuery({ queryKey: key, queryFn: async () => 'map after the finish' });
    // As the lesson page passes it: the whole query, including its fetching and error flags.
    const read = () => { const state = client.getQueryState(key)!; const query = { data: state.data as string | undefined, dataUpdatedAt: state.dataUpdatedAt, isFetching: state.fetchStatus === 'fetching', isError: state.status === 'error' }; return freshMap(query, finishedAt); };
    expect(read()).toBe('map after the finish');
    let answer!: () => void;
    const refetch = client.fetchQuery({ queryKey: key, staleTime: 0, queryFn: () => new Promise<string>((_, reject) => { answer = () => reject(new Error('synthetic')); }) });
    expect(client.getQueryState(key)!.fetchStatus, 'a refetch is on its way').toBe('fetching');
    expect(read(), 'still there while it refetches').toBe('map after the finish');
    answer(); await refetch.catch(() => undefined);
    expect(client.getQueryState(key)!.status, 'the refetch failed').toBe('error');
    expect(read(), 'still there after the failed refetch').toBe('map after the finish');
  });
  test('one key for the course map, read by useCourseMap and refreshed after a finish', () => {
    expect(courseMapKey('synthetic-student')).toEqual(['student-lessons', 'synthetic-student']);
  });
  test('picking a class on the map sets ?class= and keeps the unit; every class removes it; the old search is untouched', () => {
    const pick = (search: string, classId: string) => withClass(new URLSearchParams(search), classId).toString();
    expect(pick('unit=unit-1', 'class-b')).toBe('unit=unit-1&class=class-b');
    expect(pick('unit=unit-1&class=class-a', 'class-b')).toBe('unit=unit-1&class=class-b');
    expect(pick('unit=unit-1&class=class-a', '')).toBe('unit=unit-1');
    expect(pick('', '')).toBe('');
    const before = new URLSearchParams('class=class-a');
    withClass(before, '');
    expect(before.toString()).toBe('class=class-a');
  });

  // Class A has lesson 2 locked, class B has opened it (the per-class rows above, with lesson 1 finished).
  const rows = [
    row('find-the-platform', 'class-a', 'open'), row('use-a-variable', 'class-a', 'locked'),
    row('find-the-platform', 'class-b', 'open'), row('use-a-variable', 'class-b', 'open'),
  ];
  const done = [{ lesson_id: 'lesson-find-the-platform', status: 'completed' as const, answer_revealed: false }];
  const map = { lessons: buildLessons(rows, done, order), byClass: new Map(['class-a', 'class-b'].map(id => [id, buildLessons(rows, done, order, id)])) };
  test('keeps the class picked on the course map when that class holds the finished lesson', () => {
    const inA = finishScope(map, 'class-a', 'lesson-find-the-platform');
    expect(inA.classId).toBe('class-a');
    expect(finishNext(inA.lessons, 'lesson-find-the-platform')).toEqual({ kind: 'waiting' });
    const inB = finishScope(map, 'class-b', 'lesson-find-the-platform');
    expect(inB.classId).toBe('class-b');
    expect(pick(inB.lessons, 'lesson-find-the-platform')).toBe('lesson-use-a-variable');
  });
  test('every class together when no class is picked, the class is not the student’s, or it does not hold the lesson', () => {
    for (const classId of ['', 'class-z']) expect(finishScope(map, classId, 'lesson-find-the-platform')).toEqual({ lessons: map.lessons, classId: '' });
    const narrow = { lessons: map.lessons, byClass: new Map([['class-a', map.byClass.get('class-a')!.filter(lesson => lesson.slug !== 'find-the-platform')]]) };
    expect(finishScope(narrow, 'class-a', 'lesson-find-the-platform')).toEqual({ lessons: map.lessons, classId: '' });
    expect(pick(map.lessons, 'lesson-find-the-platform')).toBe('lesson-use-a-variable');
  });
  // One-class full test (Relief 18 Nov 22:55, OWNER APPROVAL 23:01): a link with no ?class= uses the one class holding the lesson.
  test('a full test without ?class= uses the one class on the map that holds the lesson, never a guess', () => {
    const one = { byClass: new Map([['class-a', map.byClass.get('class-a')!]]) };
    expect(restrictedClass('', 'lesson-find-the-platform', one)).toBe('class-a');
    expect(restrictedClass('', 'lesson-use-a-variable', one)).toBe('class-a'); // a locked row still names its class; the server decides
    expect(restrictedClass('', 'lesson-find-the-platform', map)).toBe(''); // two classes hold it: closed card
    expect(restrictedClass('', 'lesson-not-on-map', one)).toBe(''); // no class holds it: closed card
    expect(restrictedClass('', 'lesson-find-the-platform', { byClass: new Map() })).toBe(''); // no class at all
    expect(restrictedClass('class-b', 'lesson-find-the-platform', one)).toBe('class-b'); // the link's class always wins
    expect(restrictedClass('class-b', 'lesson-find-the-platform', undefined)).toBe('class-b');
    expect(restrictedClass('', 'lesson-find-the-platform', undefined)).toBeUndefined(); // map still loading
    expect(restrictedClass('', 'lesson-find-the-platform', undefined, true)).toBe(''); // map failed: closed card
  });
  test('links keep the picked class; without one they are the links the app used before', () => {
    expect(lessonLink('lesson-1')).toBe('/learn/lesson/lesson-1');
    expect(lessonLink('lesson-1', 'class-b')).toBe('/learn/lesson/lesson-1?class=class-b');
    expect(mapLink()).toBe('/learn/courses');
    expect(mapLink('', 'unit-1')).toBe('/learn/courses?unit=unit-1');
    expect(mapLink('class-b')).toBe('/learn/courses?class=class-b');
    expect(mapLink('class-b', 'unit-1')).toBe('/learn/courses?unit=unit-1&class=class-b');
  });
  test('Back from a lesson opens its own topic’s lesson list in the class that holds it; unknown to the map, the map start (Owner 20 Oct e2)', () => {
    expect(backLink(map, 'class-a', 'lesson-find-the-platform')).toBe('/learn/courses?course=luau-course&unit=module-1&class=class-a');
    expect(backLink(map, '', 'lesson-find-the-platform')).toBe('/learn/courses?course=luau-course&unit=module-1');
    expect(backLink(map, 'class-z', 'lesson-find-the-platform')).toBe('/learn/courses?course=luau-course&unit=module-1');
    expect(backLink(map, 'class-a', 'lesson-not-on-the-map')).toBe('/learn/courses?class=class-a');
    expect(backLink(undefined, 'class-a', 'lesson-find-the-platform')).toBe('/learn/courses?class=class-a');
  });
  test('a lesson link carries its course and topic, so Back after a reload (no map yet) still opens the lesson list (Owner 20 Oct 21:46)', () => {
    expect(lessonLink('l1', 'class-a', { courseId: 'c1', moduleId: 'm1' })).toBe('/learn/lesson/l1?class=class-a&course=c1&unit=m1');
    expect(lessonLink('l1', '', { courseId: 'c1', moduleId: 'm1' })).toBe('/learn/lesson/l1?course=c1&unit=m1');
    expect(lessonLink('l1', 'class-a')).toBe('/learn/lesson/l1?class=class-a');
    expect(backLink(undefined, 'class-a', 'l1', { course: 'c1', unit: 'm1' })).toBe('/learn/courses?course=c1&unit=m1&class=class-a');
    expect(backLink(undefined, '', 'l1', { course: null, unit: 'm1' })).toBe('/learn/courses?unit=m1');
    expect(backLink(undefined, 'class-a', 'l1', { course: 'c1', unit: null })).toBe('/learn/courses?class=class-a');
    // The map, once loaded, wins over the link's own ids.
    expect(backLink(map, 'class-a', 'lesson-find-the-platform', { course: 'x', unit: 'y' })).toBe('/learn/courses?course=luau-course&unit=module-1&class=class-a');
  });
  test('the page’s step: pending while no map since the finish is there, also while a refetch runs after a failure; unknown only once a failed load has ended (Relief 15:03 P3 #4)', () => {
    const query = (extra: Partial<Parameters<typeof finishStep>[0]> = {}) => ({ data: undefined, dataUpdatedAt: 0, isError: false, isFetching: false, ...extra });
    const step = (extra: Partial<Parameters<typeof finishStep>[0]>, finishedAt = 1000, picked = '') => finishStep(query(extra), finishedAt, picked, 'lesson-find-the-platform');
    expect(step({ isFetching: true }).next).toEqual({ kind: 'pending' });
    expect(step({ isError: true, isFetching: true }).next, 'a refetch after a failure is still loading').toEqual({ kind: 'pending' });
    expect(step({ isError: true }).next, 'a failed load that has ended').toEqual({ kind: 'unknown' });
    expect(step({ data: map, dataUpdatedAt: 999, isFetching: true }).next, 'only the map from before the finish').toEqual({ kind: 'pending' });
    expect(step({ data: map, dataUpdatedAt: 999, isError: true }).next, 'and its refresh failed').toEqual({ kind: 'unknown' });
    const fresh = step({ data: map, dataUpdatedAt: 1000 });
    expect(fresh.classId).toBe('');
    expect(fresh.next.kind === 'next' && fresh.next.lesson.id).toBe('lesson-use-a-variable');
    expect(step({ data: map, dataUpdatedAt: 1000, isError: true, isFetching: true }).next.kind, 'a later refetch, even after a failure, keeps the step').toBe('next');
    const inClass = step({ data: map, dataUpdatedAt: 1000 }, 1000, 'class-a');
    expect(inClass, 'in the picked class').toMatchObject({ next: { kind: 'waiting' }, classId: 'class-a' });
    expect(inClass.topic?.id, 'the finished lesson, for its topic link').toBe('lesson-find-the-platform');
    expect(step({ isFetching: true }).topic).toBeUndefined();
  });
});

describe('HKICO papers (Director 13:56)', () => {
  test('the nine papers ship at their version; SET 6–7 slugs never in hkico-papers', () => {
    expect(isPlayable({ course_slug: 'hkico-papers', slug: 'hkico-blockly-set4-final', content_version: 'hkico-papers-2026-12-v1' })).toBe(true);
    expect(isPlayable({ course_slug: 'hkico-papers', slug: 'hkico-python-set7-final', content_version: 'hkico-papers-2026-12-v1' })).toBe(true);
    expect(isPlayable({ course_slug: 'hkico-papers', slug: 'hkico-scratch-set6-final', content_version: 'hkico-papers-2026-12-v1' })).toBe(false);
    expect(isPlayable({ course_slug: 'hkico-papers', slug: 'hkico-scratch-set8-final', content_version: 'hkico-sc-supplied-2026-11-v1' })).toBe(false);
  });
});

describe('restrictedClass for HKICO papers (QA 14:19/14:21)', () => {
  const lessons = (id: string) => [{ id, slug: 's', title: { en: 's' }, courseId: 'c', moduleId: 'm', sortOrder: 1, state: 'locked' as const }];
  test('with no class in the link a paper uses the class-free path even when one class row holds it', () => {
    const map = { byClass: new Map([['class-a', lessons('f1810000-0000-4000-8000-000000002004')]]) };
    expect(restrictedClass('', 'f1810000-0000-4000-8000-000000002004', map)).toBe('');
    expect(restrictedClass('class-a', 'f1810000-0000-4000-8000-000000002004', map)).toBe('class-a');
  });
  test('SET 6 keeps the one-class guess', () => {
    const map = { byClass: new Map([['class-a', lessons('f1800000-0000-4000-8000-000000000006')]]) };
    expect(restrictedClass('', 'f1800000-0000-4000-8000-000000000006', map)).toBe('class-a');
  });
});
