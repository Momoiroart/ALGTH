-- Relief16:43 round: narrow recovery to approved exact-no-rate reports.
-- Preserve the original snapshot until explicit recalculation; refuse regular teacher moves for extras.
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
 if exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=org
  and l.status='approved' and l.pay_detail->'reasons' is distinct from '["no-rate"]'::jsonb) then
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


create or replace function public.move_my_session(p_session uuid,p_starts_at timestamptz)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid:=public.current_org(); s public.sessions; v_planned pg_catalog.timestamptz;
begin
 if auth.uid() is null or v_org is null or not public.has_role('teacher',v_org) then raise exception 'Teacher required' using errcode='42501'; end if;
 if p_session is null or p_starts_at is null then raise exception 'Invalid move' using errcode='22023'; end if;
 perform public.lock_room_schedule(v_org);
 select * into s from public.sessions where id=p_session and org_id=v_org for update;
 if s.id is null or s.teacher_id is distinct from auth.uid() or s.status<>'scheduled'
    or not exists(select 1 from public.classes c where c.id=s.class_id and c.org_id=v_org and c.status in ('active','paused')) then
  raise exception 'Session unavailable' using errcode='42501'; end if;
 -- Extra/retrospective meetings cannot use the regular seven-day move path
 -- to bypass same-day scheduling or the active-class requirement.
 if s.unscheduled then raise exception 'Extra meetings cannot be moved' using errcode='42501'; end if;
 perform public.require_after_cutover(s.org_id,s.starts_at);
 v_planned:=coalesce(
  (select (a.detail->>'to')::pg_catalog.timestamptz from public.audit_log a where a.org_id=v_org and a.action='session.rescheduled'
    and a.entity='sessions' and a.entity_id=p_session::pg_catalog.text order by a.id desc limit 1),
  (select (a.detail->>'from')::pg_catalog.timestamptz from public.audit_log a where a.org_id=v_org and a.action='session.moved'
    and a.entity='sessions' and a.entity_id=p_session::pg_catalog.text order by a.id limit 1),
  s.starts_at);
 if abs(extract(epoch from p_starts_at-v_planned))>7*86400 then raise exception 'Move too far' using errcode='22023'; end if;
 if exists(select 1 from public.teaching_logs where session_id=p_session and status in ('submitted','approved')) then
  raise exception 'Session has a submitted log' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 perform public.require_open_pay_period(s.org_id,p_starts_at);
 perform public.require_after_cutover(s.org_id,p_starts_at);
 if p_starts_at is distinct from s.starts_at then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'session.moved','sessions',p_session::pg_catalog.text,jsonb_build_object('from',s.starts_at,'to',p_starts_at));
  update public.sessions set starts_at=p_starts_at,ends_at=p_starts_at+(s.ends_at-s.starts_at)
  where id=p_session and org_id=v_org returning * into s;
 end if;
 return s;
end $$;
revoke all on function public.move_my_session(uuid,timestamptz) from public, anon, authenticated, service_role;
grant execute on function public.move_my_session(uuid,timestamptz) to authenticated;
