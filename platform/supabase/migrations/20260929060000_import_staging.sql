-- Teaching-feedback history: exact-source upload and private review staging only.
-- No function in this migration writes sessions, teaching_logs, attendance or pay.
create schema import_private;
revoke all on schema import_private from public, anon, authenticated, service_role;

create table import_private.import_batches (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.orgs(id),
 created_by uuid not null,
 upload_key uuid not null,
 source_kind text not null check(source_kind='teaching_feedback_csv'),
 source_name text not null check(length(source_name) between 1 and 160),
 expected_bytes integer not null check(expected_bytes between 1 and 33554432),
 expected_source_sha256 text not null check(expected_source_sha256 ~ '^[0-9a-f]{64}$'),
 received_bytes integer not null default 0 check(received_bytes between 0 and 33554432),
 source_bytes integer check(source_bytes between 1 and 33554432),
 chunk_count integer not null default 0 check(chunk_count between 0 and 128),
 source_sha256 text check(source_sha256 ~ '^[0-9a-f]{64}$'),
 status text not null default 'uploading' check(status in ('uploading','sealed','staging','staged','duplicate','discarded','purged')),
 duplicate_of uuid,
 headers text[], column_map jsonb, parser_version text,
 expected_records integer check(expected_records between 0 and 100000),
 history_from date, history_to date,
 raw_count integer not null default 0 check(raw_count between 0 and 100000),
 stage_count integer not null default 0 check(stage_count between 0 and 100000),
 problem_count integer not null default 0 check(problem_count between 0 and 100000),
 skipped_count integer not null default 0 check(skipped_count between 0 and 100000),
 revision integer not null default 0 check(revision>=0),
 created_at timestamptz not null default now(), sealed_at timestamptz, staged_at timestamptz,
 discarded_at timestamptz, purged_at timestamptz,
 unique(org_id,id),
 foreign key(org_id,created_by) references public.profiles(org_id,id),
 foreign key(org_id,duplicate_of) references import_private.import_batches(org_id,id),
 check(received_bytes<=expected_bytes),
 check((sealed_at is null and source_sha256 is null and source_bytes is null
       and status in ('uploading','discarded','purged'))
    or (sealed_at is not null and source_sha256 is not null and source_bytes=expected_bytes
       and status<>'uploading')),
 check((status='duplicate' and duplicate_of is not null)
    or (status<>'duplicate' and (duplicate_of is null or status in ('discarded','purged')))),
 check((status in ('discarded','purged'))=(discarded_at is not null)),
 check((status='purged')=(purged_at is not null)),
 check(source_sha256 is null or source_sha256=expected_source_sha256),
 check(status not in ('staging','staged') or
   (expected_records is not null and headers is not null and column_map is not null
    and parser_version is not null and history_from is not null and history_to is not null)),
 check(status<>'staged' or (staged_at is not null and stage_count=raw_count)),
 check(history_from is null or history_to>=history_from)
);
create unique index import_batch_canonical_source on import_private.import_batches(org_id,source_kind,source_sha256)
 where sealed_at is not null and duplicate_of is null and status not in ('discarded','purged');
create unique index import_batch_active_upload_key on import_private.import_batches(org_id,upload_key)
 where status not in ('discarded','purged');
create index import_batch_list on import_private.import_batches(org_id,created_at desc,id desc);

create table import_private.import_source_chunks (
 org_id uuid not null, batch_id uuid not null, chunk_no integer not null check(chunk_no between 0 and 127),
 bytes bytea not null check(octet_length(bytes) between 1 and 262144),
 chunk_sha256 text not null check(chunk_sha256 ~ '^[0-9a-f]{64}$'),
 primary key(batch_id,chunk_no),
 foreign key(org_id,batch_id) references import_private.import_batches(org_id,id)
);
create table import_private.import_raw (
 org_id uuid not null, batch_id uuid not null, record_no integer not null check(record_no between 2 and 100001),
 raw_cells text[] not null check(array_ndims(raw_cells)=1 and array_position(raw_cells,null) is null),
 raw_sha256 text not null check(raw_sha256 ~ '^[0-9a-f]{64}$'),
 primary key(batch_id,record_no),
 unique(org_id,batch_id,record_no),
 foreign key(org_id,batch_id) references import_private.import_batches(org_id,id)
);
create table import_private.import_staging (
 org_id uuid not null, batch_id uuid not null, record_no integer not null,
 proposal jsonb check(proposal is null or jsonb_typeof(proposal)='object'),
 problem_codes text[] not null default '{}' check(cardinality(problem_codes)<=32 and array_position(problem_codes,null) is null),
 disposition text not null default 'pending' check(disposition in ('pending','skip')),
 skip_reason text check(length(skip_reason)<=500),
 revision integer not null default 0 check(revision>=0),
 updated_by uuid, updated_at timestamptz,
 primary key(batch_id,record_no),
 foreign key(org_id,batch_id,record_no) references import_private.import_raw(org_id,batch_id,record_no),
 foreign key(org_id,updated_by) references public.profiles(org_id,id),
 check((disposition='pending' and skip_reason is null)
    or (disposition='skip' and skip_reason is not null
     and length(regexp_replace(skip_reason,'^[[:space:]]+|[[:space:]]+$','','g'))>=1))
);
create index import_staging_filter on import_private.import_staging(org_id,batch_id,disposition,record_no);

