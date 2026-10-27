-- Q-STEP1-1 (a) (Owner, 27 October 2026; DATA_RULES 27): a teacher's last day. A leaver may still fix a report that was
-- sent back for at most 3 days after it; the app only shows the days left, freezing stays the admin's Pause.
-- No new read: the admin already reads profiles, a teacher reads their own row.
alter table public.profiles add column last_day date;

-- Admin only (42501). The target must be a teacher of the same school, not the admin themself and not an admin (the
-- freeze-account rule), else 22023. Null clears the date. Audited with the date only.
create function public.set_staff_last_day(p_user uuid, p_day date) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org();
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_user is null or p_user=auth.uid()
  or not exists(select 1 from public.user_roles r where r.user_id=p_user and r.org_id=v_org and r.role='teacher')
  or exists(select 1 from public.user_roles r where r.user_id=p_user and r.org_id=v_org and r.role='admin') then
  raise exception 'Invalid teacher' using errcode='22023'; end if;
 update public.profiles set last_day=p_day where org_id=v_org and id=p_user;
 if not found then raise exception 'Invalid teacher' using errcode='22023'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'staff.last_day_set','profiles',p_user::text,jsonb_build_object('last_day',p_day));
end $$;
revoke all on function public.set_staff_last_day(uuid,date) from public,anon,authenticated,service_role;
grant execute on function public.set_staff_last_day(uuid,date) to authenticated;
