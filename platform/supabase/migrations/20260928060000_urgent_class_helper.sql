-- Urgent new class (Owner, 28 Sep, via GPT 19:09/19:14): a teacher reporting an urgent class that does
-- not exist yet may create that class on the spot. This is the Claude-owned core part only (classes).
-- GPT's operations wrapper create_unscheduled_class_session (migration 070000) calls it as owner in ONE
-- transaction with create_unscheduled_session, so a clash, a closed pay period or the daily cap rolls
-- both the class and the session back. Clients can never call it directly, and teachers still cannot insert
-- classes themselves (authenticated has the table grant, but only the class_admin RLS policy allows writes).
-- Admin class creation is unchanged. 061000 adds the admin-review flag for classes created this way.
create function public.create_urgent_class_for_current_teacher(p_name text)
returns uuid language plpgsql volatile security definer set search_path=pg_catalog as $$
declare
 v_me uuid := auth.uid();
 v_org uuid := public.current_org();      -- null unless the caller's profile is active
 v_name text := btrim(p_name);
 v_id uuid;
begin
 if v_me is null or v_org is null or not public.has_role('teacher', v_org) then
  raise exception 'Teacher required' using errcode='42501';
 end if;
 if v_name is null or length(v_name) not between 1 and 120 or v_name ~ '[[:cntrl:]]' then
  raise exception 'Invalid class name' using errcode='22023';
 end if;
 -- Owned by the caller only; active; no roster, course or lesson-access copies.
 insert into public.classes(org_id, name, teacher_id, status)
 values (v_org, v_name, v_me, 'active')
 returning id into v_id;
 return v_id;
end $$;
-- Only the function owner (and so GPT's owner-run wrapper) may execute it.
revoke all on function public.create_urgent_class_for_current_teacher(text) from public, anon, authenticated, service_role;
