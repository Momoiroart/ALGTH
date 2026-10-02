import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Static builder guard checks only. Relief executes exact-boundary, wrong-clock,
// role/org and meeting-update race cases against PostgreSQL.
const migration = (name: string) => readFileSync(new URL(`../../supabase/migrations/${name}.sql`, import.meta.url), 'utf8');
const clean = (sql: string) => sql.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
const functionSource = (sql: string, name: string) => {
  const match = sql.match(new RegExp(`create or replace function public\\.${name}\\([\\s\\S]*?end \\$\\$;`));
  if (!match) throw new Error(`Function missing: ${name}`);
  return clean(match[0]);
};
const source = migration('20261002121500_report_end_boundary');
const submit = functionSource(source, 'submit_teaching_log');
const review = functionSource(source, 'review_teaching_log');
const endGuard = "if s.ends_at>clock_timestamp() then raise exception 'Session has not ended' using errcode='P0001'; end if;";

describe('report-end boundary migration (static contract)', () => {
  it('retains every submit guard and write apart from strengthening start-time to end-time', () => {
    const previous = functionSource(migration('20260930020000_ops_settings_switches'), 'submit_teaching_log');
    const expected = previous
      .replace("s.status<>'scheduled' or s.starts_at>now()", "s.status<>'scheduled'")
      .replace('update public.teaching_logs set', `${endGuard} update public.teaching_logs set`);
    expect(submit).toBe(expected);
  });

  it('adds only the approved end guard to review, preserving rejection and pay behavior', () => {
    const previous = functionSource(migration('20260930080000_set_session_type'), 'review_teaching_log');
    expect(review).toBe(previous.replace('if p_approve then', `if p_approve then ${endGuard}`));
    expect(review.split('else update public.teaching_logs')[1]).not.toContain('clock_timestamp');
  });

  it('allows the exact end and checks actual server time after meeting and period locks', () => {
    for (const body of [submit, review]) {
      expect(body).toContain(endGuard);
      expect(body).not.toContain('s.ends_at>=');
      const positions = ['for update;', 'for share;', 'perform public.require_open_pay_period', endGuard, 'update public.teaching_logs set']
        .map(text => body.indexOf(text));
      expect(positions.every(index => index >= 0)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
    }
  });

  it('does not rewrite history, saving drafts, schemas, grants or the rate engine', () => {
    const definitions = [...source.matchAll(/create or replace function public\.([a-z_]+)\(/g)].map(match => match[1]);
    expect(definitions).toEqual(['submit_teaching_log', 'review_teaching_log']);
    const outsideFunctions = source.replace(/create or replace function[\s\S]*?end \$\$;/g, '').replace(/--[^\n]*/g, '').trim();
    expect(outsideFunctions).toBe('');
    const saved = functionSource(migration('20260930020000_ops_settings_switches'), 'save_teaching_log');
    expect(saved).toContain("if s.starts_at>now() then raise exception 'Session has not started'");
    expect(saved).not.toContain('if s.ends_at');
  });
});
