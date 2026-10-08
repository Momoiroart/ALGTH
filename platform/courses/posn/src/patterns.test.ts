import { describe, expect, it } from 'vitest';
import { findPattern, PATTERN_MIN_VALUES } from './patterns.ts';

describe('findPattern names the rule a column follows', () => {
  it('needs at least four known values in a row', () => {
    expect(PATTERN_MIN_VALUES).toBe(4);
    expect(findPattern([1, 2, 3])).toBeNull();
    expect(findPattern([1, 2, null, 4])).toBeNull();
  });
  it('a value that stays', () => expect(findPattern([5, 5, 5, 5, 5])).toEqual({ kind: 'same', value: 5 }));
  it('a fixed step up or down', () => {
    expect(findPattern([1, 4, 7, 10, 13])).toEqual({ kind: 'step', by: 3 });
    expect(findPattern([20, 18, 16, 14])).toEqual({ kind: 'step', by: -2 });
  });
  it('adds another column each pass, in the same pass or the pass before', () => {
    expect(findPattern([0, 1, 3, 6, 10, 15], { i: [0, 1, 2, 3, 4, 5] })).toEqual({ kind: 'adds', column: 'i', shift: 0 });
    expect(findPattern([0, 1, 3, 6, 10], { i: [1, 2, 3, 4, 5] })).toEqual({ kind: 'adds', column: 'i', shift: 1 });
  });
  it('a step that grows by the same amount', () => expect(findPattern([0, 1, 3, 6, 10, 15])).toEqual({ kind: 'growing', first: 1, change: 1 }));
  it('times a whole number', () => {
    expect(findPattern([1, 2, 4, 8, 16])).toEqual({ kind: 'times', by: 2 });
    expect(findPattern([3, -6, 12, -24])).toEqual({ kind: 'times', by: -2 });
  });
  it('a repeating cycle, seen at least twice', () => {
    expect(findPattern([0, 1, 2, 0, 1, 2, 0])).toEqual({ kind: 'cycle', period: 3, values: [0, 1, 2] });
    expect(findPattern([1, 0, 1, 0])).toEqual({ kind: 'cycle', period: 2, values: [1, 0] });
    expect(findPattern([0, 1, 2, 0, 1])).toBeNull();
  });
  it('no rule when the values follow none of these', () => expect(findPattern([3, 1, 4, 1, 5, 9, 2, 6])).toBeNull());
  it('reads every known value, so a later change is never hidden by a gap', () => {
    expect(findPattern([0, 0, 0, 0, null, 1, 1, 1, 1])).toBeNull();
    // Relief 8 Oct 23:50 P3: across a pass with no value "each pass" is untrue; only "stays" may still be named.
    expect(findPattern([2, 4, null, 6, 8])).toBeNull();
    expect(findPattern([5, 5, null, 5, 5])).toEqual({ kind: 'same', value: 5 });
    // A column that gets its first value later still has a rule from there on.
    expect(findPattern([null, null, 2, 4, 6, 8])).toEqual({ kind: 'step', by: 2 });
  });
});
