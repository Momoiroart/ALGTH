import { describe, expect, it } from 'vitest';
import { periodTimeline, shares, statusCounts } from './payModel';

describe('pay visuals', () => {
  it('places today inside the pay period and counts days to payday', () => {
    expect(periodTimeline('2026-09-16', '2026-09-30', '2026-10-01', '2026-09-16')).toEqual({ progress: 1 / 15, daysToPayday: 15 });
    expect(periodTimeline('2026-09-16', '2026-09-30', '2026-10-01', '2026-09-30')).toEqual({ progress: 1, daysToPayday: 1 });
    expect(periodTimeline('2026-09-16', '2026-09-30', '2026-10-01', '2026-10-03')).toEqual({ progress: 1, daysToPayday: -2 });
  });
  it('turns amounts into bar widths without dividing by zero', () => {
    expect(shares([1200, 0])).toEqual([100, 0]);
    expect(shares([300, 100])).toEqual([75, 25]);
    expect(shares([0, 0])).toEqual([0, 0]);
  });
  it('counts reports per status in display order', () => {
    expect(statusCounts([{ status: 'approved' }, { status: 'draft' }, { status: 'approved' }, { status: 'rejected' }]).map(s => s.count)).toEqual([2, 0, 1, 1, 0]);
  });
});
