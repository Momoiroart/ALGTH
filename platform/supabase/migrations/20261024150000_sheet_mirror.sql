-- Rule 40 (adopted by the Owner 20 Oct 2026): the private mirror store of the live read-only sync from the old system's
-- Google Sheets. The sync writes only here (40b): sources, runs, snapshots with their rows, the published pointer and
-- rows removed from the sheet. It writes 0 rows to classes, sessions, memberships, attendance, pay, accounts or families.
-- OFF until 40j: the school switch and every source switch start off, and only Owner SQL turns them on.
-- The tables live in a private schema that no API role can reach. The worker writes through one service-role function;
-- named active admins of the same school (40e) read, accept a hold, roll back and stop through the functions below.
-- Runs and audit rows hold IDs, counts, mapped codes and row/column positions only, never a cell value (40i, 40k).
-- Synthetic only: no real row, sheet ID, URL or key goes into this file or its tests.

create schema sheet_private;
revoke all on schema sheet_private from public, anon, authenticated, service_role;

-- 40i: the school's kill switch, default off. Owner SQL only, and on only after 40j.
--   enable:  insert into sheet_private.settings(org_id,enabled) values('<school>',true)
--             on conflict(org_id) do update set enabled=true, updated_at=now();
--   disable: update sheet_private.settings set enabled=false, updated_at=now() where org_id='<school>';
create table sheet_private.settings (
 org_id uuid primary key references public.orgs(id),
 enabled boolean not null default false,
 updated_at timestamptz not null default now()
);

-- 40e: the named admins who may see the mirror, Owner SQL only. The grant counts only while the person is an active
-- admin of the school.
--   grant:  insert into sheet_private.viewers(org_id,admin_id) values('<school>','<admin>')
--            on conflict(org_id,admin_id) do update set granted_at=now(), revoked_at=null;
--   revoke: update sheet_private.viewers set revoked_at=now() where org_id='<school>' and admin_id='<admin>';
create table sheet_private.viewers (
 org_id uuid not null references public.orgs(id),
 admin_id uuid not null,
 granted_at timestamptz not null default now(),
 revoked_at timestamptz,
 primary key (org_id, admin_id)
);

-- 40d: one approved range per source with its written allow-list (`fields`, in sheet order) and the field that keys a
-- row. Owner SQL only; adding a field is a rule change. Each source has its own switch, default off; a rollback turns
-- it off and only Owner SQL turns it on again:
--   update sheet_private.sources set enabled=true where id='<source>';
create table sheet_private.sources (
 id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
 org_id uuid not null references public.orgs(id),
 fields text[] not null check (cardinality(fields) between 1 and 40 and array_position(fields, null) is null
  and array_to_string(fields, ',') ~ '^[A-Za-z][A-Za-z0-9_]{0,39}(,[A-Za-z][A-Za-z0-9_]{0,39})*$'),
 key_field text not null,
 mapping_version integer not null check (mapping_version >= 1),
 max_rows integer not null default 1000 check (max_rows between 1 and 50000),
 enabled boolean not null default false,
 published_id uuid,
 published_at timestamptz,
 high_water bigint,
 high_water_digest text,
 last_attempt_at timestamptz,
 last_success_at timestamptz,
 last_change_at timestamptz,
 last_code text,
 last_row integer,
 last_column integer,
 check (key_field = any(fields)),
 unique (org_id, id)
);

-- A snapshot is one complete copy of a source. 'published': the live copy or an earlier one kept for rollback (40i,
-- 30 days from when it stopped being live). 'held': a valid read that would empty the mirror or remove at least half of
-- it, waiting for an admin (40h). 'failed': the rows that passed every check before the first problem, kept with the
-- run record (40i quarantine). Held and failed copies are kept until the rule-30 retention entry says otherwise.
create table sheet_private.snapshots (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null,
 source_id text not null,
 state text not null check (state in ('published','held','failed')),
 revision bigint,
 row_count integer not null default 0 check (row_count >= 0),
 digest text,
 code text,
 based_on uuid,
 accepted_at timestamptz,
 accepted_by uuid,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now() + interval '30 days',
 foreign key (org_id, source_id) references sheet_private.sources(org_id, id),
 unique (source_id, id)
);
create index snapshots_source on sheet_private.snapshots(source_id, state);
alter table sheet_private.sources add foreign key (id, published_id) references sheet_private.snapshots(source_id, id);

