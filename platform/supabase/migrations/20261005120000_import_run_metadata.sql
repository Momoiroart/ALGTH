-- Import run metadata (Claude; Relief 5 Oct 08:01 REQUEST with the Owner's word that imported classes carry the current
-- round, the room and the colour from the old system; Claude's 06:53 PROPOSAL; GPT's 08:10 ANSWER and
-- docs/proposals/IMPORT_OPERATIONS_MAPPING.md M1/M2). Foundation for labelling imported classes under a migration run:
-- the W1 operational course link and the W3 class details (default room, current round, colour). Every write goes
-- through the existing guarded functions (save_operational_course, set_class_operational_course,
-- set_class_operations_details), and each class decision leaves a receipt in the same transaction. Existing meetings are
-- never touched (no round backfill: GPT's deferred M3); nothing here creates people, rooms, accounts or meetings except
-- through import_class_sessions, which is generate_class_sessions_record behind the receipts.
--
-- 1. Receipts: import_private.migration_run_steps, one per (run, step, class). Insert-only: a trigger refuses every
--    UPDATE and TRUNCATE, and no function updates or deletes one; they go only with their run (on delete cascade, and
--    no function deletes a run).
-- 2. Top-ups: migration_runs.parent_run_id. begin_migration_topup opens a run on an applied, non-top-up parent of the
--    same school; it copies the parent's files, go-live and window (the same load, so the columns' checks stay as they
--    are). A top-up only labels its parent's classes and may create catalog courses. Enforcement: open_run (used by
--    import_rooms, import_link_teachers, import_classes, record_migration_run_items and now import_class_sessions)
--    refuses a top-up with 55000 'Top-up run', and a trigger on migration_run_items refuses any item of a top-up other
--    than 'course'. So no step of a top-up creates rooms, classes, teacher links or meetings, and a top-up records no
--    people. bulk-people is outside this: called with a top-up's id (or any run id that is not open) it still creates
--    its no-login people before record_migration_run_items refuses, untracked by any run, as with any closed run id
--    today; without a run id it is an admin action outside any run, as before.
-- 3. import_operational_courses and import_class_metadata: pages of 1-100 rows (check_page), one subtransaction per row,
--    errors as {row, sqlstate, constraint}, never a value.
-- 4. import_class_sessions: generate_class_sessions_record for one class of a non-top-up run, refused with 55000
--    'Mapping pending' until that class has its 'course' and its 'details' receipt in this run (any outcome).
--    generate_class_sessions is unchanged.
-- 5. close_migration_run 'applied' refuses 55000 'Mapping pending' while a class lacks either receipt, for a run that
--    took the labelled path (it holds at least one receipt): today's CLI, which writes none, closes as before until
--    GPT's CLI switch. 'failed' stays allowed. undo_migration_run restores applied receipts on classes that remain,
--    only from their post-write state and only while no meeting was booked on the class since.
--
-- Lock order, as import_rooms and undo_migration_run: lock_room_schedule(org) -> the run row (open_run, FOR UPDATE) ->
-- course, class link and detail rows (inside the guarded functions, which take lock_room_schedule again: advisory
-- locks are reentrant). Never the run row first: that would invert the order against undo. begin_migration_topup
-- takes the school's migration-run advisory lock and then the parent row FOR SHARE, as begin_migration_run and
-- record_migration_run_items take that lock before a run row. After the org lock, the only class row lock is the FOR
-- SHARE NOWAIT in generate_class_sessions_record (import_class_sessions), which never waits; these functions lock no
-- class row themselves (the W1 review rule: a class UPDATE's BEFORE trigger only tries the org lock).
-- Audit rows, results and receipts carry IDs, revisions, rounds, colours and counts only; no RAISE message or hint
-- carries a row value (K21).

-- 1. Receipts.
create table import_private.migration_run_steps (
 org_id uuid not null,
 run_id uuid not null,
 step text not null check (step in ('course','details')),
 class_id uuid not null,
 -- The CLI's SHA-256 of the admin's decision for this class (the pinned workbook decision): a resend with the same
 -- hash replays, another hash is refused (22023 'Decision changed').
 decision_sha256 text not null check (decision_sha256 ~ '^[0-9a-f]{64}$'),
 -- applied: this run wrote it. reused: the class already held the decided value, nothing written. unmapped: the admin
 -- left it as it is, nothing written.
 outcome text not null check (outcome in ('applied','unmapped','reused')),
 -- Before/after only: course id; details revision, room id, round and colour. Never a name.
 result jsonb not null check (jsonb_typeof(result)='object' and octet_length(result::text)<=1024
  and result-array['course_before','course_after','revision_before','revision_after','room_before','room_after',
   'round_before','round_after','colour_before','colour_after']='{}'::jsonb),
 created_at timestamptz not null default now(),
 primary key (run_id, step, class_id),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id) on delete cascade
);
-- Undo's later-label check reads the receipts of one class across runs.
create index migration_run_steps_class on import_private.migration_run_steps(org_id, class_id, step);
alter table import_private.migration_run_steps enable row level security;
revoke all on import_private.migration_run_steps from public, anon, authenticated, service_role;

