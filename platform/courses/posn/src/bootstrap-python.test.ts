import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { traceLessons } from './lessons.ts';
import { posnModules } from './modules.ts';
import { pyStepLessons } from './pysteps/lessons.ts';

// supabase/bootstrap/posn-python-lessons.sql: the fastxpson Python section (the Owner 12 Oct) for the boss preview, the
// add-on after posn-p3-lessons.sql (frozen once run). Every line of its block comes from the seed's own rows.
const read = (path: string) => readFileSync(new URL(`../../../supabase/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const script = read('bootstrap/posn-python-lessons.sql').split('\n');
const p3 = read('bootstrap/posn-p3-lessons.sql').split('\n');
const seed = read('seed/20_learning.sql').split('\n');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const COURSE = 'd1000000-0000-4000-8000-000000000003';
const python = traceLessons.filter(lesson => lesson.language === 'python');
const cCount = traceLessons.length - python.length;

describe('posn-python-lessons.sql', () => {
  const guards = p3.slice(p3.indexOf('do $p3$') + 5, p3.findIndex(line => line.includes("'Topic modules not loaded'")) + 1);
  const modules = seed.filter(line => line.startsWith('insert into public.modules') && line.includes(`'${COURSE}','posn-py-`)).map(line => ` ${line.replace(ORG, 'v_org')}`);
  const lessons = seed.filter(line => line.startsWith('insert into public.lessons(') && line.includes(",'posn-py")).map(line => ` ${line.replace(ORG, 'v_org')}`);
  const at = seed.map((line, i) => (line.startsWith('update public.lessons set module_id=v.module_id') ? i : -1)).reduce((last, i) => Math.max(last, i), -1);
  const moves: string[] = []; for (let k = at + 1; seed[k]?.startsWith('  ('); k++) moves.push(` ${seed[k]}`);
  // fastx phase 1: each step lesson's server keys, the seed's generated block without its comment lines.
  const keysOf = (id: string) => { const at = seed.findIndex(line => line.startsWith(`-- py-step keys ${id} `)); return seed.slice(at + 1, seed.indexOf(`-- end py-step keys ${id}`, at)).map(line => ` ${line}`); };
  const keys = pyStepLessons.flatMap(lesson => keysOf(lesson.id));
  const total = traceLessons.length + pyStepLessons.length;

  it('is comments, then one DO block whose every line comes from the seed and the P3 add-on\'s guards, then nothing', () => {
    const body = script.slice(script.indexOf('do $py$'));
    expect(script.slice(0, script.indexOf('do $py$')).every(line => line.startsWith('--'))).toBe(true);
    expect(body).toEqual([
      'do $py$', 'declare', ' v_org uuid;', ' v_moved int;', 'begin', ...guards,
      ` if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}' and l.module_id::text not like 'e1320000-%') <> ${cCount} then`,
      "  raise exception 'C lessons not loaded' using errcode = '55000'; end if;",
      // each step lesson's row, then its own keys
      ...modules, ...lessons.slice(0, python.length), ...pyStepLessons.flatMap(lesson => [lessons.find(line => line.includes(`,'${lesson.id}','{`))!, ...keysOf(lesson.id)]),
      ' update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values', ...moves,
      ' ) as v(id,slug,module_id,sort_order) where lessons.org_id=v_org and lessons.id=v.id and lessons.slug=v.slug;',
      ' get diagnostics v_moved = row_count;',
      ` if v_moved <> ${python.length} or (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}') <> ${total} then`,
      "  raise exception 'Lessons not in order' using errcode = '55000'; end if;",
      'end $py$;', '',
    ]);
  });

  it('adds exactly the Python modules and lessons, in teaching order after the C lessons, and touches nothing else', () => {
    expect(modules.map(line => /'(posn-py-[^']+)'/.exec(line)?.[1])).toEqual(posnModules.filter(module => module.language === 'python').map(module => module.slug));
    expect(lessons.map(line => /,'(posn-py[^']+)','\{/.exec(line)?.[1])).toEqual([...python, ...pyStepLessons].map(lesson => lesson.id));
    expect(keys.filter(line => line.startsWith(' (')).length).toBe(pyStepLessons.reduce((sum, lesson) => sum + lesson.steps.length, 0));
    expect(moves.map(line => /'(posn-py[^']+)'/.exec(line)?.[1])).toEqual(python.map(lesson => lesson.id));
    expect(python.map(lesson => lesson.order)).toEqual(python.map((_, i) => cCount + i + 1));
    const statements = script.filter(line => /^ (insert|update|delete)/.test(line)).map(line => line.trim().split('(')[0]!.replace(/\s+/g, ' ').replace(/ where lesson_id=.*$/, '').trim());
    expect(new Set(statements)).toEqual(new Set(['insert into public.modules', 'insert into public.lessons', 'insert into public.lesson_step_keys', 'delete from public.lesson_step_keys', 'update public.lessons set module_id=v.module_id, sort_order=v.sort_order from']));
    expect(script.join('\n')).not.toMatch(/class_lesson_access|lesson_progress|auth\.|profiles|members/);
    // Safe to run again: every insert skips a row that exists.
    for (const line of [...modules, ...lessons]) expect(line).toMatch(/ on conflict do nothing;$/);
  });
});
