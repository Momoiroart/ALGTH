import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Source contracts only. Relief proves role/trigger/rollback behavior in PostgreSQL.
const source = readFileSync(new URL('../../supabase/migrations/20261005174500_retire_imported_teaching_logs.sql', import.meta.url), 'utf8');
const sql = source.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
const body = sql.split('as $$')[1].split('$$;')[0];

describe('retired imported teaching-log write boundary (static contract)', () => {
  it('guards final rows on every insert and update, including replica-mode DML', () => {
    expect(sql).toContain('create trigger guard_retired_imported_log after insert or update on public.teaching_logs for each row');
    expect(sql).toContain('enable always trigger guard_retired_imported_log');
    expect(sql).not.toContain('update of');
    expect(sql).not.toContain('deferrable');
    expect(body).toContain("if new.status='imported' then raise exception");
  });
  it('refuses relabelling legacy imports into normal or payable reports', () => {
    expect(body).toContain("if tg_op='UPDATE' then if old.status='imported' then raise exception");
    expect(body).not.toMatch(/old\.status\s*(?:<>|!=)/);
  });
  it('has no role, settings or elevated-execution bypass and emits a fixed error only', () => {
    expect(sql).toContain('security invoker set search_path=pg_catalog');
    expect(body).not.toMatch(/auth\.|current_setting|current_user|session_user|has_role|pg_trigger_depth|execute /i);
    const raises = body.match(/raise exception[^;]+;/g);
    expect(raises).toEqual(Array(2).fill("raise exception 'Imported teaching logs are retired' using errcode='55000';"));
    expect(sql).toContain('revoke all on function public.guard_retired_imported_log() from public,anon,authenticated,service_role;');
  });
  it('does not rewrite legacy rows, pay logic, access policy or other tables', () => {
    expect(body.replace(/'[^']*'/g, '')).not.toMatch(/\b(insert|update|delete|truncate|select|perform)\b/i);
    expect(sql).not.toMatch(/\b(drop|grant|policy)\b/i);
    const objects = [...sql.matchAll(/\b(?:on|table) public\.([a-z_]+)/g)].map(match => match[1]);
    expect(objects).toEqual(['teaching_logs', 'teaching_logs']);
    expect(sql).not.toContain('compute_session_pay');
  });
});
