import { describe, expect, it } from 'vitest';
import { bangkokInput, lessonOpenAt } from './calendarModel';

// A10 finding 1 (Owner pick 14 Oct): saving one lesson's settings must not erase its scheduled open date.
describe('the per-lesson open date', () => {
  const saved = '2030-01-02T03:00:41.123456+00:00';
  it('shows the saved date in Bangkok time', () => {
    expect(bangkokInput(saved)).toBe('2030-01-02T10:00');
  });
  it('saving untouched keeps the saved date exactly', () => {
    expect(lessonOpenAt(bangkokInput(saved), saved)).toBe(saved);
  });
  it('a changed date is saved as Bangkok time', () => {
    expect(lessonOpenAt('2030-01-03T09:30', saved)).toBe('2030-01-03T02:30:00.000Z');
    expect(lessonOpenAt('2030-01-03T09:30', null)).toBe('2030-01-03T02:30:00.000Z');
  });
  it('only an emptied box clears the date', () => {
    expect(lessonOpenAt('', saved)).toBeNull();
    expect(lessonOpenAt('', null)).toBeNull();
  });
});
