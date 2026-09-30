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
--   mark_staff_password_temporary(p_actor, p_user) -> bigint  reset-staff-password, before the Auth update (fails closed)
--   staff_password_reset_done(p_actor, p_user, p_reset)       reset-staff-password, after Auth accepted the card
--   own_password_gate(p_user) -> {allowed, change_open, reset_pending, reset}
--                                                  change-own-password, before each password check (writes the try)
--   own_password_refused(p_user)                   change-own-password, after a wrong current password
--   own_password_change_started(p_user, p_reset)   change-own-password, just before the Auth update
--   own_password_change_failed(p_user)             change-own-password, when Auth refused the new password
--   own_password_changed(p_user) -> boolean         change-own-password, after Auth accepted the new password
-- Private (schema staff_password_private, no API role): change_fingerprints, the Auth password hash's md5 when a change
-- starts, so a change is recorded only if Auth's password really changed after its start.
-- Admin read (SECURITY DEFINER, EXECUTE for authenticated only): staff_password_pending() -> (user_id, display_name).
--
-- One password operation per account at a time (the reset and the own change must never race in Auth). The LEASE is
-- 10 minutes, longer than any Edge Function runs (wall-clock limit: 400 s on paid plans, 150 s on free), so after it
-- no request that began before it can still be waiting on its Auth update:
--   - a reset is refused (55006) while a change started within the lease is still open (its Auth update may be in
--     flight); after the lease the reset closes such a change;
--   - a reset is PENDING from its row until reset-staff-password records that Auth accepted the card
--     (staff_password_reset_done), at most for the lease: while it is pending no change starts (the old password may
--     still pass the current-password check), and a change whose check came before a newer reset cannot start either
--     (the gate hands out the newest reset ID; own_password_change_started compares it under the account lock).
-- Known limits: two resets of the same person at the same moment (two admins) are not ordered in Auth; nor are two own
-- changes of the same person at the same moment (two tabs pressing Save together): each is recorded in the lock
-- order, but the Auth update that lands last wins, so one tab may say "saved" for the password the other tab set. One
-- of the two passwords just typed works (the web tries its own after a 409); an admin's new card if neither is known.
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

-- 1b. The Auth password when a change starts (Relief's 08:05 review, P2 #1). A change whose Auth update failed without
-- applying (a GoTrue 500, a timeout before the write) stays OPEN, because Auth may also have applied it before failing;
-- the account's password (the card) then still signs in, so "an open change and a new password that signs in" alone
-- would let {current: any text, new: the card} record it and clear the flag with the card still working. So
-- own_password_change_started keeps the md5 of auth.users.encrypted_password (a bcrypt hash; every Auth password update
-- writes a new salt, so a real change always gives a new hash) with the ID of its started row, and own_password_changed
-- records only when the hash differs from it (else 55000 'Password unchanged in Auth'). No API role can reach the
-- schema or the table (not even service_role, which bypasses RLS); only the definer functions below read or write it.
-- W4 check (own-password.integration.mjs): GoTrue must not rewrite the hash when someone signs in (it would if database
-- encryption of Auth secrets were turned on); if it ever does, the resend has to be dropped (fail closed) instead.
create schema staff_password_private;
revoke all on schema staff_password_private from public,anon,authenticated,service_role;
create table staff_password_private.change_fingerprints (
 user_id uuid primary key references auth.users(id) on delete cascade,
 started bigint not null,
 fingerprint text not null check(fingerprint ~ '^[0-9a-f]{32}$'),
 created_at timestamptz not null default now()
);
alter table staff_password_private.change_fingerprints enable row level security;
revoke all on table staff_password_private.change_fingerprints from public,anon,authenticated,service_role;
comment on table staff_password_private.change_fingerprints is
 'C4 (K20): one row per person while a change-own-password change is open: the account.password_change_started row ID and the md5 of the Auth password hash at that start. No API role; only the C4 definer functions use it.';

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
-- school, active or paused ('frozen'), holding the teacher role and neither the admin nor the student role (an admin's
-- own password is never reset by another admin through this path; pupils keep reset-student-password; roster_only is
-- never a login). Anything else: 42501 'Account access denied', one message for every case, so the refusal says
-- nothing about the account. A paused teacher may get a new card (Claude's decision, TEAM_CHAT 30 Sep 07:50: for a
-- lost phone the admin pauses, gives a new card, then resumes); the pause's Auth ban stays until Resume, so the card
-- signs in only after it, and the flag then leads to the forced change.
-- While a change that own_password_change_started opened within the lease is still open, 55006 'Password change in
-- progress' (the change's Auth update may still be in flight; reset-staff-password answers 409 try_again), and nothing
-- is written. Otherwise sets the flag, writes one audit row 'account.password_reset' (detail {}) and returns its ID:
-- the reset is pending until staff_password_reset_done names that ID (at most for the lease).
create function public.mark_staff_password_temporary(p_actor uuid,p_user uuid) returns bigint
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid; v_reset pg_catalog.int8;
begin
 select p.org_id into v_org from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='admin'
  where p.id=p_actor and p.status='active';
 if v_org is null or p_user is null or p_user=p_actor then raise exception 'Account access denied' using errcode='42501'; end if;
 perform public.lock_account_roles(p_user);
 perform 1 from public.profiles p where p.id=p_user and p.org_id=v_org and p.status in ('active','frozen') for update;
 if not found
    or not exists(select 1 from public.user_roles r where r.user_id=p_user and r.org_id=v_org and r.role='teacher')
    or exists(select 1 from public.user_roles r where r.user_id=p_user and r.role in ('admin','student')) then
  raise exception 'Account access denied' using errcode='42501'; end if;
 if public.own_password_change_open(p_user,v_org,'10 minutes'::pg_catalog.interval) then
  raise exception 'Password change in progress' using errcode='55006'; end if;
 update public.profiles set must_change_password=true where id=p_user;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_actor,'account.password_reset','profiles',p_user::pg_catalog.text,'{}'::pg_catalog.jsonb)
 returning id into v_reset;
 -- The reset closes any open change, so that change's fingerprint goes too.
 delete from staff_password_private.change_fingerprints where user_id=p_user;
 return v_reset;
