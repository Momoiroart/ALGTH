-- Rule 40 sheet mirror: entirely synthetic school, source and rows, transaction rollback. Relief executes. Covers the
-- 40b/40e/40h/40i gate list: refusal while off and after a stop, the named-admin read (plain, frozen, revoked, teacher,
-- other school), reordered, changed, deleted and restored rows, every validation code with its row and column, worker
-- codes, mapping version, row limit, version rollback and collision, empty and large-deletion holds, accept (off,
-- stale, other school), rollback with its pause, repeat dedupe, the 30-day purge, run and audit rows without a cell
-- value, and 0 writes to operational tables.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(70);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('5e3e0000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create temporary table res(name text primary key, v jsonb not null);
grant all on res to authenticated, service_role;
create function pg_temp.v(p text) returns jsonb language sql stable as $$ select v from res where name=p $$;
create function pg_temp.snap(p text) returns uuid language sql stable as $$ select (v->>'snapshot_id')::uuid from res where name=p $$;
-- Synthetic rows in the given order: code is the key (column 1), then name and campus.
create function pg_temp.rows(p_keys text[]) returns jsonb language sql immutable as $$
 select coalesce(jsonb_agg(jsonb_build_object('code',k,'name','Synthetic room '||k,'campus','Synthetic campus') order by n),'[]'::jsonb)
 from unnest(p_keys) with ordinality u(k,n) $$;
-- One read of the synthetic source as the worker would send it (call as service_role).
create function pg_temp.ing(p_rows jsonb, p_rev bigint, p_code text default null, p_map int default 1) returns jsonb language sql as $$
 select public.ingest_sheet_snapshot('synthetic-rooms','poll',now(),p_map,p_rev,jsonb_array_length(p_rows),p_rows,p_code,null,null) $$;
-- The same read with the sheet row of each row (O51a): blank sheet rows are skipped, so these are not 1, 2, 3.
create function pg_temp.ingn(p_rows jsonb, p_rev bigint, p_nums int[]) returns jsonb language sql as $$
 select public.ingest_sheet_snapshot('synthetic-rooms','poll',now(),1,p_rev,jsonb_array_length(p_rows),p_rows,null,null,null,p_nums) $$;
create function pg_temp.sum(x jsonb) returns text language sql immutable as $$
 select concat_ws('/',x->>'state',coalesce(x->>'code','-'),coalesce(x->>'row','-'),coalesce(x->>'column','-')) $$;
create function pg_temp.keys(x jsonb) returns text language sql immutable as $$
 select coalesce(string_agg(e->>'key',',' order by n),'') from jsonb_array_elements(x) with ordinality t(e,n) $$;
-- Operational tables the sync must never write (40b).
create function pg_temp.fp() returns text language sql stable as $$
 select concat_ws(',',(select count(*) from public.orgs),(select count(*) from public.profiles),(select count(*) from public.user_roles),
  (select count(*) from public.classes),(select count(*) from public.sessions),(select count(*) from public.class_members),
  (select count(*) from public.attendance),(select count(*) from public.guardian_links),(select count(*) from public.student_profiles)) $$;

-- k(2) named viewer admin, k(3) teacher with a (useless) grant, k(11) admin without a grant, k(13) frozen admin with a
-- grant, k(14) admin whose grant was revoked, k(10) the other school's named viewer.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic sheet school'),(pg_temp.k(9),'Synthetic foreign sheet school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','sheet-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,10,11,13,14]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic sheet admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic sheet teacher','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active'),(pg_temp.k(11),pg_temp.k(1),'Synthetic plain admin','active'),
 (pg_temp.k(13),pg_temp.k(1),'Synthetic frozen admin','frozen'),(pg_temp.k(14),pg_temp.k(1),'Synthetic revoked admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(10),pg_temp.k(9),'admin'),(pg_temp.k(11),pg_temp.k(1),'admin'),(pg_temp.k(13),pg_temp.k(1),'admin'),(pg_temp.k(14),pg_temp.k(1),'admin');
insert into sheet_private.viewers(org_id,admin_id,revoked_at) values(pg_temp.k(1),pg_temp.k(2),null),(pg_temp.k(1),pg_temp.k(3),null),
 (pg_temp.k(9),pg_temp.k(10),null),(pg_temp.k(1),pg_temp.k(13),null),(pg_temp.k(1),pg_temp.k(14),now());
insert into sheet_private.sources(id,org_id,fields,key_field,mapping_version) values
 ('synthetic-rooms',pg_temp.k(1),array['code','name','campus'],'code',1),('foreign-rooms',pg_temp.k(9),array['code'],'code',1);
insert into res values('fp',to_jsonb(pg_temp.fp()));

-- The store is out of reach of every API role; the worker and purge functions are the service role's only.
select ok(not has_schema_privilege('authenticated','sheet_private','usage'),'authenticated cannot reach the mirror store');
select ok(not has_schema_privilege('anon','sheet_private','usage'),'anon cannot reach the mirror store');
select ok(not has_schema_privilege('service_role','sheet_private','usage'),'nor can the service role');
select ok(not has_function_privilege('authenticated','public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer,integer[])','execute')
  and not has_function_privilege('anon','public.ingest_sheet_snapshot(text,text,timestamptz,integer,bigint,integer,jsonb,text,integer,integer,integer[])','execute'),
 'only the service role may ingest');
select ok(not has_function_privilege('authenticated','public.purge_sheet_mirror()','execute'),'only the service role may purge');
select ok(not has_function_privilege('anon','public.sheet_mirror_sources()','execute')
  and not has_function_privilege('anon','public.rollback_sheet_source(text,uuid)','execute'),'anon cannot call the admin functions');

-- Off by default (40i, 40j): no school switch, then a school switch with the source still off.
set local role service_role;
select throws_ok($$select pg_temp.ing(pg_temp.rows(array['A1']),1)$$,'55000',null,'off: a read is refused with no school switch');
reset role;
insert into sheet_private.settings(org_id,enabled) values(pg_temp.k(1),true),(pg_temp.k(9),true);
set local role service_role;
select throws_ok($$select pg_temp.ing(pg_temp.rows(array['A1']),1)$$,'55000',null,'off: a read is refused while the source is off');
select throws_ok($$select public.ingest_sheet_snapshot('synthetic-rooms','poll',now(),1,1,1,'{}'::jsonb)$$,'22023',null,'rows that are not a list are refused');
reset role;
update sheet_private.sources set enabled=true;

-- 40e: named, active, same-school admins only.
select pg_temp.as_user(pg_temp.k(11));
select throws_ok($$select public.sheet_mirror_sources()$$,'42501',null,'an admin without a grant is refused');
reset role; select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.sheet_mirror_sources()$$,'42501',null,'a teacher is refused even with a grant');
reset role; select pg_temp.as_user(pg_temp.k(13));
select throws_ok($$select public.sheet_mirror_sources()$$,'42501',null,'a frozen admin with a grant is refused');
reset role; select pg_temp.as_user(pg_temp.k(14));
select throws_ok($$select public.sheet_mirror_sources()$$,'42501',null,'a revoked grant is refused');
reset role; select pg_temp.as_user(pg_temp.k(10));
select is((select string_agg(x->>'source_id',',') from jsonb_array_elements(public.sheet_mirror_sources()) x),'foreign-rooms',
 'the other school sees only its own source');
