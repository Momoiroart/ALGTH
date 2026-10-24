import { describe, expect, it } from 'vitest';
import { familyEn } from '../../i18n/family.en';
import { familyTh } from '../../i18n/family.th';
import { bangkokDay, childCourseTotals, childLearnsElsewhere, childStatus, completedThisWeek, gridRange, groupMoments, inviteFailure, isStaffAccount, monthGrid, nextOpenLesson, weekDays } from './familyModel';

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
  // R15a #8: a child whose every class learns on learn.algonova.id was shown "Waiting for the first lesson".
  it('says the child learns on learn.algonova.id instead of waiting, unless there was activity here this week', () => {
    expect(childStatus({ openLessons: 0, completedTotal: 0, completedWeek: 0, runsWeek: 0, learnsElsewhere: true })).toBe('elsewhere');
    expect(childStatus({ openLessons: 0, completedTotal: 0, completedWeek: 0, runsWeek: 2, learnsElsewhere: true })).toBe('active');
    expect(familyEn.status.elsewhere.title).toBe('Learns on learn.algonova.id');
    expect(familyTh.status.elsewhere.title).toBe('เรียนบน learn.algonova.id');
  });
});

// R15a #8: the parent of a child whose only classes are on learn.algonova.id saw "no course yet".
describe('childLearnsElsewhere', () => {
  const algonova = { learning_platform: 'algonova' }; const ours = { learning_platform: 'ours' };
  it('is true when every class of the child learns on learn.algonova.id and no course is here', () => {
    expect(childLearnsElsewhere([algonova], 0)).toBe(true);
    expect(childLearnsElsewhere([algonova, algonova], 0)).toBe(true);
  });
  it('keeps "no course yet" for a class here, a course here, no readable class, or an older backend without the column', () => {
    expect(childLearnsElsewhere([algonova, ours], 0)).toBe(false);
    expect(childLearnsElsewhere([algonova], 1)).toBe(false);
    expect(childLearnsElsewhere([], 0)).toBe(false);
    expect(childLearnsElsewhere([{}], 0)).toBe(false);
  });
  it('counts only running classes, like the child’s own course map (archived ones never decide it)', () => {
    const archived = (row: object) => ({ ...row, status: 'archived' });
    // The only other class is archived and learns here: the child sees the Algonova note, so the parent does too.
    expect(childLearnsElsewhere([{ ...algonova, status: 'active' }, archived(ours)], 0)).toBe(true);
    // The only class is an archived Algonova one: nothing running, so no Algonova note.
    expect(childLearnsElsewhere([archived(algonova)], 0)).toBe(false);
    expect(childLearnsElsewhere([{ ...algonova, status: 'paused' }], 0)).toBe(true);
  });
  it('has the parent text in both languages', () => {
    expect(familyEn.elsewhereCourses).toBe('Learns on learn.algonova.id. Lessons and progress are shown there.');
    expect(familyTh.elsewhereCourses).toBe('เรียนบน learn.algonova.id บทเรียนและความก้าวหน้าแสดงอยู่ที่นั่น');
  });
});

describe('nextOpenLesson', () => {
  it('is the first open, unfinished lesson in course order', () => {
    const rows = [{ id: 'b', course_id: 'c', sort_order: 2 }, { id: 'a', course_id: 'c', sort_order: 1 }, { id: 'x', course_id: 'other', sort_order: 0 }, { id: 'z', course_id: 'c', sort_order: 3 }];
    expect(nextOpenLesson('c', rows, new Set(['a', 'b', 'x']), new Set(['a']))?.id).toBe('b');
    expect(nextOpenLesson('c', rows, new Set(['a']), new Set(['a']))).toBeUndefined();
  });
  it('goes module by module before lesson order (a later module can hold lower lesson numbers)', () => {
    const rows = [{ id: 'm5', course_id: 'c', sort_order: 501, module_sort: 250 }, { id: 'm4', course_id: 'c', sort_order: 801, module_sort: 245 }];
    expect(nextOpenLesson('c', rows, new Set(['m4', 'm5']), new Set())?.id).toBe('m4');
  });
});

describe('groupMoments', () => {
  it('folds back-to-back repeats into one line with a count, keeping order', () => {
    const e = (kind: string, lesson: string) => ({ kind, lesson_id: lesson });
    expect(groupMoments([e('run', 'a'), e('run', 'a'), e('run', 'a'), e('lesson_completed', 'a'), e('run', 'b'), e('run', 'a')]).map(g => `${g.event.kind}:${g.event.lesson_id}x${g.count}`))
      .toEqual(['run:ax3', 'lesson_completed:ax1', 'run:bx1', 'run:ax1']);
  });
});

describe('calendar', () => {
  it('lays out a month in Monday-first weeks', () => {
    const october = monthGrid(2026, 9); // 1 Oct 2026 is a Thursday
    expect(october[0].map(day => day.key)).toEqual(['2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04']);
    expect(october[0][2].inMonth).toBe(false); expect(october[0][3].inMonth).toBe(true);
    expect(october.at(-1)!.at(-1)!.key).toBe('2026-11-01');
    expect(october).toHaveLength(5);
  });
  it('queries from Bangkok midnight of the first grid day to the midnight after the last', () => {
    expect(gridRange(monthGrid(2026, 9))).toEqual({ from: '2026-09-27T17:00:00.000Z', to: '2026-11-01T17:00:00.000Z' });
  });
  it('puts an early-morning class on its Bangkok day', () => {
    expect(bangkokDay('2026-10-02T23:30:00Z')).toBe('2026-10-03');
  });
});

describe('staff accounts and parent invitations (Owner 28 Sep)', () => {
  it('treats teacher and admin accounts as staff, parents and adults without a role as not', () => {
    expect(isStaffAccount(['teacher'])).toBe(true);
    expect(isStaffAccount(['admin', 'teacher'])).toBe(true);
    expect(isStaffAccount(['admin'])).toBe(true); // an admin-only account (the demo admins also teach)
    expect(isStaffAccount(['parent'])).toBe(false);
    expect(isStaffAccount([])).toBe(false);
  });
  it('reads the staff refusal from the invite error body and nothing else', () => {
    expect(inviteFailure({ error: 'staff_account' })).toBe('staff');
    expect(inviteFailure({ error: 'operation_failed' })).toBe('other');
    expect(inviteFailure(null)).toBe('other');
    expect(inviteFailure('staff_account')).toBe('other');
  });
});

describe('weekDays', () => {
  it('lists the last 7 Bangkok days, oldest first, marking the days with learning', () => {
    // 2026-09-27 12:00Z is 19:00 in Bangkok; 2026-09-26 18:30Z is already 01:30 on the 27th there.
    const days = weekDays(['2026-09-26T18:30:00Z', '2026-09-22T03:00:00Z', '2026-09-20T03:00:00Z', null], now);
    expect(days.map(day => day.key)).toEqual(['2026-09-21', '2026-09-22', '2026-09-23', '2026-09-24', '2026-09-25', '2026-09-26', '2026-09-27']);
    expect(days.filter(day => day.learned).map(day => day.key)).toEqual(['2026-09-22', '2026-09-27']);
    expect(days.map(day => day.today)).toEqual([false, false, false, false, false, false, true]);
  });
});
