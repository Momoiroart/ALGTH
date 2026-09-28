-- Month-bounded staff calendar reads: the database's RLS remains authoritative.
create index sessions_calendar_range on public.sessions using gist(org_id,tstzrange(starts_at,ends_at,'[)'));

create function public.get_calendar_sessions(p_from timestamptz,p_to timestamptz)
returns setof public.sessions language plpgsql stable security invoker set search_path=pg_catalog as $$
declare org uuid:=public.current_org();
begin
 if org is null or not (public.has_role('teacher',org) or public.has_role('admin',org)) then raise exception 'Calendar unavailable' using errcode='42501'; end if;
 if p_from is null or p_to is null or p_to<=p_from or p_to-p_from>interval '32 days' then raise exception 'Invalid calendar range' using errcode='22023'; end if;
 return query select s.* from public.sessions s where s.org_id=org and tstzrange(s.starts_at,s.ends_at,'[)') && tstzrange(p_from,p_to,'[)') order by s.starts_at,s.id;
end $$;
revoke all on function public.get_calendar_sessions(timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.get_calendar_sessions(timestamptz,timestamptz) to authenticated;

-- An old assigned teacher needs class names after reassignment, but not rosters.
create function public.get_teaching_calendar_context(p_from timestamptz,p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); actor uuid:=auth.uid(); result jsonb;
begin
 if org is null or actor is null or not public.has_role('teacher',org) then raise exception 'Calendar unavailable' using errcode='42501'; end if;
 if p_from is null or p_to is null or p_to<=p_from or p_to-p_from>interval '32 days' then raise exception 'Invalid calendar range' using errcode='22023'; end if;
 select jsonb_build_object('classes',coalesce(jsonb_agg(to_jsonb(c) order by c.id),'[]'::jsonb)) into result
 from (select cl.id,cl.org_id,cl.name,cl.teacher_id,cl.status from public.classes cl where cl.org_id=org and exists(
   select 1 from public.sessions s where s.org_id=org and s.class_id=cl.id and s.teacher_id=actor and tstzrange(s.starts_at,s.ends_at,'[)') && tstzrange(p_from,p_to,'[)')
 )) c;
 return result;
end $$;
revoke all on function public.get_teaching_calendar_context(timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.get_teaching_calendar_context(timestamptz,timestamptz) to authenticated;