select throws_ok($$select public.sheet_mirror_rows('synthetic-rooms')$$,'P0002',null,'the other school cannot read this school''s rows');

-- First read, a reordered read, a deletion and the restore.
reset role; set local role service_role;
insert into res values('r1',pg_temp.ing(pg_temp.rows(array['A1','A2','A3','A4']),1));
select is(pg_temp.sum(pg_temp.v('r1'))||'/'||(pg_temp.v('r1')->>'changed'),'published/-/-/-/true','the first valid read is published');
reset role; select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.keys(public.sheet_mirror_rows('synthetic-rooms')->'rows'),'A1,A2,A3,A4','the named admin reads the rows in sheet order');
select is((select x->>'freshness'||'/'||(x->>'published_rows') from jsonb_array_elements(public.sheet_mirror_sources()) x),'fresh/4',
 'the source is fresh with 4 rows');
reset role; set local role service_role;
insert into res values('r2',pg_temp.ing(pg_temp.rows(array['A4','A3','A2','A1']),2));
select is(pg_temp.snap('r2')::text||'/'||(pg_temp.v('r2')->>'changed'),pg_temp.snap('r1')::text||'/false','a reordered sheet is the same content');
insert into res values('r3',pg_temp.ing(pg_temp.rows(array['A1','A2','A3']),3));
select is(pg_temp.sum(pg_temp.v('r3'))||'/'||(pg_temp.v('r3')->>'changed'),'published/-/-/-/true','one row of four deleted is published');
reset role; select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.keys(public.sheet_mirror_rows('synthetic-rooms')->'removed'),'A4','the deleted row is kept as a removed row');
reset role; set local role service_role;
insert into res values('r4',pg_temp.ing(pg_temp.rows(array['A1','A2','A3','A4']),4));
reset role; select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.keys(public.sheet_mirror_rows('synthetic-rooms')->'removed'),'','a row back in the sheet leaves the removed list');