create function import_private.valid_proposal(p jsonb) returns boolean
language plpgsql immutable set search_path=pg_catalog as $$
begin
 if p is null then return true; end if;
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>524288
  or p->>'status' is distinct from 'imported' or p->'payable' is distinct from 'false'::jsonb
  or jsonb_typeof(p->'source') is distinct from 'object'
  or jsonb_typeof(p->'students') is distinct from 'array'
  or jsonb_typeof(p->'problems') is distinct from 'array'
  or jsonb_typeof(p->'needsReview') is distinct from 'boolean'
  or not p ?& array['submittedAt','startsAt','durationMinutes','attendance','lessons',
   'status','payable','needsReview','problems','source','students'] then
  return false;
 end if;
 if exists(select 1 from jsonb_object_keys(p) k where k<>all(array[
  'submittedAt','startsAt','durationMinutes','attendance','lessons','status','payable',
  'needsReview','problems','source','students'])) then return false; end if;
 if not (p->'source') ?& array['timestamp','sessionTime','duration','attendance','lessons',
   'teacher','className','classType','course','language','note','attachment']
  or exists(select 1 from jsonb_object_keys(p->'source') k where k<>all(array[
  'timestamp','sessionTime','duration','attendance','lessons','teacher','className',
  'classType','course','language','note','attachment'])) then return false; end if;
 if exists(select 1 from jsonb_each(p->'source') kv where jsonb_typeof(kv.value)<>'string') then return false; end if;
 if jsonb_array_length(p->'students')>8 or exists(select 1 from jsonb_array_elements(p->'problems') x
  where jsonb_typeof(x.value)<>'string' or x.value#>>'{}' !~ '^[a-z0-9_]{1,80}$') then return false; end if;
 if exists(select 1 from jsonb_array_elements(p->'students') s
  where jsonb_typeof(s.value)<>'object'
   or jsonb_typeof(s.value->'slot') is distinct from 'number'
   or (s.value->>'slot')::integer not between 1 and 8
   or jsonb_typeof(s.value->'name') is distinct from 'string'
   or jsonb_typeof(s.value->'status') is distinct from 'string'
   or jsonb_typeof(s.value->'comment') is distinct from 'string'
   or exists(select 1 from jsonb_object_keys(s.value) k where k<>all(array['slot','name','status','comment'])))
 then return false; end if;
 if (select count(distinct (s.value->>'slot')::integer) from jsonb_array_elements(p->'students') s)
    <>jsonb_array_length(p->'students')
 then return false; end if;
 return true;
exception when others then return false;
end $$;
alter table import_private.import_staging add constraint import_proposal_declared_fields
 check(import_private.valid_proposal(proposal));
revoke all on function import_private.valid_proposal(jsonb) from public,anon,authenticated,service_role;

create function import_private.valid_column_map(p jsonb,p_header_count integer) returns boolean
language plpgsql immutable set search_path=pg_catalog as $$
declare v_required text[]:=array[
 'timestamp','sessionTime','duration','attendance','lessons','teacher','className',
 'classType','course','language','note','attachment',
 'student1Name','student1Status','student1Comment','student2Name','student2Status','student2Comment',
 'student3Name','student3Status','student3Comment','student4Name','student4Status','student4Comment',
 'student5Name','student5Status','student5Comment','student6Name','student6Status','student6Comment',
 'student7Name','student7Status','student7Comment','student8Name','student8Status','student8Comment'];
begin
 if p is null or jsonb_typeof(p)<>'object' or p_header_count<1 or octet_length(p::text)>8192
  or not p ?& v_required or (select count(*) from jsonb_object_keys(p))<>36 then return false; end if;
 if exists(select 1 from jsonb_each(p) x
  where x.key<>all(v_required) or jsonb_typeof(x.value)<>'number'
   or x.value::text !~ '^(0|[1-9][0-9]*)$'
   or (x.value::text)::integer not between 0 and p_header_count-1) then return false; end if;
 return (select count(distinct (x.value::text)::integer) from jsonb_each(p) x)=36;
exception when others then return false;
end $$;
revoke all on function import_private.valid_column_map(jsonb,integer)
 from public,anon,authenticated,service_role;

alter table import_private.import_batches enable row level security;
alter table import_private.import_source_chunks enable row level security;
alter table import_private.import_raw enable row level security;
alter table import_private.import_staging enable row level security;
revoke all on import_private.import_batches,import_private.import_source_chunks,import_private.import_raw,import_private.import_staging
 from public,anon,authenticated,service_role;

create function import_private.reject_import_mutation() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 if tg_op='TRUNCATE' then
  raise exception 'Import tables cannot be truncated' using errcode='55000';
 end if;
 -- A custom GUC alone is not authority. UPDATE and metadata deletion never use
 -- this exception; trusted postgres can set the exact batch flag directly,
 -- so the flag is an accidental-deletion guard, not an operator security boundary.
 if tg_table_name='import_batches' then
  raise exception 'Import batch metadata is retained' using errcode='55000';
 end if;
 if tg_op='DELETE' and current_user='postgres'
    and current_setting('import_private.delete_batch',true)=old.batch_id::text then
  return old;
 end if;
 raise exception 'Import source and parsed rows are immutable' using errcode='55000';
end $$;
create trigger no_delete_import_batches before delete on import_private.import_batches
 for each row execute function import_private.reject_import_mutation();
create trigger immutable_import_chunks before update or delete on import_private.import_source_chunks
 for each row execute function import_private.reject_import_mutation();
create trigger immutable_import_raw before update or delete on import_private.import_raw
 for each row execute function import_private.reject_import_mutation();
create function import_private.guard_staging_update() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 if row(new.org_id,new.batch_id,new.record_no,new.proposal,new.problem_codes)
    is distinct from row(old.org_id,old.batch_id,old.record_no,old.proposal,old.problem_codes)
    or new.revision<>old.revision+1 then
  raise exception 'Parsed proposal is immutable' using errcode='55000';
 end if;
 return new;
end $$;
create trigger immutable_import_proposal before update on import_private.import_staging
 for each row execute function import_private.guard_staging_update();
create trigger no_delete_import_staging before delete on import_private.import_staging
 for each row execute function import_private.reject_import_mutation();
create trigger no_truncate_import_batches before truncate on import_private.import_batches
 for each statement execute function import_private.reject_import_mutation();
create trigger no_truncate_import_chunks before truncate on import_private.import_source_chunks
 for each statement execute function import_private.reject_import_mutation();
create trigger no_truncate_import_raw before truncate on import_private.import_raw
 for each statement execute function import_private.reject_import_mutation();
create trigger no_truncate_import_staging before truncate on import_private.import_staging
 for each statement execute function import_private.reject_import_mutation();
revoke all on function import_private.reject_import_mutation(),import_private.guard_staging_update()
 from public,anon,authenticated,service_role;

create function import_private.require_admin() returns uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org();
begin
 if v_org is null or auth.uid() is null or not public.has_role('admin',v_org) then
  raise exception 'Import unavailable' using errcode='42501';
 end if;
 return v_org;
end $$;
create function import_private.batch_json(p_batch uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object(
  'id',b.id,'source_kind',b.source_kind,'source_name',b.source_name,'status',b.status,
  'expected_bytes',b.expected_bytes,'expected_source_sha256',b.expected_source_sha256,
  'source_bytes',b.source_bytes,'received_bytes',b.received_bytes,
  'chunk_count',b.chunk_count,'raw_count',b.raw_count,'stage_count',b.stage_count,
  'total_count',b.stage_count,'problem_count',b.problem_count,'skipped_count',b.skipped_count,
  'revision',b.revision,'duplicate_of',b.duplicate_of,'source_sha256',b.source_sha256,
  'headers',b.headers,'column_map',b.column_map,'parser_version',b.parser_version,
  'expected_records',b.expected_records,
  'history_from',b.history_from,'history_to',b.history_to,'created_at',b.created_at,
  'sealed_at',b.sealed_at,'staged_at',b.staged_at,
  'discarded_at',b.discarded_at,'purged_at',b.purged_at)
 from import_private.import_batches b where b.id=p_batch
$$;
create function import_private.row_json(p_batch uuid,p_record integer,p_detail boolean default false) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('record_no',s.record_no,'problem_codes',s.problem_codes,
  'disposition',s.disposition,'revision',s.revision)
  || case when p_detail then jsonb_build_object('raw_cells',r.raw_cells,'proposal',s.proposal,
       'skip_reason',s.skip_reason) else '{}'::jsonb end
 from import_private.import_staging s join import_private.import_raw r
  on r.batch_id=s.batch_id and r.record_no=s.record_no
 where s.batch_id=p_batch and s.record_no=p_record
$$;
revoke all on function import_private.require_admin(),import_private.batch_json(uuid),
 import_private.row_json(uuid,integer,boolean) from public,anon,authenticated,service_role;

-- Internal deletion is separate from lifecycle authority. Application roles
-- have neither EXECUTE nor table grants, even if they set a custom GUC.
create function import_private.release_import_payload(p_batch uuid,p_chunks_only boolean)
returns void language plpgsql set search_path=pg_catalog as $$
declare v_previous text:=current_setting('import_private.delete_batch',true);
begin
 if current_user<>'postgres' then raise exception 'Import maintenance unavailable' using errcode='42501'; end if;
 perform set_config('import_private.delete_batch',p_batch::text,true);
 if not p_chunks_only then
  delete from import_private.import_staging where batch_id=p_batch;
  delete from import_private.import_raw where batch_id=p_batch;
 end if;
 delete from import_private.import_source_chunks where batch_id=p_batch;
 perform set_config('import_private.delete_batch',coalesce(v_previous,''),true);
exception when others then
 perform set_config('import_private.delete_batch',coalesce(v_previous,''),true);
 raise;
end $$;
revoke all on function import_private.release_import_payload(uuid,boolean)
 from public,anon,authenticated,service_role;

-- Trusted operator only: discard frees the source/key for a corrected stage;
-- purge additionally erases private payload and identifying source metadata.
-- No retention interval or public deletion right is defined here.
create function import_private.retire_import_batch(p_batch uuid,p_action text,p_reason_code text)
returns jsonb language plpgsql set search_path=pg_catalog as $$
declare b import_private.import_batches%rowtype; r import_private.import_batches%rowtype;
 v_before text; v_chunks integer; v_rows integer;
begin
 if current_user<>'postgres' then raise exception 'Import maintenance unavailable' using errcode='42501'; end if;
 if p_action is null or p_action not in ('discard','purge') or p_reason_code is null
    or p_reason_code not in ('incorrect_settings','abandoned_upload','deletion_request','operator_request') then
  raise exception 'Invalid import maintenance request' using errcode='22023';
 end if;
 select * into b from import_private.import_batches where id=p_batch;
 if b.id is null then raise exception 'Import maintenance unavailable' using errcode='42501'; end if;
 -- Hash-family operations lock the same mutex BEFORE any batch row. This
 -- serializes seal/duplicate detection, key reuse and retirement without inversion.
 perform pg_advisory_xact_lock(hashtextextended(b.org_id::text||':import:'||b.expected_source_sha256,0));
 select * into b from import_private.import_batches where id=p_batch for update;
 for r in select * from import_private.import_batches
   where id=p_batch or duplicate_of=p_batch order by id for update
 loop
  if r.status='purged' or (p_action='discard' and r.status='discarded') then continue; end if;
  v_before:=r.status;
  select count(*) into v_chunks from import_private.import_source_chunks where batch_id=r.id;
  select count(*) into v_rows from import_private.import_raw where batch_id=r.id;
  if p_action='purge' then perform import_private.release_import_payload(r.id,false); end if;
  update import_private.import_batches set
   status=case when p_action='purge' then 'purged' else 'discarded' end,
   discarded_at=coalesce(discarded_at,now()),
   purged_at=case when p_action='purge' then now() else null end,
   source_name=case when p_action='purge' then '[purged]' else source_name end,
   headers=case when p_action='purge' then null else headers end,
   column_map=case when p_action='purge' then null else column_map end,
   parser_version=case when p_action='purge' then null else parser_version end,
   revision=revision+1 where id=r.id;
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
   values(r.org_id,null,'import.'||case when p_action='purge' then 'purged' else 'discarded' end,
    'import_batches',r.id::text,jsonb_build_object('reason_code',p_reason_code,'previous_status',v_before,
     'requested_batch',p_batch,'operator',current_user,'payload_deleted',p_action='purge',
     'chunk_count',v_chunks,'raw_count',v_rows));
 end loop;
 return import_private.batch_json(p_batch);
end $$;
revoke all on function import_private.retire_import_batch(uuid,text,text)
 from public,anon,authenticated,service_role;

create function public.begin_import_upload(p_upload_key uuid,p_source_name text,p_expected_bytes integer,p_source_kind text,
 p_expected_sha256 text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
begin
 if p_upload_key is null or p_source_kind is distinct from 'teaching_feedback_csv' or p_source_name is null
    or length(p_source_name) not between 1 and 160 or p_expected_bytes is null
    or p_expected_bytes not between 1 and 33554432 or p_expected_sha256 is null
    or p_expected_sha256 !~ '^[0-9a-f]{64}$' then
  raise exception 'Invalid import metadata' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':import:'||p_expected_sha256,0));
 insert into import_private.import_batches(org_id,created_by,upload_key,source_kind,source_name,expected_bytes,expected_source_sha256)
 values(v_org,auth.uid(),p_upload_key,p_source_kind,p_source_name,p_expected_bytes,p_expected_sha256)
 on conflict(org_id,upload_key) where status not in ('discarded','purged') do nothing returning * into b;
 if b.id is null then
  select * into b from import_private.import_batches where org_id=v_org and upload_key=p_upload_key
   and status not in ('discarded','purged');
  if b.source_kind<>p_source_kind or b.source_name<>p_source_name or b.expected_bytes<>p_expected_bytes
     or b.expected_source_sha256<>p_expected_sha256 then
   raise exception 'Upload key already used' using errcode='23505';
  end if;
 else
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'import.upload_started','import_batches',b.id::text,
   jsonb_build_object('source_kind',b.source_kind,'expected_bytes',b.expected_bytes,
    'expected_source_sha256',b.expected_source_sha256));
 end if;
 return import_private.batch_json(b.id);
