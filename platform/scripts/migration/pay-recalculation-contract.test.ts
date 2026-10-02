import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder-only static contract checks, not database/RLS/concurrency evidence.
// Relief owns execution of these RPCs and the required pgTAP/race gates.
const sql = readFileSync(new URL('../../supabase/migrations/20261002120000_teaching_pay_recalculation.sql', import.meta.url), 'utf8')
  .replace(/--[^\n]*/g, '');
const body = (name: string) => {
  const match = sql.match(new RegExp(`create function public\\.${name}\\([\\s\\S]*?as \\$\\$([\\s\\S]*?)end \\$\\$;`));
  if (!match) throw new Error(`Function body missing: ${name}`);
  return match[1];
};

describe('teaching-pay correction SQL security contract (static)', () => {
  it('exposes only authenticated RPCs and keeps the lock helper private', () => {
    for (const signature of ['teaching_pay_preview_locked(uuid)', 'preview_teaching_pay(uuid)', 'recalculate_teaching_pay(uuid,text,jsonb)']) {
      expect(sql).toContain(`revoke all on function public.${signature} from public,anon,authenticated,service_role;`);
    }
    const grants = [...sql.matchAll(/grant execute[^;]+;/g)].map(([grant]) => grant);
    expect(grants).toEqual([
      'grant execute on function public.preview_teaching_pay(uuid) to authenticated;',
      'grant execute on function public.recalculate_teaching_pay(uuid,text,jsonb) to authenticated;',
    ]);
    expect(sql.match(/security definer set search_path=pg_catalog/g)).toHaveLength(3);
    expect(sql).not.toMatch(/create (?:or replace )?table|alter table|grant (?:insert|update|delete)/i);
  });

  it('requires current-org admin authority, a different author and an approved report', () => {
    const preview = body('teaching_pay_preview_locked');
    expect(preview).toContain("actor is null or org is null or not public.has_role('admin',org)");
    expect(preview).toContain('where id=p_log and org_id=org for update');
    expect(preview).toContain('if l.author_id=actor then');
    expect(preview).toContain("if l.status<>'approved' or l.session_id is null then");
    expect(preview).toContain("public.current_org() is distinct from org or not public.has_role('admin',org)");
  });

  it('locks in approval order and checks both locked periods and payouts before calculation', () => {
    const preview = body('teaching_pay_preview_locked');
    const steps = [
      'where id=p_log and org_id=org for update',
      'where id=l.session_id and org_id=org for share',
      "pg_advisory_xact_lock(hashtextextended(org::text||':'||period.start_date::text,0))",
      'p.locked_at is not null',
      'p.period_start=period.start_date and p.teacher_id=l.author_id',
      'lock table public.pay_rates in share mode',
      'pay:=public.compute_session_pay(',
    ].map(text => preview.indexOf(text));
    expect(steps.every(index => index >= 0)).toBe(true);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(preview).toContain("'Pay period is locked' using errcode='55000'");
    expect(preview).toContain("'Report has already been paid' using errcode='55000'");
  });

  it('reuses the server rate engine and retains non-pricing disqualifiers', () => {
    const preview = body('teaching_pay_preview_locked');
    expect(preview).toContain('public.bangkok_date(s.starts_at),public.bangkok_date(now())');
    expect(preview).toContain("array['not-taught','no-attendance']");
    expect(preview).toContain("coalesce(l.pay_detail->'reasons','[]'::jsonb) ? protected_reason");
    expect(preview).toContain('reasons:=reasons||jsonb_build_array(protected_reason)');
    expect(preview).toContain("'{eligible}',to_jsonb(jsonb_array_length(reasons)=0)");
    expect(sql).not.toMatch(/create (?:or replace )?function public\.(?:compute_session_pay|confirm_pay_rate)/);
  });

  it('requires a reason and the whole fresh preview before the only financial update', () => {
    const confirm = body('recalculate_teaching_pay');
    expect(confirm).toContain("reason text:=btrim(p_reason,E' \\t\\r\\n')");
    expect(confirm).toContain('reason is null or length(reason) not between 1 and 500');
    const steps = [
      'preview:=public.teaching_pay_preview_locked(p_log)',
      'if p_expected is distinct from preview then',
      "'Pay preview changed; preview again' using errcode='40001'",
      "if not (preview->>'changed')::boolean then",
      'update public.teaching_logs set',
      'insert into public.audit_log',
    ].map(text => confirm.indexOf(text));
    expect(steps.every(index => index >= 0)).toBe(true);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(confirm.match(/\bp_expected\b/g)).toHaveLength(1);
    expect(confirm).toContain("'Pay calculation is unchanged; preview again' using errcode='40001'");
  });

  it('changes only the pay snapshot and update timestamp, preserving approval and attendance', () => {
    const confirm = body('recalculate_teaching_pay');
    const assignments = confirm.match(/update public\.teaching_logs set([\s\S]*?)\n where/)?.[1];
    expect(assignments).toBeDefined();
    const fields = [...assignments!.matchAll(/(?:^|,)\s*([a-z_]+)=/g)].map(match => match[1]);
    expect(fields).toEqual(['payable', 'pay_amount', 'pay_detail', 'updated_at']);
    expect(sql).not.toMatch(/(?:insert into|update|delete from) public\.(?:attendance|sessions|payouts|pay_periods|pay_rates)\b/);
    expect(confirm).toContain("'teaching_log.pay_recalculated','teaching_logs'");
    for (const field of ['reason', 'before', 'after', 'context', 'preview_token']) {
      expect(confirm).toContain(`'${field}',`);
    }
  });

  it('carries approval and input versions and detects complete-result no-ops', () => {
    const preview = body('teaching_pay_preview_locked');
    for (const field of ['log_id', 'before', 'after', 'context', 'log_updated_at', 'reviewed_at', 'session_status']) {
      expect(preview).toContain(`'${field}',`);
    }
    expect(preview).toContain("'changed',before_pay is distinct from after_pay");
    expect(preview).toContain("jsonb_build_object('token',md5(snapshot::text))");
    expect(body('preview_teaching_pay')).toContain('return public.teaching_pay_preview_locked(p_log)');
  });
});
