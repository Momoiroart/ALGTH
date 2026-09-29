-- Owner decision (28 Sep, 22:00): adding students is ADMIN ONLY everywhere.
-- 1) Class rosters: only admins add, move or remove pupils in any class (the operations UI already offered
--    roster changes to admins only). Teachers keep reading their own class roster (member_read unchanged).
-- 2) New student accounts: only admins create them (provision_student_record, called by the
--    provision-students account function). Teachers keep reset-password and parent-invite for pupils
--    already in their own reviewed classes (account functions, GPT-owned).
-- Replaces the teacher branch that 061000 limited to reviewed classes; teacher_manages_roster() stays as a
-- read-only helper (teaches the class and the class is not waiting for review).
drop policy member_manage on public.class_members;
create policy member_manage on public.class_members for all to authenticated
 using (org_id=public.current_org() and public.has_role('admin'))
 with check (org_id=public.current_org() and public.has_role('admin'));

create or replace function public.provision_student_record(p_actor uuid,p_class uuid,p_user uuid,p_username text,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid;
begin
 select c.org_id into v_org from public.classes c where c.id=p_class and c.status in ('active','paused') for share;
 if v_org is null or not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_actor and p.org_id=v_org and p.status='active' and r.role='admin') then
  raise exception 'Class access denied' using errcode='42501'; end if;
 insert into public.profiles(id,org_id,display_name) values(p_user,v_org,p_name);
 insert into public.student_profiles(user_id,org_id,username) values(p_user,v_org,p_username);
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'student');
 insert into public.class_members(org_id,class_id,student_id) values(v_org,p_class,p_user);
end $$;
