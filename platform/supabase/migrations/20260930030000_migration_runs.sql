-- Migration runs (Relief R5, MIGRATION_PLAN r2 section 7.1; contract K14, K15, K21).
-- Run bookkeeping plus the admin wrappers the migration CLI calls with an admin JWT. The wrappers are SECURITY
-- DEFINER (owner postgres), so they may call Claude's service-role K14 functions; they always pass
-- p_actor := auth.uid() (K15), never a parameter. Pages hold at most 100 rows. A row that fails is rolled back on
-- its own and reported as {row, sqlstate, constraint}; the other rows of the page still apply. Every step is
-- idempotent, so a page can be re-sent after a lost response. Audit rows carry IDs and counts only, and no RAISE
-- message or hint carries a row value (K21).

-- 1. Runs and the IDs each run created (rooms, classes, teacher links, no-login people), for verify and undo.
create table import_private.migration_runs (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.orgs(id),
 created_by uuid not null,
 plan_sha256 text not null check (plan_sha256 ~ '^[0-9a-f]{64}$'),
 -- Fingerprint of the key that made the plan's keyed refs (K11). Every run of a school uses one key, so a ref
 -- always names the same person (Claude 22:28 P3 #8).
 ref_key_fingerprint text not null check (ref_key_fingerprint ~ '^[0-9a-f]{16}$'),
 files jsonb not null check (jsonb_typeof(files)='array' and jsonb_array_length(files) between 1 and 8),
 go_live date not null,
 run_window text not null check (run_window ~ '^[A-Za-z0-9 _.:-]{1,40}$'),
 status text not null default 'open' check (status in ('open','applied','undone','failed')),
 counts jsonb not null default '{}'::jsonb check (jsonb_typeof(counts)='object' and octet_length(counts::text)<=8192),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (org_id, id),
 foreign key (org_id, created_by) references public.profiles(org_id, id)
);
create unique index migration_run_open_plan on import_private.migration_runs(org_id, plan_sha256) where status='open';

create table import_private.migration_run_items (
 org_id uuid not null,
 run_id uuid not null,
 entity text not null check (entity in ('room','class','link','person')),
 entity_id uuid not null,
 -- A 'link' item keeps the exact ref the run linked to that teacher, so undo removes that link only, never one another
 -- run made (Claude 23:49 P3). Every other item has ''.
 ref text not null default '' check ((entity='link' and ref ~ '^app:[0-9a-f]{16}$') or (entity<>'link' and ref='')),
 created_at timestamptz not null default now(),
 primary key (run_id, entity, entity_id, ref),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id) on delete cascade
);
create index migration_run_items_entity on import_private.migration_run_items(org_id, entity, entity_id);
alter table import_private.migration_runs enable row level security;
alter table import_private.migration_run_items enable row level security;
revoke all on import_private.migration_runs, import_private.migration_run_items from public, anon, authenticated, service_role;

-- Private: the run of the admin's school, locked for this page, still open.
create function import_private.open_run(p_org uuid, p_run uuid) returns import_private.migration_runs
language plpgsql security definer set search_path=pg_catalog as $$
declare r import_private.migration_runs;
begin
 select * into r from import_private.migration_runs where id=p_run and org_id=p_org for update;
 if r.id is null or r.status<>'open' then raise exception 'Run unavailable' using errcode='42501'; end if;
 return r;
end $$;