create table sheet_private.snapshot_rows (
 snapshot_id uuid not null references sheet_private.snapshots(id) on delete cascade,
 row_key text not null,
 position integer not null check (position >= 1),
 cells jsonb not null check (jsonb_typeof(cells) = 'object' and octet_length(cells::text) <= 32768),
 primary key (snapshot_id, row_key)
);

-- 40i: rows that disappear from the sheet, kept 30 days in case of a mistaken delete, then purged.
create table sheet_private.removed_rows (
 source_id text not null references sheet_private.sources(id),
 row_key text not null,
 cells jsonb not null,
 removed_at timestamptz not null default now(),
 expires_at timestamptz not null default now() + interval '30 days',
 primary key (source_id, row_key)
);

-- 40i: the run record. No cell value: counts, the mapped code and the one-based row and column it names.
create table sheet_private.runs (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null,
 source_id text not null,
 kind text not null check (kind in ('poll','manual','accept-held','rollback')),
 actor_id uuid,
 started_at timestamptz not null,
 ended_at timestamptz not null default now(),
 mapping_version integer not null,
 input_count integer not null default 0,
 valid_count integer not null default 0,
 published_count integer not null default 0,
 removed_count integer not null default 0,
 from_snapshot uuid,
 to_snapshot uuid,
 snapshot_id uuid,
 code text check (code ~ '^[A-Z][A-Z0-9_]{1,59}$'),
 at_row integer check (at_row >= 1),
 at_column integer check (at_column >= 1),
 foreign key (org_id, source_id) references sheet_private.sources(org_id, id)
);
create index runs_source on sheet_private.runs(source_id, ended_at desc);

