import { describe, expect, it } from 'vitest';
import { demoCount, demoLines, demoTotal, demoStepMs } from './demo';

describe('isolated pre-login toy programs', () => {
  it('bounds the only editable value and keeps each teaching sequence bounded', () => {
    for (const station of [1, 2, 3]) for (const input of [-100, 0, 1, 2.4, 3, 5, 100, NaN]) {
      const count = demoCount(input), steps = demoTotal(station, count);
      expect(count).toBeGreaterThanOrEqual(1); expect(count).toBeLessThanOrEqual(5);
      // Two rows of five full planting strokes take at most 32 seconds; other toys retain their cap.
      expect(steps * demoStepMs(station)).toBeLessThanOrEqual(station === 2 ? 32000 : 26000); expect(demoLines(station, count)).toHaveLength(3);
    }
  });
  it('counts nested rows separately and makes array indices start at zero', () => {
    expect(demoTotal(2, 5)).toBe(10);
    expect(demoLines(3, 3)[0]).toBe('cars = [0, 1, 2];');
    expect(demoLines(1, 5)[0]).toContain('i <= 5');
  });
});
