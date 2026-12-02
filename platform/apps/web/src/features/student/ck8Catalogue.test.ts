import { describe, expect, it } from 'vitest';
import { CATALOGUE_HIDDEN_KNIGHT_SLUGS, buildLessons, isArchivedKnightLesson, isPlayable, type MapRow } from './courseMapModel';

const row = (slug: string, id: string, version: string): MapRow => ({
  id, slug, title: { en: slug, th: slug }, course_id: 'c-knight', course_slug: 'coding-knight',
  module_id: 'm3', sort_order: 1, content_version: version, class_id: 'cls', access_state: 'open',
});

describe('CK8 append: legacy Module 3 leaves the catalogue without losing its data', () => {
  const rows = ['ck-l9', 'ck-l10', 'ck-l11', 'ck-l12'].map((slug, i) => row(slug, `legacy-${i}`, 'ck-ws-2026-11-v1'));
  it('keeps the four legacy ids and their data, but a direct link opens the archived notice', () => {
    for (const item of rows) { expect(isPlayable(item), item.slug).toBe(true); expect(isArchivedKnightLesson(item.slug), item.slug).toBe(true); }
    expect([...CATALOGUE_HIDDEN_KNIGHT_SLUGS].sort()).toEqual(['ck-l10', 'ck-l11', 'ck-l12', 'ck-l9']);
  });
  it('does not archive an accepted lesson', () => {
    expect(isArchivedKnightLesson('ck-l1')).toBe(false);
    expect(isArchivedKnightLesson('ck8-w1-s01')).toBe(false);
  });
  it('hides them from the course catalogue', () => {
    expect(buildLessons(rows, [], new Map())).toEqual([]);
  });
  it('leaves an accepted Module 1 lesson visible', () => {
    const lessons = buildLessons([row('ck-l1', 'one', 'ck-l1-2026-11-v2')], [], new Map());
    expect(lessons.map(lesson => lesson.slug)).toEqual(['ck-l1']);
  });
  it('admits the appended World 1 stages with their new version', () => {
    const lessons = buildLessons([row('ck8-w1-s01', 'w1-1', 'ck8-world1-v1'), row('ck8-w1-s12', 'w1-12', 'ck8-world1-v1')], [], new Map());
    expect(lessons.map(lesson => lesson.slug)).toEqual(['ck8-w1-s01', 'ck8-w1-s12']);
    expect(buildLessons([row('ck8-w1-s01', 'w1-1', 'ck-l1-2026-11-v2')], [], new Map())).toEqual([]);
  });
});