create function sheet_private.enabled(p_org uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((select s.enabled from sheet_private.settings s where s.org_id=p_org),false)
$$;

-- Content identity of a snapshot: its rows by key, so a reordered sheet is the same content.
create function sheet_private.digest(p_snapshot uuid) returns text
language sql stable security definer set search_path=pg_catalog as $$
 select md5(coalesce(jsonb_agg(t.cells order by t.row_key collate pg_catalog."C")::text,'[]'))
 from sheet_private.snapshot_rows t where t.snapshot_id=p_snapshot
$$;

-- 40e: the caller's school when the caller is an active admin there with a live mirror grant.
create function sheet_private.viewer_org() returns uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org();
begin
 if v_org is null or not public.has_role('admin',v_org) or not exists(select 1 from sheet_private.viewers t
   where t.org_id=v_org and t.admin_id=auth.uid() and t.revoked_at is null) then
  raise exception 'Mirror access denied' using errcode='42501'; end if;
 return v_org;
end $$;

-- A source of the caller's school, locked: ingest, accept, rollback and stop on one source run one at a time.
create function sheet_private.admin_source(p_source text) returns sheet_private.sources
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=sheet_private.viewer_org(); v_src sheet_private.sources;
begin
 select * into v_src from sheet_private.sources t where t.id=p_source and t.org_id=v_org for update;
 if v_src.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 return v_src;
end $$;

-- Point the source at another snapshot: rows missing from it become removed rows, rows back in it are restored, and the
-- copy that was live until now stays available for rollback for 30 days. Returns the number of rows removed.
create function sheet_private.repoint(p_source text, p_snapshot uuid) returns integer
language plpgsql security definer set search_path=pg_catalog as $$
declare v_old uuid; v_gone integer;
begin
 select t.published_id into v_old from sheet_private.sources t where t.id=p_source;
 insert into sheet_private.removed_rows(source_id,row_key,cells)
  select p_source,o.row_key,o.cells from sheet_private.snapshot_rows o where o.snapshot_id=v_old
   and not exists(select 1 from sheet_private.snapshot_rows n where n.snapshot_id=p_snapshot and n.row_key=o.row_key)
  on conflict (source_id,row_key) do nothing;
 select count(*) into v_gone from sheet_private.snapshot_rows o where o.snapshot_id=v_old
  and not exists(select 1 from sheet_private.snapshot_rows n where n.snapshot_id=p_snapshot and n.row_key=o.row_key);
 delete from sheet_private.removed_rows t where t.source_id=p_source
  and exists(select 1 from sheet_private.snapshot_rows n where n.snapshot_id=p_snapshot and n.row_key=t.row_key);
 update sheet_private.snapshots set expires_at=now()+interval '30 days' where id=v_old and v_old<>p_snapshot;
 update sheet_private.sources set published_id=p_snapshot, published_at=now(), last_change_at=now() where id=p_source;
 return v_gone;
end $$;

revoke all on all functions in schema sheet_private from public, anon, authenticated, service_role;

-- Worker (service role only): record one read of one source. p_rows is the allow-listed projection the worker read,
-- one object per row; p_code is the worker's own mapped failure code (timeout, quota, changed header...), with the rows
-- it validated before the problem. Every row is checked again here (40h). Nothing is published when the run has a code;
-- a valid read that empties the mirror or removes at least half of it is held for an admin. The same failure or hold
-- again reuses its kept snapshot. 55000 when a switch is off, so a stop made during a read prevents late publication.
create function public.ingest_sheet_snapshot(p_source text, p_kind text, p_started_at timestamptz, p_mapping_version integer,
 p_revision bigint, p_input_count integer, p_rows jsonb, p_code text default null, p_row integer default null, p_column integer default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_src sheet_private.sources; v_e record; v_snap uuid; v_old uuid; v_same uuid; v_run uuid:=gen_random_uuid();
 v_code text:=p_code; v_row integer:=p_row; v_col integer:=p_column; v_bad text; v_bad_col integer; v_key text;
 v_keep boolean; v_kept integer:=0; v_prev integer:=0; v_gone integer:=0; v_dig text; v_state text;
begin
 -- Separate test first: SQL does not promise to stop an OR early, and jsonb_array_length raises on a non-array.
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid run' using errcode='22023'; end if;
 if p_kind is null or p_kind not in ('poll','manual') or p_started_at is null or p_mapping_version is null
   or p_input_count is null or p_input_count<0 or jsonb_array_length(p_rows)>p_input_count or p_code !~ '^[A-Z][A-Z0-9_]{1,59}$'
   or (p_code is null and (p_row is not null or p_column is not null)) or p_row<1 or p_column<1 then
  raise exception 'Invalid run' using errcode='22023'; end if;
 select * into v_src from sheet_private.sources t where t.id=p_source for update;
 if v_src.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 perform 1 from sheet_private.settings t where t.org_id=v_src.org_id and t.enabled for share;
 if not found or not v_src.enabled then raise exception 'Sheet sync is off' using errcode='55000'; end if;
 v_old:=v_src.published_id;
 -- Rows read under another mapping, or more rows than the source allows, are not kept at all.
 v_keep:=p_mapping_version=v_src.mapping_version and jsonb_array_length(p_rows)<=v_src.max_rows;
 if v_code is null then
  v_code:=case when p_mapping_version<>v_src.mapping_version then 'MAPPING_VERSION'
   when p_revision is null or p_revision<1 then 'SOURCE_VERSION' when not v_keep then 'SOURCE_ROWS' end;
 end if;
 insert into sheet_private.snapshots(org_id,source_id,state,revision,based_on)
  values(v_src.org_id,v_src.id,'failed',p_revision,v_old) returning id into v_snap;
 -- Rows before the first bad one are kept; the bad row and its values are never stored.
 if v_keep then
  for v_e in select e.v, e.n::integer as n from jsonb_array_elements(p_rows) with ordinality as e(v,n) loop
   v_bad:=null; v_bad_col:=null;
   if jsonb_typeof(v_e.v)<>'object' then v_bad:='ROW_FIELDS';
   elsif exists(select 1 from jsonb_object_keys(v_e.v) as f(name) where f.name<>all(v_src.fields)) then v_bad:='ROW_FIELDS';
   else
    select 'ROW_FIELDS', f.n into v_bad, v_bad_col from unnest(v_src.fields) with ordinality as f(name,n)
     where not v_e.v ? f.name order by f.n limit 1;
    if v_bad is null then
     select 'ROW_VALUE', f.n into v_bad, v_bad_col from unnest(v_src.fields) with ordinality as f(name,n)
      where jsonb_typeof(v_e.v->f.name)<>'string' or length(v_e.v->>f.name)>500 order by f.n limit 1;
    end if;
   end if;
   if v_bad is null then
    v_key:=v_e.v->>v_src.key_field;
    if v_key !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$' then v_bad:='ROW_KEY';
    elsif exists(select 1 from sheet_private.snapshot_rows t where t.snapshot_id=v_snap and t.row_key=v_key) then v_bad:='ROW_DUPLICATE';
    end if;
    if v_bad is not null then v_bad_col:=array_position(v_src.fields,v_src.key_field); end if;
   end if;
   if v_bad is not null then
    if v_code is null then v_code:=v_bad; v_row:=v_e.n; v_col:=v_bad_col; end if;
    exit;
   end if;
   insert into sheet_private.snapshot_rows(snapshot_id,row_key,position,cells) values(v_snap,v_key,v_e.n,v_e.v);
   v_kept:=v_kept+1;
  end loop;
 end if;
 v_dig:=sheet_private.digest(v_snap);
 if v_code is null and p_revision<v_src.high_water then v_code:='SOURCE_ROLLBACK';
 elsif v_code is null and p_revision=v_src.high_water and v_dig<>v_src.high_water_digest then v_code:='SOURCE_VERSION_COLLISION';
 end if;
 if v_code is null and v_old is not null then
  select count(*) into v_prev from sheet_private.snapshot_rows t where t.snapshot_id=v_old;
  select count(*) into v_gone from sheet_private.snapshot_rows o where o.snapshot_id=v_old
   and not exists(select 1 from sheet_private.snapshot_rows n where n.snapshot_id=v_snap and n.row_key=o.row_key);
  -- shortcut: compares with the live copy only, not the synthetic model's rolling 24-hour baseline; add it before 40j(2).
  if v_prev>0 and v_kept=0 then v_code:='EMPTY_REQUIRES_CONFIRMATION';
  elsif v_prev>0 and v_gone*2>=v_prev then v_code:='LARGE_DELETION_REQUIRES_CONFIRMATION';
  end if;
 end if;
 -- Only a hold this function found can be accepted later; a hold code sent by the worker is a failure.
 v_state:=case when v_code is null then 'published'
  when p_code is null and v_code in ('EMPTY_REQUIRES_CONFIRMATION','LARGE_DELETION_REQUIRES_CONFIRMATION') then 'held' else 'failed' end;
 if v_state='published' then
  if v_old is not null and v_dig=(select t.digest from sheet_private.snapshots t where t.id=v_old) then
   -- No change: a successful check that refreshes freshness only.
   delete from sheet_private.snapshots where id=v_snap; v_snap:=v_old; v_gone:=0;
  else
   update sheet_private.snapshots set state='published', digest=v_dig, row_count=v_kept where id=v_snap;
   v_gone:=sheet_private.repoint(v_src.id,v_snap);
  end if;
  update sheet_private.sources set high_water=p_revision, high_water_digest=v_dig, last_attempt_at=now(), last_success_at=now(),
   last_code=null, last_row=null, last_column=null where id=v_src.id;
 else
  select t.id into v_same from sheet_private.snapshots t where t.source_id=v_src.id and t.id<>v_snap and t.state=v_state
   and t.based_on is not distinct from v_old and t.code=v_code and t.digest=v_dig limit 1;
  if v_same is not null then delete from sheet_private.snapshots where id=v_snap; v_snap:=v_same;
  else update sheet_private.snapshots set state=v_state, code=v_code, digest=v_dig, row_count=v_kept where id=v_snap;
  end if;
  update sheet_private.sources set last_attempt_at=now(), last_code=v_code, last_row=v_row, last_column=v_col where id=v_src.id;
 end if;
 insert into sheet_private.runs(id,org_id,source_id,kind,started_at,mapping_version,input_count,valid_count,published_count,
   removed_count,from_snapshot,to_snapshot,snapshot_id,code,at_row,at_column)
  select v_run,v_src.org_id,v_src.id,p_kind,p_started_at,p_mapping_version,p_input_count,v_kept,
   coalesce((select t.row_count from sheet_private.snapshots t where t.id=s.published_id),0),v_gone,v_old,s.published_id,
   case when v_state<>'published' then v_snap end,v_code,v_row,v_col
  from sheet_private.sources s where s.id=v_src.id;
 return jsonb_build_object('run_id',v_run,'state',v_state,'snapshot_id',v_snap,'code',v_code,'row',v_row,'column',v_col,
  'changed',v_state='published' and v_snap is distinct from v_old);
end $$;

-- Service role (a scheduled job): purge removed rows and earlier copies past their 30 days. The live copy, held and
-- failed copies and run records are never purged here.
create function public.purge_sheet_mirror() returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_removed integer; v_snapshots integer;
begin
 delete from sheet_private.removed_rows where expires_at<=now();
 get diagnostics v_removed=row_count;
 delete from sheet_private.snapshots t where t.state='published' and t.expires_at<=now()
  and not exists(select 1 from sheet_private.sources s where s.published_id=t.id);
 get diagnostics v_snapshots=row_count;
 return jsonb_build_object('removed_rows',v_removed,'snapshots',v_snapshots);
end $$;

-- Admin: each source of the school with its switch and freshness. 'paused' when a switch is off, 'never' before the
-- first successful read, 'stale' after a failed read or two missed one-minute intervals.
create function public.sheet_mirror_sources() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=sheet_private.viewer_org();
begin
 return (select coalesce(jsonb_agg(jsonb_build_object(
   'source_id',s.id,'enabled',s.enabled and sheet_private.enabled(s.org_id),'mapping_version',s.mapping_version,
   'fields',to_jsonb(s.fields),'last_attempt_at',s.last_attempt_at,'last_success_at',s.last_success_at,
   'last_change_at',s.last_change_at,'last_code',s.last_code,'last_row',s.last_row,'last_column',s.last_column,
   'published_id',s.published_id,'published_at',s.published_at,
   'published_rows',(select t.row_count from sheet_private.snapshots t where t.id=s.published_id),
   'held',(select count(*) from sheet_private.snapshots t where t.source_id=s.id and t.state='held'
    and t.based_on is not distinct from s.published_id),
   'removed',(select count(*) from sheet_private.removed_rows t where t.source_id=s.id and t.expires_at>now()),
   'freshness',case when not (s.enabled and sheet_private.enabled(s.org_id)) then 'paused' when s.last_success_at is null then 'never'
    when s.last_code is not null or s.last_success_at<=now()-interval '2 minutes' then 'stale' else 'fresh' end)
  order by s.id),'[]'::jsonb) from sheet_private.sources s where s.org_id=v_org);
end $$;

-- Admin: the rows of one snapshot (default: the live copy, with the removed rows still kept). Only named admins see a
-- held or failed copy, in the app (40i).
create function public.sheet_mirror_rows(p_source text, p_snapshot uuid default null) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=sheet_private.viewer_org(); v_x sheet_private.snapshots;
begin
 select t.* into v_x from sheet_private.snapshots t join sheet_private.sources s on s.id=t.source_id
  where s.org_id=v_org and s.id=p_source and t.id=coalesce(p_snapshot,s.published_id);
 if v_x.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 return jsonb_build_object('snapshot_id',v_x.id,'state',v_x.state,'code',v_x.code,'revision',v_x.revision,'created_at',v_x.created_at,
  'rows',(select coalesce(jsonb_agg(jsonb_build_object('key',t.row_key,'cells',t.cells) order by t.position),'[]'::jsonb)
   from sheet_private.snapshot_rows t where t.snapshot_id=v_x.id),
  'removed',case when p_snapshot is null then (select coalesce(jsonb_agg(jsonb_build_object('key',t.row_key,'cells',t.cells,
   'removed_at',t.removed_at,'expires_at',t.expires_at) order by t.removed_at desc, t.row_key),'[]'::jsonb)
   from sheet_private.removed_rows t where t.source_id=v_x.source_id and t.expires_at>now()) end);
end $$;

-- Admin: the latest run records of one source (no cell values).
create function public.sheet_mirror_runs(p_source text, p_limit integer default 50) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=sheet_private.viewer_org();
begin
 if p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid limit' using errcode='22023'; end if;
 if not exists(select 1 from sheet_private.sources s where s.id=p_source and s.org_id=v_org) then
  raise exception 'Not found' using errcode='P0002'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(t)-'org_id' order by t.ended_at desc, t.id),'[]'::jsonb)
  from (select * from sheet_private.runs r where r.source_id=p_source order by r.ended_at desc, r.id limit p_limit) t);
