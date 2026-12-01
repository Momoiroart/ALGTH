import { describe, expect, it } from 'vitest';
import { FEEL, addTrauma, ghostPath, holdCount, shakeAt, tierFor } from './gameFeel';

describe('trauma shake', () => {
  it('adds trauma, capped at 1, and decays to rest', () => {
    expect(addTrauma(0.9, 0.35)).toBe(1);
    const s1 = shakeAt({ trauma: 0.35, t: 0.1, calm: false });
    expect(Math.abs(s1.x) + Math.abs(s1.y)).toBeGreaterThan(0);
    // quadratic: half the trauma gives a quarter of the amplitude
    const big = shakeAt({ trauma: 1, t: 0.05, calm: false }), half = shakeAt({ trauma: .5, t: 0.05, calm: false });
    expect(Math.abs(half.x)).toBeCloseTo(Math.abs(big.x) / 4, 5);
  });
  it('never shakes in calm mode or at zero trauma', () => {
    expect(shakeAt({ trauma: 1, t: 0.2, calm: true })).toEqual({ x: 0, y: 0, rot: 0 });
    expect(shakeAt({ trauma: 0, t: 0.2, calm: false })).toEqual({ x: 0, y: 0, rot: 0 });
  });
});

describe('tiers', () => {
  it('keeps routine steps shake-free and gives impacts a short hit-stop', () => {
    expect(FEEL.small.trauma).toBe(0); expect(FEEL.small.hitStopMs).toBe(0);
    expect(FEEL.medium.trauma).toBeCloseTo(0.35); expect(FEEL.medium.hitStopMs).toBeGreaterThanOrEqual(60);
    expect(FEEL.medium.hitStopMs).toBeLessThanOrEqual(80);
    expect(FEEL.oops.trauma).toBeLessThan(FEEL.medium.trauma);
  });
  it('maps actions to tiers and switches every tier off when calm', () => {
    expect(tierFor('right')).toBe('small'); expect(tierFor('sword')).toBe('medium'); expect(tierFor('win')).toBe('large'); expect(tierFor('bump')).toBe('oops');
    expect(tierFor('sword', true)).toBe('calm'); expect(FEEL.calm.trauma).toBe(0); expect(FEEL.calm.hitStopMs).toBe(0);
  });
});

describe('drag and hold to repeat', () => {
  it('starts at 1 and ticks up every 320 ms while held, capped', () => {
    expect(holdCount(0, 8)).toBe(1); expect(holdCount(319, 8)).toBe(1); expect(holdCount(320, 8)).toBe(2);
    expect(holdCount(960, 8)).toBe(4); expect(holdCount(60_000, 8)).toBe(8); expect(holdCount(-5, 8)).toBe(1);
  });
});

describe('ghost path', () => {
  it('projects the knight forward one cell per repeat and stops at the board edge', () => {
    expect(ghostPath({ x: 0, y: 0 }, 'right', 3, 5, 5)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }]);
    expect(ghostPath({ x: 3, y: 1 }, 'right', 4, 5, 5)).toEqual([{ x: 4, y: 1 }]);
    expect(ghostPath({ x: 2, y: 2 }, 'up', 2, 5, 5)).toEqual([{ x: 2, y: 1 }, { x: 2, y: 0 }]);
  });
  it('draws nothing for an action that does not move', () => {
    expect(ghostPath({ x: 1, y: 1 }, 'sword', 3, 5, 5)).toEqual([]);
  });
});
