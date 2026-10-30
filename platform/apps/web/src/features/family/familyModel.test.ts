import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { familyEn } from '../../i18n/family.en';
import { familyTh } from '../../i18n/family.th';
import { childSessions } from './FamilyPage';
import { topicFromHash } from './FamilyTopics';
import { attendanceSummary, bangkokDay, cancelNotice, childCourseTotals, childLearnsElsewhere, childStatus, completedThisWeek, countSince, daysLearned, daysUntil, gridRange, groupMoments, inviteFailure, isStaffAccount, latestOf, missingFunction, monthGrid, nextOpenLesson, notesSeenKey, readNotesSeen, unseenNoteIds, weekDays, weekStart, writeNotesSeen } from './familyModel';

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
  it('uses the 7 Bangkok days of the week strip, not a rolling 168 hours (Relief 01:42 D1)', () => {
    const sat = Date.parse('2026-10-24T02:00:00Z'); // Saturday 09:00 in Bangkok
    expect(new Date(weekStart(sat)).toISOString()).toBe('2026-10-17T17:00:00.000Z'); // Sunday 18 Oct 00:00 Bangkok
    expect(weekDays([], sat)[0].key).toBe('2026-10-18');
    expect(completedThisWeek([
      { lesson_id: 'a', status: 'completed', completed_at: '2026-10-17T13:00:00Z' }, // Sat 17 Oct 20:00 Bangkok: within 168 h, off the strip
      { lesson_id: 'b', status: 'completed', completed_at: '2026-10-17T17:30:00Z' }, // Sun 18 Oct 00:30 Bangkok
    ], sat)).toBe(1);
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
  it('runs Tue 20 to Mon 26 Oct on Mon 26 Oct (Relief 00:46)', () => {
    const days = weekDays([], Date.parse('2026-10-26T03:00:00Z'));
    expect([days[0].key, days[6].key]).toEqual(['2026-10-20', '2026-10-26']);
  });
});

type Result = { data: unknown; error: { code: string } | null };
// Records the PostgREST calls and answers each awaited query with the next queued result (as courseMap.test.ts does).
function fakeClient(results: Result[]) {
  const calls: unknown[][] = [];
  const client = { from: (table: string) => {
    calls.push(['from', table]);
    const chain: Record<string, unknown> = {};
    for (const name of ['select', 'eq', 'in', 'gte', 'order', 'limit']) chain[name] = (...args: unknown[]) => { calls.push([name, ...args]); return chain; };
    chain.then = (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) => Promise.resolve(results.shift() ?? { data: [], error: null }).then(resolve, reject);
    return chain;
  } };
  return { calls, client: client as never };
}

