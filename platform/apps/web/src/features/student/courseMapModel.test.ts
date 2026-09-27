import { describe, expect, test } from 'vitest';
import { buildLessons, countLessons, nextLesson, type MapRow } from './courseMapModel';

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