end $$;
revoke all on function public.mark_staff_password_temporary(uuid,uuid) from public,anon,authenticated;
grant execute on function public.mark_staff_password_temporary(uuid,uuid) to service_role;

-- After Auth accepted the card: one 'account.password_reset_done' row with detail {reset: <the reset row ID>}, which
-- ends that reset's pending state (the audit also shows which resets reached Auth). p_reset must be p_actor's
-- 'account.password_reset' row for p_user, else 22023 'Unknown password reset'. A repeat writes nothing. The account
-- lock orders it with the other writers of these rows.
create function public.staff_password_reset_done(p_actor uuid,p_user uuid,p_reset bigint) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid;
begin
 if p_user is null then raise exception 'Unknown password reset' using errcode='22023'; end if;
 perform public.lock_account_roles(p_user);
 select a.org_id into v_org from public.audit_log a
  where a.id=p_reset and a.action='account.password_reset' and a.entity='profiles' and a.entity_id=p_user::pg_catalog.text
   and a.actor_id=p_actor;
 if v_org is null then raise exception 'Unknown password reset' using errcode='22023'; end if;
 if not exists(select 1 from public.audit_log d where d.id>p_reset and d.org_id=v_org and d.entity='profiles'
   and d.entity_id=p_user::pg_catalog.text and d.action='account.password_reset_done' and d.detail->>'reset'=p_reset::pg_catalog.text) then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,p_actor,'account.password_reset_done','profiles',p_user::pg_catalog.text,pg_catalog.jsonb_build_object('reset',p_reset));
 end if;
