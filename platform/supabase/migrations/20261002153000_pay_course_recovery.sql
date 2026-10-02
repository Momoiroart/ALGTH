-- Owner decision 2 October, 15:11: admins may repair the regular-pay course
-- assignment in an open, unpaid period, before or after report approval. This
-- changes the calculation input only; Recalculate remains a separate reviewed
-- action and the old approved snapshot remains unchanged until then.
create function public.set_session_pay_courses(p_session uuid,p_course_levels text[],p_reason text) returns jsonb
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

-- Unpriced approved reports block CSV. They must also block locking, while
-- still repairable. Use the same period lock as approval and recalculation.
-- Other disqualifiers (for example no attendance plus no rate) stay unpaid and
-- do not block the close; the condition matches the export exactly.
create or replace function public.lock_pay_period(p_date date) returns setof public.payouts
language plpgsql security definer set search_path=pg_catalog as $$
declare p record; o uuid:=public.current_org();
begin
 if auth.uid() is null or o is null or not public.has_role('admin',o) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_date is null then raise exception 'Pay period date is required' using errcode='22023'; end if;
 select * into p from public.pay_period_for(p_date);
 perform pg_advisory_xact_lock(hashtextextended(o::text||':'||p.start_date::text,0));
 if public.current_org() is distinct from o or not public.has_role('admin',o) then raise exception 'Admin required' using errcode='42501'; end if;
 if exists(select 1 from public.ops_settings x where x.org_id=o and not x.pay_locks_enabled) then raise exception 'Pay locks are off' using errcode='42501'; end if;
 if p.end_date>=public.bangkok_date(now()) then raise exception 'Period has not ended' using errcode='22023'; end if;
 if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id and s.org_id=o
  where l.org_id=o and l.status='submitted' and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then
  raise exception 'Review all submitted logs first' using errcode='22023';
 end if;
 if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id and s.org_id=o
  where l.org_id=o and l.status='approved' and l.pay_detail->'reasons'='["no-rate"]'::jsonb
  and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then
  raise exception 'Resolve unpriced reports before locking pay period' using errcode='55000';
 end if;
 insert into public.pay_periods(org_id,start_date,end_date,payday) values(o,p.start_date,p.end_date,p.payday) on conflict do nothing;
 update public.pay_periods set locked_by=auth.uid(),locked_at=now() where org_id=o and start_date=p.start_date and locked_at is null;
 if not found then raise exception 'Period already locked' using errcode='42501'; end if;
 return query insert into public.payouts(org_id,period_start,teacher_id,amount,log_count)
 select o,p.start_date,l.author_id,sum(l.pay_amount),count(*) from public.teaching_logs l join public.sessions s on s.id=l.session_id
 where l.org_id=o and l.status='approved' and l.payable and public.bangkok_date(s.starts_at) between p.start_date and p.end_date group by l.author_id returning *;
end $$;
-- CREATE OR REPLACE retains lock_pay_period's existing caller grants and checks.

-- Planned extras obey the active-class rule. Retrospective reporting retains
-- its existing paused-class access, because the class may have paused later.
-- Body otherwise unchanged from the same-day extra migration.
create or replace function public.schedule_extra_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare
 me uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes;
 tpl public.sessions; s public.sessions; checked_at timestamptz;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status='active' for share;
 if c.id is null or c.teacher_id is distinct from me then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=org and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 perform public.require_open_pay_period(org,p_starts_at);
 perform public.require_after_cutover(org,p_starts_at);
 select * into tpl from public.sessions x where x.org_id=org and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 checked_at:=clock_timestamp();
 if p_starts_at<checked_at or public.bangkok_date(p_starts_at)<>public.bangkok_date(checked_at) then
  raise exception 'Extra session must start today at or after now' using errcode='22023';
 end if;
 if public.current_org() is distinct from org or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 if (select count(*) from public.sessions x where x.org_id=org and x.created_by=me and x.unscheduled and x.created_at>checked_at-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,unscheduled,created_by)
 values(org,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),'scheduled',true,me)
 returning * into s;
 return s;
end $$;
-- CREATE OR REPLACE retains schedule_extra_session's authenticated-only grant.
