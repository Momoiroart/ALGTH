import { expect, it } from 'vitest';
import { bangkokToday, classRounds, feeErrorKey, reversedIds, roundRows, type FeeChain, type FeeReceipt } from './feeModel';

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
