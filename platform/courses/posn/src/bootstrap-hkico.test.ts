import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HKICO_PYTHON_COURSE_ID, hkicoModules } from './modules.ts';
import { pyStepLessons } from './pysteps/lessons.ts';

// supabase/bootstrap/hkico-python-course.sql: the HKICO Python course (the Owner 19 Oct: its own course) for the boss
// preview. Every line of its block comes from the seed's own rows and the P3 add-on's guards, as posn-python-course.sql.
const read = (path: string) => readFileSync(new URL(`../../../supabase/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const script = read('bootstrap/hkico-python-course.sql').split('\n');
const p3 = read('bootstrap/posn-p3-lessons.sql').split('\n');
const seed = read('seed/20_learning.sql').split('\n');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const COURSE = HKICO_PYTHON_COURSE_ID;
const hkico = pyStepLessons.filter(lesson => lesson.id.startsWith('hkico-py'));
const slugOf = (line: string) => /,'(hkico-py[^']+)','\{/.exec(line)?.[1];

describe('hkico-python-course.sql', () => {
  const guards = p3.slice(p3.indexOf('do $p3$') + 5, p3.findIndex(line => line.includes("'Not a preview database'")) + 1);
  const reorg = (line: string) => ` ${line.replace(ORG, 'v_org')}`;
  const rows = (table: string) => seed.filter(line => line.startsWith(`insert into public.${table}(`) && line.includes(`'${COURSE}'`));
  const lessons = rows('lessons');
  const keysOf = (id: string) => {
    const at = seed.findIndex(line => line.startsWith(`-- py-step keys ${id} `));
    return at >= 0 ? seed.slice(at + 1, seed.indexOf(`-- end py-step keys ${id}`, at)).map(line => ` ${line}`) : [];
  };

  it('is comments, then one DO block whose every line comes from the seed and the P3 add-on\'s guards, then nothing', () => {
    const at = script.indexOf('do $hkc$');
    expect(script.slice(0, at).every(line => line.startsWith('--'))).toBe(true);
    expect(script.slice(at)).toEqual([
      'do $hkc$', 'declare', ' v_org uuid;', 'begin', ...guards,
      " if to_regprocedure('public.check_code_cases(uuid,text,text,jsonb)') is null or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = to_regclass('public.lesson_step_keys') and a.attname = 'input' and not a.attisdropped) then",
      "  raise exception 'Needs migrations 20261016110000 and 20261016130000' using errcode = '55000'; end if;",
      ...[...rows('courses'), ...rows('course_versions'), ...rows('modules')].map(reorg),
      ...lessons.flatMap(line => [reorg(line), ...keysOf(slugOf(line)!)]),
      ` if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${COURSE}') <> ${hkico.length} then`,
      "  raise exception 'Lessons not loaded' using errcode = '55000'; end if;",
      'end $hkc$;', '',
    ]);
  });

  it('the seed adds the course, its version, its modules and every HKICO lesson in course order, and the script touches nothing else', () => {
    expect(rows('courses')).toHaveLength(1);
    expect(rows('course_versions').map(line => /'(hkico-py-[^']+)',true\)/.exec(line)?.[1])).toEqual(['hkico-py-2026-10-v1']);
    expect(rows('modules')).toEqual(hkicoModules.map(module =>
      `insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('${module.id}',${ORG},'${COURSE}','${module.slug}','${JSON.stringify(module.title)}',${module.sortOrder}) on conflict do nothing;`));
    expect(lessons.map(slugOf)).toEqual(hkico.map(lesson => lesson.id));
    hkico.forEach((lesson, i) => {
      const line = lessons[i]!;
      const module = hkicoModules.find(each => each.slug === lesson.module)!;
      const n = 100 * (hkicoModules.indexOf(module) + 1) + lesson.order;
      expect(line, lesson.id).toContain(`values('f1500000-0000-4000-8000-000000000${n}',${ORG},'${COURSE}','${module.id}','${lesson.id}','${JSON.stringify(lesson.title).replace(/'/g, "''")}',${n},'trace',50,'posn-2026-09-v1',`);
      expect(keysOf(lesson.id).length, lesson.id).toBeGreaterThan(0);
    });
    expect(script.join('\n')).not.toMatch(/class_courses|class_lesson_access|lesson_progress|auth\.|profiles|members|update public\./);
    for (const line of [...rows('courses'), ...rows('course_versions'), ...rows('modules'), ...lessons]) expect(line).toMatch(/ on conflict do nothing;$/);
  });
});
