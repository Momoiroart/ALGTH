import { describe, expect, it } from 'vitest';
import { DPR_CAP, StageQuality, lowerTier, p95, probeTier } from './quality.ts';

const frames = (ms: number) => Array.from({ length: 60 }, () => ms);

describe('shared quality tiers (motion plan §4.1; moved from the journey, GPT P1)', () => {
  it('probes High only on strong hardware that also holds 55 fps, Low on touch or slow frames, Lite when unmeasurable', () => {
    expect(probeTier(frames(10), false, 8, 8)).toBe('high');
    expect(probeTier(frames(20), false, 8, 8)).toBe('medium');
    expect(probeTier(frames(10), false, 4, undefined)).toBe('medium');
    expect(probeTier(frames(10), true, 8, 8)).toBe('low');
    expect(probeTier(frames(30), false, 8, 8)).toBe('low');
    expect(probeTier(frames(150), false, 8, 8)).toBe('lite');
    expect(probeTier(frames(10).slice(0, 10), true, 8, 8)).toBe('low');
    expect([DPR_CAP.high, DPR_CAP.medium, DPR_CAP.low, DPR_CAP.lite]).toEqual([1.5, 1.25, 1, 1]);
    expect([lowerTier('high'), lowerTier('medium'), lowerTier('low'), lowerTier('lite')]).toEqual(['medium', 'low', 'low', 'lite']);
    expect([p95([]), p95([5]), p95(Array.from({ length: 100 }, (_, k) => k + 1))]).toEqual([0, 5, 96]);
  });
  it('keeps one ceiling per page that only drops: slow busy frames for 2 s step it down once', () => {
    const quality = new StageQuality();
    expect(quality.recordBusy(40)).toBe(false);
    expect(quality.limit('high')).toBe('high');
    expect(quality.limit('high')).toBe('high');
    let stepped = false; for (let k = 0; k < 200 && !stepped; k++) stepped = quality.recordBusy(40);
    expect([stepped, quality.tier]).toEqual([true, 'medium']);
    // A later view asking for High still gets the measured ceiling.
    expect(quality.limit('high')).toBe('medium');
    // Fast frames never step it back up.
    for (let k = 0; k < 200; k++) quality.recordBusy(10);
    expect(quality.tier).toBe('medium');
  });
});
