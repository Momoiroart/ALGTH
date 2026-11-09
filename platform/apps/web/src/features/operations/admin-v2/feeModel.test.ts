import { expect, it } from 'vitest';
import { bangkokToday, classRounds, feeErrorKey, feeMeetings, feeMeetingTime, reversedIds, roundRows, type FeeChain, type FeeReceipt } from './feeModel';

const chain = (over: Partial<FeeChain>): FeeChain => ({ id: 'c', chain_id: 'c', student_id: 's1', class_id: 'k', round_number: 1, session_id: null, revision: 1,
  status: 'open', amount: 10, discount_code: null, received: 0, due: 10, state: 'unpaid', receipts: [], ...over });
const receipt = (id: string, reverses: string | null = null): FeeReceipt => ({ id, amount: 1, received_on: '2026-10-01', method: 'cash', slip_id: null,
  reverses, reason: null, recorded_at: '2026-10-01T00:00:00Z', check_result: null, check_reason: null });

it('lists the class rounds once, oldest first, ignoring other classes and meetings with no round', () => {
  const sessions = [{ class_id: 'k', round_number: 2 }, { class_id: 'k', round_number: 1 }, { class_id: 'k', round_number: 2 },
    { class_id: 'k', round_number: null }, { class_id: 'other', round_number: 5 }];
  expect(classRounds('k', { sessions })).toEqual([1, 2]);
});

it('gives each pupil the round charge and their meeting charges only', () => {
  const rows = roundRows({ pupils: [{ student_id: 's1', display_name: 'A', choice: true }, { student_id: 's2', display_name: 'B', choice: null }],
    charges: [chain({ id: 'r1' }), chain({ id: 'm1', session_id: 'x', round_number: null }), chain({ id: 'r2', student_id: 's2' })] });
  expect(rows.map(r => [r.roundCharge?.id, r.sessionCharges.map(c => c.id)])).toEqual([['r1', ['m1']], ['r2', []]]);
});

const meeting = { id: 'm1', class_id: 'k', round_number: 1, kind: 'private', status: 'scheduled', starts_at: '2026-11-09T02:00:00Z', ends_at: '2026-11-09T03:00:00Z' };
it('offers only uncharged private/intro meetings in the selected existing round, in time order', () => {
  const data = { sessions: [
    { ...meeting, id: 'later', kind: 'intro', starts_at: '2026-11-10T02:00:00Z', ends_at: '2026-11-10T03:00:00Z' }, meeting,
    ...['makeup', 'catchup', 'weekly', 'group'].map(kind => ({ ...meeting, id: kind, kind })),
    { ...meeting, id: 'cancelled', status: 'cancelled' }, { ...meeting, id: 'other', class_id: 'other' },
    { ...meeting, id: 'no-round', round_number: null }, { ...meeting, id: 'round-2', round_number: 2 },
    { ...meeting, id: 'imported' }, { ...meeting, id: 'invalid', starts_at: 'bad' },
    { ...meeting, id: 'reversed', ends_at: '2026-11-09T01:00:00Z' },
    { ...meeting, id: 'void' }, { ...meeting, id: 'paid' },
  ], teaching_logs: [{ session_id: 'imported', status: 'imported' }] };
  const charges = [chain({ session_id: 'void', status: 'void', round_number: null }), chain({ session_id: 'paid', state: 'paid', round_number: null }),
    chain({ student_id: 's2', session_id: 'm1' }), chain({})];
  expect(feeMeetings('k', 1, 's1', data, charges).map(s => s.id)).toEqual(['m1', 'later']);
  for (const round of [0, -1, 1.5, 10000, NaN]) expect(feeMeetings('k', round, 's1', data, charges)).toEqual([]);
  expect(data.sessions[0].id).toBe('later');
});

it('never offers a teacher-recorded extra meeting, even when it copies private/intro and the current round', () => {
  const data = { sessions: [meeting, { ...meeting, id: 'extra', unscheduled: true }, { ...meeting, id: 'extra-intro', kind: 'intro', unscheduled: true },
    { ...meeting, id: 'booked', unscheduled: false }], teaching_logs: [] };
  expect(feeMeetings('k', 1, 's1', data, []).map(s => s.id)).toEqual(['booked', 'm1']);
});

it('formats exact Bangkok times and Thai Buddhist dates, including midnight spans', () => {
  expect(feeMeetingTime(meeting.starts_at, meeting.ends_at, 'en')).toBe('9 November 2026 · 09:00–10:00');
  expect(feeMeetingTime(meeting.starts_at, meeting.ends_at, 'th')).toBe('9 พฤศจิกายน 2569 · 09:00–10:00');
  expect(feeMeetingTime('2026-11-09T16:30:00Z', '2026-11-09T17:30:00Z', 'en')).toBe('9 November 2026 · 23:30–10 November 2026 · 00:30');
  expect(feeMeetingTime('bad', meeting.ends_at, 'en')).toBeNull();
  expect(feeMeetingTime(meeting.starts_at, meeting.starts_at, 'th')).toBeNull();
});

it('marks a receipt reversed once a reversal names it', () => {
  expect([...reversedIds([receipt('a'), receipt('b'), receipt('z', 'a')])]).toEqual(['a']);
});

it('takes today in Bangkok, a day ahead of UTC late in the evening', () => {
  expect(bangkokToday(new Date('2026-10-23T18:30:00Z'))).toBe('2026-10-24');
});

it('maps the fee refusals by their fixed text and leaves others to the general message', () => {
  expect(feeErrorKey({ message: 'No price', code: '22023' })).toBe('noPrice');
  expect(feeErrorKey({ message: 'Already reversed' })).toBe('alreadyReversed');
  expect(feeErrorKey({ message: 'something else' })).toBeUndefined();
  expect(feeErrorKey(null)).toBeUndefined();
});
