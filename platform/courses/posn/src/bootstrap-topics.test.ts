import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSN_CONTENT_VERSION } from './catalog.ts';
import { paperUnits, posnModules as allModules } from './modules.ts';

// The P2 snapshot (run on the preview, frozen) holds the three C topic modules; the fastxpson Python section has its
// own course and add-on (posn-python-course.sql).
const posnModules = allModules.filter(module => !module.language);

// The hosted add-on for P2 (supabase/bootstrap/posn-topic-modules.sql). It must give a database loaded by content.sql
// exactly P2's modules and teaching order, refuse anything but the synthetic preview, and touch nothing but the POSN
// modules and each lesson's module and number. Every line of its block is listed below. The add-on is a snapshot of
// P2 (2 Oct 2026): the seed's course order has moved on since (P3 adds lessons, and a later add-on brings them), so
// P2's order is written out here, and the lesson ids come from the seed's insert rows.
const P2_ORDER: readonly (readonly [string, string])[] = [
  ...['posn-2560-q1', 'posn-2560-q2', 'posn-2560-q3', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2560-q9', 'posn-2566m-q7', 'posn-2564-q6', 'posn-2566m-q6']
    .map(slug => [slug, 'posn-loops'] as const),
  ...['posn-2564-q1', 'posn-2565-q9', 'posn-2562-q8', 'posn-2563-q2', 'posn-2565-q1', 'posn-2566m-q5', 'posn-2567m-q7', 'posn-2560-q4', 'posn-2563-q3', 'posn-2565-q2']
    .map(slug => [slug, 'posn-nested-loops'] as const),
  ['posn-2564-q2', 'posn-arrays-strings'],
];
const root = new URL('../../../supabase/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const script = read('bootstrap/posn-topic-modules.sql');
const content = read('bootstrap/content.sql');
const seed = read('seed/20_learning.sql').split('\n');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const COURSE = 'd1000000-0000-4000-8000-000000000003';
const lines = script.split('\n');

const seedModules = seed.filter(line => line.startsWith('insert into public.modules') && line.includes(`'${COURSE}','posn-`) && !line.includes(`'${COURSE}','posn-py-`));
/** A lesson's id, from its insert row in the seed (the one source of lesson ids). */
const lessonId = (slug: string) => {
  const row = seed.find(line => line.startsWith('insert into public.lessons(') && line.includes(`,'${slug}','{`));
  return /values\('(f1300000-[0-9a-f-]+)'/.exec(row ?? '')?.[1];
};
const p2Moves = P2_ORDER.map(([slug, module], i) =>
  `  ('${lessonId(slug)}'::uuid,'${slug}','${posnModules.find(entry => entry.slug === module)!.id}'::uuid,${i + 1})${i < P2_ORDER.length - 1 ? ',' : ''}`);
const GUARDS = [
  " if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then",
  "  raise exception 'Not confirmed for the preview' using errcode = '22023'; end if;",
  ' if (select count(*) from public.orgs) <> 1 then',
  "  raise exception 'Expected one school' using errcode = '55000'; end if;",
  ' select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id;',
  ' if v_org is null then',
  "  raise exception 'The school has no settings' using errcode = '55000'; end if;",
  ' if exists (select 1 from public.ops_settings s where s.org_id = v_org and s.real_data_marker is not null) then',
  "  raise exception 'Not a preview database' using errcode = '55000'; end if;",
  ` if not exists (select 1 from public.courses c where c.id = '${COURSE}' and c.org_id = v_org and c.slug = 'posn')`,
  `  or (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}') <> ${P2_ORDER.length}`,
  `  or exists (select 1 from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}' and l.content_version <> '${POSN_CONTENT_VERSION}') then`,
  "  raise exception 'Content not loaded' using errcode = '55000'; end if;",
];
const BLOCK = [
  'do $topics$', 'declare', ' v_org uuid;', ' v_moved int;', 'begin',
  ...GUARDS,
  ...seedModules.map(line => ` ${line.replace(ORG, 'v_org')}`),
  ' update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values',
  ...p2Moves.map(line => ` ${line}`),
  ' ) as v(id,slug,module_id,sort_order) where lessons.org_id=v_org and lessons.id=v.id and lessons.slug=v.slug;',
  ' get diagnostics v_moved = row_count;',
  ` if v_moved <> ${P2_ORDER.length} then`,
  "  raise exception 'Lessons not moved' using errcode = '55000'; end if;",
  ` delete from public.modules m where m.org_id=v_org and m.course_id='${COURSE}' and m.id in (`,
  ...paperUnits.map((unit, i) => `   '${unit.id}'${i < paperUnits.length - 1 ? ',' : ''}`),
  ' ) and not exists (select 1 from public.lessons l where l.module_id=m.id);',
  ` if (select count(*) from public.modules m where m.org_id = v_org and m.course_id = '${COURSE}') <> ${posnModules.length} then`,
  "  raise exception 'Units not replaced' using errcode = '55000'; end if;",
  'end $topics$;',
];

describe('posn-topic-modules.sql', () => {
  it('is comments, then one DO block whose every line is listed here, then nothing', () => {
    const start = lines.indexOf('do $topics$');
    expect(lines.slice(0, start).every(line => line.startsWith('--'))).toBe(true);
    expect(lines.slice(start, start + BLOCK.length)).toEqual(BLOCK);
    expect(lines.slice(start + BLOCK.length).filter(line => line.trim())).toEqual([]);
  });
  it('inserts the seed’s topic modules, with the org parameterized, and skips rows that exist', () => {
    expect(seedModules).toHaveLength(posnModules.length);
    for (const line of seedModules) expect(line).toMatch(/ on conflict do nothing;$/);
  });
  it('moves exactly the 20 lessons content.sql loads, by their seed ids, into P2’s order, and counts that all of them moved', () => {
    const loaded = content.split('\n').filter(line => line.trim().startsWith('insert into public.lessons') && line.includes(",'trace',"))
      .map(line => /'(posn-[0-9m]+-q\d+)'/.exec(line)?.[1]);
    expect([...P2_ORDER.map(([slug]) => slug)].sort()).toEqual([...loaded].sort());
    for (const [slug] of P2_ORDER) expect(lessonId(slug), slug).toMatch(/^f1300000-/);
  });
  it('deletes exactly the paper units content.sql created, and only once no lesson is left in one', () => {
    const created = content.split('\n').filter(line => line.trim().startsWith('insert into public.modules') && line.includes("'posn-"));
    expect(created.map(line => /'(e1300000-[^']+)'/.exec(line)?.[1])).toEqual(paperUnits.map(unit => unit.id));
  });
  it('guards come first and in order: the typed preview confirmation, one school, its settings, never a marked database, content.sql’s POSN content', () => {
    const code = lines.filter(line => !line.startsWith('--')).join('\n');
    expect(code.indexOf(GUARDS.at(-1)!)).toBeLessThan(code.indexOf('insert into'));
    expect(content).toContain(GUARDS[0]);
  });
  it('touches only POSN modules and lessons: no accounts, members, access, progress or course pins', () => {
    const code = lines.filter(line => !line.startsWith('--')).join('\n');
    expect([...code.matchAll(/(insert into|update|delete from) public\.(\w+)/g)].map(match => `${match[1]} ${match[2]}`))
      .toEqual(['insert into modules', 'insert into modules', 'insert into modules', 'update lessons', 'delete from modules']);
    for (const banned of ['auth.', 'profiles', 'user_roles', 'class_members', 'class_courses', 'class_lesson_access', 'lesson_progress', 'xp_ledger', 'truncate', 'content_version=']) {
      expect(code, banned).not.toContain(banned);
    }
    expect(code).not.toMatch(/raise notice/i);
  });
});
