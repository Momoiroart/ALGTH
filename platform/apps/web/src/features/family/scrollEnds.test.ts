import { describe, expect, it } from 'vitest';
import { hiddenEnds } from './scrollEnds';

describe('hiddenEnds (Relief run-now C1 and C3)', () => {
  it('shows no cue when everything fits', () => {
    expect(hiddenEnds({ scrollLeft: 0, scrollWidth: 700, clientWidth: 700 })).toEqual({ start: false, end: false });
  });
  it('shows the end cue at the start of a wide strip', () => {
    expect(hiddenEnds({ scrollLeft: 0, scrollWidth: 700, clientWidth: 343 })).toEqual({ start: false, end: true });
  });
  it('shows both cues in the middle', () => {
    expect(hiddenEnds({ scrollLeft: 120, scrollWidth: 700, clientWidth: 343 })).toEqual({ start: true, end: true });
  });
  it('shows only the start cue at the end, with sub-pixel slack', () => {
    expect(hiddenEnds({ scrollLeft: 356, scrollWidth: 700, clientWidth: 343 })).toEqual({ start: true, end: false });
    expect(hiddenEnds({ scrollLeft: 1.5, scrollWidth: 700.5, clientWidth: 699 })).toEqual({ start: false, end: false });
  });
});
