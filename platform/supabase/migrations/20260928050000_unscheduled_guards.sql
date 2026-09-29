-- A self-created urgent meeting must not restore access to a reassigned class's
-- newer roster. Existing assigned historical sessions remain reportable through
-- the unchanged reporting/context RPCs. Read the current assignment under a row
-- lock so a concurrent reassignment cannot leave a stale authorization decision.
create or replace function public.create_unscheduled_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes; tpl public.sessions; s public.sessions;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status in ('active','paused') for share;
 if c.id is null or c.teacher_id is distinct from me then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=org and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 perform public.require_open_pay_period(org,p_starts_at);
 if (select count(*) from public.sessions x where x.org_id=org and x.created_by=me and x.unscheduled and x.created_at>now()-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 select * into tpl from public.sessions x where x.org_id=org and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,unscheduled,created_by)
 values(org,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),true,me)
 returning * into s;
 return s;
end $$;

-- Follow the same order as admin cancellation: school scheduling mutex, current
-- session row, then current pay period. Reading the row before the mutex could
-- let an admin move and lock its new period while withdrawal checked the old one.
create or replace function public.withdraw_unscheduled_session(p_id uuid) returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions;
begin
 if auth.uid() is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into s from public.sessions where id=p_id and org_id=org and unscheduled and created_by=auth.uid() and status='scheduled' for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(org,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=s.id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 update public.sessions set status='cancelled',cancel_reason='Withdrawn by teacher'
 where id=s.id and org_id=org and unscheduled and created_by=auth.uid() and status='scheduled' returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 return s;
end $$;
-- CREATE OR REPLACE preserves the original authenticated-only execution grants.