-- 40h: validation. Nothing is published; the rows before the problem are kept with the run.
reset role; set local role service_role;
insert into res values('dup',pg_temp.ing(pg_temp.rows(array['A1','A2','A2','A3']),5));
select is(pg_temp.sum(pg_temp.v('dup')),'failed/ROW_DUPLICATE/3/1','a repeated key fails at its row and the key column');
insert into res values('dup2',pg_temp.ing(pg_temp.rows(array['A1','A2','A2','A3']),5));
select is(pg_temp.snap('dup2'),pg_temp.snap('dup'),'the same failure again reuses its kept snapshot');
insert into res values('miss',pg_temp.ing(pg_temp.rows(array['A1'])||'[{"code":"A2","campus":"Synthetic campus"}]'::jsonb,5));
select is(pg_temp.sum(pg_temp.v('miss')),'failed/ROW_FIELDS/2/2','a missing field fails at its row and column');
insert into res values('extra',pg_temp.ing('[{"code":"A1","name":"Synthetic room","campus":"Synthetic campus","phone":"x"}]'::jsonb,5));
select is(pg_temp.sum(pg_temp.v('extra')),'failed/ROW_FIELDS/1/-','a field outside the allow-list fails the row');
insert into res values('val',pg_temp.ing('[{"code":"A1","name":5,"campus":"Synthetic campus"}]'::jsonb,5));
select is(pg_temp.sum(pg_temp.v('val')),'failed/ROW_VALUE/1/2','a value that is not text fails at its column');
insert into res values('key',pg_temp.ing('[{"code":"a b","name":"Synthetic room","campus":"Synthetic campus"}]'::jsonb,5));
select is(pg_temp.sum(pg_temp.v('key')),'failed/ROW_KEY/1/1','an unreadable key fails at the key column');
insert into res values('sheetrow',pg_temp.ingn(pg_temp.rows(array['B1','B2','B2']),5,array[2,4,7]));
select is(pg_temp.sum(pg_temp.v('sheetrow')),'failed/ROW_DUPLICATE/7/1','O51a: a row code names the sheet row, not the place in the read');
reset role;
select is((select string_agg(t.position::text,',' order by t.position) from sheet_private.snapshot_rows t where t.snapshot_id=pg_temp.snap('sheetrow')),'2,4',
 'O51a: kept rows are stored at their sheet rows');
set local role service_role;
select throws_ok($$select pg_temp.ingn(pg_temp.rows(array['B1','B2']),5,array[2])$$,'22023',null,'a sheet row list of another length is refused');
select throws_ok($$select pg_temp.ingn(pg_temp.rows(array['B1','B2']),5,array[3,3])$$,'22023',null,'sheet rows that do not go up are refused');
insert into res values('worker',pg_temp.ing(pg_temp.rows(array['A1','A2']),5,'SOURCE_TIMEOUT'));
select is(pg_temp.sum(pg_temp.v('worker')),'failed/SOURCE_TIMEOUT/-/-','the worker''s own code fails the run');
insert into res values('fakehold',pg_temp.ing('[]'::jsonb,5,'EMPTY_REQUIRES_CONFIRMATION'));
select is(pg_temp.sum(pg_temp.v('fakehold')),'failed/EMPTY_REQUIRES_CONFIRMATION/-/-','a hold code sent by the worker is a failure, never a hold');
insert into res values('map',pg_temp.ing(pg_temp.rows(array['A1']),5,null,2));
select is(pg_temp.sum(pg_temp.v('map')),'failed/MAPPING_VERSION/-/-','a read under another mapping fails');
reset role; update sheet_private.sources set max_rows=5 where id='synthetic-rooms'; set local role service_role;
insert into res values('big',pg_temp.ing(pg_temp.rows(array['A1','A2','A3','A4','A5','A6']),5));
select is(pg_temp.sum(pg_temp.v('big')),'failed/SOURCE_ROWS/-/-','more rows than the source allows fails');
reset role; update sheet_private.sources set max_rows=1000 where id='synthetic-rooms'; set local role service_role;
insert into res values('back',pg_temp.ing(pg_temp.rows(array['A1','A2','A3','A4']),3));
select is(pg_temp.sum(pg_temp.v('back')),'failed/SOURCE_ROLLBACK/-/-','a revision below the high water fails');
insert into res values('coll',pg_temp.ing(pg_temp.rows(array['A1','A2','A3','A4','A5']),4));
select is(pg_temp.sum(pg_temp.v('coll')),'failed/SOURCE_VERSION_COLLISION/-/-','the same revision with other content fails');
reset role;
select is((select string_agg(t.id::text||':'||t.row_count,',' order by t.id) from sheet_private.snapshots t
  where t.id in (pg_temp.snap('dup'),pg_temp.snap('miss'),pg_temp.snap('worker'),pg_temp.snap('map'),pg_temp.snap('big'))),
 (select string_agg(x.id::text||':'||x.n,',' order by x.id) from (values(pg_temp.snap('dup'),2),(pg_temp.snap('miss'),1),
  (pg_temp.snap('worker'),2),(pg_temp.snap('map'),0),(pg_temp.snap('big'),0)) x(id,n)),
 'a failed snapshot keeps only the rows before the problem, and none under another mapping or over the limit');
