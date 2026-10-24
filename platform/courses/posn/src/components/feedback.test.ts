import { describe, expect, it } from 'vitest';
import { readLine } from '../scratch-calc.ts';
import { jumpCue, scratchCue, stageCue } from './feedback.ts';

describe('visual result to sound mapping', () => {
  it('keeps saved and own-pattern states neutral', () => {
    expect(['fits', 'look', 'soft-pattern', 'soft-saved', 'typing'].map(stageCue)).toEqual(['fits', 'look', 'pattern', 'saved', null]);
  });
  it('covers all Jump results, including fix and unchecked', () => {
    expect([jumpCue('right'), jumpCue('look'), jumpCue('fix'), jumpCue('none'), jumpCue(null)]).toEqual(['right', 'look', 'look', 'saved', null]);
  });
  it('sounds only real settled scratch-paper checks; calculations and notes never count as checked success', () => {
    expect(scratchCue(readLine('2 + 3 = 5'))).toBe('fits');
    expect(scratchCue(readLine('2 + 3 = 6'))).toBe('look');
    for (const text of ['', 'my note', '2 + 3', '2 +', '1 / 0']) expect(scratchCue(readLine(text))).toBeNull();
    expect(scratchCue(null)).toBeNull();
  });
});
