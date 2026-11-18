// Source contracts only. These checks do not parse/execute SQL or certify database behavior.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUPPLIED_SCRATCH_COURSE, SUPPLIED_SCRATCH_VERSION } from './catalog.ts';
const suppliedTests = [6, 7].map(set => ({ id: `hkico-scratch-set${set}-final`, module: `hkico-scratch-supplied-set${set}` }));

const read = (path: string) => readFileSync(new URL(`../../../supabase/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const seed = read('seed/20_learning.sql');
const block = seed.slice(seed.indexOf('-- Supplied Scratch papers (Owner 17 Nov)'), seed.indexOf('-- CP-C (the Owner'));
const migration = read('migrations/20261117200500_unscored_test_completion.sql');
const original = read('migrations/20261016110000_lesson_step_keys.sql');
const oldLearning = read('migrations/20260926020000_learning.sql');
const validator = (sql: string) => sql.slice(sql.indexOf('create or replace function public.validate_learning_result')).trim();
const guard = " if p_lesson.completion_enabled is distinct from true then raise exception 'Lesson does not accept graded results' using errcode='22023'; end if;\n -- The remaining validator is unchanged from 20261016110000_lesson_step_keys.\n";
const courseId = 'd1000000-0000-4000-8000-000000000008';

describe('unpublished supplied-paper catalog source', () => {
  it('isolates exactly one new course/version, two modules and one session per set', () => {
    expect(block).toContain(`'${SUPPLIED_SCRATCH_COURSE}'`);
    expect(block).toContain(`'${SUPPLIED_SCRATCH_VERSION}',false)`);
    // One row per line, like the rest of the seed, so the content.sql tests see every row's course id (Relief 18 Nov 07:18 #3).
    expect(block.match(/insert into public\./g)).toHaveLength(6);
    expect(block.match(/on conflict do nothing;/g)).toHaveLength(6);
    expect(block.match(/\('e1800000-/g)).toHaveLength(2);
    expect(block.match(/\('f1800000-/g)).toHaveLength(2);
    for (const [i, lesson] of suppliedTests.entries()) {
      const set = i + 6;
      const moduleId = `e1800000-0000-4000-8000-00000000000${set}`;
      const lessonId = `f1800000-0000-4000-8000-00000000000${set}`;
      const row = block.split('\n').find(line => line.startsWith(`insert into public.lessons(`) && line.includes(`values('${lessonId}'`));
      expect(row).toContain(`'${courseId}','${moduleId}','${lesson.id}'`);
      expect(row).toContain(`,1,'trace',0,'${SUPPLIED_SCRATCH_VERSION}','[]',false)`);
      expect(block).toContain(`'${lesson.module}'`);
    }
    expect(block).not.toMatch(/insert into public\.(?:class_courses|class_lesson_access|lesson_step_keys|lesson_progress)|\bupdate\b|\bdelete\b/i);
    expect(block).not.toContain('f1700000-');
    const course = block.split('\n').find(line => line.startsWith('insert into public.courses('))!;
    expect(course).toContain('"th":"ข้อสอบ Scratch ที่ได้รับ · ชุดที่ 6 และ 7"}');
    expect(course).toContain("',false) on conflict do nothing;");
  });
  it('adds only an explicit default-true completion guard to the unchanged legacy validator', () => {
    expect(migration).toContain('add column completion_enabled boolean not null default true;');
    expect(validator(migration).replace(guard, '')).toBe(validator(original));
    expect(migration.match(/create or replace function public\./g)).toHaveLength(1);
    expect(migration).not.toMatch(/\bgrant\b|disable row level security|create table/i);
    expect(oldLearning).toContain('public.validate_learning_result(public.lessons,jsonb),public.ensure_lesson_progress(public.lessons) from public,anon,authenticated;');
  });
  it('retains the executable nonempty-check rule while allowing truthful empty ungraded papers', () => {
    expect(oldLearning).toContain("check(jsonb_typeof(check_ids)='array' and jsonb_array_length(check_ids)>0)");
    expect(migration).toContain('drop constraint lessons_check_ids_check;');
    expect(migration).toContain("check(jsonb_typeof(check_ids)='array' and (not completion_enabled or jsonb_array_length(check_ids)>0))");
  });
});
