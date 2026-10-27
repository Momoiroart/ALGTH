import { describe, expect, it } from 'vitest';
import { chipWindow, lessonChips, lessonTokens, MAX_LESSONS, reachedLesson, splitSavedLessons, suggestedLessons } from './lessonChipsModel';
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

  it('shows the last 7 of a finished course, where the last report stopped', () => {
    const data = make(Array.from({ length: 20 }, (_, i) => lesson(i + 1)), [{ session_id: 's17', lessons: ['c1-l20'] }]);
    const chips = lessonChips(data, 'k', 'en');
    expect(suggestedLessons(data, today, chips)).toEqual([]);
    expect(reachedLesson(data, today, chips)).toBe(19);
    expect([...chipWindow(chips, [], reachedLesson(data, today, chips))]).toEqual(chips.slice(13).map((c) => c.token));
  });

  it('saves the lesson id when two of the class\'s courses share a slug, so each chip is its own', () => {
    const shared = (course: string) => ({ ...lesson(1, course), slug: 'intro' });
    const data = make([shared('c1'), shared('c2'), lesson(2, 'c2')], [], ['c1', 'c2']);
    const chips = lessonChips(data, 'k', 'en');
    expect(chips.map((c) => c.token)).toEqual(['id-c1-1', 'id-c2-1', 'c2-l2']);
    expect(new Set(chips.map((c) => c.token)).size).toBe(chips.length);
    expect(splitSavedLessons(['id-c2-1'], chips).ticked).toEqual(['id-c2-1']);
  });

  it('moves next week\'s suggestion once this week\'s report is saved (same batch)', () => {
    const lessons = [1, 2, 3].map((n) => lesson(n));
    const week2 = { id: 's17', class_id: 'k', starts_at: at(17) };
    const before = make(lessons, [{ session_id: 's10', lessons: ['c1-l1'] }]);
    expect(suggestedLessons(before, today, lessonChips(before, 'k', 'en'))).toEqual(['c1-l2']);
    expect(suggestedLessons(before, week2, lessonChips(before, 'k', 'en'))).toEqual(['c1-l2']);
    const after = make(lessons, [{ session_id: 's10', lessons: ['c1-l1'] }, { session_id: 's17', lessons: ['c1-l2'] }]);
    expect(suggestedLessons(after, today, lessonChips(after, 'k', 'en'))).toEqual(['c1-l3']);
  });

  it('caps a report at the 20 lessons the server accepts', () => {
    expect(MAX_LESSONS).toBe(20);
  });
});
