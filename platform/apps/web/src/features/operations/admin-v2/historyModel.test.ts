import { expect, it } from 'vitest';
import { defaultRange, historyErrorKey, nextCursor, shownCount, validId, validRange } from './historyModel';

it('checks a range the way the history reads do', () => {
  expect(validRange('2026-01-01', '2026-01-01')).toBe(true);
  expect(validRange('2025-01-01', '2026-02-04')).toBe(true); // 399 days
  expect(validRange('2025-01-01', '2026-02-05')).toBe(false); // 400 days
  expect(validRange('2026-02-01', '2026-01-31')).toBe(false);
  expect(validRange('1999-12-31', '2000-01-02')).toBe(false);
  expect(validRange('2099-12-01', '2100-01-01')).toBe(false);
  expect(validRange('2026-02-30', '2026-03-01')).toBe(false);
  expect(validRange('', '2026-03-01')).toBe(false);
});

it('defaults to six calendar months ending today', () => {
  expect(defaultRange('2026-10-24')).toEqual({ from: '2026-05-01', to: '2026-10-24' });
  expect(defaultRange('2026-03-31')).toEqual({ from: '2025-10-01', to: '2026-03-31' });
  const { from, to } = defaultRange('2026-12-31');
  expect(validRange(from, to)).toBe(true);
});

it('maps the reads\' refusals by SQLSTATE only', () => {
  expect(historyErrorKey({ code: '42501', message: 'Admin access denied' })).toBe('denied');
  expect(historyErrorKey({ code: '22023' })).toBe('invalid');
  expect(historyErrorKey({ code: '57014' })).toBeUndefined();
  expect(historyErrorKey(null)).toBeUndefined();
});

it('shows a blank recorded total as unknown, never 0', () => {
  expect(shownCount(null, 'unknown', 'en')).toBe('unknown');
  expect(shownCount(undefined, 'unknown', 'en')).toBe('unknown');
  expect(shownCount(0, 'unknown', 'en')).toBe('0');
  expect(shownCount(1200, '?', 'en')).toBe('1,200');
});

it('passes only lowercase uuids from the address bar and ends paging on a null next', () => {
  expect(validId('0b6e5c6e-1111-4222-8333-944455556666')).toBe(true);
  expect(validId('0B6E5C6E-1111-4222-8333-944455556666')).toBe(false);
  expect(validId('x')).toBe(false);
  expect(validId(null)).toBe(false);
  expect(nextCursor({ rows: [], next: null })).toBeUndefined();
  expect(nextCursor({ rows: [], next: { code: 'A', id: 'b' } })).toEqual({ code: 'A', id: 'b' });
});
