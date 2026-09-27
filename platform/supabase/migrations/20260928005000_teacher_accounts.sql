-- Admin-created teacher accounts. Service-only, like provision_student_record: GPT's Edge handler
-- verifies the caller's JWT, creates the Auth user, then calls this to add the school records in one
-- transaction (and removes the Auth user again if this raises).
create function public.provision_teacher_record(p_actor uuid,p_user uuid,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid; v_existing uuid; v_status text;
begin
 select p.org_id into v_org from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='admin'
  where p.id=p_actor and p.status='active';
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_name is null or length(btrim(p_name)) not between 1 and 100 then raise exception 'Invalid name' using errcode='22023'; end if;
 if not exists(select 1 from auth.users where id=p_user) then raise exception 'Unknown account' using errcode='22023'; end if;
 select org_id,status into v_existing,v_status from public.profiles where id=p_user for update;
 -- An existing adult of the same school may also teach; anyone else's account is off limits.
 if v_existing is not null and (v_existing<>v_org or v_status<>'active') then raise exception 'Account access denied' using errcode='42501'; end if;
 -- A child login identity never becomes staff.
 if exists(select 1 from public.user_roles where user_id=p_user and role='student') then raise exception 'Adult account required' using errcode='42501'; end if;
 if v_existing is null then insert into public.profiles(id,org_id,display_name) values(p_user,v_org,btrim(p_name)); end if;
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'teacher') on conflict do nothing;
end $$;
revoke all on function public.provision_teacher_record(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.provision_teacher_record(uuid,uuid,text) to service_role;
