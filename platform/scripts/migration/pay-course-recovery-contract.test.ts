import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COURSE_RATES } from '../../packages/pay/src/index';

// Isolated builder checks of the latest migration definitions. They reproduce
// the missing recovery RPC / unsafe close / paused extra gaps before the fix.
// They do not execute SQL: Relief owns pgTAP, permissions and concurrent races.
const directory = new URL('../../supabase/migrations/', import.meta.url);
const sql = readdirSync(directory).filter(name => name.endsWith('.sql')).sort()
  .map(name => readFileSync(new URL(name, directory), 'utf8')).join('\n').replace(/--[^\n]*/g, '');
const definition = (name: string) => {
  const matches = [...sql.matchAll(new RegExp(`create (?:or replace )?function public\\.${name}\\([\\s\\S]*?end \\$\\$;`, 'g'))];
  return matches.at(-1)?.[0] ?? '';
};
const recovery = () => definition('set_session_pay_courses');
const ordered = (source: string, steps: string[]) => {
  const positions = steps.map(step => source.indexOf(step));
  expect(positions.every(position => position >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
};

describe('pay course recovery migration contract (static, not DB evidence)', () => {
  it('prevents extras using the regular teacher move path before any move write', () => {
    const source = definition('move_my_session');
    expect(source).toContain("if s.unscheduled then raise exception 'Extra meetings cannot be moved' using errcode='42501'; end if;");
    ordered(source, ['for update', 'if s.unscheduled', 'update public.sessions set starts_at=']);
  });
  it('adds an authenticated-only admin RPC without changing the report/payment RPC contract', () => {
    expect(recovery()).toContain('p_session uuid,p_course_levels text[],p_reason text) returns jsonb');
    expect(recovery()).toContain('security definer set search_path=pg_catalog');
    expect(sql).toContain('revoke all on function public.set_session_pay_courses(uuid,text[],text) from public,anon,authenticated,service_role;');
    expect(sql).toContain('grant execute on function public.set_session_pay_courses(uuid,text[],text) to authenticated;');
  });

  it('checks current-org admin authority before reading input and after waiting', () => {
    const source = recovery();
    ordered(source, ["actor is null or org is null or not public.has_role('admin',org)", 'reason is null', 'public.lock_room_schedule(org)']);
    expect(source).toContain('where id=p_session and org_id=org for update nowait');
    expect(source).toContain("public.current_org() is distinct from org or not public.has_role('admin',org)");
    expect(source).toContain('s.teacher_id=actor');
    expect(source).toContain('l.session_id=s.id and l.org_id=org and l.author_id=actor');
    expect(source).toContain("'You cannot change your own pay course' using errcode='42501'");
  });

  it('accepts only one-dimensional nonempty unique existing course keys and a bounded reason', () => {
    const source = recovery();
    expect(source).toContain('reason is null or length(reason) not between 1 and 500');
    expect(source).toContain('p_course_levels is null or cardinality(p_course_levels) not between 1 and 4');
    expect(source).toContain('array_ndims(p_course_levels)<>1');
    expect(source).toContain('count(distinct x)');
    expect(source).toContain('x is null or not (x=any(allowed_courses))');
    const allowed = source.match(/allowed_courses constant text\[\]:=array\[([^\]]+)\]/)?.[1];
    expect(allowed).toBeDefined();
    expect([...allowed!.matchAll(/'([^']+)'/g)].map(match => match[1]).sort()).toEqual(Object.keys(COURSE_RATES).sort());
  });

  it('uses schedule/session/period order without waiting on log locks or a busy session', () => {
    const source = recovery();
    ordered(source, ['public.lock_room_schedule(org)', 'for update nowait', "pg_advisory_xact_lock(hashtextextended(org::text||':'||period.start_date::text,0))", 'update public.sessions set course_levels=']);
    expect(source).toContain('exception when lock_not_available then');
    expect(source).toContain("'Session changed; try again' using errcode='40001'");
    expect(source).not.toMatch(/(?:from|update) public\.teaching_logs[^;]+for (?:update|share)/);
    expect(source).not.toContain('lock table');
  });

  it('protects locked/payout history and refuses nonregular or imported history', () => {
    const source = recovery();
    ordered(source, ['p.locked_at is not null', "'Pay period is locked' using errcode='55000'", 'p.period_start=period.start_date', "'Report has already been paid' using errcode='55000'", 'update public.sessions set']);
    expect(source).toContain('p.teacher_id=s.teacher_id');
    expect(source).toContain('l.author_id=p.teacher_id');
    expect(source).toContain("s.pay_kind<>'regular'");
    expect(source).toContain("l.status='imported'");
    expect(source).toContain("l.status='approved'");
    expect(source).toContain("and (not exists(select 1 from public.teaching_logs l");
    expect(source).toContain("l.pay_detail->'reasons'='[\"no-rate\"]'::jsonb");
    expect(source).toContain("jsonb_typeof(l.pay_detail->'reasons') is distinct from 'array'");
    expect(source).toContain("(l.pay_detail->'reasons' @> '[\"no-rate\"]'::jsonb) is distinct from true");
    ordered(source, ["pg_advisory_xact_lock(hashtextextended(org::text||':'||period.start_date::text,0))", "'Only unpriced approved reports can change pay courses'", 'update public.sessions set']);
  });

  it('writes only course levels and an explicit audited reason, leaving repricing separate', () => {
    const source = recovery();
    expect(source.match(/update public\.[a-z_]+ set[^;]+;/g)).toEqual([
      'update public.sessions set course_levels=levels where id=s.id and org_id=org;',
    ]);
    expect(source).toContain("'session.pay_courses_changed','sessions',s.id::text");
    expect(source).toContain("'before',jsonb_build_object('course_levels',s.course_levels)");
    expect(source).toContain("'after',jsonb_build_object('course_levels',levels)");
    expect(source).toContain("'reason',reason");
    expect(source).not.toMatch(/compute_session_pay|recalculate_teaching_pay|insert into public\.(?:teaching_logs|attendance|pay_rates|payouts)/);
  });

  it('returns verifiable stored values and retries unchanged selections without extra history', () => {
    const source = recovery();
    expect(source).toContain('select array_agg(x order by x) into levels from unnest(p_course_levels) x');
    ordered(source, ['if s.course_levels=levels then', "return jsonb_build_object('session_id',s.id,'course_levels',s.course_levels)", 'update public.sessions set']);
    expect(source).toContain("return jsonb_build_object('session_id',s.id,'course_levels',levels)");
  });

  it('prevents closure of exactly-no-rate approved reports under the period advisory lock', () => {
    // 20261007012000 moved the period lock into lock_pay_period_before_mixed; lock_pay_period wraps it (mixed pay).
    const wrapper = definition('lock_pay_period');
    ordered(wrapper, ["if not public.has_role('admin',org)", 'perform public.lock_room_schedule(org);', "'Review all mixed class reports before locking pay period'", 'return query select * from public.lock_pay_period_before_mixed(p_date);']);
    const source = definition('lock_pay_period_before_mixed');
    ordered(source, ["pg_advisory_xact_lock(hashtextextended(o::text||':'||p.start_date::text,0))", "l.pay_detail->'reasons'='[\"no-rate\"]'::jsonb", "'Resolve unpriced reports before locking pay period' using errcode='55000'", 'insert into public.pay_periods']);
    expect(source).toContain("l.org_id=o and l.status='approved'");
    expect(source).toContain('s.org_id=o');
    expect(source).toContain('public.bangkok_date(s.starts_at) between p.start_date and p.end_date');
    expect(source).toContain("'Review all submitted logs first'");
    expect(source).toContain('not x.pay_locks_enabled');
    expect(source).toContain('return query insert into public.payouts');
    expect(source).not.toMatch(/pay_detail[^\n;]+\?\s*'no-rate'/);
  });

  it('allows planned extras only for active classes while retaining existing scheduling guards', () => {
    const source = definition('schedule_extra_session');
    expect(source).toContain("where id=p_class and org_id=org and status='active' for share");
    expect(source).not.toContain("'paused'");
    for (const guard of ['not public.class_teacher_access_internal(c.id,me)', 'public.lock_room_schedule(org)', 'public.require_open_pay_period', 'public.require_after_cutover', 'checked_at:=clock_timestamp()', 'p_starts_at<checked_at', '>=20']) expect(source).toContain(guard);
  });
});
