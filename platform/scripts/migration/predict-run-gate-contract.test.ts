import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for 20261021180000_predict_run_gate.sql (the Owner 21 Oct 17:45). It does not execute SQL:
// Relief runs supabase/tests/database/predict_run_gate.test.sql (no '*' run on a wrong pick before Hint 2).
const directory = new URL('../../supabase/migrations/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/^ï»¿/, '').replace(/\r\n/g, '\n');
const define = (sql: string) => [...sql.matchAll(/create (?:or replace )?function public\.check_lesson_step\([\s\S]*?end \$\$;/g)].map(match => match[0]);

describe('check_lesson_step returns a predict run only after a right answer or Hint 2 (static contract, not DB evidence)', () => {
  const [before] = define(read('20261016130000_code_cases.sql'));
  const after = define(read('20261021180000_predict_run_gate.sql'));
  const oldRun = "'run',coalesce(k.runs->p_answer,k.runs->'*'))";
  const newRun = "'run',coalesce(k.runs->p_answer,case when ok or exists(select 1 from public.lesson_progress r where r.student_id=auth.uid() and r.lesson_id=l.id and r.hints_used>=2) then k.runs->'*' end))";
  it('is re-created once', () => {
    expect(before).toBeDefined();
    expect(after).toHaveLength(1);
  });
  it('is 20261016130000\'s body byte for byte except the run expression', () => {
    expect(before!.split(oldRun)).toHaveLength(2);
    expect(after[0]).toBe(before!.replace(oldRun, newRun));
  });
  it('keeps the grants', () => {
    const sql = read('20261021180000_predict_run_gate.sql');
    expect(sql).toContain('revoke all on function public.check_lesson_step(uuid,text,text) from public,anon;');
    expect(sql).toContain('grant execute on function public.check_lesson_step(uuid,text,text) to authenticated;');
  });
});