create function import_private.reject_step_change() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 raise exception 'Receipts are final' using errcode='55000';
end $$;
create trigger migration_run_steps_final before update on import_private.migration_run_steps
 for each row execute function import_private.reject_step_change();
create trigger migration_run_steps_no_truncate before truncate on import_private.migration_run_steps
 for each statement execute function import_private.reject_step_change();

-- 2. Top-ups, and the catalog courses a run created (undo removes them only while unchanged and unused).
alter table import_private.migration_runs add column parent_run_id uuid,
 add constraint migration_run_parent_not_self check (parent_run_id<>id),
 add constraint migration_run_parent foreign key (org_id, parent_run_id) references import_private.migration_runs(org_id, id);
create index migration_run_children on import_private.migration_runs(org_id, parent_run_id) where parent_run_id is not null;
alter table import_private.migration_run_items drop constraint migration_run_items_entity_check,
 add constraint migration_run_items_entity_check check (entity in ('room','class','link','person','course'));

create function import_private.guard_topup_item() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 if new.entity<>'course' and exists(select 1 from import_private.migration_runs t where t.id=new.run_id and t.parent_run_id is not null) then
  raise exception 'Top-up run' using errcode='55000'; end if;
 return new;
end $$;
create trigger migration_run_items_topup before insert on import_private.migration_run_items
 for each row execute function import_private.guard_topup_item();

-- Private: the open run of the admin's school, top-up or not, locked for this page. A top-up's parent must still stand
-- as applied (its undo refuses while a top-up is not undone; checked here too).
create function import_private.open_run_or_topup(p_org uuid, p_run uuid) returns import_private.migration_runs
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

-- Every step that creates rooms, classes, links, people or meetings opens its run here: never a top-up.
create or replace function import_private.open_run(p_org uuid, p_run uuid) returns import_private.migration_runs
language plpgsql security definer set search_path=pg_catalog as $$
declare r import_private.migration_runs;
begin
 select * into r from import_private.open_run_or_topup(p_org, p_run);
 if r.parent_run_id is not null then raise exception 'Top-up run' using errcode='55000'; end if;
 return r;
end $$;
revoke all on function import_private.reject_step_change(), import_private.guard_topup_item(),
 import_private.open_run_or_topup(uuid,uuid) from public, anon, authenticated, service_role;

-- Start (or resume) a top-up of an applied run: the SHA-256 of the top-up plan and the ref-key fingerprint, which must
-- match every run of the school that was not undone. The same plan on the same parent resumes its open top-up; any
-- other plan is refused while a run of the school is open, as begin_migration_run.
create function public.begin_migration_topup(p_parent uuid, p_plan_sha256 text, p_key_fingerprint text) returns uuid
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