-- Private: a page of 1-100 objects, each with an integer "row" (the CLI's row number) and only the allowed keys.
create function import_private.check_page(p_rows jsonb, p_keys text[]) returns void
language plpgsql immutable set search_path=pg_catalog as $$
begin
 if p_rows is null or jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 100
    or exists(select 1 from jsonb_array_elements(p_rows) x where jsonb_typeof(x.value) is distinct from 'object'
     or jsonb_typeof(x.value->'row') is distinct from 'number' or (x.value->>'row') !~ '^[1-9][0-9]{0,5}$'
     or exists(select 1 from jsonb_object_keys(x.value) k where k<>'row' and k<>all(p_keys)))
    or (select count(distinct x.value->>'row') from jsonb_array_elements(p_rows) x)<>jsonb_array_length(p_rows) then
  raise exception 'Invalid page' using errcode='22023';
 end if;
end $$;
revoke all on function import_private.open_run(uuid,uuid), import_private.check_page(jsonb,text[]) from public, anon, authenticated, service_role;

-- 2. Start (or resume) a run: the SHA-256 of the load plan, the file SHA-256s by role, the go-live date, the window
-- and the ref-key fingerprint, which must match every earlier run of the school that was not undone. The same plan
-- resumes its open run; another plan is refused while any run of the school is still open.
create function public.begin_migration_run(p_plan_sha256 text, p_files jsonb, p_go_live date, p_window text, p_key_fingerprint text) returns uuid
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
 select id into v_id from import_private.migration_runs where org_id=v_org and plan_sha256=p_plan_sha256 and status='open';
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

-- 3. Rooms by the canonical names the admin picked in the workbook. An existing room of that name is reused as it is.
-- Row keys: row, name (1-60), branch (0-60), shared (boolean), capacity (1-200, default 8).
-- Lock order as undo_migration_run: the school's room schedule first, then the run row (Claude 23:49 P3).
create function public.import_rooms(p_run uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); v_row jsonb; v_id uuid; v_name text; v_branch text; v_found public.rooms;
 v_created integer := 0; v_existing integer := 0; v_rooms jsonb := '[]'; v_errors jsonb := '[]'; v_state text; v_constraint text;
begin
 perform public.lock_room_schedule(v_org);
 perform import_private.open_run(v_org, p_run);
 perform import_private.check_page(p_rows, array['name','branch','shared','capacity']);
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  begin
   v_name := btrim(v_row->>'name'); v_branch := btrim(coalesce(v_row->>'branch',''));
   if jsonb_typeof(v_row->'name') is distinct from 'string' or length(v_name) not between 1 and 60 or v_name ~ '[[:cntrl:]]'
      or (v_row ? 'branch' and jsonb_typeof(v_row->'branch') is distinct from 'string') or length(v_branch)>60 or v_branch ~ '[[:cntrl:]]'
      or (v_row ? 'shared' and jsonb_typeof(v_row->'shared') is distinct from 'boolean')
      or (v_row ? 'capacity' and (jsonb_typeof(v_row->'capacity') is distinct from 'number' or (v_row->>'capacity') !~ '^[1-9][0-9]{0,2}$'
       or (v_row->>'capacity')::integer>200)) then
    raise exception 'Invalid room row' using errcode='22023';
   end if;
   v_id := null;
   select * into v_found from public.rooms r where r.org_id=v_org and r.name=v_name;
   if v_found.id is not null and v_found.branch is distinct from v_branch then
    raise exception 'Room name used at another branch' using errcode='23505';
   elsif v_found.id is not null and not v_found.active then
    raise exception 'Room inactive' using errcode='55000';
   end if;
   v_id := v_found.id;
   if v_id is null then
    insert into public.rooms(org_id, name, branch, capacity, allow_shared)
    values (v_org, v_name, v_branch, coalesce((v_row->>'capacity')::integer, 8), coalesce((v_row->>'shared')::boolean, false))
    returning id into v_id;
    insert into import_private.migration_run_items(org_id, run_id, entity, entity_id) values (v_org, p_run, 'room', v_id);
    v_created := v_created+1;
   else
    v_existing := v_existing+1;
   end if;
   v_rooms := v_rooms||jsonb_build_object('row', (v_row->>'row')::integer, 'id', v_id);
  exception when others then
   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;
   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));
  end;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.rooms_imported', 'migration_runs', p_run::text,
  jsonb_build_object('created', v_created, 'existing', v_existing, 'errors', jsonb_array_length(v_errors)));
 return jsonb_build_object('created', v_created, 'existing', v_existing, 'rooms', v_rooms, 'errors', v_errors);
end $$;

-- 4. Teacher links: the teacher's login was made in the app (provision-teacher, MIGRATION_PLAN 8.3). The wrapper finds
-- that active teacher of the admin's school by email and links the application's keyed ref through K14. A teacher
-- not found yet is listed as missing, not as an error. Row keys: row, email, ref ('app:' + 16 hex).
create function public.import_link_teachers(p_run uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); v_row jsonb; v_email text; v_ref text; v_person uuid;
 v_linked integer := 0; v_existing integer := 0; v_missing jsonb := '[]'; v_errors jsonb := '[]'; v_state text; v_constraint text;
begin
 perform import_private.open_run(v_org, p_run);
 perform import_private.check_page(p_rows, array['email','ref']);
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  begin
   v_email := lower(btrim(v_row->>'email')); v_ref := v_row->>'ref';
   if jsonb_typeof(v_row->'email') is distinct from 'string' or length(v_email) not between 3 and 254
      or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      or jsonb_typeof(v_row->'ref') is distinct from 'string' or v_ref !~ '^app:[0-9a-f]{16}$' then
    raise exception 'Invalid teacher row' using errcode='22023';
   end if;
   select p.id into v_person from auth.users u
    join public.profiles p on p.id=u.id and p.org_id=v_org and p.status='active'
    join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
    where lower(u.email)=v_email;
   if v_person is null then
    v_missing := v_missing||jsonb_build_object('row', (v_row->>'row')::integer);
   elsif public.link_person_ref(auth.uid(), v_person, v_ref) then
    insert into import_private.migration_run_items(org_id, run_id, entity, entity_id, ref) values (v_org, p_run, 'link', v_person, v_ref)
    on conflict do nothing;
    v_linked := v_linked+1;
   else
    v_existing := v_existing+1;
   end if;
  exception when others then
   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;
   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));
  end;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.teachers_linked', 'migration_runs', p_run::text,
  jsonb_build_object('linked', v_linked, 'existing', v_existing, 'missing', jsonb_array_length(v_missing), 'errors', jsonb_array_length(v_errors)));
 return jsonb_build_object('linked', v_linked, 'existing', v_existing, 'missing', v_missing, 'errors', v_errors);
