-- Recover a missing-rate-only report even with an unpaid assistant.
-- Every approved snapshot must remain unpriced; no rates, amounts or approvals change.
create or replace function public.set_session_pay_courses(p_session uuid,p_course_levels text[],p_reason text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 actor uuid:=auth.uid(); org uuid:=public.current_org(); s public.sessions; period record;
 reason text:=btrim(p_reason,E' \t\r\n'); levels text[];
 -- Exactly the existing SalaryRevision course catalog (packages/pay).
 allowed_courses constant text[]:=array['coding-knight','mars-academy','game-design','unity-game-design','python-start','python-pro','front-end'];
begin
 if actor is null or org is null or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501';
 end if;
 if reason is null or length(reason) not between 1 and 500 then
  raise exception 'A reason is required to set pay courses' using errcode='22023';
 end if;
 if p_course_levels is null or cardinality(p_course_levels) not between 1 and 4
  or array_ndims(p_course_levels)<>1
  or exists(select 1 from unnest(p_course_levels) x where x is null or not (x=any(allowed_courses)))
  or (select count(distinct x) from unnest(p_course_levels) x)<>cardinality(p_course_levels) then
  raise exception 'Invalid pay courses' using errcode='22023';
 end if;
 select array_agg(x order by x) into levels from unnest(p_course_levels) x;

 -- Every session UPDATE takes the scheduling mutex in its room trigger. Take
 -- it first, like set_session_type. Never take a log lock: save uses meeting ->
 -- period -> log, while approval/recalculation use log -> meeting -> period.
 -- NOWAIT on the meeting avoids introducing a queued exclusive lock between
 -- those existing shared-lock paths; contention returns a retryable error.
 perform public.lock_room_schedule(org);
 begin
  select * into s from public.sessions where id=p_session and org_id=org for update nowait;
 exception when lock_not_available then
  raise exception 'Session changed; try again' using errcode='40001';
 end;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if s.teacher_id=actor or exists(select 1 from public.teaching_logs l
  where l.session_id=s.id and l.org_id=org and l.author_id=actor) then
  raise exception 'You cannot change your own pay course' using errcode='42501';
 end if;
 if s.pay_kind<>'regular' or s.status<>'scheduled'
  or exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=org and l.status='imported') then
  raise exception 'Only regular nonhistorical meetings can change pay courses' using errcode='55000';
 end if;
 select * into period from public.pay_period_for(public.bangkok_date(s.starts_at));
 perform pg_advisory_xact_lock(hashtextextended(org::text||':'||period.start_date::text,0));
 if exists(select 1 from public.pay_periods p where p.org_id=org and p.locked_at is not null
  and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then
  raise exception 'Pay period is locked' using errcode='55000';
 end if;
 -- Include all report authors (including assistants) and the assigned teacher.
 -- This also refuses a payout whose period was inconsistently left unlocked.
 if exists(select 1 from public.payouts p where p.org_id=org and p.period_start=period.start_date
  and (p.teacher_id=s.teacher_id or exists(select 1 from public.teaching_logs l
   where l.session_id=s.id and l.org_id=org and l.author_id=p.teacher_id))) then
  raise exception 'Report has already been paid' using errcode='55000';
 end if;
 if public.current_org() is distinct from org or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501';
 end if;
 -- Only the missing-rate recovery case may change courses after approval.
 -- Hold the existing meeting and period locks before reading report snapshots.
 if exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=org and l.status='approved')
  and (not exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=org
    and l.status='approved' and l.pay_detail->'reasons'='["no-rate"]'::jsonb)
   or exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=org
    and l.status='approved' and (jsonb_typeof(l.pay_detail->'reasons') is distinct from 'array'
     or (l.pay_detail->'reasons' @> '["no-rate"]'::jsonb) is distinct from true))) then
  raise exception 'Only unpriced approved reports can change pay courses' using errcode='55000';
 end if;
 -- Retrying an acknowledged or lost-response request is harmless. Persisted
 -- values are canonical, including recovery from an older unsorted array.
 if s.course_levels=levels then
  return jsonb_build_object('session_id',s.id,'course_levels',s.course_levels);
 end if;
 update public.sessions set course_levels=levels where id=s.id and org_id=org;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,actor,'session.pay_courses_changed','sessions',s.id::text,
  jsonb_build_object('reason',reason,'before',jsonb_build_object('course_levels',s.course_levels),
   'after',jsonb_build_object('course_levels',levels),
   'context',jsonb_build_object('class_id',s.class_id,'teacher_id',s.teacher_id,
    'starts_at',s.starts_at,'ends_at',s.ends_at,'period_start',period.start_date,'period_end',period.end_date)));
 return jsonb_build_object('session_id',s.id,'course_levels',levels);
end $$;
revoke all on function public.set_session_pay_courses(uuid,text[],text) from public,anon,authenticated,service_role;
grant execute on function public.set_session_pay_courses(uuid,text[],text) to authenticated;
