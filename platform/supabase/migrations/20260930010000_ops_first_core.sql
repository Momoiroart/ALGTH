-- Ops-first go-live, Phase 1 core (Claude). Owner-approved 29 Sep 2026 (D1 and the section 13 defaults).
-- Binding contract: docs/MIGRATION_PLAN.md section 6, K1-K14 (K11 as amended 29 Sep: new: refs) and the DB part of
-- K16. Design: MIGRATION_CORE_DESIGN r2 sections 2-3.4 (Phase 1 only: roster_only people; history_only, give-login,
-- retire and purge are Phase 2).
--   C1 classes: learning_platform, code, branch, weekly_pattern, starts_on/ends_on, source_ref (K1-K6); the class_courses
--      FK replacement that keeps an algonova class free of courses and lesson access (K7); class guards (K8).
--   C2 people: profiles.status 'roster_only' (K9); student_profiles.username NULL until a login (K10); person_refs
--      (K11); nologin_email_domain() and the no-login backstop (K12); guards G1-G7 (K13); provision_student_record
--      refuses algonova classes (K16).
--   C3 service functions for the migration (K14): definer, execute for service_role only, p_actor re-checked.
-- Error contract (K21): every RAISE here has a fixed message and SQLSTATE and never carries a row value.
-- Lock order (staff_not_parents): per-account advisory lock (lock_account_roles), then that account's profile row.
-- Triggers on profiles take no advisory lock (the UPDATE already holds the row); triggers on other tables read the
-- profile FOR SHARE, after any advisory lock the same transaction takes.

-- 0. Upgrade preflight. Counts only, fails closed and changes nothing. The new columns all have defaults or are
-- nullable, so existing rows satisfy every new CHECK and unique key by construction; the checks below cover the
-- two things live data could break: the class teacher rule and the class_courses link that 2 replaces.
create function public.assert_class_teachers_valid() returns void
language plpgsql stable security definer set search_path=pg_catalog as $$
declare n integer;
begin
 -- Same rule as guard_class_state: an open class's teacher holds the teacher role in the class's school and is a
 -- login account (active or frozen), never a roster_only person.
 select count(*) into n from public.classes c
 where c.status<>'archived' and not exists(
  select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
  where p.id=c.teacher_id and p.org_id=c.org_id and p.status in ('active','frozen'));
 if n>0 then
  raise exception 'Upgrade stopped: % open class(es) have a teacher who may not teach', n
   using errcode='55000', hint='Give each such class a current teacher (or archive it), then apply 20260930010000 again. Nothing was changed.';
 end if;
end $$;
revoke all on function public.assert_class_teachers_valid() from public, anon, authenticated, service_role;

do $$
declare n integer;
begin
 select count(*) into n from pg_constraint
 where conrelid='public.class_courses'::regclass and confrelid='public.classes'::regclass and contype='f';
 if n<>1 or not exists(select 1 from pg_constraint where conrelid='public.class_courses'::regclass
   and conname='class_courses_org_id_class_id_fkey' and contype='f') then
  raise exception 'Upgrade stopped: class_courses must have exactly one foreign key to classes (found %)', n
   using errcode='55000', hint='Nothing was changed.';
 end if;
end $$;
select public.assert_class_teachers_valid();

