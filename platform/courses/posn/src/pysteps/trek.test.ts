import { describe, expect, it } from 'vitest';
import { CAMP_AT, ACTION } from '../blocks/desert3d.ts';
import { heldSteps, nextGust, TRAIL_END, TRAIL_START, trailPoints, trekFrame, trekLine, trekState, type GustTrack } from './trek.ts';

const steps = ['a', 'b', 'c', 'd'].map(id => ({ id }));

describe('trekState (Q7 G1, Pong’s desert trail)', () => {
  it('walks one leg per right step and none for an open one', () => {
    const state = trekState(steps, { a: { correct: true }, b: { correct: true } }, false);
    expect(state).toEqual({ legs: ['walked', 'walked', 'ahead', 'ahead'], walked: 2, shown: 0, arrived: false });
  });

  it('never walks a leg for a wrong answer (a verdict of not yet)', () => {
    const state = trekState(steps, { a: { correct: false }, b: { correct: false, shown: false } }, false);
    expect(state.walked).toBe(0);
    expect(state.legs).toEqual(['ahead', 'ahead', 'ahead', 'ahead']);
  });

  it('keeps a shown step pale, whether or not the marked answer was then checked', () => {
    const state = trekState(steps, { a: { correct: true }, b: { correct: false, shown: true }, c: { correct: true, shown: true } }, false);
    expect(state.legs).toEqual(['walked', 'shown', 'shown', 'ahead']);
    expect(state).toMatchObject({ walked: 3, shown: 2 });
  });

  it('holds back a step whose verdict the pupil does not see yet (Relief 01:09 N2)', () => {
    // A final step that keeps its verdict back: its saved result must not move Pong before the pupil sees it.
    const held = new Set(['d']);
    const state = trekState(steps, { a: { correct: true }, b: { correct: true }, c: { correct: true }, d: { correct: true } }, false, held);
    expect(state.legs[3]).toBe('ahead');
    expect(state.walked).toBe(3);
    expect(state.arrived).toBe(false);
    // Once the verdict shows (no longer held), the leg is walked.
    expect(trekState(steps, { d: { correct: true } }, false).legs[3]).toBe('walked');
  });

  it('arrives only when the lesson is complete, never because every leg is walked', () => {
    const all = Object.fromEntries(steps.map(({ id }) => [id, { correct: true }]));
    expect(trekState(steps, all, false).arrived).toBe(false);
    expect(trekState(steps, all, true).arrived).toBe(true);
    expect(trekState([], {}, true).arrived).toBe(false);
  });

  it('starts again from the camp on Practise again (answers cleared) and is whole again on reopen', () => {
    const all = Object.fromEntries(steps.map(({ id }) => [id, { correct: true }]));
    expect(trekState(steps, all, true)).toMatchObject({ walked: 4, arrived: true });
    expect(trekState(steps, {}, false)).toEqual({ legs: ['ahead', 'ahead', 'ahead', 'ahead'], walked: 0, shown: 0, arrived: false });
  });

  it('ignores results for ids that are not this lesson’s steps (and inherited keys)', () => {
    const answers = Object.create({ a: { correct: true } }) as Record<string, { correct: boolean }>;
    answers.zz = { correct: true };
    expect(trekState(steps, answers, false).walked).toBe(0);
  });
});

describe('trailPoints', () => {
  it('starts at the camp and ends at the trail end, one more point than legs', () => {
    expect(TRAIL_START).toEqual(CAMP_AT);
    for (const legs of [1, 4, 7, 12]) {
      const points = trailPoints(legs);
      expect(points).toHaveLength(legs + 1);
      expect(points[0]).toEqual([...TRAIL_START]);
      expect(points[legs]).toEqual([...TRAIL_END]);
    }
  });

  it('stays inside the framed map past the camp and moves east every leg', () => {
    const points = trailPoints(12);
    for (const [i, [x, y]] of points.entries()) {
      if (i > 0) {
        expect(x).toBeGreaterThan(points[i - 1][0]);
        expect(x).toBeGreaterThanOrEqual(ACTION.left);
      }
      expect(x).toBeLessThanOrEqual(ACTION.right);
      expect(y).toBeGreaterThanOrEqual(ACTION.bottom);
      expect(y).toBeLessThanOrEqual(ACTION.top);
    }
  });

  it('gives at least one leg for zero or odd input', () => {
    expect(trailPoints(0)).toHaveLength(2);
    expect(trailPoints(2.7)).toHaveLength(3);
  });
});