describe('next class (Parent Home rev 5)', () => {
  const mon26 = Date.parse('2026-10-26T03:00:00Z'); // 10:00 Monday in Bangkok
  it('counts Bangkok days, across Bangkok midnight', () => {
    expect(daysUntil('2026-11-07T03:30:00Z', mon26)).toBe(12);
    expect(daysUntil('2026-10-31T03:30:00Z', mon26)).toBe(5);
    expect(daysUntil('2026-10-26T12:00:00Z', mon26)).toBe(0);
    expect(daysUntil('2026-10-26T16:59:00Z', mon26)).toBe(0); // 23:59 Bangkok
    expect(daysUntil('2026-10-26T17:00:00Z', mon26)).toBe(1); // 00:00 Bangkok on Tuesday
    expect(daysUntil('2026-10-27T03:00:00Z', Date.parse('2026-10-26T16:30:00Z'))).toBe(1); // 23:30 Bangkok, Monday
    expect([familyEn.inDays(0), familyEn.inDays(1), familyEn.inDays(12)]).toEqual(['today', 'tomorrow', 'in 12 days']);
    expect([familyTh.inDays(0), familyTh.inDays(1), familyTh.inDays(12)]).toEqual(['วันนี้', 'พรุ่งนี้', 'อีก 12 วัน']);
  });
  it('shows a cancelled class when it comes before the next scheduled one, or when none is scheduled (D4)', () => {
    const next = { id: 's1', starts_at: '2026-11-07T03:30:00Z' };
    expect(cancelNotice({ id: 'c1', starts_at: '2026-10-31T03:30:00Z' }, next)?.id).toBe('c1');
    expect(cancelNotice({ id: 'c2', starts_at: '2026-11-14T03:30:00Z' }, next)).toBeUndefined();
    expect(cancelNotice({ id: 'c1', starts_at: '2026-10-31T03:30:00Z' }, undefined)?.id).toBe('c1');
    expect(cancelNotice(undefined, next)).toBeUndefined();
  });
  it('says today or tomorrow in the cancel notice', () => {
    expect([familyEn.cancelledOn('Class A', 'Mon 26 Oct', 0), familyEn.cancelledOn('Class A', 'Tue 27 Oct', 1), familyEn.cancelledOn('Class A', 'Sat 31 Oct', 5)])
      .toEqual(['Class A, today, Mon 26 Oct: cancelled.', 'Class A, tomorrow, Tue 27 Oct: cancelled.', 'Class A, Sat 31 Oct: cancelled.']);
    expect([familyTh.cancelledOn('ห้อง A', 'จ. 26 ต.ค.', 0), familyTh.cancelledOn('ห้อง A', 'อ. 27 ต.ค.', 1), familyTh.cancelledOn('ห้อง A', 'ส. 31 ต.ค.', 5)])
      .toEqual(['ห้อง A วันนี้ จ. 26 ต.ค.: ยกเลิกแล้ว', 'ห้อง A พรุ่งนี้ อ. 27 ต.ค.: ยกเลิกแล้ว', 'ห้อง A ส. 31 ต.ค.: ยกเลิกแล้ว']);
  });
  it('reads cancelled classes in their own query (limit 1), so cancellations never use up the 10 scheduled rows', async () => {
    const scheduled = { id: 's1', class_id: 'a1', starts_at: '2026-11-07T03:30:00Z', ends_at: '2026-11-07T05:00:00Z', room_id: 'r1' };
    const { calls, client } = fakeClient([
      { data: [scheduled], error: null },
      { data: [{ id: 'c1', class_id: 'a1', starts_at: '2026-10-31T03:30:00Z' }], error: null },
      { data: [{ id: 'r1', name: 'PK3', branch: 'pinklao' }], error: null },
    ]);
    const result = await childSessions(client, ['a1'], '2026-10-26T03:00:00.000Z');
    expect(result).toEqual({ sessions: [scheduled], sessionsUnavailable: false, cancelled: { id: 'c1', class_id: 'a1', starts_at: '2026-10-31T03:30:00Z' }, room: { id: 'r1', name: 'PK3', branch: 'pinklao' } });
    expect(calls).toEqual([
      ['from', 'sessions'], ['select', 'id,class_id,starts_at,ends_at,room_id'], ['in', 'class_id', ['a1']], ['eq', 'status', 'scheduled'], ['gte', 'starts_at', '2026-10-26T03:00:00.000Z'], ['order', 'starts_at'], ['limit', 10],
      ['from', 'sessions'], ['select', 'id,class_id,starts_at'], ['in', 'class_id', ['a1']], ['eq', 'status', 'cancelled'], ['gte', 'starts_at', '2026-10-26T03:00:00.000Z'], ['order', 'starts_at'], ['limit', 1],
      ['from', 'rooms'], ['select', 'id,name,branch'], ['in', 'id', ['r1']],
    ]);
  });
  it('passes only the given child’s class ids to both reads, and reads no room without a next class', async () => {
    const { calls, client } = fakeClient([{ data: [], error: null }, { data: [], error: null }]);
    await childSessions(client, ['child-a-class'], '2026-10-26T03:00:00.000Z');
    expect(calls.filter(call => call[0] === 'in')).toEqual([['in', 'class_id', ['child-a-class']], ['in', 'class_id', ['child-a-class']]]);
    expect(calls.some(call => call[0] === 'from' && call[1] === 'rooms')).toBe(false); // no next class, no room read
  });
  it('says the schedule is unavailable when the scheduled read fails, and never reads the cancel reason', async () => {
    const { client } = fakeClient([{ data: null, error: { code: '42501' } }, { data: [], error: null }]);
    expect(await childSessions(client, ['a1'])).toMatchObject({ sessions: [], sessionsUnavailable: true, cancelled: undefined });
    expect(readFileSync(new URL('./FamilyPage.tsx', import.meta.url), 'utf8')).not.toContain('cancel_reason');
  });
});

