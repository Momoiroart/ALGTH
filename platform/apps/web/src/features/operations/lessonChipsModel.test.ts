import { describe, expect, it } from 'vitest';
import { chipWindow, lessonChips, lessonTokens, splitSavedLessons, suggestedLessons } from './lessonChipsModel';
import type { OpsData, Row } from './useOps';

const lesson = (n: number, course = 'c1') => ({ id: `id-${course}-${n}`, course_id: course, module_id: `m-${course}`, slug: `${course}-l${n}`, sort_order: n, title: { en: `Topic ${n}`, th: `หัวข้อ ${n}` } });
const at = (day: number) => `2026-10-${String(day).padStart(2, '0')}T03:00:00Z`;
const make = (lessons: Row[], logs: Row[] = [], courses = ['c1']) => ({
  lessons, teaching_logs: logs,
  courses: courses.map((id) => ({ id, slug: id, title: { en: `Course ${id}`, th: `คอร์ส ${id}` } })),
  modules: courses.map((id) => ({ id: `m-${id}`, sort_order: 1 })),
  class_courses: courses.map((id) => ({ class_id: 'k', course_id: id })),
  sessions: [10, 17, 24].map((day) => ({ id: `s${day}`, class_id: 'k', starts_at: at(day) })),
} as unknown as OpsData);
const today = { id: 's24', class_id: 'k', starts_at: at(24) };

describe('lesson chips (card 1)', () => {
  it('numbers each course from 1 and uses the slug as the saved token', () => {
    const chips = lessonChips(make([lesson(2), lesson(1), lesson(1, 'c2')], [], ['c1', 'c2']), 'k', 'th');
    expect(chips.map((c) => [c.token, c.number, c.title])).toEqual([['c1-l1', 1, 'หัวข้อ 1'], ['c1-l2', 2, 'หัวข้อ 2'], ['c2-l1', 1, 'หัวข้อ 1']]);
  });

  it('ticks the lesson after the furthest one in the latest earlier report', () => {
    const data = make([1, 2, 3, 4].map((n) => lesson(n)), [{ session_id: 's10', lessons: ['c1-l1'] }, { session_id: 's17', lessons: ['id-c1-2', 'c1-l3', 'free text'] }]);
    expect(suggestedLessons(data, today, lessonChips(data, 'k', 'en'))).toEqual(['c1-l4']);
  });

  it('skips earlier meetings with no known lesson, ticks the first lesson with no report, nothing past the last', () => {
    const lessons = [1, 2].map((n) => lesson(n));
    const skip = make(lessons, [{ session_id: 's10', lessons: ['c1-l1'] }, { session_id: 's17', lessons: ['free text'] }]);
    expect(suggestedLessons(skip, today, lessonChips(skip, 'k', 'en'))).toEqual(['c1-l2']);
    const none = make(lessons);
    expect(suggestedLessons(none, today, lessonChips(none, 'k', 'en'))).toEqual(['c1-l1']);
    const done = make(lessons, [{ session_id: 's17', lessons: ['c1-l2'] }]);
    expect(suggestedLessons(done, today, lessonChips(done, 'k', 'en'))).toEqual([]);
    expect(suggestedLessons(make([]), today, [])).toEqual([]);
  });

  it('splits a saved report into ticked chips and other lessons, and sends each token once', () => {
    const chips = lessonChips(make([lesson(1), lesson(2)]), 'k', 'en');
    expect(splitSavedLessons(['id-c1-2', 'M9L9'], chips)).toEqual({ ticked: ['c1-l2'], other: ['M9L9'] });
    expect(lessonTokens(['c1-l2'], ' M9L9, c1-l2  extra ')).toEqual(['c1-l2', 'M9L9', 'extra']);
    expect(lessonTokens([], null)).toEqual([]);
  });

  it('shows a window of 7 around the ticked lesson when the course is long, plus every ticked chip', () => {
    const chips = lessonChips(make(Array.from({ length: 20 }, (_, i) => lesson(i + 1))), 'k', 'en');
    expect([...chipWindow(chips.slice(0, 8), [])]).toHaveLength(8);
    expect([...chipWindow(chips, ['c1-l10'])]).toEqual(['c1-l8', 'c1-l9', 'c1-l10', 'c1-l11', 'c1-l12', 'c1-l13', 'c1-l14']);
    expect([...chipWindow(chips, ['c1-l20'])][0]).toBe('c1-l14');
    expect([...chipWindow(chips, [])][0]).toBe('c1-l1');
    expect(chipWindow(chips, ['c1-l1', 'c1-l18']).has('c1-l18')).toBe(true);
  });
});