end $$;

-- Admin (40h): publish one held copy. It must still be based on the live copy, and the switches must be on.
create function public.accept_sheet_hold(p_snapshot uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=sheet_private.viewer_org(); v_x sheet_private.snapshots; v_src sheet_private.sources; v_gone integer;
 v_run uuid:=gen_random_uuid();
begin
 select t.source_id into v_x.source_id from sheet_private.snapshots t where t.id=p_snapshot and t.org_id=v_org;
 select * into v_src from sheet_private.sources t where t.id=v_x.source_id for update;
 select * into v_x from sheet_private.snapshots t where t.id=p_snapshot and t.org_id=v_org and t.state='held';
 if v_x.id is null then raise exception 'Hold unavailable' using errcode='P0002'; end if;
 if not v_src.enabled or not sheet_private.enabled(v_org) then raise exception 'Sheet sync is off' using errcode='55000'; end if;
 if v_x.based_on is distinct from v_src.published_id or v_x.revision<v_src.high_water then
  raise exception 'Hold is out of date' using errcode='40001'; end if;
 v_gone:=sheet_private.repoint(v_src.id,v_x.id);
 update sheet_private.snapshots set state='published', accepted_at=now(), accepted_by=auth.uid() where id=v_x.id;
 update sheet_private.sources set high_water=v_x.revision, high_water_digest=v_x.digest,
  last_code=null, last_row=null, last_column=null where id=v_src.id;
 insert into sheet_private.runs(id,org_id,source_id,kind,actor_id,started_at,mapping_version,input_count,valid_count,
   published_count,removed_count,from_snapshot,to_snapshot,snapshot_id)
  values(v_run,v_org,v_src.id,'accept-held',auth.uid(),now(),v_src.mapping_version,v_x.row_count,v_x.row_count,
   v_x.row_count,v_gone,v_src.published_id,v_x.id,v_x.id);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'sheet.hold_accepted','sheet_snapshots',v_x.id::text,
   jsonb_build_object('source_id',v_src.id,'run_id',v_run,'removed',v_gone));
 return jsonb_build_object('run_id',v_run,'snapshot_id',v_x.id,'removed',v_gone);