describe('teacher notes not seen yet (rev 5 fix 4)', () => {
  const key = notesSeenKey('parent-1', 'child-1');
  const notes = [{ id: 'n2', created_at: '2026-10-24T03:00:00Z' }, { id: 'n1', created_at: '2026-10-17T03:00:00Z' }];
  const memory = (initial?: string) => { const items = new Map(initial ? [[key, initial]] : []); return { items, storage: () => ({ getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) }) }; };
  it('keys the seen time by parent and child', () => {
    expect(key).toBe('algorithmics.family.notesSeen:parent-1:child-1');
  });
  it('shows nothing as new on a first visit, then saves the newest note’s time', () => {
    const { items, storage } = memory();
    expect(unseenNoteIds(notes, readNotesSeen(storage, key)).size).toBe(0);
    writeNotesSeen(storage, key, { notes, notesUnavailable: false });
    expect(items.get(key)).toBe('2026-10-24T03:00:00.000Z');
  });
  it('counts a note as new only after the seen time', () => {
    expect([...unseenNoteIds(notes, Date.parse('2026-10-17T03:00:00Z'))]).toEqual(['n2']);
    expect(unseenNoteIds(notes, Date.parse('2026-10-24T03:00:00Z')).size).toBe(0);
    expect([...unseenNoteIds(notes, Date.parse('2026-10-24T03:00:00Z') - 1)]).toEqual(['n2']);
  });
  it('treats a missing, unparsable or unreadable seen time as nothing new', () => {
    expect(readNotesSeen(memory().storage, key)).toBeNull();
    expect(readNotesSeen(memory('not a date').storage, key)).toBeNull();
    expect(readNotesSeen(() => ({ getItem: () => { throw new Error('blocked'); } }), key)).toBeNull();
    expect(readNotesSeen(() => { throw new Error('no storage'); }, key)).toBeNull();
  });
  it('ignores a failed write and never writes while the notes are unavailable', () => {
    expect(() => writeNotesSeen(() => ({ setItem: () => { throw new Error('quota'); } }), key, { notes, notesUnavailable: false })).not.toThrow();
    const setItem = vi.fn();
    writeNotesSeen(() => ({ setItem }), key, { notes: [], notesUnavailable: true });
    expect(setItem).not.toHaveBeenCalled();
  });
  it('stores the newest note’s time, not the device clock, so a fast clock cannot hide a later note', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));
    try {
      const { items, storage } = memory();
      writeNotesSeen(storage, key, { notes, notesUnavailable: false });
      expect(items.get(key)).toBe('2026-10-24T03:00:00.000Z');
      expect([...unseenNoteIds([{ id: 'n3', created_at: '2026-10-31T03:00:00Z' }, ...notes], readNotesSeen(storage, key))]).toEqual(['n3']);
    } finally { vi.useRealTimers(); }
  });
  it('makes the first note new for a parent who has already visited with none', () => {
    const { storage } = memory();
    writeNotesSeen(storage, key, { notes: [], notesUnavailable: false });
    expect([...unseenNoteIds(notes.slice(1), readNotesSeen(storage, key))]).toEqual(['n1']);
  });
});

describe('attendance (card 3)', () => {
  const row = (n: number, present: boolean) => ({ session_id: `s${n}`, class_id: 'class-a', starts_at: new Date(Date.parse('2026-10-24T03:00:00Z') - n * 7 * 86400000).toISOString(), present });
  it('reads nothing marked as no classes and no streak', () => {
    expect(attendanceSummary([])).toEqual({ classes: [], attended: 0, total: 0, streak: 0 });
  });
  it('counts every class as attended and in the streak when the child was always there', () => {
    expect(attendanceSummary([row(0, true), row(1, true), row(2, true)])).toMatchObject({ attended: 3, total: 3, streak: 3 });
  });
  it('ends the streak at the newest absence, so an absence last class means no streak', () => {
    expect(attendanceSummary([row(0, false), row(1, true), row(2, true)])).toMatchObject({ attended: 2, total: 3, streak: 0 });
    expect(attendanceSummary([row(2, true), row(0, true), row(1, false)])).toMatchObject({ attended: 2, total: 3, streak: 1 });
  });
  it('sorts newest first and counts a class reported twice once, present if any report says so', () => {
    const summary = attendanceSummary([row(1, true), { ...row(0, false) }, { ...row(0, true) }]);
    expect(summary.classes.map(item => [item.session_id, item.present])).toEqual([['s0', true], ['s1', true]]);
    expect(summary).toMatchObject({ attended: 2, total: 2, streak: 2 });
  });
  it('handles the full 12 classes the function returns', () => {
    const rows = Array.from({ length: 12 }, (_, n) => row(n, n !== 4));
    expect(attendanceSummary(rows)).toMatchObject({ attended: 11, total: 12, streak: 4 });
  });
  it('treats only a missing function as "not here yet"; other errors still show', () => {
    expect([missingFunction({ code: 'PGRST202' }), missingFunction({ code: '42883' })]).toEqual([true, true]);
    expect([missingFunction({ code: '42501' }), missingFunction(null), missingFunction(undefined)]).toEqual([false, false, false]);
  });
  it('says the attendance lines in plain words in both languages', () => {
    expect([familyEn.attendedOf(11, 12), familyEn.classStreak(1), familyEn.classStreak(4)]).toEqual(['Attended 11 of the last 12 classes', '1 class in a row', '4 classes in a row']);
    expect([familyTh.attendedOf(11, 12), familyTh.classStreak(4)]).toEqual(['มาเรียน 11 จาก 12 ครั้งล่าสุด', 'มาเรียนติดต่อกัน 4 ครั้ง']);
  });
  it('says one marked class in the singular (review C3-6)', () => {
    expect([familyEn.attendedOf(1, 1), familyEn.attendedOf(0, 1), familyEn.glanceAttendanceSub(1), familyEn.glanceAttendanceSub(12)])
      .toEqual(['Came to the last class', 'Missed the last class', 'last class', 'last 12 classes']);
  });
  it('labels the learning-days tile apart from the class streak, in plain Thai (C3-8, N3)', () => {
    expect([familyEn.glanceStreak, familyEn.glanceDays]).toEqual(['Streak', 'Learning days']);
    expect([familyTh.glanceStreak, familyTh.glanceDays, familyTh.attendAbsent]).toEqual(['มาเรียนต่อเนื่อง', 'วันที่เรียน', 'ขาดเรียน']);
  });
  it('picks the latest of the notes and the feedback for the teacher tile (C3-7)', () => {
    expect(latestOf([undefined, null])).toBeUndefined();
    expect(latestOf(['2026-10-20T03:00:00+00:00', undefined, '2026-10-24T10:00:00+07:00', '2026-10-22T03:00:00Z'])).toBe('2026-10-24T10:00:00+07:00');
  });
  it('reads a broken address topic as no topic instead of throwing (C3-3)', () => {
    expect([topicFromHash('#family-reports'), topicFromHash('#%E0'), topicFromHash('')]).toEqual(['family-reports', '', '']);
  });
  it('never reads a staff comment, the teaching log note or a cancel reason in the family sources', () => {
    for (const file of ['./FamilyPage.tsx', './FamilyAttendance.tsx', './FamilyTopics.tsx']) {
      const source = readFileSync(new URL(file, import.meta.url), 'utf8');
      // teaching_logs covers its note; the parent-shared teacher_notes stay allowed.
      for (const banned of ['cancel_reason', 'comment', 'teaching_logs', "'note'"]) expect(source, `${file} ${banned}`).not.toContain(banned);
    }
  });
});