-- 3a. Catalog courses the admin decided to create, by the CLI's pre-allocated id (GPT M1 point 5). Row keys: row,
-- course_id (uuid), name (1-120, a course label), kind ('algonova' | 'local' | 'custom'), restrict_teachers (boolean),
-- teachers (array of teacher uuids, empty unless restricted). Always saved 'active', with revision 0: create only. The
-- same payload on a course that exists returns it unchanged (a lost reply); any other payload is 40001 'Course changed'
-- and a name in use is 23505. A course this call creates becomes a 'course' item of the run, in the same transaction.
-- "created" means a course item of this run, so a resend after a lost reply still answers created (with replayed
-- true), the same as the first reply; "existing" is a course this run did not create.
create function public.import_operational_courses(p_run uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := import_private.require_admin(); v_row pg_catalog.jsonb; v_id pg_catalog.uuid; v_teachers pg_catalog.uuid[]; v_existed boolean; v_mine boolean;
 v_created integer := 0; v_existing integer := 0; v_courses pg_catalog.jsonb := '[]'; v_errors pg_catalog.jsonb := '[]'; v_state pg_catalog.text; v_constraint pg_catalog.text;
begin
 perform public.lock_room_schedule(v_org);
 perform import_private.open_run_or_topup(v_org, p_run);
 perform import_private.check_page(p_rows, array['course_id','name','kind','restrict_teachers','teachers']);
 -- lower(): the row check accepts a uuid in either case, so the duplicate check compares it case-blind.
 if (select count(distinct lower(x.value->>'course_id')) from jsonb_array_elements(p_rows) x where x.value ? 'course_id')
    <> (select count(*) from jsonb_array_elements(p_rows) x where x.value ? 'course_id') then
  raise exception 'Invalid course rows' using errcode='22023';
 end if;
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  begin
   if jsonb_typeof(v_row->'course_id') is distinct from 'string'
      or (v_row->>'course_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(v_row->'name') is distinct from 'string' or jsonb_typeof(v_row->'kind') is distinct from 'string'
      or jsonb_typeof(v_row->'restrict_teachers') is distinct from 'boolean'
      or jsonb_typeof(v_row->'teachers') is distinct from 'array' then
    raise exception 'Invalid course row' using errcode='22023';
   end if;
   if jsonb_array_length(v_row->'teachers')>200
      or exists(select 1 from jsonb_array_elements(v_row->'teachers') t where jsonb_typeof(t.value) is distinct from 'string'
       or (t.value#>>'{}') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
    raise exception 'Invalid course row' using errcode='22023';
   end if;
   v_id := (v_row->>'course_id')::pg_catalog.uuid;
   select coalesce(array_agg((t.value#>>'{}')::pg_catalog.uuid), '{}') into v_teachers from jsonb_array_elements(v_row->'teachers') t;
   v_existed := exists(select 1 from public.operational_courses c where c.org_id=v_org and c.id=v_id);
   perform public.save_operational_course(v_id, 0, v_row->>'name', v_row->>'kind', 'active', (v_row->>'restrict_teachers')::boolean, v_teachers);
   if not v_existed then
    insert into import_private.migration_run_items(org_id, run_id, entity, entity_id) values (v_org, p_run, 'course', v_id);
   end if;
   v_mine := exists(select 1 from import_private.migration_run_items i where i.run_id=p_run and i.entity='course' and i.entity_id=v_id);
   if v_mine then
    v_created := v_created+1;
   else
    v_existing := v_existing+1;
   end if;
   v_courses := v_courses||jsonb_build_object('row', (v_row->>'row')::integer, 'id', v_id, 'created', v_mine, 'replayed', v_mine and v_existed);
  exception when others then
   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;
   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));
  end;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.courses_imported', 'migration_runs', p_run::pg_catalog.text,
  jsonb_build_object('created', v_created, 'existing', v_existing, 'errors', jsonb_array_length(v_errors)));
 return jsonb_build_object('created', v_created, 'existing', v_existing, 'courses', v_courses, 'errors', v_errors);
end $$;

-- 3b. A class's course link and details, with a receipt per step. Row keys: row, class_id (uuid), decision_sha256
-- (64 hex), and at least one of
--   course:  {"action":"link","course_id":uuid,"expected_course":uuid|null} | {"action":"unmapped"}
--   details: {"action":"set","room_id":uuid|null,"round":1-9999|null,"colour":"#rrggbb"|null,"expected_revision":n}
--            | {"action":"unmapped"}
-- expected_course is the link the admin saw (null: none); expected_revision the details revision (0: no row yet).
-- details replace all three values, so the CLI sends the values it keeps as well as the ones it changes.
-- The class must be a 'class' item of this run or, for an ordinary run, of an applied or failed run of the school (a
-- class a re-import reuses: a failed run that was not undone keeps its classes); for a top-up, of its parent (42501
-- 'Class unavailable' otherwise). Per step: a receipt already in this run with the same hash
-- returns the stored result with replayed true and writes nothing; another hash is 22023 'Decision changed'. Otherwise
-- the guarded W1/W3 function writes (40001 when the class changed since the admin's snapshot, reported per row and
-- never overwritten), and the receipt records the before and after values.
create function public.import_class_metadata(p_run uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := import_private.require_admin(); r import_private.migration_runs; v_row pg_catalog.jsonb; v_course pg_catalog.jsonb; v_details pg_catalog.jsonb;
 v_class pg_catalog.uuid; v_hash pg_catalog.text; v_done import_private.migration_run_steps; v_outcome pg_catalog.text; v_result pg_catalog.jsonb; v_out pg_catalog.jsonb;
 v_before pg_catalog.uuid; v_after pg_catalog.uuid; v_old public.class_operations_details; v_new public.class_operations_details;
 v_applied integer := 0; v_reused integer := 0; v_unmapped integer := 0; v_replayed integer := 0; v_tally pg_catalog.text[];
 v_classes pg_catalog.jsonb := '[]'; v_errors pg_catalog.jsonb := '[]'; v_state pg_catalog.text; v_constraint pg_catalog.text;
begin
 perform public.lock_room_schedule(v_org);
 select * into r from import_private.open_run_or_topup(v_org, p_run);
 perform import_private.check_page(p_rows, array['class_id','decision_sha256','course','details']);
 if (select count(distinct lower(x.value->>'class_id')) from jsonb_array_elements(p_rows) x where x.value ? 'class_id')
    <> (select count(*) from jsonb_array_elements(p_rows) x where x.value ? 'class_id') then
  raise exception 'Invalid metadata rows' using errcode='22023';
 end if;
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  begin
   if jsonb_typeof(v_row->'class_id') is distinct from 'string'
      or (v_row->>'class_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(v_row->'decision_sha256') is distinct from 'string' or (v_row->>'decision_sha256') !~ '^[0-9a-f]{64}$'
      or not (v_row ? 'course' or v_row ? 'details')
      or (v_row ? 'course' and jsonb_typeof(v_row->'course') is distinct from 'object')
      or (v_row ? 'details' and jsonb_typeof(v_row->'details') is distinct from 'object') then
    raise exception 'Invalid metadata row' using errcode='22023';
   end if;
   v_course := v_row->'course'; v_details := v_row->'details';
   -- "is not true": a missing key makes a comparison NULL, and NULL never passes a check.
   if v_course is not null and v_course<>'{"action":"unmapped"}'::pg_catalog.jsonb
      and (coalesce(v_course->>'action','')='link' and v_course-array['action','course_id','expected_course']='{}'::pg_catalog.jsonb
       and v_course ?& array['course_id','expected_course']
       and jsonb_typeof(v_course->'course_id')='string'
       and (v_course->>'course_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       and (jsonb_typeof(v_course->'expected_course')='null' or (jsonb_typeof(v_course->'expected_course')='string'
        and (v_course->>'expected_course') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))) is not true then
    raise exception 'Invalid metadata row' using errcode='22023';
   end if;
   if v_details is not null and v_details<>'{"action":"unmapped"}'::pg_catalog.jsonb
      and (coalesce(v_details->>'action','')='set' and v_details-array['action','room_id','round','colour','expected_revision']='{}'::pg_catalog.jsonb
       and v_details ?& array['room_id','round','colour','expected_revision']
       and (jsonb_typeof(v_details->'room_id')='null' or (jsonb_typeof(v_details->'room_id')='string'
        and (v_details->>'room_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
       and (jsonb_typeof(v_details->'round')='null' or (jsonb_typeof(v_details->'round')='number' and (v_details->>'round') ~ '^[1-9][0-9]{0,3}$'))
       and (jsonb_typeof(v_details->'colour')='null' or (jsonb_typeof(v_details->'colour')='string' and (v_details->>'colour') ~ '^#[0-9a-fA-F]{6}$'))
       and jsonb_typeof(v_details->'expected_revision')='number' and (v_details->>'expected_revision') ~ '^(0|[1-9][0-9]{0,15})$') is not true then
    raise exception 'Invalid metadata row' using errcode='22023';
   end if;
   v_class := (v_row->>'class_id')::pg_catalog.uuid; v_hash := v_row->>'decision_sha256';
   -- The run's scope. Plain reads: no class row is locked after the org lock.
   if not exists(select 1 from import_private.migration_run_items i join import_private.migration_runs o on o.id=i.run_id and o.org_id=i.org_id
       where i.org_id=v_org and i.entity='class' and i.entity_id=v_class
        and ((r.parent_run_id is not null and i.run_id=r.parent_run_id)
         or (r.parent_run_id is null and (i.run_id=p_run or o.status in ('applied','failed')))))
      or not exists(select 1 from public.classes c where c.org_id=v_org and c.id=v_class) then
    raise exception 'Class unavailable' using errcode='42501';
   end if;
   v_out := jsonb_build_object('row', (v_row->>'row')::integer, 'class_id', v_class);
   v_tally := '{}';

   if v_course is not null then
    select * into v_done from import_private.migration_run_steps s where s.run_id=p_run and s.step='course' and s.class_id=v_class;
    if v_done.run_id is not null then
     if v_done.decision_sha256<>v_hash then raise exception 'Decision changed' using errcode='22023'; end if;
     v_tally := v_tally||'replayed'::pg_catalog.text;
     v_out := v_out||jsonb_build_object('course', v_done.result||jsonb_build_object('outcome', v_done.outcome, 'replayed', true));
    else
     select cc.course_id into v_before from public.class_operational_courses cc where cc.org_id=v_org and cc.class_id=v_class;
     v_after := v_before;
     if v_course->>'action'='unmapped' then
      v_outcome := 'unmapped';
     elsif v_before is not distinct from (v_course->>'course_id')::pg_catalog.uuid then
      v_outcome := 'reused';
     else
      -- W1 decides: 40001 'Class course changed' (not the expected link), 22023 'Course unavailable' (archived or
      -- another school), 55000 when the class teacher or a booked teacher is not eligible.
      perform public.set_class_operational_course(v_class, (v_course->>'course_id')::pg_catalog.uuid, (v_course->>'expected_course')::pg_catalog.uuid);
      v_after := (v_course->>'course_id')::pg_catalog.uuid;
      v_outcome := 'applied';
     end if;
     v_result := jsonb_build_object('course_before', v_before, 'course_after', v_after);
     insert into import_private.migration_run_steps(org_id, run_id, step, class_id, decision_sha256, outcome, result)
     values (v_org, p_run, 'course', v_class, v_hash, v_outcome, v_result);
     v_tally := v_tally||v_outcome;
     v_out := v_out||jsonb_build_object('course', v_result||jsonb_build_object('outcome', v_outcome, 'replayed', false));
    end if;
   end if;

   if v_details is not null then
    select * into v_done from import_private.migration_run_steps s where s.run_id=p_run and s.step='details' and s.class_id=v_class;
    if v_done.run_id is not null then
     if v_done.decision_sha256<>v_hash then raise exception 'Decision changed' using errcode='22023'; end if;
     v_tally := v_tally||'replayed'::pg_catalog.text;
     v_out := v_out||jsonb_build_object('details', v_done.result||jsonb_build_object('outcome', v_done.outcome, 'replayed', true));
    else
     select * into v_old from public.class_operations_details d where d.org_id=v_org and d.class_id=v_class;
     v_new := v_old;
     if v_details->>'action'='unmapped' then
      v_outcome := 'unmapped';
     elsif v_old.default_room_id is not distinct from (v_details->>'room_id')::pg_catalog.uuid
       and v_old.current_round is not distinct from (v_details->>'round')::integer
       and v_old.colour is not distinct from lower(v_details->>'colour') then
      v_outcome := 'reused';
     else
      -- W3 decides: 40001 'Class details changed' (not the expected revision), 22023 'Room unavailable', 42501 for a
      -- declined class. Only meetings inserted later take the round (number_new_class_meeting); none is renumbered.
      select * into v_new from public.set_class_operations_details(v_class, (v_details->>'expected_revision')::bigint,
       (v_details->>'room_id')::pg_catalog.uuid, (v_details->>'round')::integer, v_details->>'colour');
      v_outcome := 'applied';
     end if;
     v_result := jsonb_build_object('revision_before', coalesce(v_old.revision, 0), 'room_before', v_old.default_room_id,
      'round_before', v_old.current_round, 'colour_before', v_old.colour,
      'revision_after', coalesce(v_new.revision, 0), 'room_after', v_new.default_room_id,
      'round_after', v_new.current_round, 'colour_after', v_new.colour);
     insert into import_private.migration_run_steps(org_id, run_id, step, class_id, decision_sha256, outcome, result)
     values (v_org, p_run, 'details', v_class, v_hash, v_outcome, v_result);
     v_tally := v_tally||v_outcome;
     v_out := v_out||jsonb_build_object('details', v_result||jsonb_build_object('outcome', v_outcome, 'replayed', false));
    end if;
   end if;
   -- Counted only once the whole row stands: a later step's refusal rolls back the earlier step's write and receipt,
   -- but not PL/pgSQL variables.
   v_applied := v_applied+coalesce(cardinality(array_positions(v_tally, 'applied')), 0);
   v_reused := v_reused+coalesce(cardinality(array_positions(v_tally, 'reused')), 0);
   v_unmapped := v_unmapped+coalesce(cardinality(array_positions(v_tally, 'unmapped')), 0);
   v_replayed := v_replayed+coalesce(cardinality(array_positions(v_tally, 'replayed')), 0);
   v_classes := v_classes||v_out;
  exception when others then
   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;
   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));
  end;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.class_metadata_imported', 'migration_runs', p_run::pg_catalog.text,
  jsonb_build_object('applied', v_applied, 'reused', v_reused, 'unmapped', v_unmapped, 'replayed', v_replayed, 'errors', jsonb_array_length(v_errors)));
 return jsonb_build_object('applied', v_applied, 'reused', v_reused, 'unmapped', v_unmapped, 'replayed', v_replayed,
  'classes', v_classes, 'errors', v_errors);
end $$;

-- 4. The run's sessions step: generate_class_sessions' arguments behind the run and the class's two receipts.
create function public.import_class_sessions(p_run uuid, p_class uuid, p_from date, p_to date, p_kind text default 'weekly',
 p_pay_kind text default null, p_course_levels text[] default '{}', p_skip_dates date[] default '{}', p_dry_run boolean default false)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := import_private.require_admin();
begin
 perform public.lock_room_schedule(v_org);
 -- open_run: an open ordinary run of this school (a top-up is 55000 'Top-up run').
 perform import_private.open_run(v_org, p_run);
 if not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='course' and s.class_id=p_class)
    or not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='details' and s.class_id=p_class) then
  raise exception 'Mapping pending' using errcode='55000';
 end if;
 return public.generate_class_sessions_record(auth.uid(), p_class, p_from, p_to, p_kind, p_pay_kind, p_course_levels, p_skip_dates, p_dry_run);
end $$;

-- 5. Close (20260930030000 section 7), plus the labelling gate for 'applied'.
create or replace function public.close_migration_run(p_run uuid, p_status text, p_counts jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid := import_private.require_admin();
begin
 -- A NULL status is refused here with the fixed text, before the NOT NULL column could echo the row (Claude 23:49 P3).
 if p_status is null or p_status not in ('applied','failed') or p_counts is null or jsonb_typeof(p_counts) is distinct from 'object'
    or octet_length(p_counts::text)>8192
    or exists(select 1 from jsonb_each(p_counts) e where e.key !~ '^[a-z][a-z0-9_.]{0,63}$' or jsonb_typeof(e.value) is distinct from 'number') then
  raise exception 'Invalid run' using errcode='22023'; end if;
 perform import_private.open_run_or_topup(v_org, p_run);
 -- Applied only when labelled: every class the run created and every class it wrote a receipt for, while the class
 -- still exists, has its 'course' and its 'details' receipt, whatever their outcome. Read under the run lock, so no
 -- page of this run is half-way. 'failed' stays allowed. Only a run on the labelled path (one receipt or more) is
 -- held: today's CLI writes no receipt and closes as before, and a run opened before this migration is not stranded
 -- (review P2; tightening to every run is for GPT's CLI switch).
 if p_status='applied' and exists(select 1 from import_private.migration_run_steps l where l.run_id=p_run) and exists(select 1 from (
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

-- 6. Undo (20261004153000's body, its steps in the same order), plus:
-- - A run's top-ups are undone first (55000 'Run has top-ups'), and so is any later run that wrote over one of this
--   run's applied receipts (another run's 'applied' receipt, newer, on the same class and step: 55000 'Run has later
--   labels'). Sibling top-ups and runs that relabel the same reused class are undone newest first, so a restore never
--   brings back a value of a run that is already undone.
-- - After the run's classes are deleted, each 'applied' receipt on a class that remains (a top-up's parent classes, or
--   another run's classes this run labelled) is put back to its before value only while the class is still at the
--   receipt's after state: the same course link; the details at revision_after or, when undo of a newer run already
--   bumped the revision, still holding the receipt's after room, round and colour (an A-B-A edit back to exactly those
--   values is restored too, as with a course link, which has no revision). Otherwise it is kept (kept_changed), never
--   forced back. It is kept as well (kept_dependent) when any meeting of the class was inserted at or after the
--   receipt: such a meeting may carry the new round (number_new_class_meeting), room or course pay source, and is
--   never renumbered, so putting the class back would split its rounds (GPT's mapping proposal: no automatic restore
--   when a later action depends on the value). A guard that refuses the restore (an archived course, a teacher not
--   eligible, an inactive room, a declined class) keeps it too (kept_blocked).
-- - The restores come before the room delete, so a room this run created and set as a remaining class's default room
--   is released first and then removed with the run's other unused rooms. Run-created catalog courses go last, only at
--   their creation revision (1) and with no class link or meeting pointing at them (else courses_kept). Run classes are
--   deleted as before; their links and details cascade.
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
   -- A meeting booked on the class since the receipt depends on the after value: keep it.
   if exists(select 1 from public.sessions m where m.org_id=v_org and m.class_id=v_step.class_id and m.created_at>=v_step.created_at) then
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

revoke all on function public.begin_migration_topup(uuid,text,text), public.import_operational_courses(uuid,jsonb),
 public.import_class_metadata(uuid,jsonb), public.import_class_sessions(uuid,uuid,date,date,text,text,text[],date[],boolean)
 from public, anon, authenticated, service_role;
grant execute on function public.begin_migration_topup(uuid,text,text), public.import_operational_courses(uuid,jsonb),
 public.import_class_metadata(uuid,jsonb), public.import_class_sessions(uuid,uuid,date,date,text,text,text[],date[],boolean)
 to authenticated;
