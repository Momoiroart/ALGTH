begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
-- A missing unique-row predicate must not pass by selecting a lucky first row.
set local plpgsql.extra_errors='too_many_rows';
select no_plan();

-- Source, raw and proposal tables are private even before their RLS deny-all policies apply.
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='import_private' and c.relname in
 ('import_batches','import_source_chunks','import_raw','import_staging') and c.relrowsecurity),4,
 'all four import tables have RLS enabled');
select ok(not exists(select 1 from unnest(array['anon','authenticated','service_role']) r
 where has_schema_privilege(r,'import_private','usage')),'no application role has private schema USAGE');
select ok(not exists(select 1 from unnest(array['anon','authenticated','service_role']) r
 cross join unnest(array['import_batches','import_source_chunks','import_raw','import_staging']) t
 cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
 where has_table_privilege(r,'import_private.'||t,p)),
 'no application role has any direct import table privilege');
create temp table import_rpc_contract as select p.oid,p.proname,p.prosecdef,p.proconfig
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname=any(array['begin_import_upload','get_import_batch',
 'append_import_chunk','seal_import_upload','begin_import_stage','append_import_rows',
 'finish_import_stage','list_import_batches','list_import_rows','get_import_row','set_import_disposition']);
select is((select count(*)::integer from import_rpc_contract),11,'all 11 bounded application RPCs are inventoried');
select ok(not exists(select 1 from import_rpc_contract p
 where not has_function_privilege('authenticated',p.oid,'execute')
 or has_function_privilege('anon',p.oid,'execute') or has_function_privilege('service_role',p.oid,'execute')),
 'every import RPC grants authenticated only, not anon/service_role');
select ok(not exists(select 1 from import_rpc_contract
 where not prosecdef or proconfig is distinct from array['search_path=pg_catalog']),
 'every read/write RPC is a fixed-path security definer');
-- Fifteen (H0a 18f40626 / import run metadata 045b9bb0, Relief 6 Oct): the eleven, plus open_run_or_topup, guard_topup_item and
-- reject_step_change (20261005120000_import_run_metadata) and reject_erased_ref_change (20261005150000_history_store).
-- Nineteen (Relief 30 Oct, claude/history-h0c H0b c72cebf6): plus open_run_any_kind, require_history_admin, require_history_on
-- and valid_step_result.
select is((select string_agg(p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',' ; ' order by p.proname collate "C",pg_get_function_identity_arguments(p.oid) collate "C")
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='import_private'),
 'batch_json(p_batch uuid) ; check_page(p_rows jsonb, p_keys text[]) ; guard_staging_update() ; guard_topup_item() ; '||
 'open_run(p_org uuid, p_run uuid) ; open_run_any_kind(p_org uuid, p_run uuid) ; open_run_or_topup(p_org uuid, p_run uuid) ; '||
 'reject_erased_ref_change() ; reject_import_mutation() ; '||
 'reject_step_change() ; release_import_payload(p_batch uuid, p_chunks_only boolean) ; require_admin() ; '||
 'require_history_admin() ; require_history_on(p_org uuid) ; '||
 'retire_import_batch(p_batch uuid, p_action text, p_reason_code text) ; row_json(p_batch uuid, p_record integer, p_detail boolean) ; '||
 'valid_column_map(p jsonb, p_header_count integer) ; valid_proposal(p jsonb) ; valid_step_result(p_result jsonb)',
 'all nineteen private helpers are inventoried by name and arguments (nine import staging; R5 open_run and check_page; the run metadata''s open_run_or_topup, guard_topup_item and reject_step_change; the history store''s reject_erased_ref_change; H0b''s open_run_any_kind, require_history_admin, require_history_on and valid_step_result)');
select ok(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 cross join unnest(array['anon','authenticated','service_role']) r
 where n.nspname='import_private' and has_function_privilege(r,p.oid,'execute')),
 'no application role can execute any private helper');
select ok(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='import_private' and p.proconfig is distinct from array['search_path=pg_catalog']),
 'all private helpers pin search_path');
select ok(not (select bool_or(prosecdef) from pg_proc where oid in
 ('import_private.retire_import_batch(uuid,text,text)'::regprocedure,
 'import_private.release_import_payload(uuid,boolean)'::regprocedure)),
 'maintenance helpers use invoker rights, never elevate an application caller');