end $$;

create function public.get_import_batch(p_batch uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); v_id uuid;
begin
 select id into v_id from import_private.import_batches where id=p_batch and org_id=v_org;
 if v_id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 return import_private.batch_json(v_id);
end $$;

create function public.append_import_chunk(p_batch uuid,p_chunk_no integer,p_base64 text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
 v_bytes bytea; v_old bytea; v_size integer;
begin
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org for update;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 if b.status in ('discarded','purged') then raise exception 'Import is retired' using errcode='55000'; end if;
 if p_chunk_no is null or p_chunk_no not between 0 and 127 or p_base64 is null
    or length(p_base64)>349528 then raise exception 'Invalid import chunk' using errcode='22023'; end if;
 begin v_bytes:=decode(p_base64,'base64');
 exception when others then raise exception 'Invalid import chunk' using errcode='22023'; end;
 v_size:=octet_length(v_bytes);
 if v_size not between 1 and 262144 then raise exception 'Invalid import chunk' using errcode='22023'; end if;
 select bytes into v_old from import_private.import_source_chunks where batch_id=p_batch and chunk_no=p_chunk_no;
 if found then
  if v_old<>v_bytes then raise exception 'Chunk retry differs' using errcode='22023'; end if;
  return import_private.batch_json(p_batch);
 end if;
 if b.status<>'uploading' or p_chunk_no<>b.chunk_count or b.received_bytes+v_size>b.expected_bytes then
  raise exception 'Import chunk out of sequence' using errcode='22023';
 end if;
 insert into import_private.import_source_chunks(org_id,batch_id,chunk_no,bytes,chunk_sha256)
 values(v_org,p_batch,p_chunk_no,v_bytes,encode(extensions.digest(v_bytes,'sha256'),'hex'));
 update import_private.import_batches set received_bytes=received_bytes+v_size,
  chunk_count=chunk_count+1,revision=revision+1 where id=p_batch;
 return import_private.batch_json(p_batch);
end $$;

create function public.seal_import_upload(p_batch uuid,p_expected_sha256 text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
 v_data bytea; v_bytes bigint; v_chunks integer; v_hash text; v_canonical uuid;
begin
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':import:'||b.expected_source_sha256,0));
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org for update;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 if b.status in ('discarded','purged') then raise exception 'Import is retired' using errcode='55000'; end if;
 if p_expected_sha256 is null or p_expected_sha256 !~ '^[0-9a-f]{64}$' then
  raise exception 'Invalid source fingerprint' using errcode='22023';
 end if;
 if b.expected_source_sha256<>p_expected_sha256 then
  raise exception 'Source fingerprint differs' using errcode='22023';
 end if;
 if b.status<>'uploading' then
  if b.source_sha256<>p_expected_sha256 then raise exception 'Source retry differs' using errcode='22023'; end if;
  return import_private.batch_json(p_batch);
 end if;
 if b.received_bytes<>b.expected_bytes or b.chunk_count<1 then
  raise exception 'Source upload incomplete' using errcode='22023';
 end if;
 select string_agg(c.bytes,''::bytea order by c.chunk_no),sum(octet_length(c.bytes)),count(*)
 into v_data,v_bytes,v_chunks from import_private.import_source_chunks c where c.batch_id=p_batch;
 if v_bytes<>b.expected_bytes or v_chunks<>b.chunk_count then
  raise exception 'Source upload incomplete' using errcode='22023';
 end if;
 begin perform convert_from(v_data,'UTF8');
 exception when others then raise exception 'Source must be UTF-8' using errcode='22023'; end;
 v_hash:=encode(extensions.digest(v_data,'sha256'),'hex');
 if v_hash<>p_expected_sha256 then raise exception 'Source fingerprint differs' using errcode='22023'; end if;
 select id into v_canonical from import_private.import_batches
 where org_id=v_org and source_kind=b.source_kind and source_sha256=v_hash
  and sealed_at is not null and duplicate_of is null and status not in ('discarded','purged')
  and id<>p_batch limit 1;
 update import_private.import_batches set source_sha256=v_hash,source_bytes=v_bytes::integer,
  sealed_at=now(),duplicate_of=v_canonical,status=case when v_canonical is null then 'sealed' else 'duplicate' end,
  revision=revision+1 where id=p_batch;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,auth.uid(),case when v_canonical is null then 'import.upload_sealed' else 'import.upload_duplicate' end,
 'import_batches',p_batch::text,jsonb_build_object('source_sha256',v_hash,'source_bytes',v_bytes,
 'duplicate_of',v_canonical,'redundant_chunks_released',v_canonical is not null));
 if v_canonical is not null then perform import_private.release_import_payload(p_batch,true); end if;
 return import_private.batch_json(p_batch);