end $$;
revoke all on function public.staff_password_reset_done(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.staff_password_reset_done(uuid,uuid,bigint) to service_role;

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

-- One change, in audit rows (IDs only, detail {}; entity 'profiles', entity_id the person):
--   'account.password_change_attempt'  the gate let a password check go on (own_password_gate)
--   'account.password_change_started'  just before the Auth update (own_password_change_started)
--   'account.password_change_failed'   Auth refused the new password, so nothing changed (own_password_change_failed)
--   'account.password_changed'         recorded after Auth accepted it (own_password_changed, clears the flag)
-- A change is OPEN while the newest of this person's started, failed, changed and reset ('account.password_reset')
-- rows of the last hour is a started row: Auth may hold the new password and the database has not recorded it yet.
-- Only an open change whose Auth password really changed after its start (1b) can be recorded, so the flag is never
-- cleared without an Auth update that change-own-password started and Auth applied (K20): a request whose "new"
-- password is simply the one the account already has (the card) records nothing, also after a failed Auth update.
-- The same rule orders an admin's reset: a reset row after the start closes the change, and the reset's flag stays
-- (a reset is refused while the change is younger than the lease; see the header).
-- Every writer of these rows holds the account lock (lock_account_roles), so their IDs follow the lock order.
-- p_within: '1 hour' (a lost reply may still be completed) or the lease (a reset must wait).
create function public.own_password_change_open(p_user uuid, p_org uuid, p_within interval) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((
  select a.action='account.password_change_started' from public.audit_log a
  where a.org_id=p_org and a.entity='profiles' and a.entity_id=p_user::pg_catalog.text
   and a.action in ('account.password_change_started','account.password_change_failed','account.password_changed','account.password_reset')
   and a.created_at>pg_catalog.now()-p_within
  order by a.id desc limit 1), false)
$$;
revoke all on function public.own_password_change_open(uuid,uuid,interval) from public,anon,authenticated,service_role;

-- The person's newest 'account.password_reset' row of the last hour (o_reset; NULL when there is none) and whether it
-- is still PENDING (o_pending): younger than the lease, with no 'account.password_reset_done' row naming it.
create function public.own_password_reset_state(p_user uuid, p_org uuid, out o_reset bigint, out o_pending boolean)
language sql stable security definer set search_path=pg_catalog as $$
 select r.id, r.created_at>pg_catalog.now()-'10 minutes'::pg_catalog.interval and not exists(
   select 1 from public.audit_log d where d.id>r.id and d.org_id=p_org and d.entity='profiles' and d.entity_id=p_user::pg_catalog.text
    and d.action='account.password_reset_done' and d.detail->>'reset'=r.id::pg_catalog.text)
 from (select a.id, a.created_at from public.audit_log a
  where a.org_id=p_org and a.entity='profiles' and a.entity_id=p_user::pg_catalog.text and a.action='account.password_reset'
   and a.created_at>pg_catalog.now()-'1 hour'::pg_catalog.interval
  order by a.id desc limit 1) r
$$;
revoke all on function public.own_password_reset_state(uuid,uuid) from public,anon,authenticated,service_role;

-- The md5 of the person's Auth password hash (1b), or NULL when there is no Auth user. Never returned to any caller.
create function public.own_password_hash_print(p_user uuid) returns text
language sql stable security definer set search_path=pg_catalog as $$
 select pg_catalog.md5(coalesce(u.encrypted_password,'')::pg_catalog.text) from auth.users u where u.id=p_user
$$;
revoke all on function public.own_password_hash_print(uuid) from public,anon,authenticated,service_role;

-- The account lock, then the profile row, then the staff check again under the row lock (a freeze or a role change
-- commits before or after this, not between). Same lock order as mark_staff_password_temporary, so a concurrent reset
-- is ordered before or after a change's rows, never lost in between. Returns the school and the flag.
create function public.own_password_lock(p_user uuid, out o_org uuid, out o_flag boolean)
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_account_roles(p_user);
 select p.org_id, p.must_change_password into o_org, o_flag from public.profiles p where p.id=p_user for update;
 if o_org is null or public.own_password_staff_org(p_user) is distinct from o_org then
  raise exception 'Staff account required' using errcode='42501'; end if;
end $$;
revoke all on function public.own_password_lock(uuid) from public,anon,authenticated,service_role;

-- What the gate reports (no API role; own_password_gate reads it under the account lock). Per person in 15 minutes,
-- and only rows after the person's newest reset (a reset ends every session of the account, so tries from before it
-- protect nothing and must not hold up the forced change with the new card):
--   - at most 10 TRIES (the attempt rows: each is one password check that the gate let go on; change-own-password passes
--     the gate once per check, so a request that also tries the new password passes it twice), so nobody can loop
--     checks against Auth's shared sign-in limit;
--   - at most 5 WRONG passwords, so a stolen session cannot use this function to guess the password. Every try counts
--     as wrong until its current password proves right, i.e. until its request writes a started row (only a right
--     current password leads to own_password_change_started): wrong = tries - started rows, and never fewer than the
--     refusal rows. So requests that all pass the gate at once, before any of them has written a refusal row, are held
--     to 5 as well (security review of 31f699e, P3), and a try that ended without an answer (a network error, a 409)
--     counts as wrong too (fail closed). A right password does not take earlier wrong ones back.
-- change_open: whether a lost reply may still be completed (see above); reset_pending: whether an admin's reset is
-- still pending (then no change may start: change-own-password answers 409 try_again); reset: the newest reset's ID
-- (or NULL), for own_password_change_started.
create function public.own_password_gate_state(p_user uuid, p_org uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_refused pg_catalog.int8; v_tries pg_catalog.int8; v_started pg_catalog.int8; v_reset pg_catalog.int8; v_pending pg_catalog.bool;
begin
 select s.o_reset, s.o_pending into v_reset, v_pending from public.own_password_reset_state(p_user,p_org) s;
 select pg_catalog.count(*) filter (where a.action='account.password_change_refused'),
        pg_catalog.count(*) filter (where a.action='account.password_change_attempt'),
        pg_catalog.count(*) filter (where a.action='account.password_change_started') into v_refused, v_tries, v_started
  from public.audit_log a
  where a.org_id=p_org and a.action in ('account.password_change_refused','account.password_change_attempt','account.password_change_started')
   and a.entity='profiles' and a.entity_id=p_user::pg_catalog.text and a.created_at>pg_catalog.now()-'15 minutes'::pg_catalog.interval
   and a.id>coalesce(v_reset,0);
 return pg_catalog.jsonb_build_object('allowed',greatest(v_refused,v_tries-v_started)<5 and v_tries<10,
  'change_open',public.own_password_change_open(p_user,p_org,'1 hour'::pg_catalog.interval),
  'reset_pending',coalesce(v_pending,false),'reset',v_reset);
end $$;
revoke all on function public.own_password_gate_state(uuid,uuid) from public,anon,authenticated,service_role;

-- Before each password check. The account lock, the profile row and the staff check first (own_password_lock:
-- 42501 'Staff account required'), then own_password_gate_state; when the check may go on (allowed, and no reset
-- pending) the gate writes its 'account.password_change_attempt' row itself, still under the lock, so concurrent
-- requests of one person are counted one after another (Relief's 08:05 review, P3 #4): one stolen session gets at most
-- 10 password checks and at most 5 wrong passwords per 15 minutes, however many requests it sends at once (the try
-- counts as wrong until a started row shows its current password was right). A blocked or pending gate writes nothing.
-- Refusal rows are still written after a wrong current password (own_password_refused), for the audit and as a floor.
create function public.own_password_gate(p_user uuid) returns jsonb
language plpgsql volatile security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid; v_state pg_catalog.jsonb;
begin
 select l.o_org into v_org from public.own_password_lock(p_user) l;
 v_state := public.own_password_gate_state(p_user,v_org);
 if (v_state->>'allowed')::pg_catalog.bool and not (v_state->>'reset_pending')::pg_catalog.bool then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,p_user,'account.password_change_attempt','profiles',p_user::pg_catalog.text,'{}'::pg_catalog.jsonb);
 end if;
 return v_state;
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

-- Just before the Auth update: one 'account.password_change_started' row, which opens the change, and the fingerprint
-- of the Auth password at this moment (1b; a newer start replaces an older one). p_reset: the gate's `reset` (NULL
-- when it reported none). Under the account lock, a reset that is pending or newer than p_reset (an admin pressed New
-- card after this request's gate, so its current-password check may have passed with the password the card replaces)
-- is 55000 'Password reset since the check', and nothing is written. change-own-password makes no Auth update when
-- this fails (fail closed).
create function public.own_password_change_started(p_user uuid, p_reset bigint) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid; v_reset pg_catalog.int8; v_pending pg_catalog.bool; v_started pg_catalog.int8;
begin
 select l.o_org into v_org from public.own_password_lock(p_user) l;
 select s.o_reset, s.o_pending into v_reset, v_pending from public.own_password_reset_state(p_user,v_org) s;
 if v_pending or v_reset>coalesce(p_reset,0) then
  raise exception 'Password reset since the check' using errcode='55000'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_user,'account.password_change_started','profiles',p_user::pg_catalog.text,'{}'::pg_catalog.jsonb)
 returning id into v_started;
 insert into staff_password_private.change_fingerprints(user_id,started,fingerprint)
 values(p_user,v_started,public.own_password_hash_print(p_user))
 on conflict (user_id) do update set started=excluded.started, fingerprint=excluded.fingerprint, created_at=pg_catalog.now();
