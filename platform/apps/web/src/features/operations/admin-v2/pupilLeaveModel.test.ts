import { expect, it } from 'vitest';
import { canHaveLeave, groupByClass, hostCandidates, leaveCandidates, leaveErrorKey, leaveErrors, leavesFor, readVisitors } from './pupilLeaveModel';
import { pupilLeaveEn, pupilLeaveTh } from './pupilLeave.i18n';
import type { ClassReplacements, PupilLeave } from './replacementModel';

const now = Date.parse('2026-11-10T00:00:00Z');
const lesson = { id: 'o', class_id: 'k', round_number: 1, kind: 'weekly', status: 'scheduled', unscheduled: false,
  starts_at: '2026-11-10T02:00:00Z', ends_at: '2026-11-10T03:00:00Z' };
const leave: PupilLeave = { id: 'l1', student_id: 's1', display_name: 'Pupil A', original_id: 'o', host_id: null, state: 'pending', marked_present: false };
const none: ClassReplacements = { links: [], closures: [], leaves: [] };
const members = [{ class_id: 'k', student_id: 's1' }, { class_id: 'k', student_id: 's2' }, { class_id: 'k', student_id: 's2' },
  { class_id: 'other', student_id: 's3' }, { class_id: 'k', student_id: null }, { class_id: 'member-class', student_id: 's1' }];

it('15c (L5): shows Pupil leave only for a booked timetabled class lesson with a round that is not itself a make-up', () => {
  expect(canHaveLeave(lesson)).toBe(true);
  expect(canHaveLeave(undefined)).toBe(false);
  for (const over of [{ status: 'cancelled' }, { unscheduled: true }, { kind: 'makeup' }, { kind: 'catchup' }, { class_id: null }, { class_id: '' },
    { round_number: null }, { round_number: 1.5 }])
    expect(canHaveLeave({ ...lesson, ...over }), JSON.stringify(over)).toBe(false);
});

it('15c: lists this lesson’s leaves and offers only the class’s pupils who are not on leave from it, once each', () => {
  const leaves = [leave, { ...leave, id: 'l9', original_id: 'elsewhere', student_id: 's2' }];
  expect(leavesFor(lesson, { ...none, leaves }).map(l => l.id)).toEqual(['l1']);
  expect(leaveCandidates(lesson, members, [leave])).toEqual(['s2']);
  expect(leaveCandidates(lesson, members, [])).toEqual(['s1', 's2']);
});

it('15c: offers make-up meetings of the own class (not linked) and lessons of classes the pupil is not in; own class first, then by start', () => {
  const at = (id: string, over: Record<string, unknown>) => ({ ...lesson, id, ...over });
  const sessions = [lesson,
    at('own-makeup-late', { kind: 'makeup', starts_at: '2026-11-14T02:00:00Z', ends_at: '2026-11-14T03:00:00Z' }),
    at('own-makeup', { kind: 'makeup', starts_at: '2026-11-13T02:00:00Z', ends_at: '2026-11-13T03:00:00Z' }),
    at('own-weekly', { starts_at: '2026-11-12T02:00:00Z', ends_at: '2026-11-12T03:00:00Z' }),
    at('own-linked', { kind: 'makeup', starts_at: '2026-11-12T02:00:00Z', ends_at: '2026-11-12T03:00:00Z' }),
    at('other-lesson', { class_id: 'other', starts_at: '2026-11-11T02:00:00Z', ends_at: '2026-11-11T03:00:00Z' }),
    at('member-lesson', { class_id: 'member-class', starts_at: '2026-11-11T02:00:00Z', ends_at: '2026-11-11T03:00:00Z' }),
    at('ended', { class_id: 'other', starts_at: '2026-11-09T02:00:00Z', ends_at: '2026-11-09T03:00:00Z' }),
    at('bad-end', { class_id: 'other', ends_at: 'bad' }),
    at('cancelled', { class_id: 'other', status: 'cancelled' }),
    at('extra', { class_id: 'other', unscheduled: true }),
    at('no-class', { class_id: null }),
    ...['catchup', 'private', 'intro'].map(kind => at(`kind-${kind}`, { class_id: 'other', kind })),
    at('current-host', { class_id: 'other' })];
  const replacements = { ...none, links: [{ original_id: 'x', successor_id: 'own-linked', owed: false }] };
  expect(hostCandidates(leave, lesson, sessions, members, replacements, now).map(s => s.id))
    .toEqual(['own-makeup', 'own-makeup-late', 'current-host', 'other-lesson']);
  expect(hostCandidates({ ...leave, host_id: 'current-host' }, lesson, sessions, members, replacements, now).map(s => s.id))
    .toEqual(['own-makeup', 'own-makeup-late', 'other-lesson']);
});

it('15c: groups the host choices by class in their order', () => {
  const meetings = [{ id: 'a', class_id: 'k' }, { id: 'b', class_id: 'k' }, { id: 'c', class_id: 'z' }];
  expect(groupByClass(meetings)).toEqual([{ classId: 'k', meetings: meetings.slice(0, 2) }, { classId: 'z', meetings: [meetings[2]] }]);
  expect(groupByClass([])).toEqual([]);
});

it('15c: words each server refusal and never matches inherited names', () => {
  expect(leaveErrorKey({ message: 'This pupil already has leave for this lesson' })).toBe('duplicate');
  expect(leaveErrorKey({ message: 'Unbook the make-up first' })).toBe('unbookFirst');
  expect(leaveErrorKey({ message: 'Leave unavailable' })).toBe('changed');
  for (const message of ['toString', 'constructor', 'something else', undefined]) expect(leaveErrorKey({ message })).toBeUndefined();
  expect(leaveErrorKey(null)).toBeUndefined();
  for (const key of new Set(Object.values(leaveErrors))) { expect(pupilLeaveEn.errors[key]).toBeTruthy(); expect(pupilLeaveTh.errors[key]).toBeTruthy(); }
});

it('15c: every refusal tells the admin nothing was saved, in both languages, and the questions name the pupil', () => {
  for (const text of Object.values(pupilLeaveEn.errors)) expect(text).toMatch(/Nothing was saved\.$/);
  for (const text of Object.values(pupilLeaveTh.errors)) expect(text).toMatch(/ระบบยังไม่ได้บันทึก$/);
  expect(Object.keys(pupilLeaveTh).sort()).toEqual(Object.keys(pupilLeaveEn).sort());
  expect(Object.keys(pupilLeaveTh.errors).sort()).toEqual(Object.keys(pupilLeaveEn.errors).sort());
  for (const copy of [pupilLeaveEn, pupilLeaveTh]) {
    expect(copy.askClose('Pupil A')).toContain('Pupil A'); expect(copy.askWithdraw('Pupil A')).toContain('Pupil A');
    expect(copy.askUnbook('Pupil A', 'Make-up · 13 Nov')).toContain('Make-up · 13 Nov');
  }
});

it('15c (L6): reads the visitors tolerantly, pupil ID and name only', () => {
  expect(readVisitors(null)).toEqual([]);
  expect(readVisitors([{ student_id: 's1', display_name: 'Pupil A', class_id: 'k' }, { student_id: 's2', display_name: 3 }, { display_name: 'x' }, null]))
    .toEqual([{ student_id: 's1', display_name: 'Pupil A' }, { student_id: 's2', display_name: null }]);
});
