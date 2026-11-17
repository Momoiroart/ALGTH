import { describe, expect, it, vi } from 'vitest';
import { arriveOnce, mapWords } from './DesertMap';
import { whereIsPong } from './CourseChart';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { ExpeditionStop } from '../expedition/expeditionModel';

// Relief's MAP gate (gate-MAP-fc9a7c4b) code defects 1-3.
type Stop = Pick<ExpeditionStop, 'state' | 'lessons'>;
const lessons = (...states: string[]) => states.map(state => ({ state })) as unknown as ExpeditionStop['lessons'];

describe('MAP fix 1: a stop with every lesson shut says Locked in words', () => {
  for (const [lang, t] of [['en', studentEn], ['th', studentTh]] as const) {
    const words = { done: t.exp.stopDone, now: t.exp.stopNow, behind: t.exp.stopBehind, ahead: t.exp.stopAhead, locked: t.stateLocked };
    it(`${lang}: locked, ahead, behind, now and done each have their own words`, () => {
      const at = (stop: Stop) => mapWords(stop, words);
      expect(at({ state: 'ahead', lessons: lessons('locked', 'locked') })).toBe(t.stateLocked);
      expect(at({ state: 'ahead', lessons: lessons('locked', 'ready') })).toBe(t.exp.stopAhead);
      expect(at({ state: 'behind', lessons: lessons('completed', 'ready') })).toBe(t.exp.stopBehind);
      expect(at({ state: 'now', lessons: lessons('current') })).toBe(t.exp.stopNow);
      expect(at({ state: 'done', lessons: lessons('completed') })).toBe(t.exp.stopDone);
    });
  }
});

describe('MAP fix 2: Pong arrives once per ride', () => {
  it('the scene and the late timer both report the arrival: the place opens once', () => {
    const open = vi.fn(); const ride = arriveOnce(open);
    ride.land('camp'); ride.land('camp');
    expect(open).toHaveBeenCalledTimes(1);
  });
  it('a new ride (reset) can open the same place again, and an empty id opens nothing', () => {
    const open = vi.fn(); const ride = arriveOnce(open);
    ride.land('camp'); ride.reset(); ride.land('camp'); ride.land('');
    expect(open).toHaveBeenCalledTimes(2);
  });
});

describe('MAP fix 3: with no current course Pong does not stand on course 1', () => {
  it('Pong stands on the current course and the trail is walked to it', () => {
    expect(whereIsPong([{ state: 'done', current: false }, { state: 'open', current: true }, { state: 'open', current: false }])).toEqual({ current: 1, walked: 1 });
  });
  it('nothing current, nothing finished: no Pong, no walked trail', () => {
    expect(whereIsPong([{ state: 'locked', current: false }, { state: 'open', current: false }])).toEqual({ current: -1, walked: -1 });
  });
  it('every course finished: no Pong, the whole trail walked', () => {
    expect(whereIsPong([{ state: 'done', current: false }, { state: 'done', current: false }])).toEqual({ current: -1, walked: 1 });
  });
});