-- TRUNCATE has no row DELETE events; protect every table even for postgres.
select throws_ok(format('truncate table import_private.%I cascade',table_name),
 '55000','Import tables cannot be truncated','statement-level TRUNCATE guard: '||table_name)
 from unnest(array['import_batches','import_source_chunks','import_raw','import_staging']) table_name;

-- Compare all rows, not a UUID prefix that new random IDs would never match.
create function pg_temp.non_import_snapshot() returns jsonb language plpgsql as $$
declare result jsonb:='{}'; item text; value jsonb;
begin
 foreach item in array array['sessions','teaching_logs','attendance','payouts','pay_rates','pay_periods'] loop
  execute format($q$select jsonb_build_object('count',count(*),'digest',md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),''))) from public.%I t$q$,item) into value;
  result:=result||jsonb_build_object(item,value);
 end loop;
 return result;
end $$;
create temp table before_import as select pg_temp.non_import_snapshot() value;
-- Batches already in the demo admin's organization (a real history import) are not this test's: the server-side
-- list count below is checked relative to them.
create temp table import_baseline as select count(*)::integer as batches from import_private.import_batches
 where org_id=(select org_id from public.profiles where id='00000000-0000-4000-8000-000000000001');

create temp table test_input as
with k as (select array[
 'timestamp','sessionTime','duration','attendance','lessons','teacher','className',
 'classType','course','language','note','attachment',
 'student1Name','student1Status','student1Comment','student2Name','student2Status','student2Comment',
 'student3Name','student3Status','student3Comment','student4Name','student4Status','student4Comment',
 'student5Name','student5Status','student5Comment','student6Name','student6Status','student6Comment',
 'student7Name','student7Status','student7Comment','student8Name','student8Status','student8Comment']::text[] keys)
select (select array_agg('h'||ord order by ord) from unnest(keys) with ordinality x(key,ord)) headers,
 (select jsonb_object_agg(key,ord-1) from unnest(keys) with ordinality x(key,ord)) mapping from k;
alter table test_input add column source_bytes bytea;
update test_input set source_bytes=decode('efbbbf','hex')||convert_to(
 array_to_string(headers,',')||E'\r\n'||
 array_to_string(array_fill('v'::text,array[36]),',')||E'\n'||
 array_to_string(array_fill('w'::text,array[36]),',')||E'\n','UTF8');
select ok(import_private.valid_column_map((select mapping from test_input),36),
 'all 36 explicit mappings resolve to unique column indexes');
select ok(not import_private.valid_column_map('{}'::jsonb,36)
 and not import_private.valid_column_map((select mapping||'{"teacher":999}'::jsonb from test_input),36),
 'missing or out-of-range source mapping is refused');
select ok(not import_private.valid_proposal('{}'::jsonb)
 and not import_private.valid_proposal('{"status":"imported","payable":false}'::jsonb),
 'incomplete or arbitrary parsed proposals are refused');

-- Active admins only. All failures use a generic message, including foreign organization IDs.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
select throws_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001','history.csv',10,'teaching_feedback_csv',repeat('0',64))$$,
 '42501','Import unavailable','parent cannot begin an import');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select throws_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001','history.csv',10,'teaching_feedback_csv',repeat('0',64))$$,
 '42501','Import unavailable','teacher cannot begin an import');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select throws_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001','history.csv',10,'teaching_feedback_csv',repeat('0',64))$$,
 '42501','Import unavailable','student cannot begin an import');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
select throws_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001','history.csv',10,'teaching_feedback_csv',repeat('0',64))$$,
 '42501','Import unavailable','frozen admin cannot begin an import');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
create temp table test_batch as select (public.begin_import_upload(
 'e1000000-0000-4000-8000-000000000001','history.csv',
 (select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'id')::uuid id;
select is((select status from import_private.import_batches where id=(select id from test_batch)),
 'uploading','admin begins exact-source upload');
select is((public.begin_import_upload('e1000000-0000-4000-8000-000000000001',
 'history.csv',(select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'id')::uuid,
 (select id from test_batch),'same upload key returns same batch');
select throws_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001',
 'different.csv',10,'teaching_feedback_csv',repeat('0',64))$$,'23505','Upload key already used',
 'same key with different metadata is refused');
select throws_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001',
 'history.csv',(select octet_length(source_bytes) from test_input),'teaching_feedback_csv',repeat('0',64))$$,
 '23505','Upload key already used','same key cannot be rebound to another source fingerprint');
