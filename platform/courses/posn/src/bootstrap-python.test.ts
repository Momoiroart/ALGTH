import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { traceLessons } from './lessons.ts';
import { POSN_PYTHON_COURSE_ID, posnModules } from './modules.ts';
import { pyStepLessons } from './pysteps/lessons.ts';

// supabase/bootstrap/posn-python-course.sql: the POSN Python course (the Owner 16 Oct: its own course) for the boss
// preview. It replaced posn-python-lessons.sql, which was never run. Every line of its block comes from the seed's own
// rows and the P3 add-on's guards.
const read = (path: string) => readFileSync(new URL(`../../../supabase/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const script = read('bootstrap/posn-python-course.sql').split('\n');
const p3 = read('bootstrap/posn-p3-lessons.sql').split('\n');
const seed = read('seed/20_learning.sql').split('\n');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const COURSE = POSN_PYTHON_COURSE_ID;
const python = traceLessons.filter(lesson => lesson.language === 'python');
// HKICO Python's step lessons are in their own course (bootstrap-hkico.test.ts).
const posnSteps = pyStepLessons.filter(lesson => lesson.id.startsWith('posn-'));
const all = [...posnSteps, ...python];
const sortOrder = (line: string) => Number(/\}',(\d+),'trace',/.exec(line)?.[1]);
const slugOf = (line: string) => /,'(posn-py[^']+)','\{/.exec(line)?.[1];

describe('posn-python-course.sql', () => {
  const guards = p3.slice(p3.indexOf('do $p3$') + 5, p3.findIndex(line => line.includes("'Not a preview database'")) + 1);
  const reorg = (line: string) => ` ${line.replace(ORG, 'v_org')}`;
  const rows = (table: string) => seed.filter(line => line.startsWith(`insert into public.${table}(`) && line.includes(`'${COURSE}'`));
  const lessons = rows('lessons');
  // Updates for a database that has the rows already (the M3 checkpoint, 19 Oct): a module's new title, a lesson's new
  // place (q33 moved from 401 to 405). Each lesson's own update follows its row.
  const titleUpdates = seed.filter(line => line.startsWith('update public.modules set title=') && line.includes(`course_id='${COURSE}'`));
  const placeUpdates = (line: string) => seed.filter(each => each.startsWith('update public.lessons set sort_order=') && each.includes(`id='${/values\('([^']+)'/.exec(line)?.[1]}'`));
  // Each lesson's server keys: the seed's generated block (step answers and code-step cases) without its marker lines.
  const keysOf = (id: string) => {
    const at = seed.findIndex(line => line.startsWith(`-- py-step keys ${id} `));
    return at >= 0 ? seed.slice(at + 1, seed.indexOf(`-- end py-step keys ${id}`, at)).map(line => ` ${line}`) : [];
  };

  it('is comments, then one DO block whose every line comes from the seed and the P3 add-on\'s guards, then nothing', () => {
    const body = script.slice(script.indexOf('do $pyc$'));
    expect(script.slice(0, script.indexOf('do $pyc$')).every(line => line.startsWith('--'))).toBe(true);
    expect(body).toEqual([
      'do $pyc$', 'declare', ' v_org uuid;', 'begin', ...guards,
      " if exists (select 1 from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003' and l.slug like 'posn-py%') then",
      "  raise exception 'Python lessons are in POSN C' using errcode = '55000'; end if;",
      // the two migrations it needs: the coding check and the case input column (B4 review P3)
      " if to_regprocedure('public.check_code_cases(uuid,text,text,jsonb)') is null or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = to_regclass('public.lesson_step_keys') and a.attname = 'input' and not a.attisdropped) then",
      "  raise exception 'Needs migrations 20261016110000 and 20261016130000' using errcode = '55000'; end if;",
      ...[...rows('courses'), ...rows('course_versions'), ...rows('modules'), ...titleUpdates].map(reorg),
      // each lesson's row, its own update, then its own keys
      ...lessons.flatMap(line => [reorg(line), ...placeUpdates(line).map(reorg), ...keysOf(slugOf(line)!)]),
      ` if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}') <> ${all.length} then`,
      "  raise exception 'Lessons not loaded' using errcode = '55000'; end if;",
      'end $pyc$;', '',
    ]);
  });

  it('adds the course, its version, the Python modules and every Python lesson in course order, and touches nothing else', () => {
    expect(rows('courses')).toHaveLength(1);
    expect(rows('course_versions').map(line => /'(posn-py-[^']+)',true\)/.exec(line)?.[1])).toEqual(['posn-py-2026-10-v1']);
    expect(rows('modules').map(line => /'(posn-py-[^']+)'/.exec(line)?.[1])).toEqual(posnModules.filter(module => module.language === 'python').map(module => module.slug));
    // Course order: module by module, then by sort_order (100 × topic + place), as the course map sorts them. Module order
    // is not topic order: nested loops (topic 5) sorts at 250, after loop patterns (topic 8) at 245.
    const order = lessons.map(line => [posnModules.find(module => module.slug === all.find(lesson => lesson.id === slugOf(line))?.module)!.sortOrder, sortOrder(line)] as const);
    expect(order).toEqual([...order].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
    expect(lessons.map(slugOf).sort()).toEqual(all.map(lesson => lesson.id).sort());
    for (const lesson of all) {
      const line = lessons.find(each => slugOf(each) === lesson.id)!;
      const module = posnModules.find(each => each.slug === lesson.module)!;
      expect(line, lesson.id).toContain(`'${COURSE}','${module.id}','${lesson.id}',`);
      expect(Math.floor(sortOrder(line) / 100), lesson.id).toBe(module.topic);
    }
    const keyRows = lessons.flatMap(line => keysOf(slugOf(line)!)).filter(line => line.startsWith(' ('));
    // One row per step; a code step has one per case plus its how row instead.
    const codeKeys = (id: string) => (JSON.parse(read(`../courses/posn/pysteps-keys/${id}.json`)) as { code?: Record<string, { cases: unknown[] }> }).code ?? {};
    expect(keyRows.length).toBe(posnSteps.reduce((sum, lesson) => sum + lesson.steps.reduce((rows, step) => rows + (step.ask.kind === 'code' ? codeKeys(lesson.id)[step.id]!.cases.length + 1 : 1), 0), 0));
    const statements = script.filter(line => /^ (insert|update|delete)/.test(line)).map(line => line.trim().split('(')[0]!.replace(/\s+/g, ' ').replace(/ where lesson_id=.*$/, '').replace(/ set .*$/, '').trim());
    expect(new Set(statements)).toEqual(new Set(['insert into public.courses', 'insert into public.course_versions', 'insert into public.modules', 'update public.modules', 'insert into public.lessons', 'update public.lessons', 'insert into public.lesson_step_keys', 'delete from public.lesson_step_keys']));
    expect(titleUpdates.length).toBeGreaterThan(0);
    expect(lessons.flatMap(placeUpdates)).toHaveLength(1);
    expect(script.join('\n')).not.toMatch(/class_courses|class_lesson_access|lesson_progress|auth\.|profiles|members/);
    // Safe to run again: every insert skips a row that exists.
    for (const line of [...rows('courses'), ...rows('course_versions'), ...rows('modules'), ...lessons]) expect(line).toMatch(/ on conflict do nothing;$/);
  });
});
