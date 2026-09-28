-- Operations-only read context for a teacher's assigned sessions. Changing a
-- class's default teacher must not erase metadata needed for historical logs.
-- This does not grant class management, lesson access, or learning-data reads.
create function public.get_teaching_context()
returns jsonb
language plpgsql stable security definer
set search_path=pg_catalog
as $$
declare
 actor uuid := auth.uid();
 org uuid := public.current_org();
 result jsonb;
begin
 if actor is null or org is null or not public.has_role('teacher',org) then
  raise exception 'Teaching context unavailable' using errcode='42501';
 end if;

 with own_sessions as materialized (
  select s.class_id,s.ends_at from public.sessions s
  where s.org_id=org and s.teacher_id=actor
 ), context_classes as materialized (
  select c.id,c.org_id,c.name,c.teacher_id,c.status from public.classes c
  where c.org_id=org and exists(select 1 from own_sessions s where s.class_id=c.id)
 ), context_members as materialized (
  select m.org_id,m.class_id,m.student_id,m.joined_at from public.class_members m
  where m.org_id=org
   and exists(select 1 from context_classes c where c.id=m.class_id)
   and exists(select 1 from own_sessions s where s.class_id=m.class_id and m.joined_at<=s.ends_at)
 ), context_profiles as (
  select p.id,p.display_name,p.status from public.profiles p
  where p.org_id=org and exists(select 1 from context_members m where m.student_id=p.id)
 )
 select jsonb_build_object(
  'classes',coalesce((select jsonb_agg(to_jsonb(c) order by c.id) from context_classes c),'[]'::jsonb),
  'class_members',coalesce((select jsonb_agg(to_jsonb(m) order by m.class_id,m.student_id) from context_members m),'[]'::jsonb),
  'profiles',coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from context_profiles p),'[]'::jsonb)
 ) into result;
 return result;
end $$;

revoke all on function public.get_teaching_context() from public,anon,authenticated;
grant execute on function public.get_teaching_context() to authenticated;
comment on function public.get_teaching_context() is
 'Read-only minimal own-session class/report context. Current roster memberships require joined_at <= an own session end. No learning, account secrets or management grants.';
