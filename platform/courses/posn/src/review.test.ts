// M6 (§9): every lesson fills the review cards in both languages, and the term chips find the right pairs.
import { describe, expect, it } from 'vitest';
import { traceLessons } from './lessons.ts';
import { pyStepLessons } from './pysteps/lessons.ts';
import { termsIn } from './terms.ts';

const filled = (copy: { en: string; th: string }) => copy.en.trim() !== '' && copy.th.trim() !== '';

describe('review cards', () => {
  it('every trace lesson fills Remember, the example, Try at home and at least one rule', () => {
    for (const lesson of traceLessons) {
      const { bigIdea, did, changed, tryAtHome } = lesson.recap;
      expect([bigIdea, did, changed, tryAtHome].every(filled), lesson.id).toBe(true);
      expect(lesson.habits.length, lesson.id).toBeGreaterThan(1);
      expect(lesson.habits.every(filled), lesson.id).toBe(true);
    }
  });
  it('every Python steps lesson fills Remember', () => {
    for (const lesson of pyStepLessons) expect(filled(lesson.recap), lesson.id).toBe(true);
  });
});

describe('termsIn', () => {
  it('lists a nested loop once, not also as a loop', () => {
    expect(termsIn(['A loop inside a loop runs many times.']).map(term => term.en)).toEqual(['nested loop']);
    expect(termsIn(['The inner loop restarts each time the outer loop moves on.']).map(term => term.en)).toEqual(['nested loop']);
  });
  it('matches plurals: outputs and stages', () => {
    expect(termsIn(['Compare the outputs on both stages.']).map(term => term.en)).toEqual(['output', 'stage']);
  });
  it('finds each term once, in list order, with its Thai', () => {
    const terms = termsIn(['Trace the variables.', 'The loop stops when the condition is false.']);
    expect(terms.map(term => [term.th, term.en])).toEqual([['ตัวแปร', 'variable'], ['ลูป', 'loop'], ['เงื่อนไข', 'condition'], ['ไล่โค้ด', 'trace']]);
  });
  it('finds nothing in text with no terms', () => {
    expect(termsIn(['Add 3 and 4.'])).toEqual([]);
  });
});
