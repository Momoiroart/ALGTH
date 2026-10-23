import { expect, it } from 'vitest';
import { slipDate, slipEn, slipTh } from './copy';

it('keeps malformed upload dates from crashing slip surfaces in both languages', () => {
  for (const value of ['', 'not-a-date', '99999999999999999']) {
    expect(slipDate(value, 'en')).toBe(slipEn.check.unknown);
    expect(slipDate(value, 'th')).toBe(slipTh.check.unknown);
  }
  expect(slipDate('2026-11-07T04:00:00Z', 'en')).toContain('11:00');
});