end $$;
revoke all on function public.own_password_change_started(uuid,bigint) from public,anon,authenticated;
grant execute on function public.own_password_change_started(uuid,bigint) to service_role;

-- Auth refused the new password (weak_password), so nothing changed: one 'account.password_change_failed' row, which
-- closes the change, and its fingerprint goes. Any other Auth error leaves it open: Auth may have applied the password
-- before the error (own_password_changed then tells by the fingerprint).
create function public.own_password_change_failed(p_user uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid;
begin
 select l.o_org into v_org from public.own_password_lock(p_user) l;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_user,'account.password_change_failed','profiles',p_user::pg_catalog.text,'{}'::pg_catalog.jsonb);
 delete from staff_password_private.change_fingerprints where user_id=p_user;
end $$;
revoke all on function public.own_password_change_failed(uuid) from public,anon,authenticated;
grant execute on function public.own_password_change_failed(uuid) to service_role;

-- After Auth accepted the new password (K20: never before), and only while the change is open (else 55000 'No
-- password change to record') and Auth's password hash differs from the one at the change's start (1b; else 55000
-- 'Password unchanged in Auth': the Auth update failed without applying, or never ran, so the account's old password,
-- the card for example, still signs in, and the change stays open): clears the flag, drops the fingerprint and writes
-- 'account.password_changed' with {forced: <the flag before>}, which closes the change. Returns the flag before. A
-- repeat finds the change closed and raises 55000.
create function public.own_password_changed(p_user uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid; v_flag pg_catalog.bool; v_started pg_catalog.int8; v_print pg_catalog.text;
begin
 select l.o_org, l.o_flag into v_org, v_flag from public.own_password_lock(p_user) l;
 if not public.own_password_change_open(p_user,v_org,'1 hour'::pg_catalog.interval) then
  raise exception 'No password change to record' using errcode='55000'; end if;
 select f.started, f.fingerprint into v_started, v_print from staff_password_private.change_fingerprints f where f.user_id=p_user;
 -- The fingerprint must belong to the open change (its newest started row), and Auth's hash must differ from it.
 if v_print is null
    or v_started is distinct from (select pg_catalog.max(a.id) from public.audit_log a where a.org_id=v_org and a.entity='profiles'
         and a.entity_id=p_user::pg_catalog.text and a.action='account.password_change_started')
    or v_print is not distinct from public.own_password_hash_print(p_user) then
  raise exception 'Password unchanged in Auth' using errcode='55000'; end if;
 delete from staff_password_private.change_fingerprints where user_id=p_user;
 update public.profiles set must_change_password=false where id=p_user and must_change_password;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,p_user,'account.password_changed','profiles',p_user::pg_catalog.text,pg_catalog.jsonb_build_object('forced',v_flag));
 return v_flag;
