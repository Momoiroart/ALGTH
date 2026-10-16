import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for 20261016130000_code_cases.sql's re-created check_lesson_step (B3 skeptic #1). It does not
// execute SQL: Relief runs supabase/tests/database/code_cases.test.sql (both step checks of a coding lesson throw 22023).
const directory = new URL('../../supabase/migrations/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
const define = (sql: string) => [...sql.matchAll(/create (?:or replace )?function public\.check_lesson_step\([\s\S]*?end \$\$;/g)].map(match => match[0]);

describe('check_lesson_step refuses a coding lesson (static contract, not DB evidence)', () => {
  const [before] = define(read('20261016110000_lesson_step_keys.sql'));
  const after = define(read('20261016130000_code_cases.sql'));
  const notFound = " if not found then raise exception 'Unknown step' using errcode='22023';end if;\n";
  const guard = " if exists(select 1 from public.lesson_step_keys where lesson_id=l.id and input is not null) then raise exception 'Unknown step' using errcode='22023';end if;\n";
  it('is re-created once in 20261016130000', () => {
    expect(before).toBeDefined();
    expect(after).toHaveLength(1);
  });
  it('is 20261016110000\'s body byte for byte plus the one guard after the unknown-step check', () => {
    expect(before!.split(notFound)).toHaveLength(2);
    expect(after[0]).toBe(before!.replace('create function', 'create or replace function').replace(notFound, notFound + guard));
  });
  it('the guard runs before any write', () => {
    expect(after[0]!.indexOf(guard)).toBeLessThan(after[0]!.indexOf('ensure_lesson_progress'));
    expect(after[0]!.indexOf(guard)).toBeLessThan(after[0]!.indexOf('insert into'));
  });
});
