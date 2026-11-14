-- History runs and apply, slice H0b (Claude; docs/proposals/HISTORY_FOUNDATION_H0.md revision 5, which the Owner adopted
-- with all recommendations; sections 2, 3, 4.2, 4.3, 5, 6, 6.1, 7, 8, 9 and 10.1). The writer of the history store that
-- H0a (20261005150000) created empty: begin a history run, apply its batches, verify it. Plus the kind checks the Phase 1
-- run functions need now that a history run can exist, the cutover refusal, and Relief's 6 Oct 04:54 P3s 1-4 (P3 5 is
-- the validation rule below). Undo of a history run is H0c, erasure H0d, the admin reads H0e.
-- Renamed 24 Oct 2026 from 20261009140000 to 20261024120000 (content unchanged): the demo holds sleeping/2026-10-23's
-- migrations up to 20261024090000, none of which redefines a function this file replaces.
-- Ordering: after 20261005150000 (the store, the run kind and history_enabled) and every migration it builds on; it
-- sorts after GPT's 20261005174500, the candidate's 20261009120000 and Claude's 20261009130000 (import people preflight),
-- touches no object of any of them,
-- and copies the latest body of every function it replaces (named in each section).
--
-- 1. migration_runs (Relief P3 4a): a history run stores run_window 'history' (the shape CHECK is rebuilt with that one
--    condition added; no history run exists before this file, so every row stays valid).
-- 2. history_private.valid_lessons (Relief P3 4b): a lesson token must hold a character that is neither whitespace nor
--    zero-width (U+200B-200D, U+2060), as a note body must. Everything else it checked stays the same.
-- 3. Import receipts (Relief P3 2): each value of a migration_run_steps result is null, a JSON number, a lowercase uuid or
--    '#rrggbb', per key (import_private.valid_step_result, a new CHECK). Every receipt 20261005120000 writes passes:
--    the values come from uuid columns, revisions (0 or more), rounds (1-9999) and stored colours (lowercase).
-- 4. Kind checks (H0 6). Every Phase 1 step opens its run through import_private.open_run_or_topup (directly, or through
--    import_private.open_run), which now refuses a history run with 55000 'History run' (the text the people preflight
--    20261009130000 already uses), right after 'Run unavailable': import_rooms, import_link_teachers, import_classes,
--    record_migration_run_items, import_class_sessions, import_operational_courses, import_class_metadata. The same
--    check is added to begin_migration_topup (a history run is never a parent), migration_verify and
--    undo_migration_run (a history run is undone by H0c's undo_history_run only). close_migration_run accepts both
--    kinds (import_private.open_run_any_kind, the former open_run_or_topup body): a history run closes 'applied' or
--    'failed', only at aal2 (item 8c), 'applied' only with a receipt (item 8d), and the 'Mapping pending' gate holds
--    load runs only. undo_migration_run refuses 55000
--    'Run has history' while any history run of the school is not undone, before anything else it checks, so its class
--    and room deletes never meet a history FK. begin_migration_run resumes only an ordinary load run (Relief P3 1:
--    'and parent_run_id is null', and kind 'load'); an open top-up or history run with the same plan hash is 'Run open'.
-- 5. kept_dependent (Relief P3 3): undo keeps a receipt's value when a meeting of the class was inserted from five
--    minutes before the receipt on, not only at or after it. Both times are transaction start times (now()): a booking
--    call that began before the labelling call but inserted after it (it waited on the school's room-schedule lock the
--    labelling call held) carries the new round, yet its created_at is earlier than the receipt's. The margin covers a
--    booking that began up to five minutes before the receipt; API calls end long before that (the authenticated role's
--    statement timeout). A longer owner-SQL transaction is not covered. The error is always on the safe side: a value is
--    kept, never forced back.
-- 6. set_ops_settings (H0 4.2): 55000 'Cutover has history' when the call clears cutover_at, or moves it to or before
--    the start of a meeting of a history run that is not undone. It locks the school's settings row first, so a
--    concurrent apply (which reads that row FOR SHARE) runs wholly before or after it. It still never touches
--    history_enabled (owner SQL only).
-- 7. begin_history_run, apply_history_batch and history_verify (H0 6, 6.1), below. EXECUTE for authenticated only; each
--    checks inside: an admin of the school (import_private.require_admin) whose JWT says aal2, both 42501 'Import
--    unavailable'; then the history switch (55000 'History off'; history_verify reports the switch and does not need it).
-- 8. Review fixes (H0b 2; H0 revision 6):
--    a. A transient error inside a row (SQLSTATE 40001, 40P01, 55P03 or any of class 53) is not a row refusal: apply
--       re-raises it with the fixed text 'History batch retry' and the same SQLSTATE, outside the refusal sentinel, so
--       the whole call fails, nothing is written, and the caller sends the same batch again under the same number.
--    b. Apply refuses 22023 'Invalid history batch' when the batch's distinct reg:/app: refs plus its distinct profiles
--       are more than 1,000, before it takes any lock, so one call never holds more than 1,000 person locks (H0 6.1: the
--       producer splits batches by that count too).
--    c. close_migration_run reads the run's kind without a lock and checks aal2 for a history run before it locks the
--       run or reads its status, so an aal1 admin gets the same 42501 'Import unavailable' for every history run, open
--       or not. A run's kind is never updated, so the unlocked read cannot be stale.
--    d. A history run closes 'applied' only with one batch receipt or more (55000 'History run empty'), read under the
--       run row lock that apply holds while it writes a receipt; 'failed' is always allowed.
--    e. In the history-linked form, a ref that is an alias (of any person) is 22023 'Person changed', as in the former
--       form (H0 6.1 'Known keys': a known hst: in ref must be the primary ref); 'Person unknown' is a ref that is
--       neither anyone's primary ref nor an alias.
--    f. Every function whose body has a backslash in a string literal (the regex escapes) sets
--       standard_conforming_strings=on, so its literals read the same whatever the session sets.
--
-- Sequencing (H0 6): until H0c (undo_history_run) is installed, a history run cannot be undone, so once any history run
-- begins, undo_migration_run refuses 'Run has history' for every load run of the school for good. history_enabled
-- therefore stays off (owner SQL only) until H0c is merged, or H0b and H0c ship together.
--
-- Validation (Relief P3 5, H0 10.1 note): apply checks every value against the H0a CHECKs before it inserts (the helpers
-- below repeat each CHECK's expression; the contract test pins them equal), so no 23514 DETAIL can echo a row value.
-- A per-row error is reported as {row, sqlstate, reason, constraint} and never carries the database's message or
-- DETAIL: reason is one of this contract's fixed texts or null. A whole-call insert (the run row, the receipt) that a
-- constraint could still refuse is caught and re-raised with a fixed text. A report is never trusted to be unerased
-- because of the table: apply inserts author_erased false itself.
--
-- Lock order: apply and begin take the school's migration-run advisory lock (the key of begin_migration_run), then
-- apply locks its run row FOR UPDATE, then both read the school's ops_settings row FOR SHARE; begin then locks the
-- school's applied and failed load runs FOR SHARE (in id order), so undo_migration_run of one of them (room schedule,
-- then that run row FOR UPDATE) runs wholly before begin, or after it and then sees the history run. Apply then takes
-- the person-ref advisory lock of every reg:/app: ref of the batch in sorted order (the key of link_person_ref and
-- record_people_without_login), then lock_account_roles of every profile it names in sorted order (the purge's lock,
-- staff_not_parents order: account lock before that account's rows; at most 1,000 locks of both kinds, item 8b), and
-- only then reads people and writes. No
-- function here takes the room-schedule lock or locks a class row; inserts take only the FK's KEY SHARE locks.
-- close_migration_run locks the run row only (after its aal2 check, item 8c); set_ops_settings locks the settings row
-- only. Every server path runs
-- READ COMMITTED, so a check after a lock wait sees what the other transaction committed.
-- Error contract (K21): fixed messages and SQLSTATEs; audit rows carry ids, dates, versions and counts only.

-- 1. A history run stores run_window 'history'.
alter table import_private.migration_runs drop constraint migration_run_kind_columns,
 add constraint migration_run_kind_columns check (
  (kind='load' and go_live is not null and history_from is null and history_to is null and as_of is null
   and parser_version is null and mapping_version is null)
  or (kind='history' and go_live is null and parent_run_id is null and history_from is not null and history_to is not null
   and history_from<=history_to and as_of is not null and parser_version is not null and mapping_version is not null
   and run_window='history'));

-- 2. Lesson tokens (20261005150000, one condition added: not only whitespace and zero-width characters).
create or replace function history_private.valid_lessons(p_lessons text[]) returns boolean
language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$
 select p_lessons is not null and pg_catalog.cardinality(p_lessons)<=20
  and (pg_catalog.cardinality(p_lessons)=0
   or (pg_catalog.array_ndims(p_lessons)=1 and pg_catalog.array_lower(p_lessons, 1)=1))
  and not exists(select 1 from pg_catalog.unnest(p_lessons) t(token)
   where t.token is null or pg_catalog.char_length(t.token) not between 1 and 80 or t.token is not nfc normalized
    or t.token ~ '[\u0001-\u001f\u007f-\u009f]'
    or t.token ~ '^[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]'
    or t.token ~ '[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]$'
    or t.token !~ '[^\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]')
$$;

-- 3. Import receipt values, per key. Never raises: a value of another JSON type fails before any operator that would.
create function import_private.valid_step_result(p_result jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when pg_catalog.jsonb_typeof(p_result)='object' then not exists(select 1 from pg_catalog.jsonb_each(p_result) e
   where (case
    when e.key in ('course_before','course_after','room_before','room_after') then pg_catalog.jsonb_typeof(e.value)='null'
     or (pg_catalog.jsonb_typeof(e.value)='string' and (e.value#>>'{}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    when e.key in ('revision_before','revision_after') then pg_catalog.jsonb_typeof(e.value)='number'
     and (e.value#>>'{}') ~ '^(0|[1-9][0-9]{0,18})$'
    when e.key in ('round_before','round_after') then pg_catalog.jsonb_typeof(e.value)='null'
     or (pg_catalog.jsonb_typeof(e.value)='number' and (e.value#>>'{}') ~ '^[1-9][0-9]{0,3}$')
    when e.key in ('colour_before','colour_after') then pg_catalog.jsonb_typeof(e.value)='null'
     or (pg_catalog.jsonb_typeof(e.value)='string' and (e.value#>>'{}') ~ '^#[0-9a-f]{6}$')
    else false end) is not true)
  else false end
$$;
alter table import_private.migration_run_steps add constraint migration_run_steps_result_values
 check (import_private.valid_step_result(result));

-- 4. Kind checks. The former open_run_or_topup body, unchanged, for close_migration_run (both kinds).
create function import_private.open_run_any_kind(p_org uuid, p_run uuid) returns import_private.migration_runs
language plpgsql security definer set search_path=pg_catalog as $$
declare r import_private.migration_runs;
begin
 select * into r from import_private.migration_runs where id=p_run and org_id=p_org for update;
 if r.id is null or r.status<>'open' then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.parent_run_id is not null and not exists(select 1 from import_private.migration_runs p
   where p.org_id=p_org and p.id=r.parent_run_id and p.status='applied') then
  raise exception 'Parent run unavailable' using errcode='55000'; end if;
 return r;
end $$;
revoke all on function import_private.open_run_any_kind(uuid,uuid) from public, anon, authenticated, service_role;

-- Every Phase 1 step (open_run calls this one): a load run only.
create or replace function import_private.open_run_or_topup(p_org uuid, p_run uuid) returns import_private.migration_runs
language plpgsql security definer set search_path=pg_catalog as $$
declare r import_private.migration_runs;
begin
 select * into r from import_private.migration_runs where id=p_run and org_id=p_org for update;
 if r.id is null or r.status<>'open' then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.kind<>'load' then raise exception 'History run' using errcode='55000'; end if;
 if r.parent_run_id is not null and not exists(select 1 from import_private.migration_runs p
   where p.org_id=p_org and p.id=r.parent_run_id and p.status='applied') then
  raise exception 'Parent run unavailable' using errcode='55000'; end if;
 return r;
end $$;

-- begin_migration_run (20260930030000): the resume lookup finds an ordinary load run only (Relief P3 1).
create or replace function public.begin_migration_run(p_plan_sha256 text, p_files jsonb, p_go_live date, p_window text, p_key_fingerprint text) returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid := import_private.require_admin(); v_id uuid;
begin
 if p_plan_sha256 is null or p_plan_sha256 !~ '^[0-9a-f]{64}$' or p_go_live is null or p_window is null
    or p_window !~ '^[A-Za-z0-9 _.:-]{1,40}$' or p_files is null or jsonb_typeof(p_files) is distinct from 'array'
    or jsonb_array_length(p_files) not between 1 and 8
    or exists(select 1 from jsonb_array_elements(p_files) f where jsonb_typeof(f.value) is distinct from 'object'
     or exists(select 1 from jsonb_object_keys(f.value) k where k not in ('role','sha256'))
     or coalesce(f.value->>'role','') !~ '^[a-z]{1,20}$' or coalesce(f.value->>'sha256','') !~ '^[0-9a-f]{64}$')
    or p_key_fingerprint is null or p_key_fingerprint !~ '^[0-9a-f]{16}$' then
  raise exception 'Invalid run' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':migration-run', 0));
 if exists(select 1 from import_private.migration_runs where org_id=v_org and status<>'undone' and ref_key_fingerprint<>p_key_fingerprint) then
  raise exception 'Ref key changed' using errcode='22023'; end if;
 select id into v_id from import_private.migration_runs where org_id=v_org and plan_sha256=p_plan_sha256 and status='open' and parent_run_id is null and kind='load';
 if v_id is not null then return v_id; end if;
 -- One open run per school (Claude 23:49 R8 P3): a new plan waits until the open run is closed or undone.
 if exists(select 1 from import_private.migration_runs where org_id=v_org and status='open') then
  raise exception 'Run open' using errcode='55000'; end if;
 insert into import_private.migration_runs(org_id, created_by, plan_sha256, ref_key_fingerprint, files, go_live, run_window)
 values (v_org, auth.uid(), p_plan_sha256, p_key_fingerprint, p_files, p_go_live, p_window) returning id into v_id;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.run_started', 'migration_runs', v_id::text,
  jsonb_build_object('go_live', p_go_live, 'files', jsonb_array_length(p_files)));
 return v_id;
end $$;

-- begin_migration_topup (20261005120000): a history run is never a parent.
create or replace function public.begin_migration_topup(p_parent uuid, p_plan_sha256 text, p_key_fingerprint text) returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := import_private.require_admin(); v_parent import_private.migration_runs; v_open import_private.migration_runs; v_id pg_catalog.uuid;
begin
 if p_parent is null or p_plan_sha256 is null or p_plan_sha256 !~ '^[0-9a-f]{64}$'
    or p_key_fingerprint is null or p_key_fingerprint !~ '^[0-9a-f]{16}$' then
  raise exception 'Invalid run' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_org::pg_catalog.text||':migration-run', 0));
 if exists(select 1 from import_private.migration_runs where org_id=v_org and status<>'undone' and ref_key_fingerprint<>p_key_fingerprint) then
  raise exception 'Ref key changed' using errcode='22023'; end if;
 -- FOR SHARE: the parent cannot be undone between this check and the insert; its undo then sees the top-up and refuses.
 select * into v_parent from import_private.migration_runs where id=p_parent and org_id=v_org for share;
 if v_parent.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if v_parent.kind<>'load' then raise exception 'History run' using errcode='55000'; end if;
 if v_parent.status<>'applied' or v_parent.parent_run_id is not null then
  raise exception 'Parent run unavailable' using errcode='55000'; end if;
 select * into v_open from import_private.migration_runs where org_id=v_org and status='open';
 if v_open.id is not null then
  if v_open.plan_sha256=p_plan_sha256 and v_open.parent_run_id is not distinct from p_parent then return v_open.id; end if;
  raise exception 'Run open' using errcode='55000'; end if;
 insert into import_private.migration_runs(org_id, created_by, plan_sha256, ref_key_fingerprint, files, go_live, run_window, parent_run_id)
 values (v_org, auth.uid(), p_plan_sha256, p_key_fingerprint, v_parent.files, v_parent.go_live, v_parent.run_window, p_parent)
 returning id into v_id;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.topup_started', 'migration_runs', v_id::pg_catalog.text, jsonb_build_object('parent', p_parent));
 return v_id;
end $$;

-- close_migration_run (20261005120000): both kinds; a history run only at aal2, checked before the run is locked, and
-- 'applied' only with a receipt; the labelling gate for load runs only.
create or replace function public.close_migration_run(p_run uuid, p_status text, p_counts jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid := import_private.require_admin(); r import_private.migration_runs; v_kind pg_catalog.text;
begin
 -- A NULL status is refused here with the fixed text, before the NOT NULL column could echo the row (Claude 23:49 P3).
 if p_status is null or p_status not in ('applied','failed') or p_counts is null or jsonb_typeof(p_counts) is distinct from 'object'
    or octet_length(p_counts::text)>8192
    or exists(select 1 from jsonb_each(p_counts) e where e.key !~ '^[a-z][a-z0-9_.]{0,63}$' or jsonb_typeof(e.value) is distinct from 'number') then
  raise exception 'Invalid run' using errcode='22023'; end if;
 -- The kind without a lock (it is never updated), then aal2 for a history run, before the run is locked or its status
 -- read: an aal1 admin gets one answer for every history run, open or not (header item 8c).
 select m.kind into v_kind from import_private.migration_runs m where m.id=p_run and m.org_id=v_org;
 if v_kind='history' and (auth.jwt()->>'aal') collate pg_catalog."C" is distinct from 'aal2' then
  raise exception 'Import unavailable' using errcode='42501'; end if;
 select * into r from import_private.open_run_any_kind(v_org, p_run);
 -- A history run closes 'applied' only with a receipt, read under the run lock apply holds while it writes one (8d).
 if p_status='applied' and r.kind='history' and not exists(select 1 from history_private.batches b where b.org_id=v_org and b.run_id=p_run) then
  raise exception 'History run empty' using errcode='55000'; end if;
 -- Applied only when labelled: every class the run created and every class it wrote a receipt for, while the class
 -- still exists, has its 'course' and its 'details' receipt, whatever their outcome. Read under the run lock, so no
 -- page of this run is half-way. 'failed' stays allowed. Only a run on the labelled path (one receipt or more) is
 -- held: today's CLI writes no receipt and closes as before, and a run opened before this migration is not stranded
 -- (review P2; tightening to every run is for GPT's CLI switch).
 if p_status='applied' and r.kind='load' and exists(select 1 from import_private.migration_run_steps l where l.run_id=p_run) and exists(select 1 from (
     select i.entity_id as class_id from import_private.migration_run_items i where i.run_id=p_run and i.entity='class'
     union select s.class_id from import_private.migration_run_steps s where s.run_id=p_run) k
    where exists(select 1 from public.classes c where c.org_id=v_org and c.id=k.class_id)
     and (not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='course' and s.class_id=k.class_id)
      or not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='details' and s.class_id=k.class_id))) then
  raise exception 'Mapping pending' using errcode='55000'; end if;
 update import_private.migration_runs set status=p_status, counts=p_counts, updated_at=now() where id=p_run and org_id=v_org;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.run_closed', 'migration_runs', p_run::text, jsonb_build_object('status', p_status));
end $$;

-- migration_verify (20260930030000): load runs only; history_verify below is the history run's verify.
create or replace function public.migration_verify(p_run uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); r import_private.migration_runs; v_settings public.ops_settings;
 v_cutover timestamptz; v jsonb;
begin
 select * into r from import_private.migration_runs where id=p_run and org_id=v_org;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.kind<>'load' then raise exception 'History run' using errcode='55000'; end if;
 -- The switches count by their effect (Claude 23:49 P3). With no ops_settings row, lock_pay_period and
 -- begin_import_upload refuse nothing, so both switches count as on, and there is no cutover line.
 select * into v_settings from public.ops_settings s where s.org_id=v_org;
 v_cutover := v_settings.cutover_at;
 with run_classes as (select c.* from public.classes c where c.org_id=v_org and c.source_ref like 'classdb:%'),
  run_sessions as (select s.* from public.sessions s join run_classes c on c.id=s.class_id),
  roster as (select p.id from public.profiles p where p.org_id=v_org and p.status='roster_only'),
  roster_users as (select u.* from auth.users u join roster on roster.id=u.id)
 select jsonb_build_object(
  'classes', (select count(*) from run_classes),
  'classes_not_algonova', (select count(*) from run_classes where learning_platform<>'algonova'),
  'classes_without_code_must_be_0', (select count(*) from run_classes where code is null),
  'classes_without_branch', (select count(*) from run_classes where branch=''),
  'classes_without_pattern', (select count(*) from run_classes where weekly_pattern='[]'::jsonb),
  'classes_without_start', (select count(*) from run_classes where starts_on is null),
  'classes_without_sessions', (select count(*) from run_classes c where c.status='active' and not exists(select 1 from run_sessions s where s.class_id=c.id)),
  'sessions', (select count(*) from run_sessions),
  'sessions_outside_dates_must_be_0', (select count(*) from run_sessions s join run_classes c on c.id=s.class_id
    where (c.starts_on is not null and public.bangkok_date(s.starts_at)<c.starts_on) or (c.ends_on is not null and public.bangkok_date(s.starts_at)>c.ends_on)),
  'sessions_before_cutover_must_be_0', (select count(*) from run_sessions s where v_cutover is not null and s.starts_at<v_cutover),
  'members', (select count(*) from public.class_members m join run_classes c on c.id=m.class_id),
  'members_after_first_session_must_be_0', (select count(*) from public.class_members m join run_classes c on c.id=m.class_id
    where m.joined_at>(select min(s.starts_at) from run_sessions s where s.class_id=m.class_id)),
  'roster_pupils', (select count(*) from roster),
  'roster_with_username_must_be_0', (select count(*) from public.student_profiles sp join roster on roster.id=sp.user_id where sp.username is not null),
  'roster_with_other_roles_must_be_0', (select count(*) from public.user_roles ur join roster on roster.id=ur.user_id where ur.role<>'student'),
  'nologin_bad_account_must_be_0', (select count(*) from roster where not public.is_nologin_auth_user(roster.id)),
  -- GoTrue may copy sub, email and the verified flags into user metadata. They pass only with the values GoTrue writes
  -- for a no-login user: its own id and address, both flags false (Claude 23:49 P3). Anything else is unexpected.
  'nologin_user_metadata_must_be_0', (select count(*) from roster_users u
    cross join lateral (select coalesce(u.raw_user_meta_data,'{}'::jsonb) as m) x
    where case when jsonb_typeof(x.m)<>'object' then true
     else x.m-array['account_kind','sub','email','email_verified','phone_verified']<>'{}'::jsonb
      or (x.m ? 'sub' and x.m->'sub' is distinct from to_jsonb(u.id::text))
      or (x.m ? 'email' and x.m->'email' is distinct from to_jsonb(u.email::text))
      or (x.m ? 'email_verified' and x.m->'email_verified' is distinct from 'false'::jsonb)
      or (x.m ? 'phone_verified' and x.m->'phone_verified' is distinct from 'false'::jsonb) end),
  'nologin_orphans_must_be_0', (select count(*) from auth.users u where right(lower(u.email), length(public.nologin_email_domain())+1)='@'||public.nologin_email_domain()
    and u.created_at<now()-interval '1 hour' and not exists(select 1 from public.profiles p where p.id=u.id)),
  'teaching_logs', (select count(*) from public.teaching_logs l where l.org_id=v_org),
  'attendance', (select count(*) from public.attendance a where a.org_id=v_org),
  'payouts', (select count(*) from public.payouts o where o.org_id=v_org),
  'example_test_accounts_must_be_0', (select count(*) from auth.users u where lower(u.email) like '%@example.test'),
  'other_orgs_must_be_0', (select count(*) from public.orgs o where o.id<>v_org),
  'import_batches_must_be_0', (select count(*) from import_private.import_batches b where b.org_id=v_org),
  'tables_without_rls_must_be_0', (select count(*) from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity),
  'anon_table_grants_must_be_0', (select count(*) from information_schema.role_table_grants g where g.grantee='anon' and g.table_schema='public'),
  'rates_confirmed', (select count(*) from public.pay_rates pr where pr.org_id=v_org and pr.confirmed_at is not null),
  'pay_locks_enabled_must_be_0', case when coalesce(v_settings.pay_locks_enabled, true) then 1 else 0 end,
  'imports_enabled_must_be_0', case when coalesce(v_settings.imports_enabled, true) then 1 else 0 end,
  'cutover_is_go_live', case when v_cutover is not null and public.bangkok_date(v_cutover)=r.go_live then 1 else 0 end
 ) into v;
 return v;
end $$;

-- 5. undo_migration_run (20261005120000): 'History run' and 'Run has history' first; the kept_dependent margin.
create or replace function public.undo_migration_run(p_run uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); r import_private.migration_runs;
 v_classes integer := 0; v_rooms integer := 0; v_links integer := 0; v_people uuid[];
 v_restored integer := 0; v_kept_changed integer := 0; v_kept_dependent integer := 0; v_kept_blocked integer := 0; v_courses integer := 0; v_courses_kept integer := 0;
 v_step import_private.migration_run_steps; v_link pg_catalog.uuid; v_details public.class_operations_details; v_course pg_catalog.uuid;
begin
 perform public.lock_room_schedule(v_org);
 select * into r from import_private.migration_runs where id=p_run and org_id=v_org for update;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.kind<>'load' then raise exception 'History run' using errcode='55000'; end if;
 -- Also on a repeat call: the people it hands to E7 may be linked from history.
 if exists(select 1 from import_private.migration_runs h where h.org_id=v_org and h.kind='history' and h.status<>'undone') then
  raise exception 'Run has history' using errcode='55000'; end if;
 if r.status<>'undone' then
  if exists(select 1 from import_private.migration_runs t where t.org_id=v_org and t.parent_run_id=p_run and t.status<>'undone') then
   raise exception 'Run has top-ups' using errcode='55000'; end if;
  if exists(select 1 from import_private.migration_run_steps s
     join import_private.migration_run_steps l on l.org_id=s.org_id and l.class_id=s.class_id and l.step=s.step
      and l.run_id<>s.run_id and l.outcome='applied' and l.created_at>s.created_at
     join import_private.migration_runs o on o.id=l.run_id and o.org_id=l.org_id and o.status<>'undone'
     where s.run_id=p_run and s.org_id=v_org and s.outcome='applied') then
   raise exception 'Run has later labels' using errcode='55000'; end if;
  if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id
     join import_private.migration_run_items i on i.run_id=p_run and i.entity='class' and i.entity_id=s.class_id) then
   raise exception 'Run has reports' using errcode='42501'; end if;
  delete from public.classes c using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='class' and i.entity_id=c.id and c.org_id=v_org;
  get diagnostics v_classes = row_count;
  -- Receipts on classes that remain, through the same guarded functions (each takes the org lock again, reentrant).
  for v_step in select s.* from import_private.migration_run_steps s
    where s.run_id=p_run and s.org_id=v_org and s.outcome='applied'
     and exists(select 1 from public.classes c where c.org_id=v_org and c.id=s.class_id)
    order by s.class_id, s.step loop
   if v_step.step='course' then
    select cc.course_id into v_link from public.class_operational_courses cc where cc.org_id=v_org and cc.class_id=v_step.class_id;
    if v_link is distinct from (v_step.result->>'course_after')::pg_catalog.uuid then
     v_kept_changed := v_kept_changed+1;
     continue;
    end if;
   else
    select * into v_details from public.class_operations_details d where d.org_id=v_org and d.class_id=v_step.class_id;
    if v_details.class_id is null or (v_details.revision<>(v_step.result->>'revision_after')::bigint
       and (v_details.default_room_id is distinct from (v_step.result->>'room_after')::pg_catalog.uuid
        or v_details.current_round is distinct from (v_step.result->>'round_after')::integer
        or v_details.colour is distinct from v_step.result->>'colour_after')) then
     v_kept_changed := v_kept_changed+1;
     continue;
    end if;
   end if;
   -- A meeting booked on the class since the receipt depends on the after value: keep it. The margin covers a booking
   -- call that began before the receipt and inserted after it (both times are transaction starts; header item 5).
   if exists(select 1 from public.sessions m where m.org_id=v_org and m.class_id=v_step.class_id and m.created_at>=v_step.created_at-'5 minutes'::pg_catalog.interval) then
    v_kept_dependent := v_kept_dependent+1;
    continue;
   end if;
   begin
    if v_step.step='course' then
     perform public.set_class_operational_course(v_step.class_id, (v_step.result->>'course_before')::pg_catalog.uuid, v_link);
    else
     perform public.set_class_operations_details(v_step.class_id, v_details.revision, (v_step.result->>'room_before')::pg_catalog.uuid,
      (v_step.result->>'round_before')::integer, v_step.result->>'colour_before');
    end if;
    v_restored := v_restored+1;
   exception when invalid_parameter_value or object_not_in_prerequisite_state or insufficient_privilege or serialization_failure then
    v_kept_blocked := v_kept_blocked+1;
   end;
  end loop;
  delete from public.rooms rm using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='room' and i.entity_id=rm.id and rm.org_id=v_org
    and not exists(select 1 from public.sessions s where s.room_id=rm.id)
    and not exists(select 1 from public.class_operations_details d where d.org_id=rm.org_id and d.default_room_id=rm.id);
  get diagnostics v_rooms = row_count;
  delete from public.person_refs pr using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='link' and pr.org_id=v_org and pr.source_ref=i.ref and pr.person_id=i.entity_id;
  get diagnostics v_links = row_count;
  for v_course in select i.entity_id from import_private.migration_run_items i where i.run_id=p_run and i.entity='course' order by i.entity_id loop
   begin
    delete from public.operational_courses oc where oc.org_id=v_org and oc.id=v_course and oc.revision=1
     and not exists(select 1 from public.class_operational_courses cc where cc.org_id=v_org and cc.course_id=v_course)
     and not exists(select 1 from public.sessions s where s.org_id=v_org and s.course_pay_source_id=v_course);
    if found then
     v_courses := v_courses+1;
    elsif exists(select 1 from public.operational_courses oc where oc.org_id=v_org and oc.id=v_course) then
     v_courses_kept := v_courses_kept+1;
    end if;
   exception when foreign_key_violation then
    v_courses_kept := v_courses_kept+1;
   end;
  end loop;
 end if;
 select coalesce(array_agg(i.entity_id order by i.entity_id), '{}') into v_people
  from import_private.migration_run_items i where i.run_id=p_run and i.entity='person'
   and exists(select 1 from public.profiles p where p.id=i.entity_id and p.org_id=v_org and p.status='roster_only')
   and not exists(select 1 from import_private.migration_run_items o
     join import_private.migration_runs other on other.id=o.run_id and other.org_id=o.org_id
     where o.org_id=v_org and o.entity='person' and o.entity_id=i.entity_id and o.run_id<>p_run and other.status<>'undone')
   and not exists(select 1 from public.class_members m where m.org_id=v_org and m.student_id=i.entity_id)
   and not exists(select 1 from public.attendance a where a.org_id=v_org and a.student_id=i.entity_id);
 if r.status<>'undone' then
  update import_private.migration_runs set status='undone', updated_at=now() where id=p_run and org_id=v_org;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, auth.uid(), 'migration.run_undone', 'migration_runs', p_run::text,
   jsonb_build_object('classes', v_classes, 'rooms', v_rooms, 'links', v_links, 'people', cardinality(v_people),
    'restored', v_restored, 'kept_changed', v_kept_changed, 'kept_dependent', v_kept_dependent, 'kept_blocked', v_kept_blocked,
    'courses', v_courses, 'courses_kept', v_courses_kept));
 end if;
 return jsonb_build_object('classes', v_classes, 'rooms', v_rooms, 'links', v_links, 'people', to_jsonb(v_people),
  'restored', v_restored, 'kept_changed', v_kept_changed, 'kept_dependent', v_kept_dependent, 'kept_blocked', v_kept_blocked,
  'courses', v_courses, 'courses_kept', v_courses_kept);
end $$;

-- 6. set_ops_settings (20260930020000): the cutover never moves back over loaded history.
create or replace function public.set_ops_settings(p_cutover_at timestamptz,p_pay_locks_enabled boolean) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); s public.ops_settings;
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_pay_locks_enabled is null then raise exception 'Invalid settings' using errcode='22023'; end if;
 -- The row first (a concurrent apply holds it FOR SHARE until it commits), then the meetings, in a new statement.
 perform 1 from public.ops_settings o where o.org_id=v_org for update;
 if exists(select 1 from history_private.meetings m join import_private.migration_runs h on h.id=m.run_id and h.org_id=m.org_id
    where m.org_id=v_org and h.kind='history' and h.status<>'undone' and (p_cutover_at is null or m.starts_at>=p_cutover_at)) then
  raise exception 'Cutover has history' using errcode='55000'; end if;
 insert into public.ops_settings(org_id,cutover_at,pay_locks_enabled,updated_by,updated_at)
 values(v_org,p_cutover_at,p_pay_locks_enabled,auth.uid(),now())
 on conflict(org_id) do update set cutover_at=excluded.cutover_at,pay_locks_enabled=excluded.pay_locks_enabled,
  updated_by=excluded.updated_by,updated_at=excluded.updated_at
 returning * into s;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,auth.uid(),'ops.settings_changed','ops_settings',v_org::text,
  jsonb_build_object('cutover_at',s.cutover_at,'pay_locks_enabled',s.pay_locks_enabled));
 return to_jsonb(s);
end $$;

-- 7. History. Private helpers first: none is executable by any API role.

-- An admin of the school at aal2 (H0 9): a missing claim, aal1 or any other value is refused with require_admin's text.
create function import_private.require_history_admin() returns uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := import_private.require_admin();
begin
 if (auth.jwt()->>'aal') collate pg_catalog."C" is distinct from 'aal2' then
  raise exception 'Import unavailable' using errcode='42501'; end if;
 return v_org;
end $$;

-- The history switch (H0 6, Owner decision 17): no settings row, NULL or false is off.
create function import_private.require_history_on(p_org uuid) returns void
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if (select s.history_enabled from public.ops_settings s where s.org_id=p_org) is not true then
  raise exception 'History off' using errcode='55000'; end if;
end $$;

-- A JSON string's text, or NULL for any other JSON type.
create function history_private.wire_text(p_value jsonb) returns text
language sql immutable set search_path=pg_catalog as $$
 select case when pg_catalog.jsonb_typeof(p_value)='string' then p_value#>>'{}' end
$$;

-- JSON null, or a lowercase uuid string (6.1: UUIDs are lowercase).
create function history_private.wire_uuid_or_null(p_value jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select pg_catalog.jsonb_typeof(p_value)='null'
  or coalesce(history_private.wire_text(p_value) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', false)
$$;

-- JSON null, or a whole number 0-200 written without sign, fraction or exponent (reported totals).
create function history_private.wire_total(p_value jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when pg_catalog.jsonb_typeof(p_value)='null' then true
  when pg_catalog.jsonb_typeof(p_value)='number' and (p_value#>>'{}') ~ '^(0|[1-9][0-9]{0,2})$' then (p_value#>>'{}')::pg_catalog.int4<=200
  else false end
$$;

-- A Bangkok wall time that round-trips exactly, or NULL: an impossible date, 24:00 or any other form is NULL.
create function history_private.bangkok_instant(p_text text) returns timestamptz
language plpgsql stable set search_path=pg_catalog as $$
declare v_at pg_catalog.timestamptz;
begin
 begin
  v_at := p_text::pg_catalog.timestamptz;
 exception when data_exception then
  return null;
 end;
 if (pg_catalog.to_char(pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, v_at), 'YYYY-MM-DD"T"HH24:MI:SS')||'+07:00'
     = p_text collate pg_catalog."C") is not true then
  return null; end if;
 return v_at;
end $$;

-- 6.1 time forms: a meeting start or end in whole minutes, a submission time in whole seconds. Never converted.
create function history_private.wire_minute(p_value jsonb) returns timestamptz
language sql stable set search_path=pg_catalog set standard_conforming_strings=on as $$
 select case when history_private.wire_text(p_value) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:00\+07:00$'
  then history_private.bangkok_instant(history_private.wire_text(p_value)) end
$$;
create function history_private.wire_second(p_value jsonb) returns timestamptz
language sql stable set search_path=pg_catalog set standard_conforming_strings=on as $$
 select case when history_private.wire_text(p_value) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\+07:00$'
  then history_private.bangkok_instant(history_private.wire_text(p_value)) end
$$;

-- A YYYY-MM-DD date that round-trips exactly, or NULL.
create function history_private.wire_date(p_value jsonb) returns date
language plpgsql stable set search_path=pg_catalog as $$
declare v_text pg_catalog.text := history_private.wire_text(p_value); v_day pg_catalog.date;
begin
 if (v_text ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') is not true then return null; end if;
 begin
  v_day := v_text::pg_catalog.date;
 exception when data_exception then
  return null;
 end;
 if (pg_catalog.to_char(v_day, 'YYYY-MM-DD') = v_text collate pg_catalog."C") is not true then return null; end if;
 return v_day;
end $$;

-- The H0a CHECKs, repeated so that apply refuses a value before any insert could raise (the contract test pins each
-- expression equal to its CHECK): history_private.classes code and branch (plus NFC, 6.1), people.display_name and
-- notes.body.
create function history_private.valid_code(p_code text) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select p_code is not null and p_code=pg_catalog.btrim(p_code) and p_code=pg_catalog.lower(p_code) and pg_catalog.length(p_code) between 1 and 60
  and p_code !~ '[[:cntrl:]]' and p_code is nfc normalized
$$;
create function history_private.valid_branch(p_branch text) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select p_branch is not null and p_branch=pg_catalog.btrim(p_branch) and pg_catalog.length(p_branch) between 1 and 60
  and p_branch is nfc normalized
$$;
create function history_private.valid_name(p_name text) returns boolean
language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$
 select p_name is not null and pg_catalog.char_length(p_name) between 1 and 100 and p_name is nfc normalized
  and p_name !~ '[\u0001-\u001f\u007f-\u009f\u00a0\u00ad\u061c\u1680\u180e\u2000-\u200f\u2028-\u202f\u205f\u2060-\u2064\u2066-\u206f\u3000\ufeff]'
  and p_name !~ '^ | $|  '
$$;
create function history_private.valid_note(p_body text) returns boolean
language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$
 select p_body is not null and pg_catalog.char_length(p_body) between 1 and 50000 and p_body is nfc normalized and p_body !~ '\r'
  and p_body ~ '[^\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]'
$$;

-- What a link is (H0 5, 6.1): the six patterns of platform/scripts/migration/history/fixtures/note-links-v1.json
-- (version 1), in its order, on its preparation (A-Z to a-z with translate, nothing else), each with the case-sensitive
-- ~ and no flag. The contract test pins every pattern equal to the fixture; Relief runs every fixture example here.
create function history_private.has_link(p_text text) returns boolean
language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$
 select v.t ~ '[a-z][a-z0-9+.-]{0,31}://'
  or v.t ~ '(?:^|[^a-z0-9])www\.'
  or v.t ~ '[a-z0-9_%+-]@(?:[a-z0-9-]+\.)+[a-z]{2,}'
  or v.t ~ '(?:^|[^a-z0-9-])(?:bit\.ly|tinyurl\.com|forms\.gle|goo\.gl|youtu\.be|youtube\.com|facebook\.com|fb\.com|fb\.me|m\.me|instagram\.com|tiktok\.com|drive\.google\.com|docs\.google\.com|meet\.google\.com|sites\.google\.com|line\.me|lin\.ee|t\.me|zoom\.us|discord\.gg|dropbox\.com|onedrive\.live\.com|1drv\.ms|algonova\.id)(?:$|[^a-z0-9-])'
  or v.t ~ '[a-z0-9]\.[a-z]{2,}/[a-z0-9_~%?#=&@+-]'
  or v.t ~ '[a-z0-9]\.(?:com|net|org|edu|gov|io|co|th|ly)(?:$|[^a-z0-9-])'
 from (select pg_catalog.translate(p_text, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz') as t) v
$$;

-- An exact key set (6.1: every key present, no other key), on an object only.
create function history_private.exact_keys(p_object jsonb, p_keys text[]) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when pg_catalog.jsonb_typeof(p_object)='object'
  then p_object ?& p_keys and p_object-p_keys='{}'::pg_catalog.jsonb else false end
$$;

-- A person's aliases: an array of 0-20 hst: refs, strictly ascending in "C" (sorted, no repeat).
create function history_private.valid_aliases(p_aliases jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when pg_catalog.jsonb_typeof(p_aliases)='array' then pg_catalog.jsonb_array_length(p_aliases)<=20
  and not exists(select 1 from (select a.value, pg_catalog.lag(a.value#>>'{}') over (order by a.n) as prev
    from pg_catalog.jsonb_array_elements(p_aliases) with ordinality a(value, n)) x
   where (history_private.wire_text(x.value) ~ '^hst:[0-9a-f]{16}$') is not true
    or (x.prev is not null and (x.prev collate pg_catalog."C" < (x.value#>>'{}') collate pg_catalog."C") is not true))
  else false end
$$;

-- The whole-call shape of p_rows (6.1, 22023 'Invalid history batch'): 1-50 objects, the one at index k-1 with the JSON
-- number k as "row"; rows strictly ascending by meeting.starts_at, then meeting.source_key, in "C"; no meeting key
-- twice. A row whose meeting key or start is not a string is left to its own row check.
create function history_private.valid_batch_rows(p_rows jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when pg_catalog.jsonb_typeof(p_rows)='array' and pg_catalog.jsonb_array_length(p_rows) between 1 and 50 then
   not exists(select 1 from pg_catalog.jsonb_array_elements(p_rows) with ordinality x(value, n)
    where pg_catalog.jsonb_typeof(x.value) is distinct from 'object' or pg_catalog.jsonb_typeof(x.value->'row') is distinct from 'number'
     or (x.value->>'row') is distinct from x.n::pg_catalog.text)
   and not exists(select 1 from (select m.starts, m.skey, pg_catalog.lag(m.starts) over (order by m.n) as prev_starts,
      pg_catalog.lag(m.skey) over (order by m.n) as prev_key
     from (select x.n, history_private.wire_text(x.value->'meeting'->'starts_at') as starts,
       history_private.wire_text(x.value->'meeting'->'source_key') as skey
      from pg_catalog.jsonb_array_elements(p_rows) with ordinality x(value, n)) m
     where m.starts is not null and m.skey is not null) o
    where o.prev_starts is not null and (o.prev_starts collate pg_catalog."C" < o.starts collate pg_catalog."C"
     or (o.prev_starts collate pg_catalog."C" = o.starts collate pg_catalog."C" and o.prev_key collate pg_catalog."C" < o.skey collate pg_catalog."C")) is not true)
   and (select pg_catalog.count(k.skey)=pg_catalog.count(distinct k.skey collate pg_catalog."C")
     from (select history_private.wire_text(x.value->'meeting'->'source_key') as skey from pg_catalog.jsonb_array_elements(p_rows) x) k)
  else false end
$$;

-- A linked profile (2.4): of the school (42501 'Account access denied' for an unknown id and another school's alike),
-- not purged (42501 'Person removed'), and eligible for how the row uses it (22023 'Person not eligible'): an attendee
-- needs a student profile of the school, an author the teacher role of the school.
create function history_private.check_profile(p_org uuid, p_profile uuid, p_author boolean, p_attendee boolean) returns void
language plpgsql stable set search_path=pg_catalog as $$
begin
 if not exists(select 1 from public.profiles p where p.id=p_profile and p.org_id=p_org) then
  raise exception 'Account access denied' using errcode='42501'; end if;
 if exists(select 1 from public.audit_log a where a.org_id=p_org and a.action collate pg_catalog."C"='person.purged'
    and a.entity collate pg_catalog."C"='profiles' and a.entity_id collate pg_catalog."C"=p_profile::pg_catalog.text) then
  raise exception 'Person removed' using errcode='42501'; end if;
 if (p_attendee is not false and not exists(select 1 from public.student_profiles s where s.user_id=p_profile and s.org_id=p_org))
    or (p_author is not false and not exists(select 1 from public.user_roles r where r.user_id=p_profile and r.org_id=p_org and r.role='teacher')) then
  raise exception 'Person not eligible' using errcode='22023'; end if;
end $$;

-- One meeting row (6.1 work order): shape, window, cutover, then the class, the meeting, the people and the reports.
-- Called by apply_history_batch inside the row's own subtransaction, under its locks. Returns the row's 16 counts in the
-- order classes created/existing, meetings created/existing, people created/linked/existing, aliases created/existing,
-- reports created/existing, attendance present/absent/unknown, notes class/comment.
create function history_private.apply_row(p_org uuid, p_run uuid, p_from timestamptz, p_to timestamptz, p_cutover timestamptz,
 p_row jsonb) returns integer[]
language plpgsql set search_path=pg_catalog as $$
declare
 v_class pg_catalog.jsonb := p_row->'class'; v_meeting pg_catalog.jsonb := p_row->'meeting';
 v_item record; v_mark record; v_person pg_catalog.jsonb; v_report pg_catalog.jsonb;
 v_keys pg_catalog.text[] := '{}'; v_authors pg_catalog.text[] := '{}'; v_attendees pg_catalog.text[] := '{}';
 v_key pg_catalog.text; v_prev pg_catalog.text; v_prev_mark pg_catalog.text; v_ref pg_catalog.text; v_alias pg_catalog.text;
 v_profile pg_catalog.uuid; v_found pg_catalog.uuid; v_author pg_catalog.uuid; v_ids pg_catalog.jsonb := '{}';
 v_class_id pg_catalog.uuid; v_course pg_catalog.uuid; v_room pg_catalog.uuid; v_code pg_catalog.text; v_branch pg_catalog.text;
 v_starts_on pg_catalog.date; v_ends_on pg_catalog.date; v_day pg_catalog.date;
 v_starts pg_catalog.timestamptz; v_ends pg_catalog.timestamptz; v_submitted pg_catalog.timestamptz; v_lessons pg_catalog.text[];
 v_hc history_private.classes; v_hm history_private.meetings; v_hp history_private.people; v_hr history_private.reports;
 v_report_id pg_catalog.uuid;
 c pg_catalog.int4[] := pg_catalog.array_fill(0, array[16]);
begin
 -- 1. Shape: 22023 'Invalid history row' for any key, type, form or text rule of 6.1, before any read or write.
 if (history_private.exact_keys(p_row, array['row','class','meeting','people','reports'])
     and history_private.exact_keys(v_class, array['source_key','class_id','code','branch','course_id','starts_on','ends_on'])
     and history_private.exact_keys(v_meeting, array['source_key','starts_at','ends_at','room_id','kind'])
     and pg_catalog.jsonb_typeof(p_row->'people')='array' and pg_catalog.jsonb_typeof(p_row->'reports')='array') is not true then
  raise exception 'Invalid history row' using errcode='22023'; end if;
 if (pg_catalog.jsonb_array_length(p_row->'people') between 1 and 100 and pg_catalog.jsonb_array_length(p_row->'reports') between 1 and 20) is not true then
  raise exception 'Invalid history row' using errcode='22023'; end if;

 -- Class: a current class (class_id; no code, branch or dates) or an ended class (code, branch or null, the anchor
 -- starts_on, ends_on null or not before it).
 v_code := history_private.wire_text(v_class->'code'); v_branch := history_private.wire_text(v_class->'branch');
 v_starts_on := history_private.wire_date(v_class->'starts_on'); v_ends_on := history_private.wire_date(v_class->'ends_on');
 if (history_private.wire_text(v_class->'source_key') ~ '^hc:[0-9a-f]{16}$'
     and history_private.wire_uuid_or_null(v_class->'class_id') and history_private.wire_uuid_or_null(v_class->'course_id')
     and (case when pg_catalog.jsonb_typeof(v_class->'class_id')='string'
      then pg_catalog.jsonb_typeof(v_class->'code')='null' and pg_catalog.jsonb_typeof(v_class->'branch')='null'
       and pg_catalog.jsonb_typeof(v_class->'starts_on')='null' and pg_catalog.jsonb_typeof(v_class->'ends_on')='null'
      else history_private.valid_code(v_code)
       and (pg_catalog.jsonb_typeof(v_class->'branch')='null' or history_private.valid_branch(v_branch))
       and v_starts_on is not null
       and (pg_catalog.jsonb_typeof(v_class->'ends_on')='null' or v_ends_on>=v_starts_on) end)) is not true then
  raise exception 'Invalid history row' using errcode='22023'; end if;
 -- Cast only after the form check, so a malformed id is 'Invalid history row', never a cast error.
 v_class_id := history_private.wire_text(v_class->'class_id')::pg_catalog.uuid;
 v_course := history_private.wire_text(v_class->'course_id')::pg_catalog.uuid;

 -- Meeting: the fixed time form (a UTC-written instant is refused, not converted), at most 8 hours, a room uuid or
 -- null, a sessions.kind value or null; an ended class's meeting on or after its anchor and not after its end.
 v_starts := history_private.wire_minute(v_meeting->'starts_at'); v_ends := history_private.wire_minute(v_meeting->'ends_at');
 if (history_private.wire_text(v_meeting->'source_key') ~ '^hm:[0-9a-f]{16}$' and v_starts is not null and v_ends is not null
     and v_ends>v_starts and v_ends-v_starts<='8 hours'::pg_catalog.interval and history_private.wire_uuid_or_null(v_meeting->'room_id')
     and (pg_catalog.jsonb_typeof(v_meeting->'kind')='null'
      or history_private.wire_text(v_meeting->'kind') in ('private','group','weekly','intensive','intro','makeup','catchup'))) is not true then
  raise exception 'Invalid history row' using errcode='22023'; end if;
 v_room := history_private.wire_text(v_meeting->'room_id')::pg_catalog.uuid;
 v_day := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, v_starts)::pg_catalog.date;
 if v_class_id is null and (v_day>=v_starts_on and (v_ends_on is null or v_day<=v_ends_on)) is not true then
  raise exception 'Invalid history row' using errcode='22023'; end if;

 -- People, in key order: one of the four forms, each key once, ascending in "C".
 v_prev := null;
 for v_item in select x.value, x.n from pg_catalog.jsonb_array_elements(p_row->'people') with ordinality x(value, n) order by x.n loop
  v_person := v_item.value;
  if (history_private.exact_keys(v_person, array['ref','profile_id','display_name','aliases'])
      and pg_catalog.jsonb_typeof(v_person->'ref') in ('string','null') and history_private.wire_uuid_or_null(v_person->'profile_id')
      and pg_catalog.jsonb_typeof(v_person->'display_name') in ('string','null')
      and history_private.valid_aliases(v_person->'aliases')) is not true then
   raise exception 'Invalid history row' using errcode='22023'; end if;
  v_ref := history_private.wire_text(v_person->'ref');
  v_profile := history_private.wire_text(v_person->'profile_id')::pg_catalog.uuid;
  if (v_ref ~ '^hst:[0-9a-f]{16}$') is true then
   -- Former (no profile, a display name) or history-linked (a profile, no name).
   if (case when v_profile is null then history_private.valid_name(history_private.wire_text(v_person->'display_name'))
       else pg_catalog.jsonb_typeof(v_person->'display_name')='null' end) is not true then
    raise exception 'Invalid history row' using errcode='22023'; end if;
   v_key := v_ref;
  elsif (v_profile is not null and pg_catalog.jsonb_typeof(v_person->'display_name')='null' and v_person->'aliases'='[]'::pg_catalog.jsonb
      and (pg_catalog.jsonb_typeof(v_person->'ref')='null' or v_ref ~ '^(reg|app):[0-9a-f]{16}$')) is true then
   -- Linked by ref or by choice.
   v_key := 'pid:'||v_profile::pg_catalog.text;
  else
   raise exception 'Invalid history row' using errcode='22023';
  end if;
  if v_prev is not null and (v_prev collate pg_catalog."C" < v_key collate pg_catalog."C") is not true then
   raise exception 'Invalid history row' using errcode='22023'; end if;
  v_prev := v_key;
  v_keys := v_keys||v_key;
 end loop;

 -- Reports, in source_key order; their lessons, notes and attendance.
 v_prev := null;
 for v_item in select x.value, x.n from pg_catalog.jsonb_array_elements(p_row->'reports') with ordinality x(value, n) order by x.n loop
  v_report := v_item.value;
  if (history_private.exact_keys(v_report, array['source_key','author','submitted_at','lessons','reported_present','reported_total',
       'class_note','attendance','decision_sha256'])
      and history_private.wire_text(v_report->'source_key') ~ '^hr:[0-9a-f]{16}$'
      and history_private.wire_text(v_report->'author') collate pg_catalog."C" = any(v_keys)
      and (pg_catalog.jsonb_typeof(v_report->'submitted_at')='null' or history_private.wire_second(v_report->'submitted_at') is not null)
      and history_private.wire_total(v_report->'reported_present') and history_private.wire_total(v_report->'reported_total')
      and (pg_catalog.jsonb_typeof(v_report->'class_note')='null'
       or (history_private.valid_note(history_private.wire_text(v_report->'class_note'))
        and not history_private.has_link(history_private.wire_text(v_report->'class_note'))))
      and history_private.wire_text(v_report->'decision_sha256') ~ '^[0-9a-f]{64}$'
      and pg_catalog.jsonb_typeof(v_report->'lessons')='array' and pg_catalog.jsonb_typeof(v_report->'attendance')='array') is not true then
   raise exception 'Invalid history row' using errcode='22023'; end if;
  if v_prev is not null and (v_prev collate pg_catalog."C" < (v_report->>'source_key') collate pg_catalog."C") is not true then
   raise exception 'Invalid history row' using errcode='22023'; end if;
  v_prev := v_report->>'source_key';
  if (pg_catalog.jsonb_array_length(v_report->'lessons')<=20 and pg_catalog.jsonb_array_length(v_report->'attendance')<=60
      and not exists(select 1 from pg_catalog.jsonb_array_elements(v_report->'lessons') t where pg_catalog.jsonb_typeof(t.value) is distinct from 'string')) is not true then
   raise exception 'Invalid history row' using errcode='22023'; end if;
  select coalesce(pg_catalog.array_agg(t.value#>>'{}' order by t.n), '{}'::pg_catalog.text[]) into v_lessons
   from pg_catalog.jsonb_array_elements(v_report->'lessons') with ordinality t(value, n);
  if (history_private.valid_lessons(v_lessons)
      and not exists(select 1 from pg_catalog.unnest(v_lessons) l(token) where history_private.has_link(l.token))) is not true then
   raise exception 'Invalid history row' using errcode='22023'; end if;
  v_prev_mark := null;
  for v_mark in select x.value, x.n from pg_catalog.jsonb_array_elements(v_report->'attendance') with ordinality x(value, n) order by x.n loop
   if (history_private.exact_keys(v_mark.value, array['person','status','comment'])
       and history_private.wire_text(v_mark.value->'person') collate pg_catalog."C" = any(v_keys)
       and history_private.wire_text(v_mark.value->'status') in ('present','absent','unknown')
       and (pg_catalog.jsonb_typeof(v_mark.value->'comment')='null'
        or (history_private.valid_note(history_private.wire_text(v_mark.value->'comment'))
         and not history_private.has_link(history_private.wire_text(v_mark.value->'comment'))))
       and (v_prev_mark is null or v_prev_mark collate pg_catalog."C" < (v_mark.value->>'person') collate pg_catalog."C")) is not true then
    raise exception 'Invalid history row' using errcode='22023'; end if;
   v_prev_mark := v_mark.value->>'person';
   v_attendees := v_attendees||v_prev_mark;
  end loop;
  v_authors := v_authors||(v_report->>'author');
 end loop;
 -- The row's people are exactly the people its reports name.
 if exists(select 1 from pg_catalog.unnest(v_keys) k(key) where k.key collate pg_catalog."C" <> all(v_authors)
    and k.key collate pg_catalog."C" <> all(v_attendees)) then
  raise exception 'Invalid history row' using errcode='22023'; end if;

 -- 2. The run's window and the cutover (6, 4.2), compared as instants after the form check.
 if (v_starts>=p_from and v_starts<p_to) is not true then
  raise exception 'Meeting outside window' using errcode='22023'; end if;
 if (v_starts<p_cutover) is not true then
  raise exception 'Meeting is live' using errcode='55000'; end if;

 -- 3. The class: a reused current class, room or course is referenced, never written; an unknown id and another
 -- school's id are both 'Invalid history row'. A known key must equal the stored row column by column.
 if ((v_class_id is null or exists(select 1 from public.classes k where k.org_id=p_org and k.id=v_class_id))
     and (v_course is null or exists(select 1 from public.operational_courses o where o.org_id=p_org and o.id=v_course))
     and (v_room is null or exists(select 1 from public.rooms m where m.org_id=p_org and m.id=v_room))) is not true then
  raise exception 'Invalid history row' using errcode='22023'; end if;
 select * into v_hc from history_private.classes h where h.org_id=p_org and h.source_key=history_private.wire_text(v_class->'source_key');
 if v_hc.id is not null then
  if (v_hc.class_id is not distinct from v_class_id and v_hc.code is not distinct from v_code and v_hc.branch is not distinct from v_branch
      and v_hc.course_id is not distinct from v_course and v_hc.starts_on is not distinct from v_starts_on
      and v_hc.ends_on is not distinct from v_ends_on) is not true then
   raise exception 'Class changed' using errcode='22023'; end if;
  c[2] := c[2]+1;
 else
  if v_class_id is not null and exists(select 1 from history_private.classes h where h.org_id=p_org and h.class_id=v_class_id) then
   raise exception 'Class changed' using errcode='22023'; end if;
  insert into history_private.classes(org_id, run_id, source_key, class_id, code, branch, course_id, starts_on, ends_on)
  values (p_org, p_run, history_private.wire_text(v_class->'source_key'), v_class_id, v_code, v_branch, v_course, v_starts_on, v_ends_on)
  returning * into v_hc;
  c[1] := c[1]+1;
 end if;

 -- 4. The meeting.
 select * into v_hm from history_private.meetings m where m.org_id=p_org and m.source_key=history_private.wire_text(v_meeting->'source_key');
 if v_hm.id is not null then
  if (v_hm.history_class_id=v_hc.id and v_hm.starts_at=v_starts and v_hm.ends_at=v_ends and v_hm.room_id is not distinct from v_room
      and v_hm.kind is not distinct from history_private.wire_text(v_meeting->'kind')) is not true then
   raise exception 'Meeting changed' using errcode='22023'; end if;
  c[4] := c[4]+1;
 else
  insert into history_private.meetings(org_id, run_id, source_key, history_class_id, starts_at, ends_at, room_id, kind)
  values (p_org, p_run, history_private.wire_text(v_meeting->'source_key'), v_hc.id, v_starts, v_ends, v_room,
   history_private.wire_text(v_meeting->'kind'))
  returning * into v_hm;
  c[3] := c[3]+1;
 end if;

 -- 5. People (2.4): every ref the row carries is checked against the tombstones first (its own ref, its aliases and,
 -- for a profile, every person_refs ref of that profile): 42501 'Person removed'.
 if exists(select 1 from pg_catalog.jsonb_array_elements(p_row->'people') x
    cross join lateral (select history_private.wire_text(x.value->'ref') as ref
     union all select a.value#>>'{}' from pg_catalog.jsonb_array_elements(x.value->'aliases') a
     union all select pr.source_ref from public.person_refs pr
      where pr.org_id=p_org and pr.person_id=history_private.wire_text(x.value->'profile_id')::pg_catalog.uuid) t
    join import_private.erased_refs e on e.org_id=p_org and e.source_ref=t.ref) then
  raise exception 'Person removed' using errcode='42501'; end if;
 for v_item in select x.value, x.n from pg_catalog.jsonb_array_elements(p_row->'people') with ordinality x(value, n) order by x.n loop
  v_person := v_item.value;
  v_ref := history_private.wire_text(v_person->'ref');
  v_profile := history_private.wire_text(v_person->'profile_id')::pg_catalog.uuid;
  v_hp := null;
  if (v_ref ~ '^hst:') is true then
   v_key := v_ref;
   select * into v_hp from history_private.people p where p.org_id=p_org and p.source_ref=v_ref;
   if v_profile is null then
    -- Former: new, or the same former row with the same name.
    if v_hp.id is null then
     if exists(select 1 from history_private.aliases a where a.org_id=p_org and a.source_ref=v_ref) then
      raise exception 'Person changed' using errcode='22023'; end if;
     insert into history_private.people(org_id, run_id, source_ref, display_name)
     values (p_org, p_run, v_ref, history_private.wire_text(v_person->'display_name'))
     returning * into v_hp;
     c[5] := c[5]+1;
    elsif (v_hp.profile_id is null and v_hp.display_name = history_private.wire_text(v_person->'display_name') collate pg_catalog."C") is not true then
     raise exception 'Person changed' using errcode='22023';
    else
     c[7] := c[7]+1;
    end if;
   else
    -- History-linked: only a row that 2.6 linked; never created here. An alias in ref is not the primary ref
    -- (header item 8e).
    if v_hp.id is null then
     if exists(select 1 from history_private.aliases a where a.org_id=p_org and a.source_ref=v_ref) then
      raise exception 'Person changed' using errcode='22023'; end if;
     raise exception 'Person unknown' using errcode='22023';
    end if;
    if v_hp.profile_id is distinct from v_profile then raise exception 'Person changed' using errcode='22023'; end if;
    perform history_private.check_profile(p_org, v_profile, v_key collate pg_catalog."C" = any(v_authors), v_key collate pg_catalog."C" = any(v_attendees));
    c[7] := c[7]+1;
   end if;
   -- Aliases: new, or already this person's; never anyone's primary ref or another person's alias; 20 at most.
   for v_alias in select a.value#>>'{}' from pg_catalog.jsonb_array_elements(v_person->'aliases') with ordinality a(value, n) order by a.n loop
    if exists(select 1 from history_private.people p where p.org_id=p_org and p.source_ref=v_alias) then
     raise exception 'Person changed' using errcode='22023'; end if;
    v_found := null;
    select a.person_id into v_found from history_private.aliases a where a.org_id=p_org and a.source_ref=v_alias;
    if v_found is null then
     insert into history_private.aliases(org_id, run_id, source_ref, person_id) values (p_org, p_run, v_alias, v_hp.id);
     c[8] := c[8]+1;
    elsif v_found<>v_hp.id then
     raise exception 'Person changed' using errcode='22023';
    else
     c[9] := c[9]+1;
    end if;
   end loop;
   if (select pg_catalog.count(*) from history_private.aliases a where a.org_id=p_org and a.person_id=v_hp.id)>20 then
    raise exception 'Person changed' using errcode='22023'; end if;
  else
   -- Linked by ref (the ref must resolve to the sent profile) or by choice.
   v_key := 'pid:'||v_profile::pg_catalog.text;
   if v_ref is not null then
    v_found := null;
    select pr.person_id into v_found from public.person_refs pr where pr.org_id=p_org and pr.source_ref=v_ref;
    if v_found is null then raise exception 'Person unknown' using errcode='22023'; end if;
    if v_found<>v_profile then raise exception 'Person changed' using errcode='22023'; end if;
   end if;
   perform history_private.check_profile(p_org, v_profile, v_key collate pg_catalog."C" = any(v_authors), v_key collate pg_catalog."C" = any(v_attendees));
   select * into v_hp from history_private.people p where p.org_id=p_org and p.profile_id=v_profile;
   if v_hp.id is not null then
    -- A profile first imported as a former person travels in the history-linked form only.
    if (v_hp.source_ref ~ '^hst:') is true then raise exception 'Person changed' using errcode='22023'; end if;
    c[7] := c[7]+1;
   else
    if v_ref is not null and exists(select 1 from history_private.people p where p.org_id=p_org and p.source_ref=v_ref) then
     raise exception 'Person changed' using errcode='22023'; end if;
    insert into history_private.people(org_id, run_id, source_ref, profile_id) values (p_org, p_run, v_ref, v_profile)
    returning * into v_hp;
    c[6] := c[6]+1;
   end if;
  end if;
  v_ids := v_ids||pg_catalog.jsonb_build_object(v_key, v_hp.id);
 end loop;

 -- 6. Reports. A known report must keep its decision hash, meeting, author, submission time, lessons and totals; its
 -- attendance and notes are covered by the hash and not written again. A new report is written with its notes and
 -- attendance, never as erased.
 for v_item in select x.value, x.n from pg_catalog.jsonb_array_elements(p_row->'reports') with ordinality x(value, n) order by x.n loop
  v_report := v_item.value;
  select coalesce(pg_catalog.array_agg(t.value#>>'{}' order by t.n), '{}'::pg_catalog.text[]) into v_lessons
   from pg_catalog.jsonb_array_elements(v_report->'lessons') with ordinality t(value, n);
  v_submitted := history_private.wire_second(v_report->'submitted_at');
  v_author := (v_ids->>(v_report->>'author'))::pg_catalog.uuid;
  select * into v_hr from history_private.reports r where r.org_id=p_org and r.source_key=v_report->>'source_key';
  if v_hr.id is not null then
   if (v_hr.decision_sha256 = (v_report->>'decision_sha256') collate pg_catalog."C" and v_hr.meeting_id=v_hm.id
       and v_hr.author_person_id is not distinct from v_author and not v_hr.author_erased
       and v_hr.submitted_at is not distinct from v_submitted and v_hr.lessons is not distinct from v_lessons
       and v_hr.reported_present is not distinct from (v_report->>'reported_present')::pg_catalog.int4
       and v_hr.reported_total is not distinct from (v_report->>'reported_total')::pg_catalog.int4) is not true then
    raise exception 'Decision changed' using errcode='22023'; end if;
   c[11] := c[11]+1;
  else
   if exists(select 1 from history_private.reports r where r.org_id=p_org and r.meeting_id=v_hm.id and r.author_person_id=v_author) then
    raise exception 'Decision changed' using errcode='22023'; end if;
   insert into history_private.reports(org_id, run_id, source_key, meeting_id, author_person_id, author_erased, submitted_at, lessons,
    reported_present, reported_total, decision_sha256)
   values (p_org, p_run, v_report->>'source_key', v_hm.id, v_author, false, v_submitted, v_lessons,
    (v_report->>'reported_present')::pg_catalog.int4, (v_report->>'reported_total')::pg_catalog.int4, v_report->>'decision_sha256')
   returning id into v_report_id;
   c[10] := c[10]+1;
   if pg_catalog.jsonb_typeof(v_report->'class_note')='string' then
    insert into history_private.notes(org_id, report_id, person_id, body) values (p_org, v_report_id, null, v_report->>'class_note');
    c[15] := c[15]+1;
   end if;
   for v_mark in select x.value, x.n from pg_catalog.jsonb_array_elements(v_report->'attendance') with ordinality x(value, n) order by x.n loop
    insert into history_private.attendance(org_id, report_id, person_id, status)
    values (p_org, v_report_id, (v_ids->>(v_mark.value->>'person'))::pg_catalog.uuid, v_mark.value->>'status');
    if v_mark.value->>'status'='present' then c[12] := c[12]+1;
    elsif v_mark.value->>'status'='absent' then c[13] := c[13]+1;
    else c[14] := c[14]+1; end if;
    if pg_catalog.jsonb_typeof(v_mark.value->'comment')='string' then
     insert into history_private.notes(org_id, report_id, person_id, body)
     values (p_org, v_report_id, (v_ids->>(v_mark.value->>'person'))::pg_catalog.uuid, v_mark.value->>'comment');
     c[16] := c[16]+1;
    end if;
   end loop;
  end if;
 end loop;
 return c;
end $$;

revoke all on function import_private.valid_step_result(jsonb), import_private.require_history_admin(),
 import_private.require_history_on(uuid), history_private.wire_text(jsonb), history_private.wire_uuid_or_null(jsonb),
 history_private.wire_total(jsonb), history_private.bangkok_instant(text), history_private.wire_minute(jsonb),
 history_private.wire_second(jsonb), history_private.wire_date(jsonb), history_private.valid_code(text),
 history_private.valid_branch(text), history_private.valid_name(text), history_private.valid_note(text),
 history_private.has_link(text), history_private.exact_keys(jsonb,text[]), history_private.valid_aliases(jsonb),
 history_private.valid_batch_rows(jsonb), history_private.check_profile(uuid,uuid,boolean,boolean),
 history_private.apply_row(uuid,uuid,timestamptz,timestamptz,timestamptz,jsonb)
 from public, anon, authenticated, service_role;

-- Begin (or resume) a history run (H0 6): the SHA-256 of the plan (6.1), the ref-key fingerprint, the file SHA-256s by
-- role, the window (Bangkok dates), the projection's as-of time and the parser and mapping versions. The same plan with
-- the same window and versions resumes its open history run (files and as_of are provenance and not compared, as
-- begin_migration_run does not compare its files or go-live); anything else is 'Run open' while any run of the school
-- is open.
create function public.begin_history_run(p_plan_sha256 text, p_key_fingerprint text, p_files jsonb, p_from date, p_to date,
 p_as_of timestamptz, p_parser text, p_mapping text) returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := import_private.require_history_admin(); v_settings public.ops_settings;
 v_open import_private.migration_runs; v_id pg_catalog.uuid;
begin
 perform import_private.require_history_on(v_org);
 if (p_plan_sha256 ~ '^[0-9a-f]{64}$' and p_key_fingerprint ~ '^[0-9a-f]{16}$'
     and pg_catalog.jsonb_typeof(p_files)='array'
     and (case when pg_catalog.jsonb_typeof(p_files)='array' then pg_catalog.jsonb_array_length(p_files) between 1 and 8
      and not exists(select 1 from pg_catalog.jsonb_array_elements(p_files) f
       where (history_private.exact_keys(f.value, array['role','sha256'])
        and history_private.wire_text(f.value->'role') ~ '^[a-z]{1,20}$'
        and history_private.wire_text(f.value->'sha256') ~ '^[0-9a-f]{64}$') is not true) else false end)
     and pg_catalog.isfinite(p_from) and pg_catalog.isfinite(p_to) and p_from<=p_to and pg_catalog.isfinite(p_as_of)
     and p_parser ~ '^[A-Za-z0-9._-]{1,40}$' and p_mapping ~ '^[A-Za-z0-9._-]{1,40}$') is not true then
  raise exception 'Invalid run' using errcode='22023'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));
 if exists(select 1 from import_private.migration_runs m where m.org_id=v_org and m.status<>'undone' and m.ref_key_fingerprint<>p_key_fingerprint) then
  raise exception 'Ref key changed' using errcode='22023'; end if;
 select * into v_open from import_private.migration_runs m where m.org_id=v_org and m.status='open';
 if v_open.id is not null then
  if (v_open.kind='history' and v_open.plan_sha256=p_plan_sha256 collate pg_catalog."C" and v_open.history_from=p_from
      and v_open.history_to=p_to and v_open.parser_version=p_parser collate pg_catalog."C"
      and v_open.mapping_version=p_mapping collate pg_catalog."C") is true then
   return v_open.id; end if;
  raise exception 'Run open' using errcode='55000'; end if;
 select * into v_settings from public.ops_settings s where s.org_id=v_org for share;
 if v_settings.history_enabled is not true then raise exception 'History off' using errcode='55000'; end if;
 if v_settings.cutover_at is null then raise exception 'Cutover not set' using errcode='55000'; end if;
 -- Every load run that undo_migration_run could still undo, locked against it (header: lock order).
 perform 1 from import_private.migration_runs m where m.org_id=v_org and m.kind='load' and m.status in ('applied','failed') order by m.id for share;
 if not exists(select 1 from import_private.migration_runs m where m.org_id=v_org and m.kind='load' and m.parent_run_id is null
    and m.status='applied') then
  raise exception 'Load run pending' using errcode='55000'; end if;
 if (pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (p_to+1)::pg_catalog.timestamp)<=v_settings.cutover_at) is not true then
  raise exception 'Invalid run' using errcode='22023'; end if;
 begin
  insert into import_private.migration_runs(org_id, created_by, plan_sha256, ref_key_fingerprint, files, go_live, run_window, kind,
   history_from, history_to, as_of, parser_version, mapping_version)
  values (v_org, auth.uid(), p_plan_sha256, p_key_fingerprint, p_files, null, 'history', 'history',
   p_from, p_to, p_as_of, p_parser, p_mapping)
  returning id into v_id;
 exception when integrity_constraint_violation then
  raise exception 'Invalid run' using errcode='22023';
 end;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'history.run_started', 'migration_runs', v_id::pg_catalog.text,
  pg_catalog.jsonb_build_object('history_from', p_from, 'history_to', p_to, 'files', pg_catalog.jsonb_array_length(p_files)));
 return v_id;
end $$;

-- Apply one batch of a history run (H0 6.1). Whole-call refusals raise; per-row refusals return outcome 'refused' with
-- one error per failing row and write nothing; an applied batch writes its rows, one receipt and one audit row; the
-- same number with the same hash returns the stored counts as 'replayed' and writes nothing.
create function public.apply_history_batch(p_run uuid, p_batch integer, p_batch_sha256 text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := import_private.require_history_admin(); r import_private.migration_runs; v_settings public.ops_settings;
 v_done history_private.batches; v_last pg_catalog.int4; v_item record; v_ref pg_catalog.text; v_profile pg_catalog.uuid;
 v_from pg_catalog.timestamptz; v_to pg_catalog.timestamptz; v_delta pg_catalog.int4[];
 v_sum pg_catalog.int4[] := pg_catalog.array_fill(0, array[16]); v_i pg_catalog.int4;
 v_counts pg_catalog.jsonb; v_errors pg_catalog.jsonb := '[]'; v_state pg_catalog.text; v_constraint pg_catalog.text; v_message pg_catalog.text;
begin
 perform import_private.require_history_on(v_org);
 if p_run is null or p_batch is null or (p_batch_sha256 ~ '^[0-9a-f]{64}$') is not true or p_rows is null then
  raise exception 'Invalid history batch' using errcode='22023'; end if;
 -- The backstop on the database's own text form; H2 enforces the 1 MiB RFC 8785 cap (6.1).
 if pg_catalog.octet_length(p_rows::pg_catalog.text)>2097152 then
  raise exception 'Batch too large' using errcode='22023'; end if;
 if history_private.valid_batch_rows(p_rows) is not true then
  raise exception 'Invalid history batch' using errcode='22023'; end if;
 -- At most 1,000 person locks per call (header item 8b, 6.1): the distinct refs and profiles the loops below lock.
 if (select pg_catalog.count(distinct p.value->>'ref') filter (where (history_private.wire_text(p.value->'ref') ~ '^(reg|app):[0-9a-f]{16}$') is true)
      + pg_catalog.count(distinct p.value->>'profile_id') filter (where history_private.wire_uuid_or_null(p.value->'profile_id')
       and pg_catalog.jsonb_typeof(p.value->'profile_id')='string')
     from pg_catalog.jsonb_array_elements(p_rows) x
     cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(x.value->'people')='array'
      then x.value->'people' else '[]'::pg_catalog.jsonb end) p)>1000 then
  raise exception 'Invalid history batch' using errcode='22023'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));
 select * into r from import_private.migration_runs m where m.id=p_run and m.org_id=v_org for update;
 if r.id is null or r.status<>'open' then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.kind<>'history' then raise exception 'Load run' using errcode='55000'; end if;
 select * into v_settings from public.ops_settings s where s.org_id=v_org for share;
 if v_settings.history_enabled is not true then raise exception 'History off' using errcode='55000'; end if;
 if v_settings.cutover_at is null then raise exception 'Cutover not set' using errcode='55000'; end if;
 -- Numbering (6.1): a used number replays or is 'Batch changed'; a new one must be the last plus 1.
 select * into v_done from history_private.batches b where b.run_id=p_run and b.batch_no=p_batch;
 if v_done.run_id is not null then
  if v_done.batch_sha256<>p_batch_sha256 collate pg_catalog."C" then raise exception 'Batch changed' using errcode='22023'; end if;
  return pg_catalog.jsonb_build_object('outcome', 'replayed', 'run_id', p_run, 'batch', p_batch, 'counts', v_done.counts,
   'errors', '[]'::pg_catalog.jsonb);
 end if;
 select pg_catalog.max(b.batch_no) into v_last from history_private.batches b where b.run_id=p_run;
 if p_batch<>coalesce(v_last, 0)+1 then raise exception 'Batch out of order' using errcode='22023'; end if;
 -- 2.4 locks: every reg:/app: ref of the batch, then every profile it names, each in sorted order.
 for v_ref in select distinct p.value->>'ref' from pg_catalog.jsonb_array_elements(p_rows) x
   cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(x.value->'people')='array'
    then x.value->'people' else '[]'::pg_catalog.jsonb end) p
   where (history_private.wire_text(p.value->'ref') ~ '^(reg|app):[0-9a-f]{16}$') is true order by 1 loop
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('person-ref:'||v_org::pg_catalog.text||':'||v_ref, 0));
 end loop;
 for v_profile in select distinct (p.value->>'profile_id')::pg_catalog.uuid from pg_catalog.jsonb_array_elements(p_rows) x
   cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(x.value->'people')='array'
    then x.value->'people' else '[]'::pg_catalog.jsonb end) p
   where history_private.wire_uuid_or_null(p.value->'profile_id') and pg_catalog.jsonb_typeof(p.value->'profile_id')='string' order by 1 loop
  perform public.lock_account_roles(v_profile);
 end loop;
 v_from := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, r.history_from::pg_catalog.timestamp);
 v_to := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (r.history_to+1)::pg_catalog.timestamp);
 begin
  -- Each row in its own subtransaction (6.1 work order); a failed row's writes are gone before the next row runs.
  for v_item in select x.value, x.n from pg_catalog.jsonb_array_elements(p_rows) with ordinality x(value, n) order by x.n loop
   begin
    v_delta := history_private.apply_row(v_org, p_run, v_from, v_to, v_settings.cutover_at, v_item.value);
    for v_i in 1..16 loop v_sum[v_i] := v_sum[v_i]+v_delta[v_i]; end loop;
   -- A transient error fails the whole call with its own SQLSTATE, past the sentinel, for a retry (header item 8a).
   exception when serialization_failure or deadlock_detected or lock_not_available or insufficient_resources then
    get stacked diagnostics v_state = returned_sqlstate;
    raise exception 'History batch retry' using errcode=v_state;
   when others then
    get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name, v_message = message_text;
    -- reason: only this contract's fixed texts with their own SQLSTATE; anything else is null, so no database text
    -- (a constraint's message, a value) reaches the caller.
    v_errors := v_errors||pg_catalog.jsonb_build_object('row', v_item.n, 'sqlstate', v_state,
     'reason', case when (v_state='22023' and v_message in ('Invalid history row','Meeting outside window','Class changed','Meeting changed',
        'Person changed','Person unknown','Person not eligible','Decision changed'))
       or (v_state='55000' and v_message='Meeting is live')
       or (v_state='42501' and v_message in ('Person removed','Account access denied')) then v_message end,
     'constraint', nullif(v_constraint, ''));
   end;
  end loop;
  -- Any failing row refuses the batch: every write of every row is rolled back with this block.
  if pg_catalog.jsonb_array_length(v_errors)>0 then raise exception 'History batch refused' using errcode='HB001'; end if;
  v_counts := pg_catalog.jsonb_build_object(
   'classes', pg_catalog.jsonb_build_object('created', v_sum[1], 'existing', v_sum[2]),
   'meetings', pg_catalog.jsonb_build_object('created', v_sum[3], 'existing', v_sum[4]),
   'people', pg_catalog.jsonb_build_object('created', v_sum[5], 'linked', v_sum[6], 'existing', v_sum[7]),
   'aliases', pg_catalog.jsonb_build_object('created', v_sum[8], 'existing', v_sum[9]),
   'reports', pg_catalog.jsonb_build_object('created', v_sum[10], 'existing', v_sum[11]),
   'attendance', pg_catalog.jsonb_build_object('present', v_sum[12], 'absent', v_sum[13], 'unknown', v_sum[14]),
   'notes', pg_catalog.jsonb_build_object('class', v_sum[15], 'comment', v_sum[16]));
  begin
   insert into history_private.batches(org_id, run_id, batch_no, batch_sha256, counts) values (v_org, p_run, p_batch, p_batch_sha256, v_counts);
  exception when integrity_constraint_violation then
   raise exception 'Invalid history batch' using errcode='22023';
  end;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, auth.uid(), 'history.batch_applied', 'migration_runs', p_run::pg_catalog.text,
   pg_catalog.jsonb_build_object('batch', p_batch, 'rows', pg_catalog.jsonb_array_length(p_rows), 'counts', v_counts));
 exception when sqlstate 'HB001' then
  v_counts := null;
 end;
 return pg_catalog.jsonb_build_object('outcome', case when pg_catalog.jsonb_array_length(v_errors)>0 then 'refused' else 'applied' end,
  'run_id', p_run, 'batch', p_batch, 'counts', v_counts, 'errors', v_errors);
end $$;

-- Verify a history run (H0 6): counts only. The run's rows by table (people created as former and linked; attendance
-- by status; notes by kind), its batches, the switch and the cutover, and the school's safety totals that every apply
-- must leave unchanged (H0 6, 8). Needs an admin at aal2, not the switch.
create function public.history_verify(p_run uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := import_private.require_history_admin(); r import_private.migration_runs; v_settings public.ops_settings;
 v pg_catalog.jsonb;
begin
 select * into r from import_private.migration_runs m where m.id=p_run and m.org_id=v_org;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.kind<>'history' then raise exception 'Load run' using errcode='55000'; end if;
 select * into v_settings from public.ops_settings s where s.org_id=v_org;
 select pg_catalog.jsonb_build_object(
  'run_id', r.id, 'status', r.status,
  'counts', pg_catalog.jsonb_build_object(
   'people', pg_catalog.jsonb_build_object(
    'created', (select pg_catalog.count(*) from history_private.people p where p.org_id=v_org and p.run_id=p_run and p.profile_id is null),
    'linked', (select pg_catalog.count(*) from history_private.people p where p.org_id=v_org and p.run_id=p_run and p.profile_id is not null)),
   'aliases', (select pg_catalog.count(*) from history_private.aliases a where a.org_id=v_org and a.run_id=p_run),
   'classes', (select pg_catalog.count(*) from history_private.classes k where k.org_id=v_org and k.run_id=p_run),
   'meetings', (select pg_catalog.count(*) from history_private.meetings m where m.org_id=v_org and m.run_id=p_run),
   'reports', (select pg_catalog.count(*) from history_private.reports t where t.org_id=v_org and t.run_id=p_run),
   'attendance', (select pg_catalog.jsonb_build_object(
     'present', pg_catalog.count(*) filter (where a.status='present'),
     'absent', pg_catalog.count(*) filter (where a.status='absent'),
     'unknown', pg_catalog.count(*) filter (where a.status='unknown'))
    from history_private.attendance a join history_private.reports t on t.id=a.report_id and t.org_id=a.org_id
    where a.org_id=v_org and t.run_id=p_run),
   'notes', (select pg_catalog.jsonb_build_object(
     'class', pg_catalog.count(*) filter (where n.person_id is null),
     'comment', pg_catalog.count(*) filter (where n.person_id is not null))
    from history_private.notes n join history_private.reports t on t.id=n.report_id and t.org_id=n.org_id
    where n.org_id=v_org and t.run_id=p_run)),
  'batches', (select pg_catalog.jsonb_build_object('count', pg_catalog.count(*), 'last', pg_catalog.max(b.batch_no))
   from history_private.batches b where b.run_id=p_run),
  'history_enabled', coalesce(v_settings.history_enabled, false),
  'cutover_at', v_settings.cutover_at,
  'safety', pg_catalog.jsonb_build_object(
   'sessions', (select pg_catalog.count(*) from public.sessions x where x.org_id=v_org),
   'teaching_logs', (select pg_catalog.count(*) from public.teaching_logs x where x.org_id=v_org),
   'teaching_logs_imported', (select pg_catalog.count(*) from public.teaching_logs x where x.org_id=v_org and x.status='imported'),
   'teaching_logs_payable', (select pg_catalog.count(*) from public.teaching_logs x where x.org_id=v_org and x.payable),
   'attendance', (select pg_catalog.count(*) from public.attendance x where x.org_id=v_org),
   'payouts', (select pg_catalog.count(*) from public.payouts x where x.org_id=v_org),
   'pay_periods_locked', (select pg_catalog.count(*) from public.pay_periods x where x.org_id=v_org and x.locked_at is not null),
   'class_members', (select pg_catalog.count(*) from public.class_members x where x.org_id=v_org),
   'user_roles', (select pg_catalog.count(*) from public.user_roles x where x.org_id=v_org),
   'student_profiles_with_username', (select pg_catalog.count(*) from public.student_profiles x where x.org_id=v_org and x.username is not null),
   'guardian_links', (select pg_catalog.count(*) from public.guardian_links x where x.org_id=v_org),
   'parent_invites', (select pg_catalog.count(*) from public.parent_invites x where x.org_id=v_org),
   'auth_users', (select pg_catalog.count(*) from auth.users u where exists(select 1 from public.profiles p where p.id=u.id and p.org_id=v_org)),
   'nologin_profiles', (select pg_catalog.count(*) from public.profiles x where x.org_id=v_org and x.status='roster_only'),
   'xp_ledger', (select pg_catalog.count(*) from public.xp_ledger x where x.org_id=v_org),
   'lesson_progress', (select pg_catalog.count(*) from public.lesson_progress x where x.org_id=v_org))
 ) into v;
 return v;
end $$;

revoke all on function public.begin_history_run(text,text,jsonb,date,date,timestamptz,text,text),
 public.apply_history_batch(uuid,integer,text,jsonb), public.history_verify(uuid)
 from public, anon, authenticated, service_role;
grant execute on function public.begin_history_run(text,text,jsonb,date,date,timestamptz,text,text),
 public.apply_history_batch(uuid,integer,text,jsonb), public.history_verify(uuid)
 to authenticated;
