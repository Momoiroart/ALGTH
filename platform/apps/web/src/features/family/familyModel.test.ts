import { describe, expect, it } from 'vitest';
import { childCourseTotals, childStatus, completedThisWeek, groupMoments, nextOpenLesson } from './familyModel';

const now = Date.parse('2026-09-27T12:00:00Z');
const classCourses = [{ class_id: 'class-a', course_id: 'luau' }, { class_id: 'class-b', course_id: 'robotics' }];
const lessons = [{ id: 'l1', course_id: 'luau' }, { id: 'l2', course_id: 'luau' }, { id: 'l3', course_id: 'luau' }, { id: 'r1', course_id: 'robotics' }];
const access = [
  { class_id: 'class-a', lesson_id: 'l1', state: 'open', open_at: null },
  { class_id: 'class-a', lesson_id: 'l2', state: 'locked', open_at: null },
  { class_id: 'class-a', lesson_id: 'l3', state: 'open', open_at: '2026-10-30T00:00:00Z' },
  { class_id: 'class-b', lesson_id: 'r1', state: 'open', open_at: null },
];

const all = ['luau', 'robotics'];

describe('childCourseTotals', () => {
  it('leaves out a course the parent cannot read, so no card appears without a title', () => {
    expect(childCourseTotals(['class-a', 'class-b'], classCourses, access, lessons, [], ['robotics'], now))
      .toEqual([{ courseId: 'robotics', open: 1, completed: 0 }]);
  });
  it('counts only the selected child’s courses when siblings study different courses', () => {
    expect(childCourseTotals(['class-a'], classCourses, access, lessons, [{ lesson_id: 'l1', status: 'completed', completed_at: null }], all, now))
      .toEqual([{ courseId: 'luau', open: 1, completed: 1 }]);
    expect(childCourseTotals(['class-b'], classCourses, access, lessons, [], all, now))
      .toEqual([{ courseId: 'robotics', open: 1, completed: 0 }]);
  });
  it('ignores locked and not-yet-open lessons, and completions on lessons that are not open', () => {
    expect(childCourseTotals(['class-a'], classCourses, access, lessons, [{ lesson_id: 'l2', status: 'completed', completed_at: null }], all, now))
      .toEqual([{ courseId: 'luau', open: 1, completed: 0 }]);
  });
  it('returns no courses for a child without a class', () => {
    expect(childCourseTotals([], classCourses, access, lessons, [], all, now)).toEqual([]);
  });
});

describe('completedThisWeek', () => {
  it('counts completions from the last 7 days only', () => {
    expect(completedThisWeek([
      { lesson_id: 'a', status: 'completed', completed_at: '2026-09-26T00:00:00Z' },
      { lesson_id: 'b', status: 'completed', completed_at: '2026-09-10T00:00:00Z' },
      { lesson_id: 'c', status: 'started', completed_at: null },
    ], now)).toBe(1);
  });
});

describe('childStatus', () => {
  it('is active when the child learned or tried code this week', () => {
    expect(childStatus({ openLessons: 5, completedTotal: 3, completedWeek: 1, runsWeek: 0 })).toBe('active');
    expect(childStatus({ openLessons: 5, completedTotal: 0, completedWeek: 0, runsWeek: 4 })).toBe('active');
  });
  it('waits when no lesson is open yet, starts when nothing is finished, else a quiet week', () => {
    expect(childStatus({ openLessons: 0, completedTotal: 0, completedWeek: 0, runsWeek: 0 })).toBe('waiting');
    expect(childStatus({ openLessons: 3, completedTotal: 0, completedWeek: 0, runsWeek: 0 })).toBe('starting');
    expect(childStatus({ openLessons: 3, completedTotal: 2, completedWeek: 0, runsWeek: 0 })).toBe('quiet');
  });
});

describe('nextOpenLesson', () => {
  it('is the first open, unfinished lesson in course order', () => {
    const rows = [{ id: 'b', course_id: 'c', sort_order: 2 }, { id: 'a', course_id: 'c', sort_order: 1 }, { id: 'x', course_id: 'other', sort_order: 0 }, { id: 'z', course_id: 'c', sort_order: 3 }];
    expect(nextOpenLesson('c', rows, new Set(['a', 'b', 'x']), new Set(['a']))?.id).toBe('b');
    expect(nextOpenLesson('c', rows, new Set(['a']), new Set(['a']))).toBeUndefined();
  });
});

describe('groupMoments', () => {
  it('folds back-to-back repeats into one line with a count, keeping order', () => {
    const e = (kind: string, lesson: string) => ({ kind, lesson_id: lesson });
    expect(groupMoments([e('run', 'a'), e('run', 'a'), e('run', 'a'), e('lesson_completed', 'a'), e('run', 'b'), e('run', 'a')]).map(g => `${g.event.kind}:${g.event.lesson_id}x${g.count}`))
      .toEqual(['run:ax3', 'lesson_completed:ax1', 'run:bx1', 'run:ax1']);
  });
});
