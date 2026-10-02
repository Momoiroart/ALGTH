-- Owner approval 2 October 2026: plan an extra meeting ahead on the same Bangkok
-- day, separately from recording a meeting that has already started. Existing
-- retrospective RPCs stay unchanged. This creates a scheduled meeting only:
-- no teaching report, attendance, completed status or pay is written.

create function public.schedule_extra_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare
 me uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes;
 tpl public.sessions; s public.sessions; checked_at timestamptz;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 -- The same organization mutex as every schedule writer and room-sharing
 -- trigger, before class or pay-period locks. It also serializes the daily cap.
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status in ('active','paused') for share;
 if c.id is null or c.teacher_id is distinct from me then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=org and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 perform public.require_open_pay_period(org,p_starts_at);
 perform public.require_after_cutover(org,p_starts_at);
 -- Resolve the latest normal template as retrospective urgent meetings do.
 select * into tpl from public.sessions x where x.org_id=org and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 -- Use one actual-clock snapshot after all lock waits, including a midnight
 -- wait. Only the start must be today; a late meeting may end after midnight.
 checked_at:=clock_timestamp();
 if p_starts_at<checked_at or public.bangkok_date(p_starts_at)<>public.bangkok_date(checked_at) then
  raise exception 'Extra session must start today at or after now' using errcode='22023';
 end if;
 if public.current_org() is distinct from org or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 -- Advance and retrospective urgent meetings share one rolling 24-hour cap.
 if (select count(*) from public.sessions x where x.org_id=org and x.created_by=me and x.unscheduled and x.created_at>checked_at-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 -- room_shared is deliberately not supplied: the existing trigger derives it
 -- from the admin-approved room. Existing teacher/room exclusions still apply.
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,unscheduled,created_by)
 values(org,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),'scheduled',true,me)
 returning * into s;
 return s;
end $$;
revoke all on function public.schedule_extra_session(uuid,timestamptz,integer,uuid) from public,anon,authenticated,service_role;
grant execute on function public.schedule_extra_session(uuid,timestamptz,integer,uuid) to authenticated;

create function public.schedule_extra_class_session(p_name text,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); org uuid:=public.current_org(); class_id uuid; s public.sessions;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 -- Same mutex before the foundation-owned creator. The nested scheduler's
 -- lock is transaction-reentrant. Any failure rolls back class + meeting.
 perform public.lock_room_schedule(org);
 class_id:=public.create_urgent_class_for_current_teacher(p_name);
 s:=public.schedule_extra_session(class_id,p_starts_at,p_minutes,p_room);
 -- Reuse the existing event; the session INSERT trigger audits the meeting.
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,me,'class.urgent_created','classes',class_id::text,
  jsonb_build_object('session_id',s.id,'teacher_id',me));
 return s;
end $$;
revoke all on function public.schedule_extra_class_session(text,timestamptz,integer,uuid) from public,anon,authenticated,service_role;
grant execute on function public.schedule_extra_class_session(text,timestamptz,integer,uuid) to authenticated;
