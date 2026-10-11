import { describe, it, expect } from 'vitest';
import { JourneyQuality, JourneyRail, STOPS, DPR_CAP, lowerTier, nearestStop, pacing, probeTier, swipeDirection, wheelPixels } from './rail';
const advance = (rail: JourneyRail, ms: number, frame = 10) => { for (let t = 0; t < ms; t += frame) rail.tick(Math.min(frame, ms - t)); };
describe('boat navigation without WebGL or a browser', () => {
  it('follows the same damping at 60, 120 and 144 Hz (time based, not frame based)', () => {
    const values = [1000 / 60, 1000 / 120, 1000 / 144].map(frame => { const r = new JourneyRail(); r.wheel(600); advance(r, 300, frame); return r.progress; });
    expect(Math.max(...values) - Math.min(...values)).toBeLessThan(0.000001);
  });
  it('traverses intervening stops in either direction, finishes the longest jump in at most 3 s', () => {
    const r = new JourneyRail(); r.go(5); let previous = r.progress; const visited = new Set<number>();
    for (let i = 0; i < 300; i++) { r.tick(10); expect(r.progress).toBeGreaterThanOrEqual(previous); previous = r.progress; visited.add(nearestStop(r.progress)); }
    expect([...visited]).toEqual([0, 1, 2, 3, 4, 5]); expect(r.progress).toBe(STOPS[5]); expect(r.moving).toBe(false);
    r.go(0); advance(r, 3000); expect(r.progress).toBe(STOPS[0]);
  });
  it('retains one queued swipe, with no touch leg longer than 1 s', () => {
    const r = new JourneyRail(); r.step(1, false, true); advance(r, 300); r.step(1, false, true); r.step(1, false, true);
    advance(r, 700); expect(r.progress).toBe(STOPS[1]); expect(r.destination).toBe(2);
    advance(r, 1000); expect(r.progress).toBe(STOPS[2]); expect(r.moving).toBe(false);
  });
  it('keyboard/jumps interrupt a pending touch leg and its queue immediately', () => {
    const r = new JourneyRail(); r.step(1, false, true); r.step(1, false, true); advance(r, 200); r.go(0); advance(r, 3000);
    expect(r.progress).toBe(STOPS[0]); expect(r.moving).toBe(false);
  });
  it('a touch swipe takes over a long Map trip from the current position, in either direction', () => {
    for (const direction of [-1, 1] as const) {
      const r = new JourneyRail(); r.go(5); advance(r, 300);
      const before = r.progress, expected = STOPS[Math.max(0, nearestStop(before) + direction)]!;
      r.step(direction, false, true); expect(r.progress).toBe(before);
      advance(r, 1000); expect(r.progress).toBe(expected); expect(r.moving).toBe(false);
    }
  });
  it('one calm trackpad flick selects one chapter, then a new flick can select the next', () => {
    const r = new JourneyRail();
    for (let t = 0; t < 800; t += 10) r.wheel(12, true, t);
    expect(r.progress).toBe(STOPS[1]);
    for (let t = 1100; t < 1900; t += 10) r.wheel(12, true, t);
    expect(r.progress).toBe(STOPS[2]);
  });
  it('after idle, arbitrary water positions finish at the named stop rather than behind the boat', () => {
    const r = new JourneyRail(); r.go(2, true); r.wheel(600); r.wheel(600);
    const expected = STOPS[nearestStop(r.target)]; advance(r, 1000);
    expect(r.progress).toBe(expected); expect(r.moving).toBe(false);
  });
  it('snap waits for 400 ms still then takes 600 ms; wheel cancels it', () => {
    const r = new JourneyRail(); r.wheel(100); advance(r, 390); expect(r.target).not.toBe(STOPS[0]);
    advance(r, 10); expect(r.target).toBe(STOPS[0]); advance(r, 600); expect(r.progress).toBe(STOPS[0]);
    r.go(3); advance(r, 100); const before = r.progress; r.wheel(-100); advance(r, 20); expect(r.progress).not.toBe(STOPS[3]); expect(r.progress).not.toBe(before);
  });
  it('calm mode never travels, even with a queued touch leg', () => {
    const r = new JourneyRail(); r.step(1, false, true); r.step(1, false, true); r.go(4, true); expect(r.progress).toBe(STOPS[4]); expect(r.velocity).toBe(0);
    r.step(-1, true); expect(r.progress).toBe(STOPS[3]); advance(r, 5000); expect(r.progress).toBe(STOPS[3]);
  });
  it('normalizes wheel units, bounds all inputs and ignores horizontal/tiny swipes', () => {
    expect(wheelPixels(3, 1, 800)).toBe(48); expect(wheelPixels(1, 2, 800)).toBe(800);
    expect(swipeDirection(0, -39)).toBe(0); expect(swipeDirection(60, -45)).toBe(0); expect(swipeDirection(2, -40)).toBe(1); expect(swipeDirection(0, 40)).toBe(-1);
    const r = new JourneyRail(); r.wheel(NaN); expect(r.target).toBe(STOPS[0]); r.go(99, true); expect(r.progress).toBe(STOPS[5]); r.go(-99, true); expect(r.progress).toBe(STOPS[0]);
    expect(pacing(STOPS[1])).toBe(0.4); expect(pacing(0.56)).toBe(1.6);
  });
  it('keeps medium for unknown memory, low on touch/slow probe, never assumes high from hardware alone', () => {
    expect(probeTier(Array(60).fill(16.7), false, 12)).toBe('medium');
    expect(probeTier(Array(60).fill(16.7), false, 12, 8)).toBe('high');
    expect(probeTier(Array(60).fill(22), false, 12, 8)).toBe('medium');
    expect(probeTier(Array(60).fill(16.7), true, 12, 8)).toBe('low');
    expect(probeTier(Array(60).fill(30), false, 12, 8)).toBe('low');
    expect(probeTier(Array(60).fill(110), false, 12, 8)).toBe('lite');
    expect([lowerTier('high'), lowerTier('medium'), lowerTier('low')]).toEqual(['medium', 'low', 'low']); expect(DPR_CAP.low).toBe(1);
  });
  it('keeps the measured tier ceiling across renderer exits and counts busy time across short rests', () => {
    const q = new JourneyQuality(); expect(q.limit('high')).toBe('high');
    expect(q.limit('medium')).toBe('medium'); expect(q.limit('high')).toBe('medium');
    let changes = 0;
    // Five short camera moves. Between moves the idle timer never calls recordBusy.
    for (let move = 0; move < 5; move++) for (let f = 0; f < 30; f++) if (q.recordBusy(40)) changes++;
    expect(q.tier).toBe('low'); expect(changes).toBe(1); expect(q.limit('high')).toBe('low');
    expect(q.recordBusy(NaN)).toBe(false); expect(q.recordBusy(Infinity)).toBe(false);
  });
});
