import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HKICO_BLOCKLY_COURSE_ID, HKICO_SCRATCH_COURSE_ID, hkicoBlocklyModules, hkicoScratchModules } from './modules.ts';
import { pyStepLessons } from './pysteps/lessons.ts';

// supabase/bootstrap/hkico-blockly-course.sql and hkico-scratch-course.sql: the HKICO Blockly and Scratch courses (the Owner
// 24 Oct 11:40: each its own course) for the boss preview. Every line of each block comes from the seed's own rows and the
// P3 add-on's guards, as hkico-python-course.sql (bootstrap-hkico.test.ts).
const read = (path: string) => readFileSync(new URL(`../../../supabase/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const p3 = read('bootstrap/posn-p3-lessons.sql').split('\n');
const seed = read('seed/20_learning.sql').split('\n');
const ORG = "'11111111-1111-4111-8111-111111111111'";

describe.each([
  { file: 'hkico-blockly-course.sql', tag: '$hkb$', course: HKICO_BLOCKLY_COURSE_ID, modules: hkicoBlocklyModules, prefix: 'hkico-bl', ids: 'f1600000', version: 'hkico-bl-2026-10-v1' },
  { file: 'hkico-scratch-course.sql', tag: '$hks$', course: HKICO_SCRATCH_COURSE_ID, modules: hkicoScratchModules, prefix: 'hkico-sc', ids: 'f1700000', version: 'hkico-sc-2026-10-v1' },
])('$file', ({ file, tag, course, modules, prefix, ids, version }) => {
  const script = read(`bootstrap/${file}`).split('\n');
  const lessonsOf = pyStepLessons.filter(lesson => lesson.id.startsWith(prefix));
  const slugOf = (line: string) => new RegExp(`,'(${prefix}[^']+)','\\{`).exec(line)?.[1];
  const guards = p3.slice(p3.indexOf('do $p3$') + 5, p3.findIndex(line => line.includes("'Not a preview database'")) + 1);
  const reorg = (line: string) => ` ${line.replace(ORG, 'v_org')}`;
  const rows = (table: string) => seed.filter(line => line.startsWith(`insert into public.${table}(`) && line.includes(`'${course}'`));
  const lessons = rows('lessons');
  const keysOf = (id: string) => {
    const at = seed.findIndex(line => line.startsWith(`-- py-step keys ${id} `));
    return at >= 0 ? seed.slice(at + 1, seed.indexOf(`-- end py-step keys ${id}`, at)).map(line => ` ${line}`) : [];
  };

  it('is comments, then one DO block whose every line comes from the seed and the P3 add-on\'s guards, then nothing', () => {
    const at = script.indexOf(`do ${tag}`);
    expect(script.slice(0, at).every(line => line.startsWith('--'))).toBe(true);
    expect(script.slice(at)).toEqual([
      `do ${tag}`, 'declare', ' v_org uuid;', 'begin', ...guards,
      " if to_regprocedure('public.check_code_cases(uuid,text,text,jsonb)') is null or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = to_regclass('public.lesson_step_keys') and a.attname = 'input' and not a.attisdropped) then",
      "  raise exception 'Needs migrations 20261016110000 and 20261016130000' using errcode = '55000'; end if;",
      ...[...rows('courses'), ...rows('course_versions'), ...rows('modules')].map(reorg),
      ...lessons.flatMap(line => [reorg(line), ...keysOf(slugOf(line)!)]),
      ` if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = '${course}') <> ${lessonsOf.length} then`,
      "  raise exception 'Lessons not loaded' using errcode = '55000'; end if;",
      `end ${tag};`, '',
    ]);
  });

  it('the seed adds the course, its version, its modules and every lesson in course order, and the script touches nothing else', () => {
    expect(rows('courses')).toHaveLength(1);
    expect(rows('course_versions').map(line => new RegExp(`'(${prefix}-[^']+)',true\\)`).exec(line)?.[1])).toEqual([version]);
    expect(rows('modules')).toEqual(modules.map(module =>
      `insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('${module.id}',${ORG},'${course}','${module.slug}','${JSON.stringify(module.title)}',${module.sortOrder}) on conflict do nothing;`));
    expect(lessonsOf.length).toBeGreaterThan(0);
    expect(lessons.map(slugOf)).toEqual(lessonsOf.map(lesson => lesson.id));
    lessonsOf.forEach((lesson, i) => {
      const line = lessons[i]!;
      const module = modules.find(each => each.slug === lesson.module)!;
      const n = 100 * (modules.indexOf(module) + 1) + lesson.order;
      expect(line, lesson.id).toContain(`values('${ids}-0000-4000-8000-000000000${n}',${ORG},'${course}','${module.id}','${lesson.id}','${JSON.stringify(lesson.title).replace(/'/g, "''")}',${n},'trace',50,'posn-2026-09-v1',`);
      expect(keysOf(lesson.id).length, lesson.id).toBeGreaterThan(0);
    });
    expect(script.join('\n')).not.toMatch(/class_courses|class_lesson_access|lesson_progress|auth\.|profiles|members|update public\./);
    for (const line of [...rows('courses'), ...rows('course_versions'), ...rows('modules'), ...lessons]) expect(line).toMatch(/ on conflict do nothing;$/);
  });
});
