import { expect, it } from 'vitest';
import { canHaveReplacement, readReplacements, replacementCandidates, replacementErrorKey, replacementState, type ClassReplacements } from './replacementModel';
import { replacementEn, replacementTh } from './replacement.i18n';

const none: ClassReplacements = { links: [], closures: [], leaves: [] };
const lesson = { id: 'o', class_id: 'k', round_number: 1, kind: 'weekly', status: 'cancelled', unscheduled: false,
  cancelled_at: '2026-11-09T02:00:00Z', created_at: '2026-10-01T00:00:00Z', starts_at: '2026-11-10T02:00:00Z', ends_at: '2026-11-10T03:00:00Z' };
const booked = { ...lesson, id: 'b', status: 'scheduled', cancelled_at: null, created_at: '2026-11-09T03:00:00Z', starts_at: '2026-11-12T02:00:00Z' };

it('card 1a: shows the Replacement section only for a cancelled timetabled lesson of a class round that replaces nothing', () => {
  expect(canHaveReplacement(lesson)).toBe(true);
  expect(canHaveReplacement(undefined)).toBe(false);
  for (const over of [{ status: 'scheduled' }, { unscheduled: true }, { kind: 'makeup' }, { kind: 'catchup' }, { class_id: null }, { class_id: '' },
    { round_number: null }, { round_number: 1.5 }])
    expect(canHaveReplacement({ ...lesson, ...over }), JSON.stringify(over)).toBe(false);
  // A cancelled meeting that is itself a replacement (owed) belongs to its original's section.
  expect(canHaveReplacement(lesson, { links: [{ original_id: 'x', successor_id: 'o', owed: true }], closures: [], leaves: [] })).toBe(false);
  expect(canHaveReplacement(lesson, { links: [{ original_id: 'o', successor_id: 'b', owed: false }], closures: [], leaves: [] })).toBe(true);
});

it('card 1a: offers meetings of the same class and round, booked after the cancellation, of the same type or a make-up, in time order', () => {
  const sessions = [lesson, booked,
    { ...booked, id: 'a-makeup', kind: 'makeup', starts_at: '2026-11-11T02:00:00Z' },
    { ...booked, id: 'same-time', starts_at: booked.starts_at },
    { ...booked, id: 'other-kind', kind: 'private' }, { ...booked, id: 'other-class', class_id: 'z' }, { ...booked, id: 'other-round', round_number: 2 },
    { ...booked, id: 'cancelled', status: 'cancelled' }, { ...booked, id: 'extra', unscheduled: true },
    { ...booked, id: 'before', created_at: '2026-11-09T01:59:59Z' }, { ...booked, id: 'at', created_at: lesson.cancelled_at, starts_at: '2026-11-13T02:00:00Z' },
    { ...booked, id: 'no-created', created_at: null }, { ...booked, id: 'taken' }, { ...booked, id: 'original-elsewhere' }];
  const taken = { links: [{ original_id: 'other', successor_id: 'taken', owed: false }, { original_id: 'original-elsewhere', successor_id: 'q', owed: false }], closures: [], leaves: [] };
  expect(replacementCandidates(lesson, sessions, taken).map(s => s.id)).toEqual(['a-makeup', 'b', 'same-time', 'at']);
  // The server refuses every link without a cancellation time, so the screen offers none.
  for (const cancelled_at of [null, 'bad']) expect(replacementCandidates({ ...lesson, cancelled_at }, sessions, none)).toEqual([]);
});

it('card 1a: reads the lesson as linked (owed when its replacement was cancelled after charging), closed, or pending', () => {
  const sessions = [lesson, booked];
  expect(replacementState(lesson, sessions, { links: [{ original_id: 'o', successor_id: 'b', owed: false }], closures: [], leaves: [] }))
    .toEqual({ kind: 'linked', successor: booked, successorId: 'b', owed: false });
  expect(replacementState(lesson, sessions, { links: [{ original_id: 'o', successor_id: 'gone', owed: true }], closures: [], leaves: [] }))
    .toEqual({ kind: 'linked', successor: undefined, successorId: 'gone', owed: true });
  expect(replacementState(lesson, sessions, { links: [], closures: ['o'], leaves: [] })).toEqual({ kind: 'closed' });
  expect(replacementState(lesson, sessions, none)).toEqual({ kind: 'pending', candidates: [booked] });
});

it('card 1a: reads the server answer tolerantly', () => {
  expect(readReplacements(null)).toEqual(none);
  expect(readReplacements('x')).toEqual(none);
  expect(readReplacements({ links: [{ original_id: 'o', successor_id: 'b' }, { original_id: 'o' }, null, { original_id: 'p', successor_id: 'c', owed: 'yes' },
    { original_id: 'q', successor_id: 'd', owed: true }], closures: ['c1', 2, null] })).toEqual({
    links: [{ original_id: 'o', successor_id: 'b', owed: false }, { original_id: 'p', successor_id: 'c', owed: false }, { original_id: 'q', successor_id: 'd', owed: true }],
    closures: ['c1'], leaves: [] });
});

it('15c: reads the pupils’ leaves tolerantly, dropping rows with a missing ID or an unknown state', () => {
  const good = { id: 'l1', student_id: 's1', display_name: 'Pupil A', original_id: 'o', host_id: 'h', state: 'booked', marked_present: true };
  expect(readReplacements({ links: [], closures: [], leaves: [good, { ...good, id: 'l2', display_name: 7, host_id: 3, state: 'pending', marked_present: 'yes' },
    { ...good, id: 'l3', state: 'lost' }, { ...good, id: null }, { ...good, id: 'l4', student_id: 5 }, null] }).leaves).toEqual([
    { id: 'l1', student_id: 's1', display_name: 'Pupil A', original_id: 'o', host_id: 'h', state: 'booked', marked_present: true },
    { id: 'l2', student_id: 's1', display_name: null, original_id: 'o', host_id: null, state: 'pending', marked_present: false }]);
  expect(readReplacements({ links: [], closures: [], leaves: 'x' }).leaves).toEqual([]);
});

it('card 1a: words each server refusal and never matches inherited names', () => {
  expect(replacementErrorKey({ message: 'A lesson cannot replace itself' })).toBe('self');
  expect(replacementErrorKey({ message: 'Round already charged', code: '55000' })).toBe('roundCharged');
  expect(replacementErrorKey({ message: 'Confirmed as a separate paid class. Withdraw that first.' })).toBe('decided');
  expect(replacementErrorKey({ message: 'Not found' })).toBe('changed');
  expect(replacementErrorKey({ message: 'Session unavailable' })).toBe('changed');
  expect(replacementErrorKey({ message: 'A pupil\'s make-up is booked in this meeting. Unbook it first.' })).toBe('visitorBooked');
  for (const message of ['toString', 'constructor', 'something else', undefined]) expect(replacementErrorKey({ message })).toBeUndefined();
  expect(replacementErrorKey(null)).toBeUndefined();
});

it('card 1a: every refusal tells the admin nothing was saved, in both languages', () => {
  for (const text of Object.values(replacementEn.errors)) expect(text).toMatch(/Nothing was saved\.$/);
  for (const text of Object.values(replacementTh.errors)) expect(text).toMatch(/ระบบยังไม่ได้บันทึก$/);
  expect(Object.keys(replacementTh.errors).sort()).toEqual(Object.keys(replacementEn.errors).sort());
  expect(replacementEn.askClose('Weekly · 10 Nov')).toContain('Weekly · 10 Nov');
  expect(replacementTh.askUnlink('Make-up · 11 Nov')).toContain('Make-up · 11 Nov');
});