end $$;

-- 5. Classes through K14 upsert_class_records, one row at a time so a bad row cannot stop the page. Row keys: row,
-- source_ref ('classdb:<code>'), name, teacher_ref, learning_platform, code, branch, weekly_pattern, starts_on, ends_on.
create function public.import_classes(p_run uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); v_row jsonb; v_result record;
 v_created integer := 0; v_existing integer := 0; v_classes jsonb := '[]'; v_errors jsonb := '[]'; v_state text; v_constraint text;
begin
 perform import_private.open_run(v_org, p_run);
 perform import_private.check_page(p_rows, array['source_ref','name','teacher_ref','learning_platform','code','branch','weekly_pattern','starts_on','ends_on']);
 if (select count(distinct x.value->>'source_ref') from jsonb_array_elements(p_rows) x where x.value ? 'source_ref')
    <> (select count(*) from jsonb_array_elements(p_rows) x where x.value ? 'source_ref') then
  raise exception 'Invalid class rows' using errcode='22023';
 end if;
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  begin
   if jsonb_typeof(v_row->'source_ref') is distinct from 'string' or (v_row->>'source_ref') !~ '^classdb:[a-z0-9][a-z0-9._-]{0,59}$'
      or jsonb_typeof(v_row->'teacher_ref') is distinct from 'string' then
    raise exception 'Invalid class row' using errcode='22023';
   end if;
   select * into v_result from public.upsert_class_records(auth.uid(), jsonb_build_array(v_row - 'row'));
   if v_result.created then
    insert into import_private.migration_run_items(org_id, run_id, entity, entity_id) values (v_org, p_run, 'class', v_result.class_id);
    v_created := v_created+1;
   else
    v_existing := v_existing+1;
   end if;
   v_classes := v_classes||jsonb_build_object('row', (v_row->>'row')::integer, 'id', v_result.class_id, 'created', v_result.created);
  exception when others then
   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;
   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));
  end;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.classes_imported', 'migration_runs', p_run::text,
  jsonb_build_object('created', v_created, 'existing', v_existing, 'errors', jsonb_array_length(v_errors)));
 return jsonb_build_object('created', v_created, 'existing', v_existing, 'classes', v_classes, 'errors', v_errors);
end $$;

-- 6. For E5 bulk-people (service_role, like K14): records the no-login people a run created, so undo can hand them
-- to E7. p_actor is the verified caller and must be an active admin of the run's school. E5 also sends the known
-- no-login people of its call, so a retry after a lost response still records what the first attempt created; only
-- the run's own people are recorded: a person who is an item of another run that is not undone, or whose profile is
-- older than this run, is skipped (Claude 23:49 P2 #2). Returns the number of people recorded by this call.
create function public.record_migration_run_items(p_actor uuid, p_run uuid, p_entity text, p_ids uuid[]) returns integer
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid := public.ops_admin_org(p_actor); r import_private.migration_runs; v_n integer;
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 if p_entity is distinct from 'person' or p_ids is null or cardinality(p_ids) not between 1 and 100 or array_position(p_ids, null) is not null then
  raise exception 'Invalid run items' using errcode='22023'; end if;
 -- The school's run lock (as begin_migration_run), then the run row: two runs never both claim one person.
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':migration-run', 0));
 select * into r from import_private.open_run(v_org, p_run);
 if exists(select 1 from unnest(p_ids) i where not exists(select 1 from public.profiles p where p.id=i and p.org_id=v_org and p.status='roster_only')) then
  raise exception 'Invalid run items' using errcode='22023'; end if;
 insert into import_private.migration_run_items(org_id, run_id, entity, entity_id)
 select v_org, p_run, 'person', p.id from public.profiles p
  where p.id=any(p_ids) and p.org_id=v_org
   -- Created for this run, or once an undone run's (ownership passes on after the older run is undone; Claude 01:06 P3).
   and (p.created_at>=r.created_at or exists(select 1 from import_private.migration_run_items u
     join import_private.migration_runs undone on undone.id=u.run_id and undone.org_id=u.org_id
     where u.org_id=v_org and u.entity='person' and u.entity_id=p.id and undone.status='undone'))
   and not exists(select 1 from import_private.migration_run_items o
    join import_private.migration_runs other on other.id=o.run_id and other.org_id=o.org_id
    where o.org_id=v_org and o.entity='person' and o.entity_id=p.id and o.run_id<>p_run and other.status<>'undone')
 on conflict do nothing;
 get diagnostics v_n = row_count;
 return v_n;
