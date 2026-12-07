// Migration-order drift guard (Admin-Engineer audit 2026-12-07): HKICO 20261204150000 carries its own prerequisites for
// the class-free org branch so it can apply without Mars 20261207090000. The shared definitions (the column comment,
// lesson_open_to_org() and the classless get_my_course_map()) must stay byte-identical in both files, so whichever
// order they apply in converges to the same objects and the later create-or-replace is a no-op.
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const directory = new URL('../../supabase/migrations/', import.meta.url);
const hkico = readFileSync(new URL('20261204150000_hkico_paper_sets.sql', directory), 'utf8');
const marsPath = new URL('20261207090000_mars_m1_game_pilot.sql', directory);
// The Mars lane lands separately; the guard is meaningful only once both files are in the same tree.
const mars = existsSync(marsPath) ? readFileSync(marsPath, 'utf8') : null;

const block = (sql: string, from: string, until: string) => {
  const start = sql.indexOf(from);
  const end = sql.indexOf(until, start);
  expect(start, `missing ${from}`).toBeGreaterThan(-1);
  expect(end, `missing ${until}`).toBeGreaterThan(start);
  return sql.slice(start, end + until.length);
};
const openToOrg = (sql: string) => block(sql, 'create or replace function public.lesson_open_to_org(p_lesson uuid)', '$$;\n');
const viewLesson = (sql: string) => block(sql, 'create or replace function public.can_view_lesson(p_lesson uuid)', '$$;\n');
const viewCourse = (sql: string) => block(sql, 'create or replace function public.can_view_course(p_course uuid)', '$$;\n');
const courseMap = (sql: string) => block(sql, 'create or replace function public.get_my_course_map()', '$$;\n');
/** All four shared definitions (Lead decision, Admin audit DECIDED section): the reading gates can_view_lesson /
 * can_view_course widen the foundation.sql RLS policies, so the classless HKICO student needs them even when the RPCs
 * succeed — HKICO must carry all four when it ships before Mars. */
const shared = (sql: string) => [openToOrg(sql), viewLesson(sql), viewCourse(sql), courseMap(sql)];

describe('hkico paper sets prerequisites vs mars (byte-identical shared definitions)', () => {
  it('hkico defines its own column, lesson_open_to_org and classless get_my_course_map before using them', () => {
    expect(hkico).toContain('alter table public.lessons add column if not exists open_to_org_version text;');
    expect(hkico.indexOf('alter table public.lessons add column if not exists open_to_org_version text;'))
      .toBeLessThan(hkico.indexOf('l.open_to_org_version=l.content_version'));
    expect(openToOrg(hkico)).toContain('l.open_to_org_version is not null and l.open_to_org_version=l.content_version');
    expect(courseMap(hkico)).toContain("null::uuid,'open'");
    // Solo isolation: each shared function closes before the next one starts, so no definition swallows the next
    // (QA gate 4 caught a missing $$; on can_view_course). Works with or without the Mars file in the tree.
    expect(viewLesson(hkico)).toContain('public.lesson_open_to_org(l.id)');
    expect(viewLesson(hkico)).not.toContain('can_view_course');
    expect(viewCourse(hkico)).toContain('public.lesson_open_to_org(l.id)');
    expect(viewCourse(hkico)).not.toContain('get_my_course_map');
    expect(viewCourse(hkico).endsWith('$$;\n')).toBe(true);
    expect(viewLesson(hkico).endsWith('$$;\n')).toBe(true);
    expect(openToOrg(hkico).endsWith('$$;\n')).toBe(true);
    expect(courseMap(hkico).endsWith('$$;\n')).toBe(true);
  });

  it.skipIf(!mars)('keeps the shared definitions byte-identical to the mars file', () => {
    expect(shared(hkico)).toEqual(shared(mars!));
    expect(hkico).toMatch(/comment on column public\.lessons\.open_to_org_version is '.*'\;/);
    expect(mars).toMatch(hkico.match(/comment on column public\.lessons\.open_to_org_version is '.*'\;/)![0]);
  });
});