describe('week stats at render time (rev 6 P3 a)', () => {
  const sat = Date.parse('2026-10-24T02:00:00Z'); // Saturday 09:00 in Bangkok; the strip starts Sun 18 Oct 00:00
  it('counts a try exactly at the strip start and not one a millisecond before', () => {
    const start = weekStart(sat);
    expect(countSince([new Date(start).toISOString(), new Date(start - 1).toISOString()], start)).toBe(1);
  });
  it('drops a try with its dot once Bangkok midnight passes, so the count never shows a try without a dot', () => {
    const runs = ['2026-10-17T17:30:00Z']; // Sun 18 Oct 00:30 Bangkok
    expect(countSince(runs, weekStart(sat))).toBe(1);
    expect(weekDays(runs, sat).some(day => day.learned)).toBe(true);
    const nextSunday = Date.parse('2026-10-24T17:05:00Z'); // Sun 25 Oct 00:05 Bangkok: the 18th has left the strip
    expect(countSince(runs, weekStart(nextSunday))).toBe(0);
    expect(weekDays(runs, nextSunday).some(day => day.learned)).toBe(false);
  });
  it('counts the days with learning on the strip, in both languages', () => {
    expect(daysLearned(weekDays(['2026-10-23T03:00:00Z', '2026-10-23T05:00:00Z', '2026-10-20T03:00:00Z'], sat))).toBe(2);
    expect(familyEn.daysLearned(2)).toBe('Learned on 2 of the last 7 days');
    expect(familyTh.daysLearned(2)).toBe('เรียน 2 จาก 7 วันที่ผ่านมา');
  });
});

describe('Parent Home copy (rev 5)', () => {
  it('says the week counts with an English plural and the Thai unit after the number', () => {
    expect([familyEn.weekLessons(1).label, familyEn.weekLessons(2).label, familyEn.weekTries(1).label, familyEn.weekTries(37).label]).toEqual(['lesson finished', 'lessons finished', 'code try', 'code tries']);
    expect(`${familyTh.weekTries(37).label} ${familyTh.weekTries(37).value}`).toBe('ทดลองโค้ด 37 ครั้ง');
  });
  it('labels each day dot in the page’s language', () => {
    expect(familyEn.dayLearned('Tuesday 20 October')).toBe('Tuesday 20 October: learned');
    expect(familyTh.dayRest('จันทร์ 19 ต.ค.')).toBe('จันทร์ 19 ต.ค.: ไม่ได้เรียน');
  });
});
