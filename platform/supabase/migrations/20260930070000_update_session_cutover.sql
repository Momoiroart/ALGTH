-- The cutover line for a moved meeting (Relief, Claude 30 Sep 03:13 review of e92ae0a, P3 #5). In week 1 an admin
-- moves a past meeting to the time it really took place; a typed date before the cutover line T made the meeting
-- unreportable ('Meeting before cutover' on the teacher's save). update_session now refuses a new start before T.
-- The guard applies only when the start changes, so other fields of a meeting before T can still be corrected.
-- A changed start is also recorded as 'session.rescheduled' {from, to} (Claude 30 Sep 08:22): the generator never makes
-- a meeting's first planned start again, and a teacher's move counts its 7 days from the admin's newest start
-- (move_my_session). An unchanged or null start writes no row.
-- Body as in 20260928012000_shared_rooms.sql; the new lines are marked. create or replace keeps its grants.
create or replace function public.update_session(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; v_from timestamptz;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,coalesce(p_starts_at,s.starts_at));
 if p_starts_at is distinct from s.starts_at and p_starts_at is not null then perform public.require_after_cutover(s.org_id,p_starts_at); end if; -- new
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id and p.org_id=r.org_id
 where r.user_id=coalesce(p_teacher,s.teacher_id) and r.org_id=s.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=s.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 v_from:=s.starts_at; -- new
 update public.sessions set starts_at=coalesce(p_starts_at,starts_at),ends_at=coalesce(p_ends_at,ends_at),room_id=p_room,teacher_id=coalesce(p_teacher,teacher_id)
 where id=p_id and org_id=public.current_org() returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if s.starts_at is distinct from v_from then -- new
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(s.org_id,auth.uid(),'session.rescheduled','sessions',s.id::text,jsonb_build_object('from',v_from,'to',s.starts_at));
 end if; -- new
 return s;
end $$;
