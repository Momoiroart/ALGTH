begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Source, raw and proposal tables are private even before their RLS deny-all policies apply.
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='import_private' and c.relname in
 ('import_batches','import_source_chunks','import_raw','import_staging') and c.relrowsecurity),4,
 'all four import tables have RLS enabled');
select ok(not has_schema_privilege('authenticated','import_private','usage')
 and not has_schema_privilege('service_role','import_private','usage'),'import schema is private');
select ok(not has_table_privilege('authenticated','import_private.import_raw','select')
 and not has_table_privilege('authenticated','import_private.import_staging','insert')
 and not has_table_privilege('service_role','import_private.import_source_chunks','select'),
 'no direct raw, proposal or source access');
select ok(has_function_privilege('authenticated','public.begin_import_upload(uuid,text,integer,text,text)','execute')
 and has_function_privilege('authenticated','public.list_import_rows(uuid,integer,integer,boolean,text,text)','execute')
 and not has_function_privilege('anon','public.begin_import_upload(uuid,text,integer,text,text)','execute')
 and not has_function_privilege('service_role','public.begin_import_upload(uuid,text,integer,text,text)','execute'),
 'authenticated RPC only; anon and service role cannot call');
select is((select count(*)::integer from pg_proc where oid in
 ('public.begin_import_upload(uuid,text,integer,text,text)'::regprocedure,
  'public.append_import_chunk(uuid,integer,text)'::regprocedure,
  'public.seal_import_upload(uuid,text)'::regprocedure,
  'public.begin_import_stage(uuid,integer,text[],jsonb,text,date,date)'::regprocedure,
  'public.append_import_rows(uuid,integer,jsonb)'::regprocedure,
  'public.finish_import_stage(uuid,integer,text[],jsonb,text,date,date)'::regprocedure,
  'public.set_import_disposition(uuid,integer,integer,text,text)'::regprocedure)
 and prosecdef and proconfig=array['search_path=pg_catalog']),7,'write RPCs are fixed-path security definers');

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
select is((public.list_import_batches(10,null,null)->>'total_count')::integer,2,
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
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select is((select count(*)::integer from public.sessions where id::text like 'e100%'),0,
 'staging created no sessions');
select is((select count(*)::integer from public.teaching_logs where id::text like 'e100%'),0,
 'staging created no teaching logs or pay');
select is((select count(*)::integer from public.attendance where log_id::text like 'e100%'),0,
 'staging created no attendance');
select * from finish();
rollback;
select 'ROLLBACK_CONFIRMED|'||count(*) from import_private.import_batches
 where upload_key in ('e1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002');
