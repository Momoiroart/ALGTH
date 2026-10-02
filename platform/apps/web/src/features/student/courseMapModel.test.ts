import { describe, expect, test } from 'vitest';
import { buildLessons, countLessons, finishNext, finishScope, finishedLessons, freshMap, isPlayable, lessonLink, mapLink, nextLesson, upcomingPath, type LessonState, type MapLesson, type MapRow } from './courseMapModel';

const version = 'luau-2026-09-v1';
const row = (slug: string, classId: string, access: 'open' | 'locked', extra: Partial<MapRow> = {}): MapRow => ({
  id: `lesson-${slug}`, slug, title: { en: slug }, course_id: 'luau-course', course_slug: 'luau', module_id: 'module-1',
  sort_order: ['find-the-platform', 'use-a-variable', 'make-it-solid'].indexOf(slug) + 1, content_version: version,
  class_id: classId, access_state: access, ...extra,
});
const order = new Map([['module-1', 1]]);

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
  test('lessons this app build cannot play are never offered', () => {
    const extra = [
      row('placeholder-demo', 'class-a', 'open'),
      row('find-the-platform', 'class-a', 'open', { id: 'old-version', content_version: 'demo-v1' }),
      row('find-the-platform', 'class-a', 'open', { id: 'other-course', course_slug: 'robotics' }),
    ];
    expect(buildLessons([...rows, ...extra], [], order).map(l => l.id)).toEqual(['lesson-find-the-platform', 'lesson-use-a-variable']);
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
    expect(pick([at('a1', 'current'), at('a2', 'mastered')], 'a1')).toBe('allDone');
    expect(pick([at('a1', 'ready')], 'a1')).toBe('allDone');
  });
  test('stays in the finished lesson’s course', () => {
    expect(pick([at('p1', 'ready', 'posn'), at('a1', 'mastered'), at('z1', 'ready', 'zz')], 'a1')).toBe('allDone');
    expect(pick([at('p1', 'ready', 'posn'), at('a1', 'mastered'), at('a2', 'ready'), at('z1', 'ready', 'zz')], 'a1')).toBe('a2');
  });
  test('waiting while a lesson of the course is still locked; all done only when every lesson of the course is finished', () => {
    expect(pick([at('a1', 'mastered'), at('a2', 'locked')], 'a1')).toBe('waiting');
    expect(pick([at('a1', 'locked'), at('a2', 'mastered')], 'a2')).toBe('waiting');
    expect(pick([at('a1', 'completed'), at('a2', 'mastered')], 'a2')).toBe('allDone');
    expect(pick([at('a1', 'mastered'), at('p1', 'locked', 'posn')], 'a1')).toBe('allDone');
  });
  test('no next step of its own without the map, or when the map does not hold the lesson', () => {
    expect(finishNext(undefined, 'a1')).toEqual({ kind: 'unknown' });
    expect(finishNext([at('a1', 'ready')], 'a9')).toEqual({ kind: 'unknown' });
    expect(finishNext([], 'a1')).toEqual({ kind: 'unknown' });
  });

  test('the map is used only when settled, and after a finish on this visit only when loaded since', () => {
    const query = (extra: Partial<Parameters<typeof freshMap>[0]> = {}) => ({ data: 'map', isFetching: false, isError: false, dataUpdatedAt: 1000, ...extra });
    expect(freshMap(query())).toBe('map');
    expect(freshMap(query({ isFetching: true }))).toBeUndefined();
    expect(freshMap(query({ isError: true }))).toBeUndefined();
    expect(freshMap(query({ data: undefined }))).toBeUndefined();
    expect(freshMap(query(), 1001)).toBeUndefined();
    expect(freshMap(query(), 1000)).toBe('map');
    expect(freshMap(query(), 999)).toBe('map');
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
  test('links keep the picked class; without one they are the links the app used before', () => {
    expect(lessonLink('lesson-1')).toBe('/learn/lesson/lesson-1');
    expect(lessonLink('lesson-1', 'class-b')).toBe('/learn/lesson/lesson-1?class=class-b');
    expect(mapLink()).toBe('/learn/courses');
    expect(mapLink('', 'unit-1')).toBe('/learn/courses?unit=unit-1');
    expect(mapLink('class-b')).toBe('/learn/courses?class=class-b');
    expect(mapLink('class-b', 'unit-1')).toBe('/learn/courses?unit=unit-1&class=class-b');
  });
});