-- 1. Classes (K1-K6). Every column has a default or is nullable, so the admin insert in ClassesTab, the urgent-class
-- helpers, the seeds and every existing fixture keep working unchanged.
-- K4 slot: {"day":1-7 (ISO, Monday=1), "start":"HH:MM" (Bangkok, 24 h), "minutes":15-480, "room_id"?: uuid text}.
-- At most 7 slots; day, start and minutes are required; room_id is the only optional key; no repeated (day,start).
-- room_id is accepted in either case, like any uuid text, and stored in lower case (normalize_class_pattern below).
-- Immutable, and false on any error (like import_private.valid_proposal). A slot's room is re-checked by the functions
-- that use it (upsert_class_records here, session generation in operations): a CHECK cannot follow a foreign key.
create function public.valid_weekly_pattern(p jsonb) returns boolean
language plpgsql immutable set search_path=pg_catalog as $$
begin
 if p is null or jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p)>7 then return false; end if;
 if exists(select 1 from jsonb_array_elements(p) s
  where jsonb_typeof(s.value) is distinct from 'object'
   or not s.value ?& array['day','start','minutes']
   or exists(select 1 from jsonb_object_keys(s.value) k where k<>all(array['day','start','minutes','room_id']))
   or jsonb_typeof(s.value->'day') is distinct from 'number' or (s.value->>'day') !~ '^[1-7]$'
   or jsonb_typeof(s.value->'start') is distinct from 'string' or (s.value->>'start') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
   or jsonb_typeof(s.value->'minutes') is distinct from 'number' or (s.value->>'minutes') !~ '^[1-9][0-9]{1,2}$'
   or (s.value->>'minutes')::integer not between 15 and 480
   or (s.value ? 'room_id' and (jsonb_typeof(s.value->'room_id') is distinct from 'string'
    or (s.value->>'room_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))) then
  return false;
 end if;
 if (select count(distinct (s.value->>'day')||' '||(s.value->>'start')) from jsonb_array_elements(p) s)<>jsonb_array_length(p) then
  return false;
 end if;
 return true;
exception when others then return false;
end $$;
-- A CHECK constraint runs its function with the writer's rights, so admins (REST) and service_role need EXECUTE.
revoke all on function public.valid_weekly_pattern(jsonb) from public, anon;
grant execute on function public.valid_weekly_pattern(jsonb) to authenticated, service_role;

alter table public.classes
 add column learning_platform text not null default 'ours'
  constraint classes_learning_platform_check check (learning_platform in ('ours','algonova')),
 -- K2 with D4 (Owner default, 29 Sep): lowercase and unique per school.
 add column code text
  constraint classes_code_check check (code is null or (code=btrim(code) and code=lower(code)
   and length(code) between 1 and 60 and code !~ '[[:cntrl:]]')),
 -- K3: the same canonical text as rooms.branch (the admin picks it in the workbook).
 add column branch text not null default ''
  constraint classes_branch_check check (branch=btrim(branch) and length(branch)<=60),
 add column weekly_pattern jsonb not null default '[]'::jsonb
  constraint classes_weekly_pattern_check check (public.valid_weekly_pattern(weekly_pattern)),
 add column starts_on date,   -- Bangkok date
 add column ends_on date,     -- Bangkok date
 -- K6: old-system key, set only by definer functions (guard_class_source_ref). Pupils, parents and teachers can read
 -- it, so its shape is fixed: 'classdb:<code>' (week 1), the code in lower case, starting with a letter or digit, then
 -- letters, digits, '.', '_' or '-', at most 60 characters (K2's maximum; the same shape Relief's import_classes and
 -- the CLI use). A K2 code outside that alphabet (a space, a slash) is a valid code but is never imported this way.
 add column source_ref text
  constraint classes_source_ref_check check (source_ref is null or source_ref ~ '^classdb:[a-z0-9][a-z0-9._-]{0,59}$'),
 add constraint classes_dates_check check (starts_on is null or ends_on is null or ends_on>=starts_on),
 add constraint classes_org_source_ref_key unique (org_id, source_ref),
 add constraint classes_org_id_platform_key unique (org_id, id, learning_platform);
create unique index classes_org_code on public.classes(org_id, code) where code is not null;

-- K4 storage: every writer's room_id is stored in lower case, so readers may compare it with rooms.id::text. Runs
-- before the CHECK; anything that is not a well-formed slot list is left as it is for the CHECK to refuse.
create function public.normalize_class_pattern() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if jsonb_typeof(new.weekly_pattern)='array' and exists(select 1 from jsonb_array_elements(new.weekly_pattern) s
   where jsonb_typeof(s.value->'room_id')='string' and s.value->>'room_id'<>lower(s.value->>'room_id')) then
  new.weekly_pattern := (select jsonb_agg(case when jsonb_typeof(s.value->'room_id')='string'
    then jsonb_set(s.value, '{room_id}', to_jsonb(lower(s.value->>'room_id'))) else s.value end order by s.n)
   from jsonb_array_elements(new.weekly_pattern) with ordinality s(value, n));
 end if;
 return new;
end $$;
revoke all on function public.normalize_class_pattern() from public, anon, authenticated, service_role;
create trigger normalize_class_pattern before insert or update of weekly_pattern on public.classes
 for each row execute function public.normalize_class_pattern();

-- 2. The course rule (K7): an algonova class never has class_courses rows, so it never has lesson access either
-- (class_lesson_access references class_courses). The existing FK is REPLACED, not joined by a second one, so
-- class_courses keeps exactly one relationship to classes and PostgREST embeds stay unambiguous.
-- Effects: assigning a course to an algonova class fails (23503); ours -> algonova while courses exist fails (23503);
-- algonova -> ours is allowed; clients that omit the new column get the default 'ours'.
alter table public.class_courses
 add column learning_platform text not null default 'ours'
  constraint class_courses_learning_platform_check check (learning_platform='ours'),
 drop constraint class_courses_org_id_class_id_fkey,
 add constraint class_courses_class_fkey foreign key (org_id, class_id, learning_platform)
  references public.classes(org_id, id, learning_platform) on delete cascade;

-- 3. Class guards (K8).
-- source_ref: only owner-level code (a SECURITY DEFINER function owned by postgres) may set, change or clear it.
-- SECURITY INVOKER on purpose (the guard_class_decline pattern): current_user is the role running the statement.
-- An admin's REST insert without source_ref keeps working.
create function public.guard_class_source_ref() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if ((tg_op='INSERT' and new.source_ref is not null) or (tg_op='UPDATE' and new.source_ref is distinct from old.source_ref))
    and current_user not in ('postgres','supabase_admin') then
  raise exception 'Use the class import function' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function public.guard_class_source_ref() from public, anon, authenticated, service_role;
create trigger guard_class_source_ref before insert or update on public.classes
 for each row execute function public.guard_class_source_ref();

-- Teacher rule (Phase 1): a class's teacher holds the teacher role in its school and is a login account (active or
-- frozen), never a roster_only person. Checked when a class is created, re-assigned or reopened from archived; archiving
-- is always allowed. A teacher of another school is left to the composite foreign key (23503). Known limit: removing
-- the teacher role later is not guarded here; schedule_sessions and update_session already refuse such a teacher.
-- Phase 2 extends this function (history_only teachers on archived classes only; no reopening with history_only people).
create function public.guard_class_state() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_status text;
begin
 if tg_op='INSERT' or new.teacher_id is distinct from old.teacher_id or (old.status='archived' and new.status<>'archived') then
  select p.status into v_status from public.profiles p where p.id=new.teacher_id and p.org_id=new.org_id for share;
  if found and (v_status not in ('active','frozen') or not exists(select 1 from public.user_roles r
    where r.user_id=new.teacher_id and r.org_id=new.org_id and r.role='teacher')) then
   raise exception 'Class teacher not allowed' using errcode='42501';
  end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_class_state() from public, anon, authenticated, service_role;
create trigger guard_class_state before insert or update of teacher_id, status on public.classes
 for each row execute function public.guard_class_state();

-- Every change of where a class learns is audited, also for direct admin REST updates.
create function public.audit_class_platform() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (new.org_id, auth.uid(), 'class.platform_changed', 'classes', new.id::text,
  jsonb_build_object('before', old.learning_platform, 'after', new.learning_platform));
 return null;
end $$;
revoke all on function public.audit_class_platform() from public, anon, authenticated, service_role;
create trigger audit_class_platform after update of learning_platform on public.classes
 for each row when (old.learning_platform is distinct from new.learning_platform)
 execute function public.audit_class_platform();

-- 4. People (K9-K12).
-- K9: roster_only = a pupil on a class roster with no login. current_org() (foundation) is an allowlist on
-- status='active', so every policy, helper and RPC already fails closed for it. It is NOT changed here.
alter table public.profiles drop constraint profiles_status_check,
 add constraint profiles_status_check check (status in ('active','frozen','roster_only'));   -- Phase 2 adds 'history_only'
comment on function public.current_org() is
 'Allowlist: only status=''active'' profiles have an org. Never rewrite it as status<>''frozen'': roster_only (and later history_only) people must stay without access. Pinned by pgTAP.';

-- K10: NULL until a login is given (G4 below keeps it non-NULL for every active or frozen account).
alter table public.student_profiles alter column username drop not null;

-- K11 (amended 29 Sep, R15a REQUEST #10): person keys, admin-read only, many per person. Three opaque kinds, each
-- '<kind>:' + 16 lower-case hex: reg: and app: are keyed hashes of old-system IDs (never raw IDs); new: is 16 random
-- hex for a pupil added after go-live ("Add pupil (no login)"), drawn once per form so retries stay idempotent. The
-- keyed hash never produces new:, so a new: ref never collides with a reg:/app: ref; Phase 2 attaches the keyed ref
-- to the same person with link_person_ref. Every ref-format check below uses this one pattern.
-- A separate table: a profiles column would be visible to teachers and guardians (profile_read and its grant).
create table public.person_refs (
 org_id uuid not null,
 source_ref text not null constraint person_refs_source_ref_check check (source_ref ~ '^(reg|app|new):[0-9a-f]{16}$'),
 person_id uuid not null,
 created_at timestamptz not null default now(),
 primary key (org_id, source_ref),
 foreign key (org_id, person_id) references public.profiles(org_id, id) on delete cascade
);
create index person_refs_person on public.person_refs(org_id, person_id);
alter table public.person_refs enable row level security;
create policy person_ref_admin_read on public.person_refs for select to authenticated
 using (org_id=public.current_org() and public.has_role('admin', org_id));
revoke all on public.person_refs from public, anon, authenticated, service_role;
grant select on public.person_refs to authenticated, service_role;   -- writes only through the section 7 functions

-- K12: the no-login address domain lives in the DB, so Edge and DB can never disagree.
create function public.nologin_email_domain() returns text
language sql immutable set search_path=pg_catalog as $$ select 'nologin.algorithmics.invalid'::text $$;
revoke all on function public.nologin_email_domain() from public, anon, authenticated;
grant execute on function public.nologin_email_domain() to service_role;

-- K12 backstop: the Auth user behind a no-login person has a random uuid v4 address in the no-login domain, is not
-- confirmed, has no phone and is banned for more than 50 years. There is no password condition (GoTrue always stores
-- one; Edge sets a random secret and discards it). Private: only the definer functions below call it.
create function public.is_nologin_auth_user(p_user uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((select u.email ~ ('^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}@'
    ||replace(public.nologin_email_domain(),'.','\.')||'$')
   and u.email_confirmed_at is null and u.phone is null and u.banned_until>now()+interval '50 years'
  from auth.users u where u.id=p_user), false)
$$;
revoke all on function public.is_nologin_auth_user(uuid) from public, anon, authenticated, service_role;

-- 5. Guards G1-G7 (K13).
-- G1 status matrix (the DB backstop for the account functions). Any writer (for example the freeze-account function
-- under service_role) may only switch active <-> frozen. Owner-level definer code (current_user postgres or
-- supabase_admin) may also insert roster_only people and, in Phase 2, give a roster_only pupil a login
-- (roster_only -> active: username first, then the status, in one transaction; see G4). Everything else is refused,
-- and no account becomes active or frozen without a username.
-- SECURITY INVOKER on purpose: current_user must be the role running the statement.
create function public.guard_profile_status() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
declare v_definer boolean := current_user in ('postgres','supabase_admin');
begin
 if tg_op='INSERT' then
  if new.status not in ('active','frozen') and not v_definer then
   raise exception 'Status change not allowed' using errcode='42501'; end if;
  return new;
 end if;
 if new.status is not distinct from old.status then return new; end if;
 if not ((old.status in ('active','frozen') and new.status in ('active','frozen'))
     or (v_definer and old.status='roster_only' and new.status='active')) then
  raise exception 'Status change not allowed' using errcode='42501'; end if;
 if exists(select 1 from public.student_profiles s where s.user_id=new.id and s.username is null) then
  raise exception 'Status change not allowed' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_profile_status() from public, anon, authenticated, service_role;
create trigger guard_profile_status before insert or update of status on public.profiles
 for each row execute function public.guard_profile_status();

-- G2: every status change is audited through the existing write_audit profiles branch (before/after status).
-- Under service_role the actor is NULL; the freeze-account function writes its own actor row.
create trigger audit_profile_status after update of status on public.profiles
 for each row when (old.status is distinct from new.status) execute function public.write_audit();

-- G3: a roster_only person holds the student role only. Fires before guard_staff_parent_roles (name order) and
-- takes the same account lock first, then the profile FOR SHARE.
create function public.guard_no_login_roles() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_status text;
begin
 perform public.lock_account_roles(new.user_id);
 select p.status into v_status from public.profiles p where p.id=new.user_id for share;
 if v_status is not null and v_status not in ('active','frozen') and new.role<>'student' then
  raise exception 'Role not available for this account' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_no_login_roles() from public, anon, authenticated, service_role;
create trigger guard_no_login_roles before insert or update on public.user_roles
 for each row execute function public.guard_no_login_roles();

-- G4 (K10: username NULL until a login is given), in two halves.
-- a) A username may be NULL only while the account has no login (not active or frozen). Also on a change of user_id,
--    so re-pointing a student row cannot hand a login account a NULL username.
create function public.guard_student_username() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_status text;
begin
 if new.username is null then
  select p.status into v_status from public.profiles p where p.id=new.user_id for share;
  if v_status is null or v_status in ('active','frozen') then
   raise exception 'Username required for a login account' using errcode='42501'; end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_student_username() from public, anon, authenticated, service_role;
create trigger guard_student_username before insert or update of username, user_id on public.student_profiles
 for each row execute function public.guard_student_username();

-- b) A roster_only pupil has no username, for every writer, owner-level code included. Checked at COMMIT (a deferred
--    constraint trigger); that is the one carve-out, and the Phase 2 give-login path: owner-level code sets the
--    username and switches roster_only -> active (G1) in ONE transaction, so the pupil is active by commit. A username
--    still on a roster_only pupil at commit is refused. The row is re-read at commit (NEW may be stale). Profiles need
--    no twin trigger: roster_only is only ever set by INSERT (G1 refuses every change to it), and a student row can
--    only follow its profile (FK), so the student-row events (insert, username, user_id) cover every path.
create function public.guard_roster_username() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if exists(select 1 from public.student_profiles s join public.profiles p on p.id=s.user_id and p.org_id=s.org_id
   where s.user_id=new.user_id and s.username is not null and p.status='roster_only') then
  raise exception 'Login not available' using errcode='42501'; end if;
 return null;
end $$;
revoke all on function public.guard_roster_username() from public, anon, authenticated, service_role;
create constraint trigger guard_roster_username after insert or update of username, user_id on public.student_profiles
 deferrable initially deferred for each row when (new.username is not null)
 execute function public.guard_roster_username();

-- G5: guardian links only between login accounts. Takes the guardian's account lock first (the same lock
-- guard_staff_guardian_links takes after it), then both profiles FOR SHARE in id order.
create function public.guard_no_login_links() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_account_roles(new.guardian_id);
 perform 1 from public.profiles p where p.id in (new.guardian_id, new.student_id) order by p.id for share;
 if exists(select 1 from public.profiles p where p.id in (new.guardian_id, new.student_id) and p.status not in ('active','frozen')) then
  raise exception 'Login not available' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_no_login_links() from public, anon, authenticated, service_role;
create trigger guard_no_login_links before insert or update on public.guardian_links
 for each row execute function public.guard_no_login_links();

-- G6: no parent invitation for a pupil without a login, on insert and when an invitation is re-pointed (org_id,
-- student_id). A missing pupil is left to the foreign key.
create function public.guard_no_login_invites() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_status text;
begin
 select p.status into v_status from public.profiles p where p.id=new.student_id and p.org_id=new.org_id for share;
 if found and v_status not in ('active','frozen') then
  raise exception 'Login not available' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_no_login_invites() from public, anon, authenticated, service_role;
create trigger guard_no_login_invites before insert or update of org_id, student_id on public.parent_invites
 for each row execute function public.guard_no_login_invites();

-- G7: memberships read the pupil's profile FOR SHARE, so a status change and a roster write serialise. Phase 1 accepts
-- active, frozen and roster_only pupils everywhere (admin REST inserts keep working); any other status fails closed
-- until Phase 2 replaces this function (history_only pupils in archived classes only).
create function public.guard_member_status() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_status text;
begin
 select p.status into v_status from public.profiles p where p.id=new.student_id and p.org_id=new.org_id for share;
 if found and v_status not in ('active','frozen','roster_only') then
  raise exception 'Pupil not available' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_member_status() from public, anon, authenticated, service_role;
create trigger guard_member_status before insert or update on public.class_members
 for each row execute function public.guard_member_status();

-- 6. K16: no student logins in a class that learns on another platform (the Edge E4 refusal is the first layer).
-- Same contract as 20260928080000 (active admin of the class's school; account lock before the profile), plus the
-- platform refusal after the access check. CREATE OR REPLACE keeps the grants (service_role only).
create or replace function public.provision_student_record(p_actor uuid,p_class uuid,p_user uuid,p_username text,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid; v_platform text;
begin
 select c.org_id, c.learning_platform into v_org, v_platform from public.classes c
 where c.id=p_class and c.status in ('active','paused') for share;
 if v_org is null or not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_actor and p.org_id=v_org and p.status='active' and r.role='admin') then
  raise exception 'Class access denied' using errcode='42501'; end if;
 if v_platform<>'ours' then raise exception 'Class learns on another platform' using errcode='42501'; end if;
 perform public.lock_account_roles(p_user);
 insert into public.profiles(id,org_id,display_name) values(p_user,v_org,p_name);
 insert into public.student_profiles(user_id,org_id,username) values(p_user,v_org,p_username);
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'student');
 insert into public.class_members(org_id,class_id,student_id) values(v_org,p_class,p_user);
end $$;

-- 7. Service functions for the migration (K14). Pattern: SECURITY DEFINER; EXECUTE for service_role only (Edge calls
-- them with p_actor = the verified caller; Relief's definer import_* wrappers call them with p_actor := auth.uid());
-- p_actor is re-checked here as an active admin, and every row is scoped to that admin's school; pages of at most
-- 100 rows; idempotent on source_ref; audit rows carry IDs and counts only.

-- Private: the school of an active admin, or NULL.
create function public.ops_admin_org(p_actor uuid) returns uuid
language sql stable security definer set search_path=pg_catalog as $$
 select p.org_id from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='admin'
 where p.id=p_actor and p.status='active'
$$;
revoke all on function public.ops_admin_org(uuid) from public, anon, authenticated, service_role;

-- Classes from the old class database. Row keys: source_ref ('classdb:<code>', the K6 shape), name, teacher_ref (a K11
-- ref) or teacher_id (exactly one; the teacher must already be provisioned and linked), and optionally
-- learning_platform, code, branch, weekly_pattern, starts_on, ends_on ('YYYY-MM-DD') and status. Omitted optional keys
-- take the column defaults. A known source_ref returns the existing class with created=false and changes nothing, so
-- later admin edits are never overwritten.
-- One audit row per call ('class.records_upserted', counts and the created class ids).
create function public.upsert_class_records(p_actor uuid,p_rows jsonb)
returns table(source_ref text, class_id uuid, created boolean)
language plpgsql security definer set search_path=pg_catalog as $$
#variable_conflict use_column
declare
 v_org uuid := public.ops_admin_org(p_actor);
 v_row jsonb; v_ref text; v_name text; v_platform text; v_code text; v_branch text; v_pattern jsonb;
 v_starts date; v_ends date; v_status text; v_teacher uuid; v_id uuid; v_rows integer := 0; v_created uuid[] := '{}'::uuid[];
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_rows is null or jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid class rows' using errcode='22023'; end if;
 if jsonb_array_length(p_rows) not between 1 and 100
    or exists(select 1 from jsonb_array_elements(p_rows) x where jsonb_typeof(x.value) is distinct from 'object'
     or jsonb_typeof(x.value->'source_ref') is distinct from 'string')
    or (select count(distinct x.value->>'source_ref') from jsonb_array_elements(p_rows) x)<>jsonb_array_length(p_rows) then
  raise exception 'Invalid class rows' using errcode='22023'; end if;
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  v_rows := v_rows+1;
  if exists(select 1 from jsonb_object_keys(v_row) k where k<>all(array['source_ref','name','teacher_ref','teacher_id',
      'learning_platform','code','branch','weekly_pattern','starts_on','ends_on','status']))
     or (v_row ? 'teacher_ref')=(v_row ? 'teacher_id')
     or jsonb_typeof(v_row->'name') is distinct from 'string'
     or (v_row ? 'teacher_ref' and (jsonb_typeof(v_row->'teacher_ref') is distinct from 'string'
      or (v_row->>'teacher_ref') !~ '^(reg|app|new):[0-9a-f]{16}$'))
     or (v_row ? 'teacher_id' and (jsonb_typeof(v_row->'teacher_id') is distinct from 'string'
      or (v_row->>'teacher_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
     or (v_row ? 'learning_platform' and jsonb_typeof(v_row->'learning_platform') is distinct from 'string')
     or (v_row ? 'code' and jsonb_typeof(v_row->'code') not in ('string','null'))
     or (v_row ? 'branch' and jsonb_typeof(v_row->'branch') is distinct from 'string')
     or (v_row ? 'weekly_pattern' and not public.valid_weekly_pattern(v_row->'weekly_pattern'))
     or (v_row ? 'starts_on' and jsonb_typeof(v_row->'starts_on') not in ('string','null'))
     or (v_row ? 'ends_on' and jsonb_typeof(v_row->'ends_on') not in ('string','null'))
     or (v_row ? 'status' and jsonb_typeof(v_row->'status') is distinct from 'string') then
   raise exception 'Invalid class row' using errcode='22023'; end if;
  v_ref := v_row->>'source_ref';
  v_name := btrim(v_row->>'name');
  v_platform := coalesce(v_row->>'learning_platform','ours');
  v_code := v_row->>'code';
  v_branch := btrim(coalesce(v_row->>'branch',''));   -- K3 canonical text is trimmed, like the name
  v_pattern := coalesce(v_row->'weekly_pattern','[]'::jsonb);
  v_status := coalesce(v_row->>'status','active');
  if v_ref !~ '^classdb:[a-z0-9][a-z0-9._-]{0,59}$'   -- the K6 shape (classes_source_ref_check), refused as a row error
     or length(v_name) not between 1 and 120 or v_name ~ '[[:cntrl:]]'
     or v_platform not in ('ours','algonova') or v_status not in ('active','paused','archived')
     or (v_code is not null and (v_code<>btrim(v_code) or v_code<>lower(v_code) or length(v_code) not between 1 and 60 or v_code ~ '[[:cntrl:]]'))
     or length(v_branch)>60
     or coalesce(v_row->>'starts_on','0000-00-00') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or coalesce(v_row->>'ends_on','0000-00-00') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
   raise exception 'Invalid class row' using errcode='22023'; end if;
  begin
   v_starts := (v_row->>'starts_on')::date;
   v_ends := (v_row->>'ends_on')::date;
  exception when others then raise exception 'Invalid class row' using errcode='22023';
  end;
  if v_starts is not null and v_ends is not null and v_ends<v_starts then
   raise exception 'Invalid class row' using errcode='22023'; end if;

  select c.id into v_id from public.classes c where c.org_id=v_org and c.source_ref=v_ref;
  if v_id is null then
   if v_row ? 'teacher_ref' then
    select r.person_id into v_teacher from public.person_refs r where r.org_id=v_org and r.source_ref=v_row->>'teacher_ref';
    if v_teacher is null then raise exception 'Teacher unavailable' using errcode='22023'; end if;
   else
    v_teacher := (v_row->>'teacher_id')::uuid;
   end if;
   if not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
     where p.id=v_teacher and p.org_id=v_org and p.status in ('active','frozen')) then
    raise exception 'Class teacher not allowed' using errcode='42501'; end if;
   if exists(select 1 from jsonb_array_elements(v_pattern) s where s.value ? 'room_id' and not exists(
     select 1 from public.rooms rm where rm.org_id=v_org and rm.id=(s.value->>'room_id')::uuid and rm.active)) then
    raise exception 'Room unavailable' using errcode='22023'; end if;
   if v_code is not null and exists(select 1 from public.classes c where c.org_id=v_org and c.code=v_code) then
    raise exception 'Class code already used' using errcode='23505'; end if;
   insert into public.classes as c (org_id,name,teacher_id,status,learning_platform,code,branch,weekly_pattern,starts_on,ends_on,source_ref)
   values (v_org,v_name,v_teacher,v_status,v_platform,v_code,v_branch,v_pattern,v_starts,v_ends,v_ref)
   on conflict (org_id,source_ref) do nothing
   returning c.id into v_id;
   if v_id is not null then
    v_created := v_created||v_id;
    source_ref := v_ref; class_id := v_id; created := true; return next;
    continue;
   end if;
   -- A concurrent call inserted the same source_ref first.
   select c.id into v_id from public.classes c where c.org_id=v_org and c.source_ref=v_ref;
  end if;
  source_ref := v_ref; class_id := v_id; created := false; return next;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, p_actor, 'class.records_upserted', 'classes', v_org::text,
  jsonb_build_object('rows', v_rows, 'created', cardinality(v_created), 'class_ids', to_jsonb(v_created)));
 return;
end $$;

-- The dedupe step before any Auth user is created: known refs of the caller's school with their person and status.
-- Unknown refs are simply absent from the result.
create function public.lookup_person_refs(p_actor uuid,p_refs text[])
returns table(source_ref text, person_id uuid, status text)
language plpgsql stable security definer set search_path=pg_catalog as $$
#variable_conflict use_column
declare v_org uuid := public.ops_admin_org(p_actor);
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_refs is null or cardinality(p_refs)>1000 or array_position(p_refs, null) is not null then
  raise exception 'Invalid references' using errcode='22023'; end if;
 return query select r.source_ref, r.person_id, p.status from public.person_refs r
  join public.profiles p on p.id=r.person_id and p.org_id=r.org_id
  where r.org_id=v_org and r.source_ref=any(p_refs) order by r.source_ref;
end $$;

-- Links an existing account of the caller's school (a teacher from provision-teacher, a pupil) to an old-system key.
-- Returns true when a new link was made ('person.ref_linked' audit), false when the same link already exists.
-- A ref already linked to another person raises 23505.
create function public.link_person_ref(p_actor uuid,p_person uuid,p_ref text) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid := public.ops_admin_org(p_actor); v_existing uuid; v_n integer;
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_ref is null or p_ref !~ '^(reg|app|new):[0-9a-f]{16}$' then raise exception 'Invalid reference' using errcode='22023'; end if;
 if p_person is null or not exists(select 1 from public.profiles p where p.id=p_person and p.org_id=v_org) then
  raise exception 'Account access denied' using errcode='42501'; end if;
 -- Same per-reference lock as record_people_without_login, so a link and a record of one ref serialise. One lock
 -- only, so it adds no ordering cycle.
 perform pg_advisory_xact_lock(hashtextextended('person-ref:'||v_org::text||':'||p_ref, 0));
 insert into public.person_refs(org_id, source_ref, person_id) values (v_org, p_ref, p_person)
 on conflict (org_id, source_ref) do nothing;
 get diagnostics v_n = row_count;
 if v_n=1 then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, p_actor, 'person.ref_linked', 'profiles', p_person::text, jsonb_build_object('ref_kind', split_part(p_ref, ':', 1)));
  return true;
 end if;
 select r.person_id into v_existing from public.person_refs r where r.org_id=v_org and r.source_ref=p_ref;
 if v_existing is distinct from p_person then raise exception 'Reference already linked' using errcode='23505'; end if;
 return false;
end $$;

-- Records no-login pupils (Phase 1: kind 'student' (alias 'pupil'), status 'roster_only'). Row keys: user_id (the Auth
-- user Edge just created), kind, status (optional, default 'roster_only'), display_name (1-100) and source_ref. The Auth
-- user must pass the K12 backstop. Creates profile, student profile (username NULL), the student role and the ref in
-- one transaction. A known ref returns the existing person with created=false and writes nothing (Edge then deletes
-- its spare Auth user). One audit row per call that created someone ('person.recorded_without_login').
create function public.record_people_without_login(p_actor uuid,p_rows jsonb)
returns table(source_ref text, person_id uuid, created boolean)
language plpgsql security definer set search_path=pg_catalog as $$
#variable_conflict use_column
declare
 v_org uuid := public.ops_admin_org(p_actor);
 v_row jsonb; v_user uuid; v_ref text; v_name text; v_existing uuid; v_rows integer := 0; v_created uuid[] := '{}'::uuid[];
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_rows is null or jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid person rows' using errcode='22023'; end if;
 if jsonb_array_length(p_rows) not between 1 and 100 then raise exception 'Invalid person rows' using errcode='22023'; end if;
 -- Lock order: every row's reference first, in sorted order (two overlapping calls then never wait on each other in a
 -- cycle; link_person_ref takes the same lock for its one ref), then per row the account (lock_account_roles), then
 -- the profile row. Rows that are not objects with a text source_ref lock nothing and are refused below.
 for v_ref in select distinct x.value->>'source_ref' from jsonb_array_elements(p_rows) x
   where jsonb_typeof(x.value)='object' and jsonb_typeof(x.value->'source_ref')='string' order by 1 loop
  perform pg_advisory_xact_lock(hashtextextended('person-ref:'||v_org::text||':'||v_ref, 0));
 end loop;
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  v_rows := v_rows+1;
  if jsonb_typeof(v_row) is distinct from 'object' then raise exception 'Invalid person row' using errcode='22023'; end if;
  if exists(select 1 from jsonb_object_keys(v_row) k where k<>all(array['user_id','kind','status','display_name','source_ref']))
     or jsonb_typeof(v_row->'user_id') is distinct from 'string'
     or (v_row->>'user_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or jsonb_typeof(v_row->'source_ref') is distinct from 'string' or (v_row->>'source_ref') !~ '^(reg|app|new):[0-9a-f]{16}$'
     or jsonb_typeof(v_row->'kind') is distinct from 'string' or (v_row->>'kind') not in ('student','pupil')
     or (v_row ? 'status' and (jsonb_typeof(v_row->'status') is distinct from 'string' or (v_row->>'status')<>'roster_only'))
     or jsonb_typeof(v_row->'display_name') is distinct from 'string'
     or length(btrim(v_row->>'display_name')) not between 1 and 100 or (v_row->>'display_name') ~ '[[:cntrl:]]' then
   raise exception 'Invalid person row' using errcode='22023'; end if;
  v_user := (v_row->>'user_id')::uuid; v_ref := v_row->>'source_ref'; v_name := btrim(v_row->>'display_name');
  -- The reference is already locked (above).
  select r.person_id into v_existing from public.person_refs r where r.org_id=v_org and r.source_ref=v_ref;
  if v_existing is not null then
   source_ref := v_ref; person_id := v_existing; created := false; return next;
   continue;
  end if;
  perform public.lock_account_roles(v_user);
  if not public.is_nologin_auth_user(v_user) then raise exception 'No-login account required' using errcode='42501'; end if;
  if exists(select 1 from public.profiles p where p.id=v_user) then raise exception 'Account already recorded' using errcode='23505'; end if;
  insert into public.profiles(id, org_id, display_name, status) values (v_user, v_org, v_name, 'roster_only');
  insert into public.student_profiles(user_id, org_id, username) values (v_user, v_org, null);
  insert into public.user_roles(user_id, org_id, role) values (v_user, v_org, 'student');
  insert into public.person_refs(org_id, source_ref, person_id) values (v_org, v_ref, v_user);
  v_created := v_created||v_user;
  source_ref := v_ref; person_id := v_user; created := true; return next;
 end loop;
 if cardinality(v_created)>0 then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, p_actor, 'person.recorded_without_login', 'profiles', v_org::text,
   jsonb_build_object('rows', v_rows, 'created', cardinality(v_created), 'person_ids', to_jsonb(v_created)));
 end if;
 return;
end $$;

-- Class memberships by old-system keys. Row keys: class_ref (classes.source_ref), person_ref (person_refs.source_ref) and
-- joined_at, required and not in the future: an ISO timestamp with an offset, or a 'YYYY-MM-DD' Bangkok date (00:00
-- Bangkok). A member counts for every session that ends on or after joined_at (save_teaching_log), so the join date
-- decides which past rosters include the pupil. Existing memberships are kept as they are. Returns the rows added.
create function public.add_class_members_by_ref(p_actor uuid,p_rows jsonb) returns integer
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := public.ops_admin_org(p_actor);
 v_row jsonb; v_class uuid; v_person uuid; v_text text; v_joined timestamptz; v_n integer;
 v_rows integer := 0; v_added integer := 0; v_classes uuid[] := '{}'::uuid[];
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_rows is null or jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid member rows' using errcode='22023'; end if;
 if jsonb_array_length(p_rows) not between 1 and 100 then raise exception 'Invalid member rows' using errcode='22023'; end if;
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  v_rows := v_rows+1;
  if jsonb_typeof(v_row) is distinct from 'object' then raise exception 'Invalid member row' using errcode='22023'; end if;
  if exists(select 1 from jsonb_object_keys(v_row) k where k<>all(array['class_ref','person_ref','joined_at']))
     or jsonb_typeof(v_row->'class_ref') is distinct from 'string'
     or jsonb_typeof(v_row->'person_ref') is distinct from 'string'
     or jsonb_typeof(v_row->'joined_at') is distinct from 'string' then
   raise exception 'Invalid member row' using errcode='22023'; end if;
  v_text := v_row->>'joined_at';
  begin
   if v_text ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    v_joined := (v_text::date)::timestamp at time zone 'Asia/Bangkok';
   elsif v_text ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}(:[0-9]{2}(\.[0-9]{1,6})?)?(Z|[+-][0-9]{2}(:?[0-9]{2})?)$' then
    v_joined := v_text::timestamptz;
   else
    v_joined := null;
   end if;
  exception when others then v_joined := null;
  end;
  if v_joined is null then raise exception 'Invalid member row' using errcode='22023'; end if;
  if v_joined>now() then raise exception 'Join date in the future' using errcode='22023'; end if;
  select c.id into v_class from public.classes c where c.org_id=v_org and c.source_ref=v_row->>'class_ref';
  if v_class is null then raise exception 'Unknown class reference' using errcode='22023'; end if;
  select r.person_id into v_person from public.person_refs r where r.org_id=v_org and r.source_ref=v_row->>'person_ref';
  if v_person is null then raise exception 'Unknown person reference' using errcode='22023'; end if;
  if not exists(select 1 from public.student_profiles s where s.user_id=v_person and s.org_id=v_org) then
   raise exception 'Person is not a pupil' using errcode='22023'; end if;
  insert into public.class_members(org_id, class_id, student_id, joined_at) values (v_org, v_class, v_person, v_joined)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n>0 then
   v_added := v_added+v_n;
   if not v_class=any(v_classes) then v_classes := v_classes||v_class; end if;
  end if;
 end loop;
 if v_added>0 then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, p_actor, 'class.members_added', 'class_members', v_org::text,
   jsonb_build_object('rows', v_rows, 'added', v_added, 'class_ids', to_jsonb(v_classes)));
 end if;
 return v_added;