describe('trekFrame (what the desert stage draws)', () => {
  it('stands Pong at the camp facing east before the first leg, with no walk', () => {
    const frame = trekFrame(trekState(steps, {}, false));
    // The start, one dot per leg end, then the place (G1b item 3).
    expect(frame.dots).toEqual(trailPoints(5));
    expect(frame.sprite).toEqual({ x: TRAIL_START[0], y: TRAIL_START[1], direction: 90, saying: '' });
    expect(frame.walks).toEqual([]);
    expect(frame.goal).toEqual({ x: TRAIL_END[0], y: TRAIL_END[1], direction: 90 });
    expect(frame.ended).toBe(false);
  });

  it('walks the earned legs in order, never skipping a dot, even when a later step was answered first', () => {
    const frame = trekFrame(trekState(steps, { b: { correct: true }, d: { correct: false, shown: true } }, false));
    const dots = trailPoints(5);
    expect(frame.legs).toEqual(['walked', 'shown', 'ahead', 'ahead']);
    expect(frame.walks).toEqual([dots.slice(1, 3)]);
    expect([frame.sprite.x, frame.sprite.y]).toEqual(dots[2]);
    expect(frame.sprite.direction).toBeGreaterThan(0);
    expect(frame.sprite.direction).toBeLessThan(180);
  });

  it('stands Pong at the place on arrival', () => {
    const all = Object.fromEntries(steps.map(({ id }) => [id, { correct: true }]));
    const frame = trekFrame(trekState(steps, all, true));
    expect([frame.sprite.x, frame.sprite.y]).toEqual([...TRAIL_END]);
    expect(frame.walks).toEqual([trailPoints(5).slice(1)]);
    expect(frame.ended).toBe(true);
  });

  it('keeps Pong at the last dot, not the place, while every leg is walked but the lesson is not complete (G1b item 3)', () => {
    // The last save still running, or a save error: every step right, no arrival yet.
    const all = Object.fromEntries(steps.map(({ id }) => [id, { correct: true }]));
    const frame = trekFrame(trekState(steps, all, false));
    const dots = trailPoints(5);
    expect([frame.sprite.x, frame.sprite.y]).toEqual(dots[4]);
    expect([frame.sprite.x, frame.sprite.y]).not.toEqual([...TRAIL_END]);
    expect(frame.goal).toMatchObject({ x: TRAIL_END[0], y: TRAIL_END[1] });
    expect(frame.walks).toEqual([dots.slice(1, 5)]);
    expect(frame.ended).toBe(false);
  });
});

describe('trekLine (the live line, EN and TH)', () => {
  const at = (walked: number, shown = 0, arrived = false) => ({
    legs: Array.from({ length: 7 }, (_, i) => (i < walked ? (i < shown ? 'shown' : 'walked') : 'ahead') as 'walked' | 'shown' | 'ahead'),
    walked, shown, arrived,
  });
  it('says where Pong is', () => {
    expect(trekLine('en', at(0), 'oasis')).toBe('Pong waits at the start of the trail, 7 parts from the oasis.');
    expect(trekLine('th', at(0), 'oasis')).toBe('ป๋องรออยู่ที่จุดเริ่มต้น อีก 7 ช่วงถึงโอเอซิส');
    expect(trekLine('en', at(3), 'camp')).toBe('Pong walked part 3 of 7 toward camp.');
    expect(trekLine('th', at(3), 'camp')).toBe('ป๋องเดินช่วงที่ 3 จาก 7 ไปยังแคมป์');
    expect(trekLine('en', at(7, 0, true), 'oasis')).toBe('Pong reached the oasis.');
    expect(trekLine('th', at(7, 0, true), 'oasis')).toBe('ป๋องถึงโอเอซิสแล้ว');
  });
  it('says how many legs were shown', () => {
    expect(trekLine('en', at(3, 1), 'tent')).toBe('Pong walked part 3 of 7 toward the supply tent. 1 part was shown.');
    expect(trekLine('en', at(3, 2), 'nana')).toBe('Pong walked part 3 of 7 toward Nana’s workshop. 2 parts were shown.');
    expect(trekLine('th', at(3, 2), 'yard')).toBe('ป๋องเดินช่วงที่ 3 จาก 7 ไปยังอู่เรือทราย มี 2 ช่วงที่ดูเฉลย');
  });
});

describe('heldSteps (G1b item 1: held by step id)', () => {
  const all = Object.fromEntries(steps.map(({ id }) => [id, { correct: true }]));
  it('holds every right step whose verdict the pupil has not seen, not only the step on screen', () => {
    // A late code Check on c ends while the pupil looks back at a: c is held although a is on screen.
    expect([...heldSteps(steps, { a: { correct: true }, c: { correct: true } }, new Set(['a']))]).toEqual(['c']);
    expect(trekState(steps, all, false, heldSteps(steps, all, new Set(['a', 'b']))).walked).toBe(2);
  });
  it('holds nothing once every right verdict was seen, and never holds a wrong or shown-only step', () => {
    expect(heldSteps(steps, all, new Set(['a', 'b', 'c', 'd'])).size).toBe(0);
    expect(heldSteps(steps, { a: { correct: false }, b: { correct: false, shown: true } }, new Set()).size).toBe(0);
  });
  it('ignores inherited keys', () => {
    const answers = Object.create({ a: { correct: true } }) as Record<string, { correct: boolean }>;
    expect(heldSteps(steps, answers, new Set()).size).toBe(0);
  });
});

describe('nextGust (G1b item 2: one gust per new wrong try)', () => {
  const run = (calls: [string | undefined, number][]) => calls.reduce<GustTrack | undefined>((prev, [step, tries]) => nextGust(prev, step, tries), undefined)!.n;
  it('blows nothing on the first view (a reload) or on a return to a step that was already wrong', () => {
    expect(run([['a', 2]])).toBe(0);
    expect(run([['a', 0], ['b', 3], ['a', 1]])).toBe(0);
  });
  it('blows once per new wrong try on the same step', () => {
    expect(run([['a', 0], ['a', 1]])).toBe(1);
    expect(run([['a', 0], ['a', 1], ['a', 1], ['a', 1]])).toBe(1);
    expect(run([['a', 0], ['a', 1], ['a', 0], ['a', 2]])).toBe(2);
  });
  it('is the same for the same step and tries, so a repeated render never blows twice', () => {
    const once = nextGust(nextGust(undefined, 'a', 0), 'a', 1);
    expect(nextGust(once, 'a', 1)).toEqual(once);
  });
});