select is((select published_id from sheet_private.sources where id='synthetic-rooms'),pg_temp.snap('r4'),'no failure moved the live copy');
select pg_temp.as_user(pg_temp.k(2));
select is((select x->>'freshness'||'/'||(x->>'last_code') from jsonb_array_elements(public.sheet_mirror_sources()) x),
 'stale/SOURCE_VERSION_COLLISION','after a failed read the source is stale with the last code');

-- 40h holds: an empty read and a read that removes at least half the rows wait for an admin.
reset role; set local role service_role;
insert into res values('empty',pg_temp.ing('[]'::jsonb,6));
select is(pg_temp.sum(pg_temp.v('empty')),'held/EMPTY_REQUIRES_CONFIRMATION/-/-','an empty read is held');
insert into res values('ld',pg_temp.ing(pg_temp.rows(array['A1','A2']),7));
select is(pg_temp.sum(pg_temp.v('ld')),'held/LARGE_DELETION_REQUIRES_CONFIRMATION/-/-','removing half the rows is held');
insert into res values('ld2',pg_temp.ing(pg_temp.rows(array['A2','A1']),7));
select is(pg_temp.snap('ld2'),pg_temp.snap('ld'),'the same hold again reuses its kept snapshot');
reset role; select pg_temp.as_user(pg_temp.k(2));
select is((select x->>'held'||'/'||(x->>'published_rows') from jsonb_array_elements(public.sheet_mirror_sources()) x),'2/4',
 'two holds wait and the live copy still has 4 rows');
select is((select x->>'state'||'/'||pg_temp.keys(x->'rows') from public.sheet_mirror_rows('synthetic-rooms',pg_temp.snap('ld')) x),'held/A1,A2',
 'the named admin can open a held copy');
reset role; select pg_temp.as_user(pg_temp.k(10));
select throws_ok(format('select public.accept_sheet_hold(%L)',pg_temp.snap('ld')),'P0002',null,'the other school cannot accept the hold');
reset role; select pg_temp.as_user(pg_temp.k(11));
select throws_ok(format('select public.accept_sheet_hold(%L)',pg_temp.snap('ld')),'42501',null,'an admin without a grant cannot accept');
reset role; update sheet_private.sources set enabled=false where id='synthetic-rooms'; select pg_temp.as_user(pg_temp.k(2));
select throws_ok(format('select public.accept_sheet_hold(%L)',pg_temp.snap('ld')),'55000',null,'a hold cannot be accepted while the source is off');
reset role; update sheet_private.sources set enabled=true where id='synthetic-rooms'; select pg_temp.as_user(pg_temp.k(2));
insert into res values('acc',public.accept_sheet_hold(pg_temp.snap('ld')));
select is((pg_temp.v('acc')->>'removed')||'/'||pg_temp.keys(public.sheet_mirror_rows('synthetic-rooms')->'rows')||'/'||
  pg_temp.keys(public.sheet_mirror_rows('synthetic-rooms')->'removed'),'2/A1,A2/A3,A4','accepting publishes the hold and keeps the removed rows');
select throws_ok(format('select public.accept_sheet_hold(%L)',pg_temp.snap('empty')),'40001',null,'a hold made from an older live copy is out of date');

