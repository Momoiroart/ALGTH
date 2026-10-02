import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contracts only: Relief owns live RPC, rollback and race tests.
const sql = readFileSync(new URL('../../supabase/migrations/20261002123000_same_day_extra_meetings.sql', import.meta.url), 'utf8')
  .replace(/--[^\n]*/g, '');
const body = (name: string) => {
  const match = sql.match(new RegExp(`create function public\\.${name}\\([\\s\\S]*?as \\$\\$([\\s\\S]*?)end \\$\\$;`));
  if (!match) throw new Error(`Function missing: ${name}`);
  return match[1];
};
const schedule = body('schedule_extra_session');
const create = body('schedule_extra_class_session');

describe('same-day extra meeting migration (static contract)', () => {
  it('exposes only the two authenticated RPCs, with no retrospective replacement', () => {
    const definitions = [...sql.matchAll(/create function public\.([a-z_]+)\(/g)].map(match => match[1]);
    expect(definitions).toEqual(['schedule_extra_session', 'schedule_extra_class_session']);
    for (const signature of ['schedule_extra_session(uuid,timestamptz,integer,uuid)', 'schedule_extra_class_session(text,timestamptz,integer,uuid)']) {
      expect(sql).toContain(`revoke all on function public.${signature} from public,anon,authenticated,service_role;`);
      expect(sql).toContain(`grant execute on function public.${signature} to authenticated;`);
    }
    expect(sql.match(/security definer set search_path=pg_catalog/g)).toHaveLength(2);
    expect(sql).not.toMatch(/create or replace|alter table|grant (?:insert|update|delete)/i);
  });

  it('preserves current teacher assignment and active/paused class scope under the scheduling lock', () => {
    for (const functionBody of [schedule, create]) {
      expect(functionBody).toContain("me is null or org is null or not public.has_role('teacher',org)");
    }
    expect(schedule).toContain("where id=p_class and org_id=org and status in ('active','paused') for share");
    expect(schedule).toContain('c.id is null or c.teacher_id is distinct from me');
    expect(schedule.indexOf('public.lock_room_schedule(org)')).toBeLessThan(schedule.indexOf('select * into c'));
    expect(schedule).toContain("public.current_org() is distinct from org or not public.has_role('teacher',org)");
  });

  it('checks actual time after locks and permits only today at or after the checked instant', () => {
    const steps = [
      'public.lock_room_schedule(org)',
      'select * into c',
      'public.require_open_pay_period(org,p_starts_at)',
      'public.require_after_cutover(org,p_starts_at)',
      'checked_at:=clock_timestamp()',
      'p_starts_at<checked_at or public.bangkok_date(p_starts_at)<>public.bangkok_date(checked_at)',
      'insert into public.sessions',
    ].map(text => schedule.indexOf(text));
    expect(steps.every(index => index >= 0)).toBe(true);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(schedule).toContain("'Extra session must start today at or after now' using errcode='22023'");
    expect(schedule).not.toMatch(/p_starts_at<=|bangkok_date\([^)]*(?:ends_at|p_minutes)/);
  });

  it('preserves duration, room, daily-cap and normal-template behavior', () => {
    expect(schedule).toContain('p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480');
    expect(schedule).toContain('where id=p_room and org_id=org and active');
    expect(schedule).toContain("x.created_by=me and x.unscheduled and x.created_at>checked_at-interval '1 day')>=20");
    expect(schedule).toContain('x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1');
    for (const fallback of ["coalesce(tpl.kind,'group')", "coalesce(tpl.pay_kind,'regular')", "coalesce(tpl.course_levels,'{}')"]) {
      expect(schedule).toContain(fallback);
    }
    expect(schedule).not.toContain('room_shared');
  });

  it('creates only a scheduled meeting, leaving all teaching/pay evidence untouched', () => {
    expect(schedule).toContain("'scheduled',true,me)");
    expect(sql).not.toMatch(/(?:insert into|update|delete from) public\.(?:teaching_logs|attendance|payouts|pay_periods|pay_rates)\b/);
    expect(sql).not.toContain('compute_session_pay');
    expect(sql).not.toContain('complete_lesson');
    expect(schedule.match(/insert into public\./g)).toHaveLength(1);
  });

  it('reuses the private pending-review class helper inside one atomic wrapper', () => {
    const steps = [
      'public.lock_room_schedule(org)',
      'class_id:=public.create_urgent_class_for_current_teacher(p_name)',
      's:=public.schedule_extra_session(class_id,p_starts_at,p_minutes,p_room)',
      'insert into public.audit_log',
      'return s;',
    ].map(text => create.indexOf(text));
    expect(steps.every(index => index >= 0)).toBe(true);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(create).toContain("'class.urgent_created','classes'");
    expect(create).not.toMatch(/exception when|insert into public\.classes|needs_admin_review\s*=/);
    const helper = readFileSync(new URL('../../supabase/migrations/20260928061000_urgent_class_review.sql', import.meta.url), 'utf8');
    expect(helper).toContain("values (v_org, v_name, v_me, 'active', true)");
  });
});
