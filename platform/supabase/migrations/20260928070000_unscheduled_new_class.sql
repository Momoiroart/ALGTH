-- The foundation-owned 060000 migration provides the private class creator.
-- Compose it with the existing operations RPC so a failed session rolls back
-- the class too. No direct class INSERT grant or RLS policy is added here.
create function public.create_unscheduled_class_session(
 p_name text,p_starts_at timestamptz,p_minutes integer,p_room uuid default null
) returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); org uuid:=public.current_org(); class_id uuid; s public.sessions;
begin
 if me is null or org is null or not public.has_role('teacher',org) then
  raise exception 'Teacher required' using errcode='42501';
 end if;
 -- Same organization mutex before any class/session/period lock. Acquiring it
 -- again inside create_unscheduled_session is transaction-reentrant.
 perform public.lock_room_schedule(org);
 class_id:=public.create_urgent_class_for_current_teacher(p_name);
 s:=public.create_unscheduled_session(class_id,p_starts_at,p_minutes,p_room);
 -- The sessions INSERT trigger already audits the meeting. Link only the new
 -- class here; any later error rolls back this event and both created rows.
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,me,'class.urgent_created','classes',class_id::text,
  jsonb_build_object('session_id',s.id,'teacher_id',me));
 return s;
end $$;
revoke all on function public.create_unscheduled_class_session(text,timestamptz,integer,uuid) from public,anon;
grant execute on function public.create_unscheduled_class_session(text,timestamptz,integer,uuid) to authenticated;