select is((public.get_import_batch((select id from test_batch))->>'expected_source_sha256'),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input),
 'expected fingerprint is readable before any chunk for zero-chunk resume');
select is((select count(*)::integer from public.audit_log where action='import.upload_started'
 and entity_id=(select id::text from test_batch)),1,'start retry did not duplicate audit');
grant select on test_batch,test_input to authenticated;
set local role authenticated;
select lives_ok($$select public.get_import_batch((select id from test_batch))$$,
 'actual authenticated role reaches the admin-only definer RPC');
select throws_ok($$select count(*) from import_private.import_batches$$,'42501',null,
 'actual authenticated role cannot bypass RPC to inspect private table');
reset role;
select throws_ok($$select public.append_import_chunk((select id from test_batch),1,'YQ==')$$,
 '22023','Import chunk out of sequence','chunk gaps are rejected');
select is((public.append_import_chunk((select id from test_batch),0,
 (select encode(source_bytes,'base64') from test_input))->>'received_bytes')::integer,
 (select octet_length(source_bytes) from test_input),'bounded source chunk accepted');
select is((public.append_import_chunk((select id from test_batch),0,
 (select encode(source_bytes,'base64') from test_input))->>'chunk_count')::integer,1,
 'byte-identical chunk retry is idempotent');
select throws_ok($$select public.append_import_chunk((select id from test_batch),0,'YQ==')$$,
 '22023','Chunk retry differs','different retry cannot replace raw bytes');
select throws_ok($$select public.seal_import_upload((select id from test_batch),repeat('0',64))$$,
 '22023','Source fingerprint differs','browser fingerprint is checked against database bytes');
