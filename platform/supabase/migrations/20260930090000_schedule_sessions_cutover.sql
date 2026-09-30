-- The cutover line for meetings an admin adds by hand (Relief, Claude 30 Sep 05:07 P3). schedule_sessions could create
-- a meeting before the cutover line T, which the teacher could then never report ('Meeting before cutover' on save).
-- It now refuses a first start before T; the later weeks are later still. Body as in
-- 20260928083000_decline_class_meetings.sql; the one new line is marked. create or replace keeps its grants.
create or replace function public.schedule_sessions(p_class uuid,p_room uuid,p_teacher uuid,p_first_start timestamptz,p_minutes integer,p_weeks integer,
 p_kind text default 'weekly',p_pay_kind text default 'regular',p_course_levels text[] default '{}')
returns setof public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; t uuid;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status='active' for share;
 if c.id is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 t:=coalesce(p_teacher,c.teacher_id);
 if p_first_start is null or p_minutes is null or p_minutes not between 15 and 480 or p_weeks is null or p_weeks not between 1 and 52 then raise exception 'Invalid schedule' using errcode='22023'; end if;
 perform public.require_after_cutover(org,p_first_start); -- new
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 return query insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
 select c.org_id,c.id,p_room,t,p_first_start+(w*interval '7 days'),p_first_start+(w*interval '7 days')+(p_minutes*interval '1 minute'),p_kind,p_pay_kind,coalesce(p_course_levels,'{}')
 from generate_series(0,p_weeks-1) w returning *;
end $$;
