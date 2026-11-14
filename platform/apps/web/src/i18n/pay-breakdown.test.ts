import { describe, expect, it } from 'vitest';
import { PAY_REASONS, PAY_STATES, SCHEDULE_KINDS, scheduleModeOf, type BankBlockReason } from '../../../../packages/pay/src/breakdown';
import { payBreakdownEn } from './pay-breakdown.en';
import { payBreakdownTh } from './pay-breakdown.th';

type Tree = { [key: string]: string | Tree };
const leaves = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value] as [string, string]] : leaves(value, `${prefix}${key}.`));

const en = leaves(payBreakdownEn as unknown as Tree);
const th = leaves(payBreakdownTh as unknown as Tree);
const BANK_BLOCKERS: BankBlockReason[] = ['unpriced', 'pending', 'other-period', 'duplicate-teacher'];

describe('pay breakdown words (TH + EN)', () => {
  it('both languages have exactly the same keys', () => {
    expect(th.map(([k]) => k)).toEqual(en.map(([k]) => k));
  });

  it('every pay state, schedule mode, reason and bank blocker has words in both languages', () => {
    for (const copy of [payBreakdownEn, payBreakdownTh]) {
      for (const state of PAY_STATES) expect(copy.states[state]).toBeTruthy();
      for (const kind of SCHEDULE_KINDS) expect(copy.modes[scheduleModeOf(kind)]).toBeTruthy();
      for (const reason of PAY_REASONS) expect(copy.reasons[reason]).toBeTruthy();
      for (const blocker of BANK_BLOCKERS) expect(copy.bank.blockers[blocker]).toBeTruthy();
      expect(copy.otherReason).toBeTruthy();
    }
    expect(Object.keys(payBreakdownEn.reasons).sort()).toEqual([...PAY_REASONS].sort());
    expect(Object.keys(payBreakdownEn.states).sort()).toEqual([...PAY_STATES].sort());
  });

  it('no line is empty, broken or a question mark placeholder', () => {
    for (const [key, value] of [...en, ...th]) {
      expect(value.trim(), key).not.toBe('');
      expect(value, key).not.toMatch(/[?�]/);
    }
  });

  it('every Thai line is written in Thai', () => {
    for (const [key, value] of th) expect(value, key).toMatch(/[฀-๿]/);
  });

  it('placeholders match between languages', () => {
    const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    const thByKey = new Map(th);
    for (const [key, value] of en) expect(slots(thByKey.get(key) ?? ''), key).toEqual(slots(value));
  });

  it('Thai copy stays neutral (no polite particles)', () => {
    for (const [key, value] of th) expect(value, key).not.toMatch(/ค่ะ|ครับ|นะคะ/);
  });
});