select is((public.seal_import_upload((select id from test_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'status'),
 'sealed','source sealed after database SHA-256 check');
select is((select bytes from import_private.import_source_chunks where batch_id=(select id from test_batch)),
 (select source_bytes from test_input),'exact BOM, CRLF and UTF-8 source bytes retained');
select throws_ok($$update import_private.import_source_chunks set bytes='\\x61'::bytea
 where batch_id=(select id from test_batch)$$,'55000',
 'Import source and parsed rows are immutable','sealed source chunks cannot be rewritten');
select is((public.seal_import_upload((select id from test_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'status'),
 'sealed','seal retry is idempotent');

create temp table duplicate_batch as select (public.begin_import_upload(
 'e1000000-0000-4000-8000-000000000002','same-source.csv',
 (select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'id')::uuid id;
select public.append_import_chunk((select id from duplicate_batch),0,
 (select encode(source_bytes,'base64') from test_input));
select is((public.seal_import_upload((select id from duplicate_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'status'),
 'duplicate','same source bytes cannot become a second canonical batch');
select is((select duplicate_of from import_private.import_batches where id=(select id from duplicate_batch)),
 (select id from test_batch),'duplicate explicitly links to canonical source');
select is((select count(*)::integer from import_private.import_source_chunks where batch_id=(select id from duplicate_batch)),0,
 'duplicate seal releases its redundant source chunks');
select ok(coalesce(current_setting('import_private.delete_batch',true),'')='',
 'duplicate cleanup restores the prior transaction-local deletion scope');
select is((public.seal_import_upload((select id from duplicate_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'status'),
 'duplicate','duplicate seal retry works after redundant bytes were released');

select is((public.list_import_batches(10,null,null)->>'total_count')::integer,2+(select batches from import_baseline),
 'batch list count is server-side and includes the explicit duplicate');

create temp table valid_proposal as select jsonb_build_object(
 'submittedAt',null,'startsAt',null,'durationMinutes',null,'attendance',null,'lessons',null,
 'status','imported','payable',false,'needsReview',false,'problems','[]'::jsonb,
 'source',jsonb_build_object('timestamp','','sessionTime','','duration','','attendance','',
  'lessons','','teacher','','className','','classType','','course','','language','','note','','attachment',''),
 'students',(select jsonb_agg(jsonb_build_object('slot',n,'name','','status','','comment','') order by n)
  from generate_series(1,8) n)) value;
select ok(import_private.valid_proposal((select value from valid_proposal)),
 'declared parsed source fields with imported=false-pay are valid');
select ok(import_private.valid_proposal((select jsonb_set(value,'{students}','[]'::jsonb) from valid_proposal)),
 'a normalizer row with no nonempty student triplets is valid');
select ok(import_private.valid_proposal((select jsonb_set(value,'{students}',
 '[{"slot":1,"name":"Synthetic learner","status":"","comment":""}]'::jsonb) from valid_proposal)),
 'a normalizer row with one named student triplet is valid');
select ok(import_private.valid_proposal((select jsonb_set(value,'{students}',
 '[{"slot":3,"name":"","status":"present","comment":"Synthetic note"}]'::jsonb) from valid_proposal)),
 'orphan status/comment slot stays reviewable without a guessed student identity');
select ok(not import_private.valid_proposal((select jsonb_set(value,'{students}',
 '[{"slot":1,"name":"a","status":"","comment":""},{"slot":1,"name":"b","status":"","comment":""}]'::jsonb)
 from valid_proposal)),'duplicate student slots are rejected');
select ok(not import_private.valid_proposal((select value||'{"arbitrary":"private"}'::jsonb from valid_proposal))
 and not import_private.valid_proposal((select jsonb_set(value,'{payable}','true'::jsonb) from valid_proposal)),
 'arbitrary fields and payable proposals are refused');
create temp table test_rows as select jsonb_build_array(
 jsonb_build_object('record_no',2,'raw_cells',to_jsonb(array_fill('v'::text,array[36])),
  'proposal',(select value from valid_proposal),'problem_codes','[]'::jsonb),
 jsonb_build_object('record_no',3,'raw_cells',to_jsonb(array_fill('w'::text,array[36])),
  'proposal',null,'problem_codes',jsonb_build_array('csv_column_count'))) rows;
select throws_ok($$select public.append_import_rows((select id from test_batch),1,(select rows from test_rows))$$,
 '22023','Import is not accepting rows','parsed rows require pinned metadata first');
select throws_ok($$select public.begin_import_stage((select id from test_batch),2,
 (select headers from test_input),'{}'::jsonb,'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '22023','Invalid import stage metadata','invalid mapping cannot start a stage');
select is((public.begin_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')->>'status'),
 'staging','metadata is pinned before first parsed page');
select is((public.begin_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')->>'expected_records')::integer,
 2,'exact stage-begin retry is idempotent');
select throws_ok($$select public.begin_import_stage((select id from test_batch),2,
 (select headers from test_input),(select jsonb_set(jsonb_set(mapping,'{student2Status}',mapping->'student3Status'),
   '{student3Status}',mapping->'student2Status') from test_input),
 'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '22023','Stage retry differs','changed mapping cannot resume even when early rows normalize identically');
select is((select count(*)::integer from public.audit_log where action='import.stage_started'
 and entity_id=(select id::text from test_batch)),1,'stage-begin retry did not duplicate audit');
select throws_ok($$select public.append_import_rows((select id from test_batch),1,
 '[{"record_no":2,"proposal":null,"problem_codes":[]}]'::jsonb)$$,
 '22023','Invalid staged row shape','missing raw cells cannot enter private raw table');
select is((public.append_import_rows((select id from test_batch),1,(select rows from test_rows))->>'stage_count')::integer,
 2,'two derived rows stage in order');
select is((public.append_import_rows((select id from test_batch),1,(select rows from test_rows))->>'stage_count')::integer,
 2,'identical row chunk retry is idempotent');
select throws_ok($$update import_private.import_raw set raw_cells=array['forged']
 where batch_id=(select id from test_batch) and record_no=2$$,'55000',
 'Import source and parsed rows are immutable','parsed raw cells cannot be rewritten');
select throws_ok($$update import_private.import_staging set proposal=null
 where batch_id=(select id from test_batch) and record_no=2$$,'55000',
 'Parsed proposal is immutable','a review action cannot replace parser output');
select throws_ok($$delete from import_private.import_raw where batch_id=(select id from test_batch)$$,
 '55000','Import source and parsed rows are immutable','raw DELETE is denied without maintenance scope');
select throws_ok($$delete from import_private.import_staging where batch_id=(select id from test_batch)$$,
 '55000','Import source and parsed rows are immutable','staging DELETE is denied without maintenance scope');
select set_config('import_private.delete_batch','e1000000-0000-4000-8000-000000000099',true);
select throws_ok($$delete from import_private.import_source_chunks where batch_id=(select id from test_batch)$$,
 '55000','Import source and parsed rows are immutable','postgres wrong-batch flag cannot delete source chunks');
select throws_ok($$delete from import_private.import_raw where batch_id=(select id from test_batch)$$,
 '55000','Import source and parsed rows are immutable','postgres wrong-batch flag cannot delete raw rows');
select throws_ok($$delete from import_private.import_staging where batch_id=(select id from test_batch)$$,
 '55000','Import source and parsed rows are immutable','postgres wrong-batch flag cannot delete staged rows');
select set_config('import_private.delete_batch','',true);

select throws_ok($$select public.append_import_rows((select id from test_batch),1,
 '[{"record_no":2,"raw_cells":["wrong"],"proposal":null,"problem_codes":[]}]'::jsonb)$$,
 '22023','Row retry differs','changed row retry cannot replace raw cells');
select throws_ok($$select public.finish_import_stage((select id from test_batch),2,
 (select headers from test_input),'{}'::jsonb,'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '22023','Invalid import stage metadata','missing explicit source mappings block stage finish');
select is((public.finish_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')->>'status'),
 'staged','review stage closes with explicit parser, mapping and date range');
select is((public.finish_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')->>'revision')::integer,
 (select revision from import_private.import_batches where id=(select id from test_batch)),
 'identical finish retry does not revise or duplicate data');
select is((public.list_import_rows((select id from test_batch),1,1,null,null,null)->>'total_count')::integer,
 2,'server counts all rows before pagination');
select is((public.list_import_rows((select id from test_batch),1,1,null,null,null)->>'next_cursor')::integer,
 2,'row pagination returns a real next cursor');
select is((public.list_import_rows((select id from test_batch),10,1,true,null,null)->>'total_count')::integer,
 1,'Needs review filter is server-side');
select is((public.get_import_row((select id from test_batch),3)->'raw_cells'->>0),
 'w','selected row detail returns ordered private cells');
select throws_ok($$select public.set_import_disposition((select id from test_batch),3,0,'skip',E' \n\t ')$$,
 '22023','Skip reason required','whitespace-only skip reason is refused');
select is((public.set_import_disposition((select id from test_batch),3,0,'skip','manual review')->>'revision')::integer,
 1,'skip reason and optimistic revision are recorded');
select is((public.get_import_batch((select id from test_batch))->>'skipped_count')::integer,
 1,'skip count comes from the server');
select throws_ok($$select public.set_import_disposition((select id from test_batch),3,0,'pending',null)$$,
 '40001','Import row changed; reload it','stale review revision is refused');
select is((public.set_import_disposition((select id from test_batch),3,1,'pending',null)->>'revision')::integer,
 2,'reset to pending clears skip reason and advances revision');
select is((public.get_import_batch((select id from test_batch))->>'skipped_count')::integer,
 0,'reset recomputes skip count without materialization');
select ok(not exists(select 1 from public.audit_log where entity in ('import_batches','import_staging')
 and detail::text like '%manual review%'),'audit holds metadata, not private reason or raw contents');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
select throws_ok($$select public.get_import_batch((select id from test_batch))$$,
 '42501','Import unavailable','another school admin cannot read the batch');
select throws_ok($$select public.list_import_rows((select id from test_batch),10,1,null,null,null)$$,
 '42501','Import unavailable','another school admin cannot list private rows');
select throws_ok($$select public.get_import_row((select id from test_batch),2)$$,
 '42501','Import unavailable','another school admin cannot read a raw row');
select throws_ok($$select public.set_import_disposition((select id from test_batch),3,2,'skip','forged')$$,
 '42501','Import unavailable','another school admin cannot mutate a row disposition');
select is((select revision from import_private.import_staging where batch_id=(select id from test_batch) and record_no=3),2,
 'foreign-org mutation denial leaves row unchanged');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);

-- Real authenticated role checks exercise every public entry point, not only
-- the initial upload screen. Each role gets all 11 denials before any mutation.
create temp table denied_rpc_calls(name,sql) as values
 ('begin_import_upload',$q$select public.begin_import_upload('e1000000-0000-4000-8000-000000000099','denied.csv',1,'teaching_feedback_csv',repeat('0',64))$q$),
 ('get_import_batch',$q$select public.get_import_batch((select id from test_batch))$q$),
 ('append_import_chunk',$q$select public.append_import_chunk((select id from test_batch),0,'YQ==')$q$),
 ('seal_import_upload',$q$select public.seal_import_upload((select id from test_batch),repeat('0',64))$q$),
 ('begin_import_stage',$q$select public.begin_import_stage((select id from test_batch),2,(select headers from test_input),(select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')$q$),
 ('append_import_rows',$q$select public.append_import_rows((select id from test_batch),1,(select rows from test_rows))$q$),
 ('finish_import_stage',$q$select public.finish_import_stage((select id from test_batch),2,(select headers from test_input),(select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')$q$),
 ('list_import_batches',$q$select public.list_import_batches(10,null,null)$q$),
 ('list_import_rows',$q$select public.list_import_rows((select id from test_batch),10,1,null,null,null)$q$),
 ('get_import_row',$q$select public.get_import_row((select id from test_batch),2)$q$),
 ('set_import_disposition',$q$select public.set_import_disposition((select id from test_batch),3,2,'skip','denied')$q$);
grant select on denied_rpc_calls,test_rows to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select throws_ok(sql,'42501','Import unavailable','teacher denied: '||name) from denied_rpc_calls order by name;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
select throws_ok(sql,'42501','Import unavailable','parent denied: '||name) from denied_rpc_calls order by name;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select throws_ok(sql,'42501','Import unavailable','student denied: '||name) from denied_rpc_calls order by name;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
select throws_ok(sql,'42501','Import unavailable','frozen admin denied: '||name) from denied_rpc_calls order by name;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
select throws_ok(sql,'42501','Import unavailable','foreign admin denied: '||name) from denied_rpc_calls
 where name not in ('begin_import_upload','list_import_batches') order by name;
select is((public.list_import_batches(10,null,null)->>'total_count')::integer,0,
 'foreign admin list cannot reveal another school batch');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
savepoint rls_probe;
grant usage on schema import_private to authenticated;
grant select on all tables in schema import_private to authenticated;
set local role authenticated;
select is((select count(*)::integer from import_private.import_batches),0,'RLS hides batch metadata even after accidental SELECT grant');
select is((select count(*)::integer from import_private.import_source_chunks),0,'RLS hides source bytes even after accidental SELECT grant');
select is((select count(*)::integer from import_private.import_raw),0,'RLS hides raw cells even after accidental SELECT grant');
select is((select count(*)::integer from import_private.import_staging),0,'RLS hides proposals even after accidental SELECT grant');
reset role;
rollback to rls_probe;

-- Private operator capabilities do not become public-admin capabilities.
set local role authenticated;
select throws_ok($$select import_private.retire_import_batch((select id from test_batch),'purge','deletion_request')$$,
 '42501',null,'authenticated admin cannot execute private lifecycle maintenance');
select set_config('import_private.delete_batch',(select id::text from test_batch),true);
select throws_ok($$delete from import_private.import_source_chunks where batch_id=(select id from test_batch)$$,
 '42501',null,'spoofing the transaction flag does not grant direct payload access');
reset role;
select set_config('import_private.delete_batch','',true);
-- Test defense in depth even if schema/table rights were accidentally granted.
savepoint privilege_probe;
grant usage on schema import_private to authenticated;
grant delete on import_private.import_source_chunks to authenticated;
create policy test_delete_probe on import_private.import_source_chunks for delete to authenticated using(true);
grant select on import_private.import_source_chunks to authenticated;
create policy test_select_probe on import_private.import_source_chunks for select to authenticated using(true);
grant execute on function import_private.retire_import_batch(uuid,text,text) to authenticated;
set local role authenticated;
select set_config('import_private.delete_batch',(select id::text from test_batch),true);
select throws_ok($$delete from import_private.import_source_chunks where batch_id=(select id from test_batch)$$,
 '55000','Import source and parsed rows are immutable','spoofed GUC cannot bypass postgres-only DELETE guard');
select throws_ok($$select import_private.retire_import_batch((select id from test_batch),'purge','deletion_request')$$,
 '42501','Import maintenance unavailable','invoker guard refuses an accidentally granted maintenance RPC');
reset role;
rollback to privilege_probe;
select throws_ok($$select import_private.retire_import_batch((select id from test_batch),'purge','private free text')$$,
 '22023','Invalid import maintenance request','operator reason is a bounded code, never audit free text');

-- Wrong pinned mapping/history can be discarded and restaged with the exact
-- same deterministic client key and bytes, preserving the immutable old record.
select is((import_private.retire_import_batch((select id from test_batch),'discard','incorrect_settings')->>'status'),
 'discarded','operator retires the canonical wrong-settings batch');
select is((select status from import_private.import_batches where id=(select id from duplicate_batch)),
 'discarded','linked duplicate is terminal too, so its key can be reused');
select is((select count(*)::integer from import_private.import_raw where batch_id=(select id from test_batch)),2,
 'discard retains immutable source and parsed evidence; it is not deletion');
select is((select count(*)::integer from public.audit_log where action='import.discarded'
 and entity_id in ((select id::text from test_batch),(select id::text from duplicate_batch))),2,
 'canonical and linked duplicate each get a metadata-only discard audit');
select is((import_private.retire_import_batch((select id from test_batch),'discard','incorrect_settings')->>'status'),
 'discarded','discard retry is idempotent');
select is((select count(*)::integer from public.audit_log where action='import.discarded'
 and entity_id in ((select id::text from test_batch),(select id::text from duplicate_batch))),2,
 'discard retry cannot duplicate audit');
select throws_ok($$select public.append_import_chunk((select id from test_batch),0,
 (select encode(source_bytes,'base64') from test_input))$$,'55000','Import is retired',
 'late identical chunk retry cannot mutate a discarded batch');
select throws_ok($$select public.append_import_rows((select id from test_batch),1,(select rows from test_rows))$$,
 '55000','Import is retired','late identical row retry cannot mutate a discarded batch');
select throws_ok($$select public.seal_import_upload((select id from test_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))$$,
 '55000','Import is retired','late seal cannot revive discarded metadata');
select throws_ok($$select public.set_import_disposition((select id from test_batch),3,2,'skip','late')$$,
 '55000','Import is retired','late review cannot mutate a discarded batch');
select throws_ok($$select public.begin_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '55000','Import is retired','late stage begin cannot refill discarded settings');
select throws_ok($$select public.finish_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '55000','Import is retired','late stage finish cannot revive a discarded batch');
create temp table corrected_batch as select (public.begin_import_upload(
 'e1000000-0000-4000-8000-000000000001','history.csv',
 (select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'id')::uuid id;
select isnt((select id from corrected_batch),(select id from test_batch),'same key creates a new batch after retirement');
select lives_ok($$select public.begin_import_upload('e1000000-0000-4000-8000-000000000001','history.csv',
 (select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))$$,
 'original key retry selects one active generation without an ambiguous row match');
select is((public.begin_import_upload('e1000000-0000-4000-8000-000000000001','history.csv',
 (select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'id')::uuid,
 (select id from corrected_batch),'original key retry returns corrected batch, not retired predecessor');
select public.append_import_chunk((select id from corrected_batch),0,(select encode(source_bytes,'base64') from test_input));
select is((public.seal_import_upload((select id from corrected_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'status'),
 'sealed','same source hash becomes canonical after retirement');
select is((public.begin_import_stage((select id from corrected_batch),2,(select headers from test_input),
 (select jsonb_set(jsonb_set(mapping,'{student2Status}',mapping->'student3Status'),
 '{student3Status}',mapping->'student2Status') from test_input),'normalizer-v2',date '2020-01-01',date '2026-09-25')->>'status'),
 'staging','corrected mapping, parser and history range can stage identical bytes');
select is((public.append_import_rows((select id from corrected_batch),1,(select rows from test_rows))->>'stage_count')::integer,
 2,'new batch accepts rows while original source remains immutable');
select is((select parser_version from import_private.import_batches where id=(select id from test_batch)),
 'normalizer-v1','old pinned parser metadata is unchanged by restaging');
create temp table third_batch as select (public.begin_import_upload(
 'e1000000-0000-4000-8000-000000000004','third.csv',
 (select octet_length(source_bytes) from test_input),'teaching_feedback_csv',
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'id')::uuid id;
select public.append_import_chunk((select id from third_batch),0,(select encode(source_bytes,'base64') from test_input));
select is((public.seal_import_upload((select id from third_batch),
 (select encode(extensions.digest(source_bytes,'sha256'),'hex') from test_input))->>'duplicate_of')::uuid,
 (select id from corrected_batch),'third identical source resolves to corrected canonical batch');

-- Purge erases raw private data and identifying metadata, but retains opaque
-- IDs/hashes/counts/audit. Linked duplicates cannot retain their old filenames.
select set_config('import_private.delete_batch','prior-operator-scope',true);
select is((import_private.retire_import_batch((select id from test_batch),'purge','deletion_request')->>'status'),
 'purged','operator purges a discarded batch and its linked duplicates');
select is(current_setting('import_private.delete_batch',true),'prior-operator-scope',
 'purge restores even a pre-existing transaction-local flag');
select set_config('import_private.delete_batch','',true);
select throws_ok($$select public.begin_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '55000','Import is retired','purged stage begin cannot refill erased settings');
select throws_ok($$select public.finish_import_stage((select id from test_batch),2,(select headers from test_input),
 (select mapping from test_input),'normalizer-v1',date '2021-10-14',date '2026-09-25')$$,
 '55000','Import is retired','purged stage finish reports retirement before missing metadata');
select throws_ok($$select public.set_import_disposition((select id from test_batch),3,2,'skip','late')$$,
 '55000','Import is retired','purged review reports retirement before missing row');
select is((select count(*)::integer from import_private.import_source_chunks where batch_id=(select id from test_batch)),0,
 'purge removes exact source bytes');
select is((select count(*)::integer from import_private.import_raw where batch_id=(select id from test_batch)),0,
 'purge removes raw cells');
select is((select count(*)::integer from import_private.import_staging where batch_id=(select id from test_batch)),0,
 'purge removes proposals, comments and review reasons');
select ok((select bool_and(status='purged' and source_name='[purged]' and headers is null and column_map is null
 and parser_version is null and discarded_at is not null and purged_at is not null)
 from import_private.import_batches where id in ((select id from test_batch),(select id from duplicate_batch))),
 'purged canonical and duplicate scrub source metadata but retain terminal records');
select is((select count(*)::integer from import_private.import_raw where batch_id=(select id from corrected_batch)),2,
 'purging the retired generation does not erase the separate corrected generation');
select is((public.list_import_rows((select id from test_batch),10,1,null,null,null)->>'total_count')::integer,0,
 'purged batch remains visible but exposes no rows');
select throws_ok($$select public.get_import_row((select id from test_batch),2)$$,
 '42501','Import row unavailable','purged row cannot be read');
select is((import_private.retire_import_batch((select id from test_batch),'purge','deletion_request')->>'status'),
 'purged','purge retry is idempotent');
select is((select count(*)::integer from public.audit_log where action='import.purged'
 and entity_id in ((select id::text from test_batch),(select id::text from duplicate_batch))),2,
 'purge retry does not duplicate audit');
select throws_ok($$delete from import_private.import_batches where id=(select id from test_batch)$$,
 '55000','Import batch metadata is retained','purged tombstone cannot be deleted');
select ok(not exists(select 1 from public.audit_log where action in ('import.purged','import.discarded')
 and (detail::text like '%history.csv%' or detail::text like '%manual review%' or detail ? 'source_name')),
 'maintenance audit contains no source name or free-form private content');

-- Abandoned partial uploads may be discarded or purged without a sealed hash.
create temp table abandoned_batch as select (public.begin_import_upload(
 'e1000000-0000-4000-8000-000000000003','abandoned.csv',2,'teaching_feedback_csv',repeat('0',64))->>'id')::uuid id;
select public.append_import_chunk((select id from abandoned_batch),0,'YQ==');
select is((import_private.retire_import_batch((select id from abandoned_batch),'discard','abandoned_upload')->>'status'),
 'discarded','unsealed partial upload can be discarded');
select is((import_private.retire_import_batch((select id from abandoned_batch),'purge','abandoned_upload')->>'status'),
 'purged','unsealed partial upload can be purged');
select is((select count(*)::integer from import_private.import_source_chunks where batch_id=(select id from abandoned_batch)),0,
 'abandoned payload is physically removed');
select isnt((public.begin_import_upload('e1000000-0000-4000-8000-000000000003','abandoned.csv',2,
 'teaching_feedback_csv',repeat('0',64))->>'id')::uuid,(select id from abandoned_batch),
 'same deterministic key can restart after purging an unsealed upload');
select is(pg_temp.non_import_snapshot(),(select value from before_import),
 'all session/log/attendance/pay table counts and row digests are unchanged by upload, review, discard, restage and purge');
select * from finish();
rollback;
select 'ROLLBACK_CONFIRMED|'||count(*) from import_private.import_batches
 where upload_key in ('e1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002',
  'e1000000-0000-4000-8000-000000000003','e1000000-0000-4000-8000-000000000004');