end $$;

-- Admin (40i): point the source back at a copy from the last 30 days without reading the sheet, and pause the source so
-- the next scheduled read cannot undo the recovery. The high-water revision stays, so the sheet cannot go back below it.
create function public.rollback_sheet_source(p_source text, p_snapshot uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_src sheet_private.sources:=sheet_private.admin_source(p_source); v_x sheet_private.snapshots; v_gone integer;
 v_run uuid:=gen_random_uuid();
begin
 select * into v_x from sheet_private.snapshots t where t.id=p_snapshot and t.source_id=v_src.id and t.state='published'
  and (t.expires_at>now() or t.id=v_src.published_id);
 if v_x.id is null then raise exception 'Snapshot unavailable' using errcode='P0002'; end if;
 v_gone:=sheet_private.repoint(v_src.id,v_x.id);
 update sheet_private.sources set enabled=false where id=v_src.id;
 insert into sheet_private.runs(id,org_id,source_id,kind,actor_id,started_at,mapping_version,input_count,valid_count,
   published_count,removed_count,from_snapshot,to_snapshot)
  values(v_run,v_src.org_id,v_src.id,'rollback',auth.uid(),now(),v_src.mapping_version,0,0,v_x.row_count,v_gone,
   v_src.published_id,v_x.id);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_src.org_id,auth.uid(),'sheet.rolled_back','sheet_sources',v_src.id,
   jsonb_build_object('run_id',v_run,'from_snapshot',v_src.published_id,'to_snapshot',v_x.id,'removed',v_gone));
 return jsonb_build_object('run_id',v_run,'snapshot_id',v_x.id,'removed',v_gone,'enabled',false);
