// P4·C review 3 (Relief 10:52): a class made by the wizard kept no weekly time, so its page said "No weekly time yet"
// right after Create. 20261121090000 saves classes.weekly_pattern for Weekly and Flexible classes in the same write.
// The database behaviour is proved by supabase/tests/database/create_class_weekly_pattern.test.sql (Relief's pgTAP lane);
// this pins the migration's shape so a later edit cannot drop the write or widen it to the wrong modes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const migration = readFileSync(new URL('../../../../../../supabase/migrations/20261121090000_create_class_weekly_pattern.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const previous = readFileSync(new URL('../../../../../../supabase/migrations/20261120130000_create_class_lesson_course.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const body = (sql: string) => sql.slice(sql.indexOf('create or replace function public.create_class_with_meetings'));

describe('Create saves the weekly time it booked (P4·C review 3)', () => {
  it('keeps the function signature and only adds the weekly_pattern write', () => {
    const head = (sql: string) => body(sql).slice(0, body(sql).indexOf('returns jsonb'));
    expect(head(migration)).toBe(head(previous));
    expect(body(previous)).not.toContain('weekly_pattern');
    // Removing the new block gives back the previous function exactly (apart from the one new variable).
    const without = body(migration)
      .replace(/ {2}-- P4·C review 3:[\s\S]*?\n {2}end if;\n/, '')
      .replace(' v_version uuid; v_pattern jsonb;', ' v_version uuid;');
    expect(without).toBe(body(previous));
  });
  it('writes only for Weekly and Flexible, inside the same write, after the meetings are booked, and only a valid pattern', () => {
    const fn = body(migration);
    expect(fn).toContain("if p_mode in ('weekly','flexible') then");
    expect(fn.indexOf('booked:=public.book_session_batch(')).toBeLessThan(fn.indexOf('update public.classes set weekly_pattern=v_pattern'));
    expect(fn.indexOf('update public.classes set weekly_pattern=v_pattern')).toBeLessThan(fn.indexOf(' exception\n'));
    expect(fn).toContain('if public.valid_weekly_pattern(v_pattern) then');
    expect(fn).toContain("extract(isodow from ((m.value->>'starts_at')::timestamptz at time zone 'Asia/Bangkok'))::int");
    expect(fn).toContain('where org_id=org and id=p_class;');
  });
});