end $$;

-- The mapping and parser settings are pinned before the first derived row is accepted.
-- Replaying rows alone cannot prove the same map: early empty source columns may normalize identically.
create function public.begin_import_stage(p_batch uuid,p_expected_records integer,p_headers text[],
 p_column_map jsonb,p_parser_version text,p_history_from date,p_history_to date)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
begin
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org for update;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 if b.status in ('discarded','purged') then raise exception 'Import is retired' using errcode='55000'; end if;
 if p_expected_records is null or p_expected_records not between 0 and 100000
  or p_headers is null or cardinality(p_headers) not between 1 and 128
  or array_position(p_headers,null) is not null or octet_length(array_to_json(p_headers)::text)>65536
  or not import_private.valid_column_map(p_column_map,cardinality(p_headers))
  or p_parser_version is null or length(p_parser_version) not between 1 and 64
  or p_history_from is null or p_history_to is null or p_history_to<p_history_from
  or p_history_from<date '1970-01-01' or p_history_to>date '2100-12-31' then
  raise exception 'Invalid import stage metadata' using errcode='22023';
 end if;
 if b.status='sealed' then
  update import_private.import_batches set status='staging',expected_records=p_expected_records,
   headers=p_headers,column_map=p_column_map,parser_version=p_parser_version,
   history_from=p_history_from,history_to=p_history_to,revision=revision+1 where id=p_batch;
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'import.stage_started','import_batches',p_batch::text,
   jsonb_build_object('expected_records',p_expected_records,'parser_version',p_parser_version,
    'history_from',p_history_from,'history_to',p_history_to));
 elsif b.status not in ('staging','staged') or b.expected_records is distinct from p_expected_records
  or b.headers is distinct from p_headers or b.column_map is distinct from p_column_map
  or b.parser_version is distinct from p_parser_version or b.history_from is distinct from p_history_from
  or b.history_to is distinct from p_history_to then
  raise exception 'Stage retry differs' using errcode='22023';
 end if;
 return import_private.batch_json(p_batch);
