-- O51a (Owner 26 Oct 16:52): a row code and a stored row position are the sheet row number (header = row 1), the
-- same number the reader gives for its own failures. The reader skips blank rows, so the place in p_rows is not the
-- sheet row: p_row_numbers carries the sheet row of each p_rows element, strictly increasing. Without it (synthetic
-- callers) the place in p_rows is used, as before. The big-deletion hold stays at half of the live copy.
drop function public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer);

create function public.ingest_sheet_snapshot(p_source text, p_kind text, p_started_at timestamptz, p_mapping_version integer,
 p_revision bigint, p_input_count integer, p_rows jsonb, p_code text default null, p_row integer default null, p_column integer default null,
 p_row_numbers integer[] default null)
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
   or (p_code is null and (p_row is not null or p_column is not null)) or p_row<1 or p_column<1
   or cardinality(p_row_numbers)<>jsonb_array_length(p_rows) or array_ndims(p_row_numbers)>1 or array_lower(p_row_numbers,1)<>1
   or exists(select 1 from unnest(p_row_numbers) with ordinality as u(r,i) where r is null or r<1 or r<=p_row_numbers[i::integer-1]) then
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
  for v_e in select e.v, coalesce(p_row_numbers[e.n::integer], e.n::integer) as n from jsonb_array_elements(p_rows) with ordinality as e(v,n) loop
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

revoke all on function public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer,integer[]) from public, anon, authenticated;
grant execute on function public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer,integer[]) to service_role;
