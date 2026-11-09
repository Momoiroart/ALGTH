import { expect, it } from 'vitest';
import { bangkokToday, classRounds, feeDate, feeErrorKey, feeMeetings, feeMeetingTime, feeSlipChoices, feeSlipDefaults, heldMeetings, reversedIds, roundRows,
  type FeeChain, type FeeReceipt, type FeeSlip } from './feeModel';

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
  expect(feeErrorKey({ message: 'Slip not usable' })).toBe('slipNotUsable');
  expect(feeErrorKey({ message: 'Slip already recorded' })).toBe('slipUsed');
  // O47 (A2b r2.3) holds: each 55000 refusal has its own screen message.
  expect(feeErrorKey({ message: 'Replacement pending', code: '55000' })).toBe('replacementPending');
  expect(feeErrorKey({ message: 'Already included in the round', code: '55000' })).toBe('includedInRound');
  expect(feeErrorKey({ message: 'Teacher-added meeting on hold', code: '55000' })).toBe('teacherAddedHold');
  expect(feeErrorKey({ message: 'Separate make-up charge on hold', code: '55000' })).toBe('makeupHold');
  // Cards 3a and 4c (migration 20261110010000).
  expect(feeErrorKey({ message: 'Included in the round at no extra charge' })).toBe('includedNoCharge');
  expect(feeErrorKey({ message: 'Only a private, make-up or intro meeting can be charged separately' })).toBe('separateKinds');
  expect(feeErrorKey({ message: 'Link it as a replacement or book a pupil\'s make-up instead' })).toBe('linkInstead');
  expect(feeErrorKey({ message: 'Already decided. Withdraw it first.' })).toBe('alreadyDecided');
  expect(feeErrorKey({ message: 'No decision is recorded for this meeting' })).toBe('noDecision');
  expect(feeErrorKey({ message: 'Meeting already charged' })).toBe('meetingCharged');
  for (const message of ['toString', 'constructor', '__proto__']) expect(feeErrorKey({ message })).toBeUndefined();
});

it('cards 3a and 4c: offers a make-up or teacher-added meeting for a charge only once confirmed separate, and never a linked replacement', () => {
  const data = { sessions: [meeting,
    { ...meeting, id: 'makeup', kind: 'makeup', starts_at: '2026-11-11T02:00:00Z', ends_at: '2026-11-11T03:00:00Z' },
    { ...meeting, id: 'makeup-held', kind: 'makeup' },
    { ...meeting, id: 'extra', unscheduled: true, starts_at: '2026-11-12T02:00:00Z', ends_at: '2026-11-12T03:00:00Z' },
    { ...meeting, id: 'extra-included', unscheduled: true },
    { ...meeting, id: 'linked-private' },
  ], teaching_logs: [] };
  const fee = { decisions: [{ session_id: 'makeup', decision: 'separate' as const }, { session_id: 'extra', decision: 'separate' as const },
    { session_id: 'extra-included', decision: 'included' as const }], linked: ['linked-private'] };
  expect(feeMeetings('k', 1, 's1', data, [], fee).map(s => s.id)).toEqual(['m1', 'makeup', 'extra']);
  // Older payloads have no decisions: every held meeting stays out.
  expect(feeMeetings('k', 1, 's1', data, []).map(s => s.id)).toEqual(['linked-private', 'm1']);
});

it('cards 3a and 4c: lists held meetings with only the actions decide_meeting_charge allows', () => {
  const data = { sessions: [meeting,
    { ...meeting, id: 'makeup', kind: 'makeup', starts_at: '2026-11-09T01:00:00Z' },
    { ...meeting, id: 'extra-weekly', kind: 'weekly', unscheduled: true },
    { ...meeting, id: 'extra-private', unscheduled: true },
    { ...meeting, id: 'decided', kind: 'makeup' }, { ...meeting, id: 'charged', unscheduled: true },
    { ...meeting, id: 'linked', kind: 'makeup' },
    { ...meeting, id: 'cancelled', kind: 'makeup', status: 'cancelled' }, { ...meeting, id: 'round-2', kind: 'makeup', round_number: 2 },
  ] };
  const fee = { pupils: [], charges: [chain({ id: 'x', session_id: 'charged', status: 'void', round_number: null })],
    decisions: [{ session_id: 'decided', decision: 'separate' as const }, { session_id: 'charged', decision: 'included' as const }], linked: ['linked'] };
  const held = heldMeetings('k', 1, data, fee);
  const view = Object.fromEntries(held.map(h => [h.id, [h.source, h.state, h.canSeparate, h.canInclude, h.canWithdraw, h.charged]]));
  expect(held[0].id).toBe('makeup');
  expect(view).toEqual({
    makeup: ['makeup', 'hold', true, false, false, false],
    'extra-weekly': ['teacher', 'hold', false, true, false, false],
    'extra-private': ['teacher', 'hold', true, true, false, false],
    decided: ['makeup', 'separate', false, false, true, false],
    charged: ['teacher', 'included', false, false, false, true],
    linked: ['makeup', 'linked', false, false, false, false],
  });
  expect(heldMeetings('k', 1.5, data, fee)).toEqual([]);
});

