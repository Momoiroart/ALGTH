-- C4 (Claude): staff password change and the forced first change. Contract K20 (docs/MIGRATION_PLAN.md section 6):
-- profiles.must_change_password boolean not null default false, set by provision_teacher_record and
-- reset-staff-password, cleared by change-own-password (minimum 10) only after Auth has accepted the new password.
--
-- Who writes the flag: nobody through the Data API. Signed-in users keep SELECT only on profiles (foundation), so a
-- member of staff can read the flag on their own row (profile_read) and an admin can read it for the school, and no
-- browser session can set or clear it. Server code changes it only through the service functions below; service_role
-- keeps table ALL on profiles because freeze-account writes status with it (reviewers: a direct service_role write
-- of must_change_password anywhere else is a defect).
--
-- Service functions (SECURITY DEFINER, search_path=pg_catalog, EXECUTE for service_role only):
--   mark_staff_password_temporary(p_actor, p_user)  reset-staff-password, before the Auth update (fails closed)
--   own_password_gate(p_user) -> {allowed, must_change}  change-own-password, before checking the current password
--   own_password_refused(p_user)                   change-own-password, after a wrong current password
--   own_password_changed(p_user) -> boolean         change-own-password, after Auth accepted the new password
-- Admin read (SECURITY DEFINER, EXECUTE for authenticated only): staff_password_pending() -> (user_id, display_name).
--
-- Error contract (K21): every RAISE has a fixed message and SQLSTATE and never carries a row value. Audit rows carry
-- IDs and booleans only, never a name or a password.
-- Lock order (staff_not_parents): the per-account advisory lock (lock_account_roles), then that account's profile row.
-- Every catalog name and type in a definer body is written pg_catalog.<name> (R15b #1): a caller's temporary table or
-- type is searched before pg_catalog for relation and type names even with search_path=pg_catalog.

-- 1. The flag. No backfill: production has no staff yet, and demo staff stay unflagged (seed 10_core adds one flagged
-- synthetic teacher). Existing grants and policies cover the new column: SELECT for authenticated under profile_read.
alter table public.profiles add column must_change_password boolean not null default false;
comment on column public.profiles.must_change_password is
 'K20: a teacher or admin must choose a new password before using the app (set when the account is created by provision_teacher_record or its password is reset by an admin; cleared by change-own-password after Auth accepts the new password). Written only by the C4 service functions.';

-- 2. provision_teacher_record: the 080000 body and lock order, unchanged except that a NEW account starts flagged (its
-- password is the one printed on the card). Giving the teacher role to an existing adult of the school does not set
-- the flag: that person already chose a password. Types and functions are now written pg_catalog.<name>.
create or replace function public.provision_teacher_record(p_actor uuid,p_user uuid,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid; v_existing pg_catalog.uuid; v_status pg_catalog.text;
begin
 select p.org_id into v_org from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='admin'
  where p.id=p_actor and p.status='active';
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_name is null or pg_catalog.length(pg_catalog.btrim(p_name)) not between 1 and 100 then raise exception 'Invalid name' using errcode='22023'; end if;
 if not exists (select 1 from auth.users where id=p_user) then raise exception 'Unknown account' using errcode='22023'; end if;
 perform public.lock_account_roles(p_user);
 select org_id,status into v_existing,v_status from public.profiles where id=p_user for update;
 -- An existing adult of the same school may also teach (never a parent: the role trigger refuses that);
 -- anyone else's account is off limits.
 if v_existing is not null and (v_existing<>v_org or v_status<>'active') then raise exception 'Account access denied' using errcode='42501'; end if;
 -- A child login identity never becomes staff.
 if exists(select 1 from public.user_roles where user_id=p_user and role='student') then raise exception 'Adult account required' using errcode='42501'; end if;
 if v_existing is null then
  insert into public.profiles(id,org_id,display_name,must_change_password) values(p_user,v_org,pg_catalog.btrim(p_name),true);
 end if;
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'teacher') on conflict do nothing;
end $$;
revoke all on function public.provision_teacher_record(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.provision_teacher_record(uuid,uuid,text) to service_role;

-- 3. An admin's password reset for a teacher (reset-staff-password calls this BEFORE the Auth update, so a failed
-- Auth update leaves the flag raised: fail closed). p_actor: an active admin. p_user: someone else in the admin's
-- school, active, holding the teacher role and neither the admin nor the student role (an admin's own password is
-- never reset by another admin through this path; pupils keep reset-student-password). Anything else: 42501
-- 'Account access denied', one message for every case, so the refusal says nothing about the account.
-- Writes one audit row 'account.password_reset' (detail {}).
create function public.mark_staff_password_temporary(p_actor uuid,p_user uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid;
begin
 select p.org_id into v_org from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='admin'
  where p.id=p_actor and p.status='active';
 if v_org is null or p_user is null or p_user=p_actor then raise exception 'Account access denied' using errcode='42501'; end if;
 perform public.lock_account_roles(p_user);
 perform 1 from public.profiles p where p.id=p_user and p.org_id=v_org and p.status='active' for update;
 if not found
    or not exists(select 1 from public.user_roles r where r.user_id=p_user and r.org_id=v_org and r.role='teacher')
    or exists(select 1 from public.user_roles r where r.user_id=p_user and r.role in ('admin','student')) then
  raise exception 'Account access denied' using errcode='42501'; end if;
 update public.profiles set must_change_password=true where id=p_user;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_actor,'account.password_reset','profiles',p_user::pg_catalog.text,'{}'::pg_catalog.jsonb);
end $$;
revoke all on function public.mark_staff_password_temporary(uuid,uuid) from public,anon,authenticated;
grant execute on function public.mark_staff_password_temporary(uuid,uuid) to service_role;

-- 4. change-own-password's database half. The caller is always the Auth user of the verified JWT (p_user); it must
-- be an active profile holding the teacher or admin role in its school, else 42501 'Staff account required'.
-- The school of an active staff member, or NULL.
create function public.own_password_staff_org(p_user uuid) returns uuid
language sql stable security definer set search_path=pg_catalog as $$
 select p.org_id from public.profiles p
 where p.id=p_user and p.status='active'
  and exists(select 1 from public.user_roles r where r.user_id=p.id and r.org_id=p.org_id and r.role in ('teacher','admin'))
$$;
revoke all on function public.own_password_staff_org(uuid) from public,anon,authenticated,service_role;

-- Before the current password is checked: at most 5 wrong current passwords per person in 15 minutes (the refusal
-- rows below), so a stolen session cannot use this function to guess the password. must_change tells the function
-- whether this is the forced first change (the audit row of the change keeps it).
create function public.own_password_gate(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := public.own_password_staff_org(p_user); v_flag pg_catalog.bool; v_refused pg_catalog.int8;
begin
 if v_org is null then raise exception 'Staff account required' using errcode='42501'; end if;
 select p.must_change_password into v_flag from public.profiles p where p.id=p_user;
 select pg_catalog.count(*) into v_refused from public.audit_log a
  where a.org_id=v_org and a.action='account.password_change_refused' and a.entity='profiles'
   and a.entity_id=p_user::pg_catalog.text and a.created_at>pg_catalog.now()-'15 minutes'::pg_catalog.interval;
 return pg_catalog.jsonb_build_object('allowed',v_refused<5,'must_change',v_flag);
end $$;
revoke all on function public.own_password_gate(uuid) from public,anon,authenticated;
grant execute on function public.own_password_gate(uuid) to service_role;

-- After a wrong current password: one 'account.password_change_refused' row (detail {}), counted by the gate.
create function public.own_password_refused(p_user uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := public.own_password_staff_org(p_user);
begin
 if v_org is null then raise exception 'Staff account required' using errcode='42501'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_user,'account.password_change_refused','profiles',p_user::pg_catalog.text,'{}'::pg_catalog.jsonb);
end $$;
revoke all on function public.own_password_refused(uuid) from public,anon,authenticated;
grant execute on function public.own_password_refused(uuid) to service_role;

-- After Auth accepted the new password (K20: never before): clears the flag and writes 'account.password_changed'
-- with {forced: <the flag before>}. Returns the flag before, so a repeat (a resend after a lost reply) is harmless
-- and returns false. Same lock order as mark_staff_password_temporary (account lock, then the profile row), so a
-- concurrent reset is ordered before or after this, never lost in between.
create function public.own_password_changed(p_user uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid; v_flag pg_catalog.bool;
begin
 perform public.lock_account_roles(p_user);
 -- The staff check again, under the row lock (a freeze or a role change commits before or after this, not between).
 select p.org_id, p.must_change_password into v_org, v_flag from public.profiles p where p.id=p_user for update;
 if v_org is null or public.own_password_staff_org(p_user) is distinct from v_org then
  raise exception 'Staff account required' using errcode='42501'; end if;
 update public.profiles set must_change_password=false where id=p_user and must_change_password;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_user,'account.password_changed','profiles',p_user::pg_catalog.text,pg_catalog.jsonb_build_object('forced',v_flag));
 return v_flag;
end $$;
revoke all on function public.own_password_changed(uuid) from public,anon,authenticated;
grant execute on function public.own_password_changed(uuid) to service_role;

-- 5. Admin read (plan 8.3 step 8): the staff of the caller's school who still have to replace the card password.
-- Active admin only (42501 'Admin access denied'); active people with the teacher or admin role and the flag set;
-- names and IDs only (the ID is for the "New card" button), ordered by name.
create function public.staff_password_pending() returns table(user_id uuid, display_name text)
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := public.current_org();
begin
 if v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin access denied' using errcode='42501'; end if;
 return query
  select p.id, p.display_name from public.profiles p
  where p.org_id=v_org and p.status='active' and p.must_change_password
   and exists(select 1 from public.user_roles r where r.user_id=p.id and r.org_id=p.org_id and r.role in ('teacher','admin'))
  order by p.display_name, p.id;
end $$;
revoke all on function public.staff_password_pending() from public,anon,service_role;
grant execute on function public.staff_password_pending() to authenticated;