-- 40i purge: removed rows and earlier copies past 30 days go; the live copy and held or failed copies stay.
reset role;
insert into res values('kept',to_jsonb((select count(*) from sheet_private.snapshots where state in ('held','failed'))));
update sheet_private.removed_rows set expires_at=now()-interval '1 day';
update sheet_private.snapshots set expires_at=now()-interval '1 day' where id<>pg_temp.snap('r4');
set local role service_role;
select is(public.purge_sheet_mirror(),'{"removed_rows": 2, "snapshots": 2}'::jsonb,'the purge removes 2 removed rows and the 2 expired earlier copies');
reset role;
select is((select count(*) from sheet_private.snapshots where state in ('held','failed'))::text||'/'||
  (select count(*) from sheet_private.snapshots where id in (pg_temp.snap('ld'),pg_temp.snap('r4'))),(pg_temp.v('kept')#>>'{}')||'/2',
 'held and failed copies, the live copy and the unexpired copy stay');

-- 40i rollback: one admin action, no read, and the source pauses.
select pg_temp.as_user(pg_temp.k(2));
insert into res values('rb',public.rollback_sheet_source('synthetic-rooms',pg_temp.snap('r4')));
select is((pg_temp.v('rb')->>'enabled')||'/'||pg_temp.keys(public.sheet_mirror_rows('synthetic-rooms')->'rows'),'false/A1,A2,A3,A4',
 'rollback brings back the earlier copy and turns the source off');
select is((select x->>'freshness' from jsonb_array_elements(public.sheet_mirror_sources()) x),'paused','the source shows as paused');
select throws_ok($$select public.rollback_sheet_source('synthetic-rooms',gen_random_uuid())$$,'P0002',null,'an unknown copy cannot be rolled back to');
select throws_ok(format('select public.rollback_sheet_source(%L,%L)','synthetic-rooms',pg_temp.snap('r1')),'P0002',null,'a purged copy cannot be rolled back to');
reset role; set local role service_role;
select throws_ok($$select pg_temp.ing(pg_temp.rows(array['A1']),8)$$,'55000',null,'after a rollback the next read is refused until Owner SQL');
reset role;
select is((select high_water from sheet_private.sources where id='synthetic-rooms'),7::bigint,'the rollback keeps the high water');

-- 40i kill switch: one admin stops the whole school.
update sheet_private.sources set enabled=true where id='synthetic-rooms';
select pg_temp.as_user(pg_temp.k(2));
select is(public.stop_sheet_sync(null),'{"stopped": "all"}'::jsonb,'a named admin stops the whole school');
reset role;
select ok(not sheet_private.enabled(pg_temp.k(1)) and sheet_private.enabled(pg_temp.k(9)),'only this school''s switch is off');
set local role service_role;
select throws_ok($$select pg_temp.ing(pg_temp.rows(array['A1']),8)$$,'55000',null,'after a stop the next read is refused');
reset role; select pg_temp.as_user(pg_temp.k(2));
select is(public.stop_sheet_sync('synthetic-rooms'),'{"stopped": "synthetic-rooms"}'::jsonb,'a named admin stops one source');

-- 40i run records: every read and action, no cell value.
select is((select string_agg(distinct x->>'kind',',' order by x->>'kind') from jsonb_array_elements(public.sheet_mirror_runs('synthetic-rooms',200)) x),
 'accept-held,poll,rollback','reads, the accepted hold and the rollback each leave a run');
select is((select count(*) from jsonb_array_elements(public.sheet_mirror_runs('synthetic-rooms',200)))::integer,22,'one run per kept read (20), the accepted hold and the rollback; refused calls leave none');
select throws_ok($$select public.sheet_mirror_runs('synthetic-rooms',0)$$,'22023',null,'a run list limit outside 1-200 is refused');
reset role;
select ok(not exists(select 1 from sheet_private.runs r where to_jsonb(r)::text like '%Synthetic room%'),'no run row holds a cell value');
select is((select string_agg(a.action,',' order by a.action) from public.audit_log a where a.org_id=pg_temp.k(1) and a.action like 'sheet.%'),
 'sheet.hold_accepted,sheet.rolled_back,sheet.stopped,sheet.stopped','each admin action leaves one audit row');
select ok(not exists(select 1 from public.audit_log a where a.action like 'sheet.%' and a.detail::text like '%Synthetic%'),'no audit row holds a cell value');
select is(pg_temp.fp(),pg_temp.v('fp')#>>'{}','0 writes to organisations, people, roles, classes, sessions, memberships, attendance or links');

select * from finish();
rollback;
