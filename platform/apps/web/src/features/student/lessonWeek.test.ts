import { describe, expect, it } from 'vitest';
import { lessonWeek } from './highlights';

// Friday 23 October 2026, local time.
const now = new Date(2026, 9, 23, 22, 0);
const at = (day: number, hour = 10) => new Date(2026, 9, day, hour).toISOString();

describe('the lobby week (lessonWeek)', () => {
  it('starts on Monday and marks today', () => {
    expect(lessonWeek([], now)).toEqual({ on: Array(7).fill(false), today: 4, count: 0 });
    expect(lessonWeek([], new Date(2026, 9, 25)).today).toBe(6);
    expect(lessonWeek([], new Date(2026, 9, 19)).today).toBe(0);
  });

  it('ticks each day with a finished lesson once and counts days, not lessons', () => {
    const week = lessonWeek([at(20), at(20, 18), at(23, 0), at(23, 23)], now);
    expect(week.on).toEqual([false, true, false, false, true, false, false]);
    expect(week.count).toBe(2);
  });

  it('leaves out last week and later days', () => {
    expect(lessonWeek([at(18, 23), at(26, 1)], now).count).toBe(0);
    expect(lessonWeek([at(18, 23), at(19)], new Date(2026, 9, 19, 12))).toEqual({ on: [true, false, false, false, false, false, false], today: 0, count: 1 });
  });
});
