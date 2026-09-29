import { describe, expect, test } from 'vitest';
import { buildLessons, countLessons, finishedLessons, isPlayable, nextLesson, upcomingPath, type LessonState, type MapLesson, type MapRow } from './courseMapModel';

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
