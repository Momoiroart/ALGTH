import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for 20261005130000_hint_after_completion.sql (Relief's 5 Oct 12:23 review, item 3): once a
// lesson is completed, use_lesson_hint ignores index 3 (the answer), so a peek after the pass never turns a mastered
// lesson into completed. It does not execute SQL: Relief owns the pgTAP case (a passed lesson stays mastered) and runs it
// in a DB window. pglast parses the body (scratch pglast_raw.py), so it compiles as plpgsql.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const NAME = '20261005130000_hint_after_completion.sql';
const ORIGINAL = '20260926020000_learning.sql';
// The clean retry (the Owner, 5 Oct 14:24) redefines use_lesson_hint and complete_lesson after this file; its own
// contract (clean-retry-contract.test.ts) pins those definitions against the ones checked here.
const CLEAN = '20261005140000_clean_retry.sql';
const define = (name: string) => new RegExp(`create (?:or replace )?function public\\.${name}\\([\\s\\S]*?end \\$\\$;`, 'g');
/** Every file defining the function, in install order, with its definition. */
const definitions = (name: string) => files.flatMap(file => [...strip(read(file)).matchAll(define(name))].map(match => ({ file, sql: match[0] })));
const migration = strip(read(NAME));

describe('use_lesson_hint after a pass (static contract, not DB evidence)', () => {
  const hint = definitions('use_lesson_hint');
  const before = hint.find(item => item.file === ORIGINAL)!.sql;
  const after = hint.find(item => item.file === NAME)!;
  it('is the next definition after the original (the clean retry follows it), and the only thing the file defines', () => {
    expect(hint.map(item => item.file)).toEqual([ORIGINAL, NAME, CLEAN]);
    expect(after.file).toBe(NAME);
    expect(migration.match(/create (or replace )?function/g)).toEqual(['create or replace function']);
    expect(migration).not.toMatch(/\b(alter table|create table|drop |insert into|delete from|truncate)\b/i);
  });
  it('keeps the original’s header: SECURITY DEFINER, search_path pg_catalog, same signature and result', () => {
    expect(after.sql.startsWith('create or replace function public.use_lesson_hint(p_lesson_id uuid,p_hint_index integer) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$')).toBe(true);
    expect(before.startsWith('create function public.use_lesson_hint(p_lesson_id uuid,p_hint_index integer) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$')).toBe(true);
  });
  it('is the original body byte for byte, plus the row read under lock and the one guard', () => {
    const lock = ' select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;\n';
    const guard = ' if p_hint_index=3 and r.completed_at is not null then return to_jsonb(r);end if;\n';
    expect(after.sql).toContain(`perform public.ensure_lesson_progress(l);\n${lock}${guard} update public.lesson_progress set`);
    const body = (sql: string) => sql.slice(sql.indexOf(' as $$'));
    // Taking the two lines out (and the line break the original did not have) gives the original back exactly.
    expect(body(after.sql).replace(lock, '').replace(guard, '').replace('perform public.ensure_lesson_progress(l);\n update', 'perform public.ensure_lesson_progress(l);update')).toBe(body(before));
  });
  it('ignores only index 3, and only once completed_at is set (as complete_lesson marks a pass); hints 1 and 2 are recorded as before', () => {
    expect(after.sql.match(/p_hint_index=3/g)).toHaveLength(2); // the guard, and the original's answer_revealed rule
    expect(after.sql).toContain('answer_revealed=answer_revealed or p_hint_index=3');
    expect(after.sql).toContain('hints_used=greatest(hints_used,p_hint_index)');
    expect(after.sql.indexOf('for update;')).toBeLessThan(after.sql.indexOf('r.completed_at is not null'));
    expect(after.sql.indexOf('r.completed_at is not null')).toBeLessThan(after.sql.indexOf('update public.lesson_progress'));
    const complete = definitions('complete_lesson');
    expect(complete.map(item => item.file), 'complete_lesson is unchanged here (the clean retry redefines it later)').toEqual([ORIGINAL, CLEAN]);
    expect(complete[0]!.sql).toContain("update public.lesson_progress set status='completed',completed_at=now()");
    expect(complete[0]!.sql).toContain('if r.completed_at is not null then return');
  });
  it('the grants the original gave, stated again: none for public or anon, execute for authenticated', () => {
    expect(migration).toContain('revoke all on function public.use_lesson_hint(uuid,integer) from public,anon;');
    expect(migration).toContain('grant execute on function public.use_lesson_hint(uuid,integer) to authenticated;');
    expect(migration.match(/\bgrant\b/g)).toHaveLength(1);
    expect(read(ORIGINAL)).toContain("proname in ('save_lesson_draft','record_prediction','record_lesson_run','use_lesson_hint','save_notebook','record_learning_time','complete_lesson') loop\n execute format('revoke all on function %s from public,anon',p.signature);execute format('grant execute on function %s to authenticated',p.signature);");
  });
  it('raises no values and reads no role through current_user', () => {
    expect(after.sql).not.toMatch(/current_user|session_user/);
    for (const raise of after.sql.match(/raise exception '[^']*'/g) ?? []) expect(raise).toBe("raise exception 'Invalid hint'");
  });
});