end $$;
revoke all on function public.own_password_changed(uuid) from public,anon,authenticated;
grant execute on function public.own_password_changed(uuid) to service_role;

-- 5. Admin read (plan 8.3 step 8): the staff of the caller's school who still have to replace the card password.
-- Active admin only (42501 'Admin access denied'); the flag set, and either active with the teacher or admin role, or
-- paused ('frozen') with the teacher role and neither the admin nor the student role, i.e. exactly the paused people
-- mark_staff_password_temporary accepts: a teacher given a new card during a pause (lost phone: New card, then Resume)
-- stays on the list until the forced change after Resume, so the admin sees that the card is still to be replaced.
-- A teacher paused before ever replacing the first card (a leaver who never signed in) is listed too.
-- A frozen admin is never listed (admins are never paused in the app, Owner's (a)). Names and IDs only (the ID is for
-- the "New card" button), ordered by name.
create function public.staff_password_pending() returns table(user_id uuid, display_name text)
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := public.current_org();
begin
 if v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin access denied' using errcode='42501'; end if;
 return query
  select p.id, p.display_name from public.profiles p
  where p.org_id=v_org and p.must_change_password
   and ((p.status='active'
     and exists(select 1 from public.user_roles r where r.user_id=p.id and r.org_id=p.org_id and r.role in ('teacher','admin')))
    or (p.status='frozen'
     and exists(select 1 from public.user_roles r where r.user_id=p.id and r.org_id=p.org_id and r.role='teacher')
     and not exists(select 1 from public.user_roles r where r.user_id=p.id and r.role in ('admin','student'))))
  order by p.display_name, p.id;
end $$;
revoke all on function public.staff_password_pending() from public,anon,service_role;
grant execute on function public.staff_password_pending() to authenticated;
