import { describe, expect, it } from 'vitest';
import { calendarMonthRange } from './calendarData';
describe('calendar query period', () => {
  it('bounds a leap month using Bangkok midnight rather than browser timezone', () => {
    expect(calendarMonthRange('2028-02')).toEqual({from:'2028-01-31T17:00:00.000Z',to:'2028-02-29T17:00:00.000Z'});
  });
  it('keeps the year transition exact', () => {
    expect(calendarMonthRange('2026-12')).toEqual({from:'2026-11-30T17:00:00.000Z',to:'2026-12-31T17:00:00.000Z'});
  });
  it('refuses malformed periods before querying', () => {
    for (const month of ['','2026-13','2026-00','Sep 2026']) expect(()=>calendarMonthRange(month)).toThrow();
  });
});