end $$;

create function public.append_import_rows(p_batch uuid,p_after_record integer,p_rows jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
 v_item jsonb; v_cells text[]; v_codes text[]; v_proposal jsonb; v_hash text;
 v_record integer; v_expected integer; v_existing import_private.import_raw%rowtype;
 v_existing_stage import_private.import_staging%rowtype; v_new boolean; v_n integer:=0; v_problems integer:=0;
begin
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org for update;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 if b.status in ('discarded','purged') then raise exception 'Import is retired' using errcode='55000'; end if;
 if p_rows is null or jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 100
    or octet_length(p_rows::text)>524288 or p_after_record is null or p_after_record<1 then
  raise exception 'Invalid staged rows' using errcode='22023';
 end if;
 v_new:=p_after_record=b.raw_count+1;
 if not v_new and (p_after_record>=b.raw_count+1 or p_after_record+jsonb_array_length(p_rows)>b.raw_count+1) then
  raise exception 'Row retry out of sequence' using errcode='22023';
 end if;
 if v_new and b.status<>'staging' then
  raise exception 'Import is not accepting rows' using errcode='22023';
 end if;
 if v_new and b.raw_count+jsonb_array_length(p_rows)>b.expected_records then
  raise exception 'Too many staged rows' using errcode='22023';
 end if;
 for v_item in select value from jsonb_array_elements(p_rows) loop
  v_n:=v_n+1; v_expected:=p_after_record+v_n;
  if jsonb_typeof(v_item) is distinct from 'object' or (v_item->>'record_no') is null
     or (v_item->>'record_no')::integer<>v_expected
     or jsonb_typeof(v_item->'raw_cells') is distinct from 'array'
     or jsonb_array_length(v_item->'raw_cells')>128
     or exists(select 1 from jsonb_array_elements(v_item->'raw_cells') x where jsonb_typeof(x.value)<>'string')
     or jsonb_typeof(v_item->'problem_codes') is distinct from 'array'
     or jsonb_array_length(v_item->'problem_codes')>32
     or exists(select 1 from jsonb_array_elements(v_item->'problem_codes') x
       where jsonb_typeof(x.value)<>'string' or x.value#>>'{}' !~ '^[a-z0-9_]{1,80}$') then
   raise exception 'Invalid staged row shape' using errcode='22023';
  end if;
  v_proposal:=nullif(v_item->'proposal','null'::jsonb);
  if not import_private.valid_proposal(v_proposal) then
   raise exception 'Invalid import proposal' using errcode='22023';
  end if;
  select coalesce(array_agg(x.value order by x.ord),'{}'::text[]) into v_cells
   from jsonb_array_elements_text(v_item->'raw_cells') with ordinality x(value,ord);
  select coalesce(array_agg(x.value order by x.ord),'{}'::text[]) into v_codes
   from jsonb_array_elements_text(v_item->'problem_codes') with ordinality x(value,ord);
  v_hash:=encode(extensions.digest(convert_to((v_item->'raw_cells')::text,'UTF8'),'sha256'),'hex');
  if v_new then
   insert into import_private.import_raw(org_id,batch_id,record_no,raw_cells,raw_sha256)
    values(v_org,p_batch,v_expected,v_cells,v_hash);
   insert into import_private.import_staging(org_id,batch_id,record_no,proposal,problem_codes)
    values(v_org,p_batch,v_expected,v_proposal,v_codes);
   if cardinality(v_codes)>0 then v_problems:=v_problems+1; end if;
  else
   select * into v_existing from import_private.import_raw where batch_id=p_batch and record_no=v_expected;
   select * into v_existing_stage from import_private.import_staging where batch_id=p_batch and record_no=v_expected;
   if v_existing.record_no is null or v_existing.raw_sha256<>v_hash or v_existing.raw_cells<>v_cells
      or v_existing_stage.proposal is distinct from v_proposal or v_existing_stage.problem_codes<>v_codes then
    raise exception 'Row retry differs' using errcode='22023';
   end if;
  end if;
 end loop;
 if v_new then
  update import_private.import_batches set status='staging',raw_count=raw_count+v_n,
   stage_count=stage_count+v_n,problem_count=problem_count+v_problems,revision=revision+1
   where id=p_batch;
 end if;
 return import_private.batch_json(p_batch);
end $$;

create function public.finish_import_stage(p_batch uuid,p_expected_records integer,p_headers text[],
 p_column_map jsonb,p_parser_version text,p_history_from date,p_history_to date)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
 v_problem_count integer; v_skip_count integer; v_actual_count integer;
begin
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org for update;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 if b.status in ('discarded','purged') then raise exception 'Import is retired' using errcode='55000'; end if;
 if p_expected_records is null or p_expected_records not between 0 and 100000
  or p_headers is null or cardinality(p_headers) not between 1 and 128
  or array_position(p_headers,null) is not null or octet_length(array_to_json(p_headers)::text)>65536
  or not import_private.valid_column_map(p_column_map,cardinality(p_headers))
  or p_parser_version is null or length(p_parser_version) not between 1 and 64
  or p_history_from is null or p_history_to is null or p_history_to<p_history_from
  or p_history_from<date '1970-01-01' or p_history_to>date '2100-12-31' then
  raise exception 'Invalid import stage metadata' using errcode='22023';
 end if;
 if b.status not in ('staging','staged') or b.expected_records is distinct from p_expected_records
  or b.headers is distinct from p_headers or b.column_map is distinct from p_column_map
  or b.parser_version is distinct from p_parser_version or b.history_from is distinct from p_history_from
  or b.history_to is distinct from p_history_to then
  raise exception 'Stage retry differs' using errcode='22023';
 end if;
 if b.status='staged' then return import_private.batch_json(p_batch); end if;
 if b.raw_count<>p_expected_records
  or b.stage_count<>p_expected_records then
  raise exception 'Import stage incomplete' using errcode='22023';
 end if;
 select count(*),count(*) filter (where cardinality(problem_codes)>0),
  count(*) filter (where disposition='skip')
 into v_actual_count,v_problem_count,v_skip_count
 from import_private.import_staging where batch_id=p_batch;
 if v_actual_count<>p_expected_records or (p_expected_records>0 and
   (select min(record_no)<>2 or max(record_no)<>p_expected_records+1
    from import_private.import_raw where batch_id=p_batch)) then
  raise exception 'Import stage incomplete' using errcode='22023';
 end if;
 update import_private.import_batches set status='staged',
  problem_count=v_problem_count,skipped_count=v_skip_count,staged_at=now(),revision=revision+1
 where id=p_batch;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,auth.uid(),'import.stage_finished','import_batches',p_batch::text,
  jsonb_build_object('records',p_expected_records,'problem_count',v_problem_count,
  'parser_version',p_parser_version,'history_from',p_history_from,'history_to',p_history_to));
 return import_private.batch_json(p_batch);
end $$;

create function public.list_import_batches(p_limit integer,p_before_created_at timestamptz,p_before_id uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); v_limit integer:=coalesce(p_limit,25);
 v_items jsonb; v_total integer; v_last_id uuid; v_last_at timestamptz; v_next jsonb;
begin
 if v_limit not between 1 and 50 or ((p_before_created_at is null)<>(p_before_id is null)) then
  raise exception 'Invalid import page' using errcode='22023';
 end if;
 select count(*) into v_total from import_private.import_batches where org_id=v_org;
 select coalesce(jsonb_agg(import_private.batch_json(q.id) order by q.created_at desc,q.id desc),'[]'::jsonb)
 into v_items from (
  select id,created_at from import_private.import_batches
  where org_id=v_org and (p_before_id is null or (created_at,id)<(p_before_created_at,p_before_id))
  order by created_at desc,id desc limit v_limit
 ) q;
 select id,created_at into v_last_id,v_last_at from import_private.import_batches
 where org_id=v_org and (p_before_id is null or (created_at,id)<(p_before_created_at,p_before_id))
 order by created_at desc,id desc offset v_limit-1 limit 1;
 if v_last_id is not null and exists(select 1 from import_private.import_batches
   where org_id=v_org and (created_at,id)<(v_last_at,v_last_id)) then
  v_next:=jsonb_build_object('created_at',v_last_at,'id',v_last_id);
 end if;
 return jsonb_build_object('items',v_items,'next_cursor',v_next,'total_count',v_total);
end $$;

create function public.list_import_rows(p_batch uuid,p_limit integer,p_after_record integer,
 p_has_problems boolean,p_problem_code text,p_disposition text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); v_limit integer:=coalesce(p_limit,50);
 v_items jsonb; v_total integer; v_last integer; v_next integer; v_after integer:=coalesce(p_after_record,1);
begin
 if not exists(select 1 from import_private.import_batches where id=p_batch and org_id=v_org) then
  raise exception 'Import unavailable' using errcode='42501';
 end if;
 if v_limit not between 1 and 100 or v_after<1 or
  (p_disposition is not null and p_disposition not in ('pending','skip')) or
  (p_problem_code is not null and p_problem_code !~ '^[a-z0-9_]{1,80}$') then
  raise exception 'Invalid import page' using errcode='22023';
 end if;
 select count(*) into v_total from import_private.import_staging s
 where s.org_id=v_org and s.batch_id=p_batch
  and (p_has_problems is null or (cardinality(s.problem_codes)>0)=p_has_problems)
  and (p_problem_code is null or p_problem_code=any(s.problem_codes))
  and (p_disposition is null or s.disposition=p_disposition);
 select coalesce(jsonb_agg(import_private.row_json(p_batch,q.record_no,false) order by q.record_no),'[]'::jsonb)
 into v_items from (
  select s.record_no from import_private.import_staging s
  where s.org_id=v_org and s.batch_id=p_batch and s.record_no>v_after
   and (p_has_problems is null or (cardinality(s.problem_codes)>0)=p_has_problems)
   and (p_problem_code is null or p_problem_code=any(s.problem_codes))
   and (p_disposition is null or s.disposition=p_disposition)
  order by s.record_no limit v_limit
 ) q;
 select s.record_no into v_last from import_private.import_staging s
 where s.org_id=v_org and s.batch_id=p_batch and s.record_no>v_after
  and (p_has_problems is null or (cardinality(s.problem_codes)>0)=p_has_problems)
  and (p_problem_code is null or p_problem_code=any(s.problem_codes))
  and (p_disposition is null or s.disposition=p_disposition)
 order by s.record_no offset v_limit-1 limit 1;
 if v_last is not null and exists(select 1 from import_private.import_staging s
  where s.org_id=v_org and s.batch_id=p_batch and s.record_no>v_last
   and (p_has_problems is null or (cardinality(s.problem_codes)>0)=p_has_problems)
   and (p_problem_code is null or p_problem_code=any(s.problem_codes))
   and (p_disposition is null or s.disposition=p_disposition)) then v_next:=v_last; end if;
 return jsonb_build_object('items',v_items,'next_cursor',v_next,'total_count',v_total);
end $$;

create function public.get_import_row(p_batch uuid,p_record integer) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); v_row jsonb;
begin
 if not exists(select 1 from import_private.import_batches where id=p_batch and org_id=v_org) then
  raise exception 'Import unavailable' using errcode='42501';
 end if;
 v_row:=import_private.row_json(p_batch,p_record,true);
 if v_row is null then raise exception 'Import row unavailable' using errcode='42501'; end if;
 return v_row;
