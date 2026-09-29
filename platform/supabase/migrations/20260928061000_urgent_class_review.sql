-- Follow-up to 060000 (Claude self-review, 28 Sep). A class a teacher creates on the spot must not become a
-- way to reach other pupils: member_manage lets a class's teacher write its roster, and the account functions
-- (reset password, parent invite) then treat those pupils as the teacher's own. So an urgent class starts as
-- needs_admin_review. Until an admin clears the flag, only admins change its roster and no teacher can create
-- student accounts in it. Admin-created classes and every existing class keep today's behaviour.
alter table public.classes add column needs_admin_review boolean not null default false;

-- True when the caller teaches the class AND the class is not waiting for an admin review.
create function public.teacher_manages_roster(p_class uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.teaches_class(p_class) and exists(
  select 1 from public.classes c where c.id=p_class and c.org_id=public.current_org() and not c.needs_admin_review)
$$;
revoke all on function public.teacher_manages_roster(uuid) from public, anon;
grant execute on function public.teacher_manages_roster(uuid) to authenticated;

-- Same rule as before for admins; teachers only for classes that are not waiting for review.
drop policy member_manage on public.class_members;
create policy member_manage on public.class_members for all to authenticated
 using (org_id=public.current_org() and (public.has_role('admin') or public.teacher_manages_roster(class_id)))
 with check (org_id=public.current_org() and (public.has_role('admin') or public.teacher_manages_roster(class_id)));

-- Urgent classes are created waiting for review (060000 body otherwise unchanged).
create or replace function public.create_urgent_class_for_current_teacher(p_name text)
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
 -- Owned by the caller only; active; waiting for an admin review; no roster, course or access copies.
 insert into public.classes(org_id, name, teacher_id, status, needs_admin_review)
 values (v_org, v_name, v_me, 'active', true)
 returning id into v_id;
 return v_id;
end $$;
revoke all on function public.create_urgent_class_for_current_teacher(text) from public, anon, authenticated, service_role;

-- Teachers may create student accounts only in their reviewed classes (admins: any active/paused class).
create or replace function public.provision_student_record(p_actor uuid,p_class uuid,p_user uuid,p_username text,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid; v_teacher uuid; v_review boolean;
begin
 select c.org_id,c.teacher_id,c.needs_admin_review into v_org,v_teacher,v_review from public.classes c where c.id=p_class and c.status in ('active','paused') for share;
 if v_org is null or not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_actor and p.org_id=v_org and p.status='active' and (r.role='admin' or (r.role='teacher' and v_teacher=p_actor and not v_review))) then
  raise exception 'Class access denied' using errcode='42501'; end if;
 insert into public.profiles(id,org_id,display_name) values(p_user,v_org,p_name);
 insert into public.student_profiles(user_id,org_id,username) values(p_user,v_org,p_username);
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'student');
 insert into public.class_members(org_id,class_id,student_id) values(v_org,p_class,p_user);
end $$;
