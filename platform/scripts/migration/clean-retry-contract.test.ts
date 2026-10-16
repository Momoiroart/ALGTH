import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for 20261005140000_clean_retry.sql (the Owner, 5 Oct 14:24: after "Practise again" in POSN, a
// pass without "Show one answer" during that retry gives the full practice points and the star back; no second XP). It
// does not execute SQL: Relief owns the pgTAP cases (retry start rules, reveals in and out of a retry, the clean mark set
// once, XP unchanged, grants, a reveal racing a pass) and runs them in a DB window. pglast parses the bodies (scratch
// pglast_raw.py), so they compile as plpgsql.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const NAME = '20261005140000_clean_retry.sql';
const HINT = '20261005130000_hint_after_completion.sql';
const ORIGINAL = '20260926020000_learning.sql';
const define = (name: string) => new RegExp(`create (?:or replace )?function public\\.${name}\\([\\s\\S]*?end \\$\\$;`, 'g');
/** Every file defining the function, in install order, with its definition. */
const definitions = (name: string) => files.flatMap(file => [...strip(read(file)).matchAll(define(name))].map(match => ({ file, sql: match[0] })));
const migration = strip(read(NAME));
const body = (sql: string) => sql.slice(sql.indexOf(' as $$'));
const header = (name: string, args: string) => `create or replace function public.${name}(${args}) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$`;

describe('the clean retry migration (static contract, not DB evidence)', () => {
  it('defines only the retry RPC, use_lesson_hint and complete_lesson', () => {
    expect(migration.match(/create (?:or replace )?function public\.\w+/g)).toEqual([
      'create function public.start_lesson_retry', 'create or replace function public.use_lesson_hint', 'create or replace function public.complete_lesson',
    ]);
    // Outside the three bodies (complete_lesson's own inserts are the original's): one alter table and the grants.
    const outside = migration.replace(/create (?:or replace )?function [\s\S]*?end \$\$;/g, '');
    expect(outside).not.toMatch(/\b(create table|drop |insert into|delete from|update |truncate|create policy|alter policy)\b/i);
    expect(outside.match(/\balter table\b/g)).toHaveLength(1);
  });
  it('adds the four retry columns to lesson_progress, all off for every existing row', () => {
    expect(migration).toContain('alter table public.lesson_progress\n add column retry_started_at timestamptz,\n add column retry_attempts integer check(retry_attempts>=0),\n add column retry_revealed boolean not null default false,\n add column clean_retry_at timestamptz;');
    // No default for the times: every row starts with no retry open and no clean retry (no one-time correction).
    expect(migration).not.toMatch(/(retry_started_at|clean_retry_at) timestamptz (not null|default)/);
  });
  it('raises no values and reads no role through current_user', () => {
    expect(migration).not.toMatch(/current_user|session_user/);
    expect(migration.match(/raise exception '[^']*'/g)).toEqual(["raise exception 'A completed written-test lesson is required'", "raise exception 'Invalid hint'", "raise exception 'A recorded passing run is required'"]);
  });
});

describe('start_lesson_retry', () => {
  const retry = definitions('start_lesson_retry');
  const sql = retry[0]!.sql;
  it('is defined here, SECURITY DEFINER with search_path pg_catalog; B3 (20261016130000) widens only its kind condition to pycode', () => {
    expect(retry.map(item => item.file)).toEqual([NAME, '20261016130000_code_cases.sql']);
    const widened = retry[1]!.sql.replace("l.kind not in ('trace','pycode')", "l.kind is distinct from 'trace'");
    expect(widened).toBe(sql.replace('create function', 'create or replace function'));
    expect(sql.startsWith('create function public.start_lesson_retry(p_lesson_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$')).toBe(true);
  });
  it('passes the learning gate, reads the learner’s own row under lock, and opens a retry only on a completed written-test lesson', () => {
    expect(sql).toContain('begin l:=public.require_learning_lesson(p_lesson_id);\n select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;\n');
    expect(sql).toContain(" if not found or r.completed_at is null or l.kind is distinct from 'trace' then raise exception 'A completed written-test lesson is required' using errcode='22023';end if;\n");
    expect(sql.indexOf('for update;')).toBeLessThan(sql.indexOf('r.completed_at is null'));
    expect(sql.indexOf("'22023'")).toBeLessThan(sql.indexOf('update public.lesson_progress'));
  });
  it('opens a fresh retry: its time, the attempts so far, no answer shown in it; nothing else on the row', () => {
    expect(sql).toContain(' update public.lesson_progress set retry_started_at=now(),retry_attempts=r.attempts,retry_revealed=false,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;');
    expect(sql.match(/update public\./g)).toHaveLength(1);
    expect(sql).not.toMatch(/answer_revealed|clean_retry_at|hints_used|status=|completed_at=|xp_ledger/);
  });
  it('grants like the other learning RPCs: none for public or anon, execute for authenticated', () => {
    expect(migration).toContain('revoke all on function public.start_lesson_retry(uuid) from public,anon;\ngrant execute on function public.start_lesson_retry(uuid) to authenticated;');
  });
});

describe('use_lesson_hint in a retry', () => {
  const hint = definitions('use_lesson_hint');
  const before = hint.find(item => item.file === HINT)!.sql; const after = hint.at(-1)!;
  const oldGuard = ' if p_hint_index=3 and r.completed_at is not null then return to_jsonb(r);end if;\n';
  const newGuard = ' if p_hint_index=3 and r.completed_at is not null then if r.retry_started_at is not null then update public.lesson_progress set retry_revealed=true,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;end if;return to_jsonb(r);end if;\n';
  it('is the latest definition, after the original and 20261005130000', () => {
    expect(hint.map(item => item.file)).toEqual([ORIGINAL, HINT, NAME]);
    expect(after.sql.startsWith(header('use_lesson_hint', 'p_lesson_id uuid,p_hint_index integer'))).toBe(true);
  });
  it('is 20261005130000’s body byte for byte with only the after-a-pass guard grown', () => {
    expect(before).toContain(oldGuard);
    expect(body(after.sql).replace(newGuard, oldGuard)).toBe(body(before));
  });
  it('after a pass, index 3 marks only the open retry; answer_revealed and the hint count never change then', () => {
    const guard = newGuard.slice(newGuard.indexOf('then') + 4, newGuard.lastIndexOf('return'));
    expect(guard).not.toMatch(/answer_revealed|hints_used|clean_retry_at/);
    expect(guard).toContain('set retry_revealed=true,updated_at=now()');
    // Read under the row lock before it decides.
    expect(after.sql.indexOf('for update;')).toBeLessThan(after.sql.indexOf('r.retry_started_at is not null'));
  });
  it('states the original grants again', () => {
    expect(migration).toContain('revoke all on function public.use_lesson_hint(uuid,integer) from public,anon;\ngrant execute on function public.use_lesson_hint(uuid,integer) to authenticated;');
  });
});

describe('complete_lesson on a repeat pass', () => {
  const complete = definitions('complete_lesson');
  const before = complete.find(item => item.file === ORIGINAL)!.sql; const after = complete.at(-1)!;
  const oldRepeat = " if r.completed_at is not null then return jsonb_build_object('completed',true,'alreadyCompleted',true,'xpAwarded',0,'totalXp',oldtotal,'level',floor(oldtotal/200.0)+1);end if;\n";
  const clean = 'clean:=coalesce(r.answer_revealed and r.retry_started_at is not null and not r.retry_revealed and r.attempts>r.retry_attempts,false);';
  const mark = ' if clean and r.clean_retry_at is null then update public.lesson_progress set clean_retry_at=now(),updated_at=now() where student_id=auth.uid() and lesson_id=l.id;end if;\n';
  const newRepeat = ` if r.completed_at is not null then ${clean}\n${mark} return jsonb_build_object('completed',true,'alreadyCompleted',true,'xpAwarded',0,'totalXp',oldtotal,'level',floor(oldtotal/200.0)+1,'cleanRetry',clean);end if;\n`;
  it('is the latest definition, redefined only here', () => {
    expect(complete.map(item => item.file)).toEqual([ORIGINAL, NAME]);
    expect(after.sql.startsWith(header('complete_lesson', 'p_lesson_id uuid,p_result jsonb'))).toBe(true);
  });
  it('is the original byte for byte with one more local and the repeat line split in three', () => {
    expect(before).toContain(oldRepeat);
    expect(after.sql).toContain('gift text;clean boolean;begin');
    expect(body(after.sql).replace('gift text;clean boolean;begin', 'gift text;begin').replace(newRepeat, oldRepeat)).toBe(body(before));
  });
  it('a clean retry: the answer was shown before the pass, a retry is open, nothing shown in it, a run since it; NULL is never clean', () => {
    expect(after.sql).toContain(clean);
    // Decided under the same row lock as the reveal (use_lesson_hint) and the retry (start_lesson_retry).
    expect(after.sql.indexOf('lesson_id=l.id for update;')).toBeLessThan(after.sql.indexOf(clean));
  });
  it('marks the clean retry once and never clears it; no XP, no ledger row, no event on a repeat pass', () => {
    expect(after.sql).toContain(mark);
    expect(after.sql.match(/clean_retry_at=/g)).toHaveLength(1);
    expect(migration).not.toMatch(/clean_retry_at=null|retry_started_at=null/);
    const repeat = after.sql.slice(after.sql.indexOf(' if r.completed_at is not null'), after.sql.indexOf(' award:='));
    expect(repeat).toBe(newRepeat);
    expect(repeat).not.toMatch(/xp_ledger|inventory|achievements|activity_events|\baward\b/);
    expect(repeat).toContain("'xpAwarded',0");
    expect(after.sql.match(/insert into public\.xp_ledger/g)).toHaveLength(1);
  });
  it('keeps every key it returned and adds only cleanRetry, on the repeat pass', () => {
    expect(after.sql.match(/'cleanRetry'/g)).toHaveLength(1);
    expect(after.sql).toContain("return jsonb_build_object('completed',true,'alreadyCompleted',false,'xpAwarded',award,'totalXp',total,'level',floor(total/200.0)+1);end $$;");
  });
  it('states the original grants again', () => {
    expect(migration).toContain('revoke all on function public.complete_lesson(uuid,jsonb) from public,anon;\ngrant execute on function public.complete_lesson(uuid,jsonb) to authenticated;');
    expect(read(ORIGINAL)).toContain("proname in ('save_lesson_draft','record_prediction','record_lesson_run','use_lesson_hint','save_notebook','record_learning_time','complete_lesson') loop\n execute format('revoke all on function %s from public,anon',p.signature);execute format('grant execute on function %s to authenticated',p.signature);");
    expect(migration.match(/\bgrant\b/g)).toHaveLength(3);
    expect(migration.match(/\brevoke all\b/g)).toHaveLength(3);
  });
});