end $$;

create function public.set_import_disposition(p_batch uuid,p_record integer,p_expected_revision integer,
 p_disposition text,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
 s import_private.import_staging%rowtype; v_reason text;
begin
 select * into b from import_private.import_batches where id=p_batch and org_id=v_org for update;
 if b.id is null then raise exception 'Import unavailable' using errcode='42501'; end if;
 if b.status in ('discarded','purged') then raise exception 'Import is retired' using errcode='55000'; end if;
 if b.status<>'staged' then raise exception 'Import review unavailable' using errcode='42501'; end if;
 select * into s from import_private.import_staging where batch_id=p_batch and record_no=p_record for update;
 if s.record_no is null then raise exception 'Import row unavailable' using errcode='42501'; end if;
 if p_expected_revision is null or s.revision<>p_expected_revision then
  raise exception 'Import row changed; reload it' using errcode='40001';
 end if;
 if p_disposition not in ('pending','skip') or p_disposition is null then
  raise exception 'Invalid disposition' using errcode='22023';
 end if;
 if p_disposition='skip' then
  v_reason:=regexp_replace(coalesce(p_reason,''),'^[[:space:]]+|[[:space:]]+$','','g');
  if length(v_reason) not between 1 and 500 then
   raise exception 'Skip reason required' using errcode='22023';
  end if;
 end if;
 update import_private.import_staging set disposition=p_disposition,skip_reason=v_reason,
  revision=revision+1,updated_by=auth.uid(),updated_at=now()
 where batch_id=p_batch and record_no=p_record;
 if s.disposition<>p_disposition then
  update import_private.import_batches set skipped_count=skipped_count+
   case when p_disposition='skip' then 1 else -1 end,revision=revision+1 where id=p_batch;
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,auth.uid(),case when p_disposition='skip' then 'import.row_skipped' else 'import.row_reset' end,
  'import_staging',p_batch::text||':'||p_record::text,
  jsonb_build_object('batch_id',p_batch,'record_no',p_record,'revision',s.revision+1,
   'disposition',p_disposition));
 return import_private.row_json(p_batch,p_record,true);