end $$;

-- Admin (40i kill switch): stop one source, or the whole school's sync when p_source is null. Only Owner SQL turns
-- either back on.
create function public.stop_sheet_sync(p_source text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=sheet_private.viewer_org(); v_src sheet_private.sources;
begin
 if p_source is null then
  update sheet_private.settings set enabled=false, updated_at=now() where org_id=v_org;
 else
  v_src:=sheet_private.admin_source(p_source);
  update sheet_private.sources set enabled=false where id=v_src.id;
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'sheet.stopped','sheet_sources',coalesce(p_source,'all'),'{}'::jsonb);
 return jsonb_build_object('stopped',coalesce(p_source,'all'));
end $$;

revoke all on function public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer),
 public.purge_sheet_mirror() from public, anon, authenticated;
grant execute on function public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer),
 public.purge_sheet_mirror() to service_role;
revoke all on function public.sheet_mirror_sources(), public.sheet_mirror_rows(text,uuid), public.sheet_mirror_runs(text,integer),
 public.accept_sheet_hold(uuid), public.rollback_sheet_source(text,uuid), public.stop_sheet_sync(text) from public, anon;
grant execute on function public.sheet_mirror_sources(), public.sheet_mirror_rows(text,uuid), public.sheet_mirror_runs(text,integer),
 public.accept_sheet_hold(uuid), public.rollback_sheet_source(text,uuid), public.stop_sheet_sync(text) to authenticated;
