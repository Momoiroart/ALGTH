-- Owner decision (28 Sep): a teacher or admin account may not also be a parent. A member of staff who is
-- also a pupil's parent uses a separate adult account. Enforced on every path that grants a role or links a
-- guardian, not only in the account functions.
-- Also: a parent invitation is honoured only while the person who issued it still has authority over the
-- pupil (an active admin of the school, or the active teacher of a confirmed active/paused class that
-- contains the pupil). Before this, an invite outlived a class change for up to 72 hours.

-- Both checks take the same per-account lock, so a parent role and a staff role for one account can never
-- be granted by two concurrent transactions.
create function public.lock_account_roles(p_user uuid) returns void
language sql volatile security definer set search_path=pg_catalog as $$
 select pg_advisory_xact_lock(hashtextextended('account-roles:'||p_user::text,0))
$$;
revoke all on function public.lock_account_roles(uuid) from public, anon, authenticated, service_role;

create function public.guard_staff_parent_roles() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_account_roles(new.user_id);
 if new.role='parent' and exists(select 1 from public.user_roles r where r.user_id=new.user_id and r.role in ('teacher','admin')) then
  raise exception 'Staff accounts cannot be parents' using errcode='42501'; end if;
 if new.role in ('teacher','admin') and (exists(select 1 from public.user_roles r where r.user_id=new.user_id and r.role='parent')
   or exists(select 1 from public.guardian_links g where g.guardian_id=new.user_id)) then
  raise exception 'Parent accounts cannot be staff' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_staff_parent_roles() from public, anon, authenticated, service_role;
create trigger guard_staff_parent_roles before insert or update of user_id, role on public.user_roles
 for each row execute function public.guard_staff_parent_roles();

create function public.guard_staff_guardian_links() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_account_roles(new.guardian_id);
 if exists(select 1 from public.user_roles r where r.user_id=new.guardian_id and r.role in ('teacher','admin')) then
  raise exception 'Staff accounts cannot be parents' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_staff_guardian_links() from public, anon, authenticated, service_role;
create trigger guard_staff_guardian_links before insert or update of guardian_id on public.guardian_links
 for each row execute function public.guard_staff_guardian_links();

-- accept_parent_token: same contract as 20260926011000, plus the staff refusal and the issuer re-check.
-- CREATE OR REPLACE keeps the existing grants (service_role only).
create or replace function public.accept_parent_token(p_user uuid,p_hash text)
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
 -- The issuer must still be allowed to invite for this pupil (the account functions' reset/invite scope).
 if not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
   where p.id=invitation.created_by and p.org_id=invitation.org_id and p.status='active' and (r.role='admin' or (r.role='teacher' and exists(
    select 1 from public.classes c join public.class_members m on m.class_id=c.id and m.org_id=c.org_id
    where c.org_id=invitation.org_id and c.teacher_id=invitation.created_by and c.status in ('active','paused') and not c.needs_admin_review
     and m.student_id=invitation.student_id)))) then
  raise exception 'Invalid invitation' using errcode='42501'; end if;
 perform public.lock_account_roles(p_user);
 select org_id,status into existing_org,account_status from public.profiles where id=p_user for update;
 if existing_org is not null and (existing_org<>invitation.org_id or account_status<>'active') then
  raise exception 'Account access denied' using errcode='42501'; end if;
 -- Child login identities may not turn themselves into guardians.
 if exists(select 1 from public.user_roles where user_id=p_user and role='student') then
  raise exception 'Adult account required' using errcode='42501'; end if;
 -- Staff accounts (any school) may not become parents; the triggers enforce the same rule.
 if exists(select 1 from public.user_roles where user_id=p_user and role in ('teacher','admin')) then
  raise exception 'Staff accounts cannot be parents' using errcode='42501'; end if;
 if existing_org is null then
  insert into public.profiles(id,org_id,display_name) values(p_user,invitation.org_id,'Parent');
 end if;
 insert into public.user_roles(user_id,org_id,role) values(p_user,invitation.org_id,'parent') on conflict do nothing;
 insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(invitation.org_id,p_user,invitation.student_id,now())
 on conflict(org_id,guardian_id,student_id) do update set verified_at=excluded.verified_at;
 update public.parent_invites set accepted_at=now() where id=invitation.id;
end $$;