end $$;

-- 7. Close a run once the CLI has applied every step: status 'applied' (or 'failed') and the counts it printed.
create function public.close_migration_run(p_run uuid, p_status text, p_counts jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid := import_private.require_admin();
begin
 -- A NULL status is refused here with the fixed text, before the NOT NULL column could echo the row (Claude 23:49 P3).
 if p_status is null or p_status not in ('applied','failed') or p_counts is null or jsonb_typeof(p_counts) is distinct from 'object'
    or octet_length(p_counts::text)>8192
    or exists(select 1 from jsonb_each(p_counts) e where e.key !~ '^[a-z][a-z0-9_.]{0,63}$' or jsonb_typeof(e.value) is distinct from 'number') then
  raise exception 'Invalid run' using errcode='22023'; end if;
 perform import_private.open_run(v_org, p_run);
 update import_private.migration_runs set status=p_status, counts=p_counts, updated_at=now() where id=p_run and org_id=v_org;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.run_closed', 'migration_runs', p_run::text, jsonb_build_object('status', p_status));
end $$;

-- 8. Verification (MIGRATION_PLAN section 10, database side): counts only. Names ending in _must_be_0 must be 0 after
-- a load; the others are sizes to compare with the projection. The privacy name checks need the originals and run
-- in the CLI on this PC.
create function public.migration_verify(p_run uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); r import_private.migration_runs; v_settings public.ops_settings;
 v_cutover timestamptz; v jsonb;
begin
 select * into r from import_private.migration_runs where id=p_run and org_id=v_org;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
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

-- 9. Undo (MIGRATION_PLAN section 9): refused once any report points at a meeting of the run's classes. Deletes the
-- run's classes (their sessions and memberships go with them), the rooms it created that no meeting uses any more,
-- and the exact teacher links it made (a link another run made stays); returns for E7 (remove-nologin-people) the
-- no-login people it recorded that are still roster_only, that no other standing run recorded too, that are in no class
-- any more and that have no attendance marks (Claude 23:49 P2 #2). Resumable (Claude 23:49 P2 #6): a call on a run that
-- is already undone deletes nothing, writes no audit row and returns zero counts with the same people rule, so a lost
-- response strands nobody and a person E7 has removed is not returned again. Lock order: the room schedule, then the
-- run row (as import_rooms).
create function public.undo_migration_run(p_run uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); r import_private.migration_runs;
 v_classes integer := 0; v_rooms integer := 0; v_links integer := 0; v_people uuid[];
begin
 perform public.lock_room_schedule(v_org);
 select * into r from import_private.migration_runs where id=p_run and org_id=v_org for update;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.status<>'undone' then
  if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id
     join import_private.migration_run_items i on i.run_id=p_run and i.entity='class' and i.entity_id=s.class_id) then
   raise exception 'Run has reports' using errcode='42501'; end if;
  delete from public.classes c using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='class' and i.entity_id=c.id and c.org_id=v_org;
  get diagnostics v_classes = row_count;
  delete from public.rooms rm using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='room' and i.entity_id=rm.id and rm.org_id=v_org
    and not exists(select 1 from public.sessions s where s.room_id=rm.id);
  get diagnostics v_rooms = row_count;
  delete from public.person_refs pr using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='link' and pr.org_id=v_org and pr.source_ref=i.ref and pr.person_id=i.entity_id;
  get diagnostics v_links = row_count;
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
   jsonb_build_object('classes', v_classes, 'rooms', v_rooms, 'links', v_links, 'people', cardinality(v_people)));
 end if;
 return jsonb_build_object('classes', v_classes, 'rooms', v_rooms, 'links', v_links, 'people', to_jsonb(v_people));
end $$;

revoke all on function public.begin_migration_run(text,jsonb,date,text,text), public.import_rooms(uuid,jsonb),
 public.import_link_teachers(uuid,jsonb), public.import_classes(uuid,jsonb), public.close_migration_run(uuid,text,jsonb),
 public.migration_verify(uuid), public.undo_migration_run(uuid), public.record_migration_run_items(uuid,uuid,text,uuid[])
 from public, anon, authenticated, service_role;
grant execute on function public.begin_migration_run(text,jsonb,date,text,text), public.import_rooms(uuid,jsonb),
 public.import_link_teachers(uuid,jsonb), public.import_classes(uuid,jsonb), public.close_migration_run(uuid,text,jsonb),
 public.migration_verify(uuid), public.undo_migration_run(uuid)
 to authenticated;
grant execute on function public.record_migration_run_items(uuid,uuid,text,uuid[]) to service_role;
