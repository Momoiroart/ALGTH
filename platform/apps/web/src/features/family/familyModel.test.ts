import { describe, expect, it } from 'vitest';
import { childCourseTotals, completedThisWeek } from './familyModel';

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