end $$;

revoke all on function public.begin_import_upload(uuid,text,integer,text,text),public.get_import_batch(uuid),
 public.append_import_chunk(uuid,integer,text),public.seal_import_upload(uuid,text),
 public.begin_import_stage(uuid,integer,text[],jsonb,text,date,date),
 public.append_import_rows(uuid,integer,jsonb),
 public.finish_import_stage(uuid,integer,text[],jsonb,text,date,date),
 public.list_import_batches(integer,timestamptz,uuid),
 public.list_import_rows(uuid,integer,integer,boolean,text,text),public.get_import_row(uuid,integer),
 public.set_import_disposition(uuid,integer,integer,text,text)
 from public,anon,authenticated,service_role;
grant execute on function public.begin_import_upload(uuid,text,integer,text,text),public.get_import_batch(uuid),
 public.append_import_chunk(uuid,integer,text),public.seal_import_upload(uuid,text),
 public.begin_import_stage(uuid,integer,text[],jsonb,text,date,date),
 public.append_import_rows(uuid,integer,jsonb),
 public.finish_import_stage(uuid,integer,text[],jsonb,text,date,date),
 public.list_import_batches(integer,timestamptz,uuid),
 public.list_import_rows(uuid,integer,integer,boolean,text,text),public.get_import_row(uuid,integer),
 public.set_import_disposition(uuid,integer,integer,text,text)
 to authenticated;