const slip = (over: Partial<FeeSlip> = {}): FeeSlip => ({ id: 'slip', session_id: 'm1', student_id: 's1', status: 'accepted', uploaded_at: '2026-11-09T03:00:00Z',
  check: { verdict: 'valid', amount: 1500, transferred_at: '2026-11-08T17:30:00Z', amount_match: true, receiver_match: true, reused_of: null }, ...over });
const rounds = [meeting, { ...meeting, id: 'm2' }, { ...meeting, id: 'own', kind: 'private' }, { ...meeting, id: 'r2', round_number: 2 }, { ...meeting, id: 'k2', class_id: 'other' }];

it('A3: offers a round charge only accepted slips of the same pupil, class and round, leaving meetings with their own open charge', () => {
  const round = chain({ id: 'r', chain_id: 'r' }), own = chain({ id: 'o', chain_id: 'o', session_id: 'own', round_number: null });
  const slips = [slip({ id: 'b', uploaded_at: '2026-11-09T04:00:00Z' }), slip({ id: 'a', session_id: 'm2' }),
    slip({ id: 'submitted', status: 'submitted' }), slip({ id: 'rejected', status: 'rejected' }), slip({ id: 'other-pupil', student_id: 's2' }),
    slip({ id: 'own-meeting', session_id: 'own' }), slip({ id: 'round-2', session_id: 'r2' }), slip({ id: 'other-class', session_id: 'k2' }),
    slip({ id: 'unknown-meeting', session_id: 'gone' })];
  expect(feeSlipChoices(round, slips, rounds, [round, own]).map(s => s.id)).toEqual(['a', 'b']);
  // A void meeting charge no longer takes its meeting's slips, so the round charge may (as fee_private.slip_due).
  expect(feeSlipChoices(round, slips, rounds, [round, { ...own, status: 'void' }]).map(s => s.id)).toContain('own-meeting');
});

it('A3: offers a meeting charge only its own meeting slips, and no slip already on a receipt, reversed or not', () => {
  const own = chain({ id: 'o', chain_id: 'o', session_id: 'own', round_number: null });
  const round = chain({ id: 'r', chain_id: 'r', receipts: [{ ...receipt('x'), slip_id: 'used-on-round' }, { ...receipt('y', 'x'), slip_id: null }] });
  const slips = [slip({ id: 'mine', session_id: 'own' }), slip({ id: 'used-on-round', session_id: 'own' }), slip({ id: 'round', session_id: 'm1' })];
  expect(feeSlipChoices(own, slips, rounds, [round, own]).map(s => s.id)).toEqual(['mine']);
});

it('A3: fills amount and Bangkok date only from a valid check with values the server accepts', () => {
  expect(feeSlipDefaults(slip(), '2026-11-09')).toEqual({ amount: '1500.00', date: '2026-11-09' });
  for (const verdict of ['invalid', 'not_found', 'not_checked'] as const)
    expect(feeSlipDefaults(slip({ check: { ...slip().check!, verdict } }), '2026-11-09'), verdict).toEqual({ amount: '', date: '' });
  expect(feeSlipDefaults(slip({ check: null }), '2026-11-09')).toEqual({ amount: '', date: '' });
  for (const amount of [0, -5, 10.005, Number.NaN, null])
    expect(feeSlipDefaults(slip({ check: { ...slip().check!, amount } }), '2026-11-09').amount, String(amount)).toBe('');
  expect(feeSlipDefaults(slip({ check: { ...slip().check!, amount: 99.9 } }), '2026-11-09').amount).toBe('99.90');
  for (const transferred_at of ['2026-11-10T00:00:00Z', '2019-12-31T00:00:00Z', 'bad', null])
    expect(feeSlipDefaults(slip({ check: { ...slip().check!, transferred_at } }), '2026-11-09'), String(transferred_at)).toEqual({ amount: '1500.00', date: '' });
});

it('A3: names a slip by its Bangkok send time in both languages', () => {
  expect(feeDate('2026-11-09T03:00:00Z', 'en')).toBe('9 November 2026 · 10:00');
  expect(feeDate('2026-11-09T03:00:00Z', 'th')).toBe('9 พฤศจิกายน 2569 · 10:00');
  expect(feeDate('bad', 'en')).toBeNull();
});