end $$;

-- Auth users in the no-login domain with no profile, older than 1 hour: left behind when Edge failed between
-- createUser and record_people_without_login. The admin-only Edge sweep deletes them. Nobody can sign in as one
-- (unknown password, ban). Returns IDs only.
create function public.nologin_orphans(p_actor uuid) returns setof uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_domain text := '@'||public.nologin_email_domain();
begin
 if public.ops_admin_org(p_actor) is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 return query select u.id from auth.users u
  where right(lower(u.email), length(v_domain))=v_domain and u.created_at<now()-interval '1 hour'
   and not exists(select 1 from public.profiles p where p.id=u.id)
  order by u.id;
end $$;

revoke all on function public.upsert_class_records(uuid,jsonb), public.lookup_person_refs(uuid,text[]),
 public.link_person_ref(uuid,uuid,text), public.record_people_without_login(uuid,jsonb),
 public.add_class_members_by_ref(uuid,jsonb), public.nologin_orphans(uuid)
 from public, anon, authenticated;
grant execute on function public.upsert_class_records(uuid,jsonb), public.lookup_person_refs(uuid,text[]),
 public.link_person_ref(uuid,uuid,text), public.record_people_without_login(uuid,jsonb),
 public.add_class_members_by_ref(uuid,jsonb), public.nologin_orphans(uuid)
 to service_role;
