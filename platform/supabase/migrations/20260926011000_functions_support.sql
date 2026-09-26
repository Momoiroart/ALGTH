-- Service-only transactions behind JWT-verifying Edge functions.
alter table public.parent_invites add column recipient_email text
 check(recipient_email=lower(btrim(recipient_email)) and length(recipient_email) between 3 and 254);

create function public.provision_student_record(p_actor uuid,p_class uuid,p_user uuid,p_username text,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid; v_teacher uuid;
begin
 select c.org_id,c.teacher_id into v_org,v_teacher from public.classes c where c.id=p_class and c.status='active' for share;
 if v_org is null or not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_actor and p.org_id=v_org and p.status='active' and (r.role='admin' or (r.role='teacher' and v_teacher=p_actor))) then
  raise exception 'Class access denied' using errcode='42501'; end if;
 insert into public.profiles(id,org_id,display_name) values(p_user,v_org,p_name);
 insert into public.student_profiles(user_id,org_id,username) values(p_user,v_org,p_username);
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'student');
 insert into public.class_members(org_id,class_id,student_id) values(v_org,p_class,p_user);
end $$;

create function public.accept_parent_token(p_user uuid,p_hash text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare invitation public.parent_invites%rowtype; account_email text; existing_org uuid; account_status text;
begin
 select lower(u.email) into account_email from auth.users u where u.id=p_user and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now());
 if account_email is null then raise exception 'Verified email required' using errcode='42501'; end if;
 select * into invitation from public.parent_invites where token_hash=p_hash for update;
 if invitation.id is null or invitation.accepted_at is not null or invitation.expires_at<=now() or invitation.recipient_email is null or invitation.recipient_email<>account_email then
  raise exception 'Invalid invitation' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=invitation.student_id and org_id=invitation.org_id and status='active') then
  raise exception 'Invalid invitation' using errcode='42501'; end if;
 select org_id,status into existing_org,account_status from public.profiles where id=p_user for update;
 if existing_org is not null and (existing_org<>invitation.org_id or account_status<>'active') then
  raise exception 'Account access denied' using errcode='42501'; end if;
 -- Child login identities may not turn themselves into guardians.
 if exists(select 1 from public.user_roles where user_id=p_user and role='student') then
  raise exception 'Adult account required' using errcode='42501'; end if;
 if existing_org is null then
  insert into public.profiles(id,org_id,display_name) values(p_user,invitation.org_id,'Parent');
 end if;
 insert into public.user_roles(user_id,org_id,role) values(p_user,invitation.org_id,'parent') on conflict do nothing;
 insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(invitation.org_id,p_user,invitation.student_id,now())
 on conflict(org_id,guardian_id,student_id) do update set verified_at=excluded.verified_at;
 update public.parent_invites set accepted_at=now() where id=invitation.id;
end $$;
revoke all on function public.provision_student_record(uuid,uuid,uuid,text,text),public.accept_parent_token(uuid,text) from public,anon,authenticated;
grant execute on function public.provision_student_record(uuid,uuid,uuid,text,text),public.accept_parent_token(uuid,text) to service_role;
