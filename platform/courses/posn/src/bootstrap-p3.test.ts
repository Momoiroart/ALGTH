import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { traceLessons as allLessons } from './lessons.ts';

// The P3 add-on (frozen once the Owner ran it on the preview) holds the C lessons; the fastxpson Python section has its
// own course and add-on (posn-python-course.sql).
const traceLessons = allLessons.filter(lesson => !lesson.language);
import { posnModules } from './modules.ts';

// The hosted add-on for P3 (supabase/bootstrap/posn-p3-lessons.sql), after P2's posn-topic-modules.sql. It must add
// exactly the lessons P3 has built, as the seed inserts them, put every POSN lesson at the seed's place in the course
// order, refuse anything but the synthetic preview, and touch nothing but POSN lessons. Every line of its block is
// listed below, built from the seed.
const root = new URL('../../../supabase/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const script = read('bootstrap/posn-p3-lessons.sql');
const content = read('bootstrap/content.sql');
const seed = read('seed/20_learning.sql').split('\n');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const COURSE = 'd1000000-0000-4000-8000-000000000003';
const lines = script.split('\n');

const p3At = seed.indexOf(seed.find(line => line.startsWith('-- POSN P3.1 (2 Oct 2026): new lessons'))!);
const p3End = seed.indexOf(seed.find(line => line.startsWith('-- POSN P2 (2 Oct 2026) and after'))!);
const p3Rows = seed.slice(p3At, p3End).filter(line => line.startsWith('insert into public.lessons('));
const moveAt = seed.indexOf('update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values');
const moves = seed.slice(moveAt + 1, moveAt + 1 + traceLessons.length);
const loaded = content.split('\n').filter(line => line.trim().startsWith('insert into public.lessons') && line.includes(",'trace',"))
  .map(line => /'(posn-[0-9me]+-q\d+)'/.exec(line)?.[1]);
const BLOCK = [
  'do $p3$', 'declare', ' v_org uuid;', ' v_moved int;', 'begin',
  " if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then",
  "  raise exception 'Not confirmed for the preview' using errcode = '22023'; end if;",
  ' if (select count(*) from public.orgs) <> 1 then',
  "  raise exception 'Expected one school' using errcode = '55000'; end if;",
  ' select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id;',
  ' if v_org is null then',
  "  raise exception 'The school has no settings' using errcode = '55000'; end if;",
  ' if exists (select 1 from public.ops_settings s where s.org_id = v_org and s.real_data_marker is not null) then',
  "  raise exception 'Not a preview database' using errcode = '55000'; end if;",
  ` if not exists (select 1 from public.modules m where m.org_id = v_org and m.course_id = '${COURSE}' and m.slug = 'posn-loops')`,
  `  or exists (select 1 from public.modules m where m.org_id = v_org and m.course_id = '${COURSE}' and m.id::text like 'e1300000-%') then`,
  "  raise exception 'Topic modules not loaded' using errcode = '55000'; end if;",
  ` if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}') not between ${loaded.length} and ${traceLessons.length} then`,
  "  raise exception 'Unexpected POSN lessons' using errcode = '55000'; end if;",
  ...p3Rows.map(line => ` ${line.replace(ORG, 'v_org')}`),
  ' update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values',
  ...moves.map(line => ` ${line}`),
  ' ) as v(id,slug,module_id,sort_order) where lessons.org_id=v_org and lessons.id=v.id and lessons.slug=v.slug;',
  ' get diagnostics v_moved = row_count;',
  ` if v_moved <> ${traceLessons.length} or (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}') <> ${traceLessons.length} then`,
  "  raise exception 'Lessons not in order' using errcode = '55000'; end if;",
  'end $p3$;',
];

describe('posn-p3-lessons.sql', () => {
  it('is comments, then one DO block whose every line is listed here, then nothing', () => {
    const start = lines.indexOf('do $p3$');
    expect(lines.slice(0, start).every(line => line.startsWith('--'))).toBe(true);
    expect(lines.slice(start, start + BLOCK.length)).toEqual(BLOCK);
    expect(lines.slice(start + BLOCK.length).filter(line => line.trim())).toEqual([]);
  });
  it('adds exactly the lessons content.sql does not have, as the seed inserts them (in a topic module), skipping rows that exist', () => {
    const added = p3Rows.map(line => /,'(posn-[0-9me]+-q\d+)','\{/.exec(line)?.[1]);
    expect([...added].sort()).toEqual(traceLessons.map(lesson => lesson.id).filter(id => !loaded.includes(id)).sort());
    for (const line of p3Rows) {
      expect(line).toMatch(/ on conflict do nothing;$/);
      expect(posnModules.some(module => line.includes(`','${module.id}','`)), line.slice(0, 160)).toBe(true);
    }
  });
  it('puts every lesson at the seed’s place in the course order, and counts that all of them are there', () => {
    expect(moves.map(line => /'(posn-[^']+)'/.exec(line)?.[1])).toEqual(traceLessons.map(lesson => lesson.id));
    expect(seed[moveAt + 1 + traceLessons.length]).toMatch(/^\) as v\(id,slug,module_id,sort_order\) where /);
  });
  it('touches only POSN lessons: no accounts, members, access, progress, pins or modules', () => {
    const code = lines.filter(line => !line.startsWith('--')).join('\n');
    expect([...code.matchAll(/(insert into|update|delete from) public\.(\w+)/g)].map(match => `${match[1]} ${match[2]}`))
      .toEqual([...p3Rows.map(() => 'insert into lessons'), 'update lessons']);
    for (const banned of ['auth.', 'profiles', 'user_roles', 'class_members', 'class_courses', 'class_lesson_access', 'lesson_progress', 'xp_ledger', 'truncate', 'content_version=']) {
      expect(code, banned).not.toContain(banned);
    }
    expect(code).not.toMatch(/raise notice/i);
  });
});
