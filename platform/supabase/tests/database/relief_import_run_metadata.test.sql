begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief, 6 Oct 2026: 20261005120000_import_run_metadata (CLAUDE 045b9bb0)
-- Runtime checks of the labelled import path: receipts, top-ups, import_operational_courses, import_class_metadata,
-- import_class_sessions, the close gate and undo. Seed people: 1 admin of school A, 2 and 3 teachers of school A,
-- 8 admin of school B. Synthetic fixtures only: classes rimd-a .. rimd-f and rimd-z, 'Demo Course rimd ...' courses,
-- d1.../d2... course ids. Everything rolls back.
--
-- Time: the whole file is one transaction, so now() never moves and every receipt and meeting made here would share
-- one created_at. Undo compares those times ("a meeting booked at or after the receipt", "another run's newer
-- receipt"), so the fixtures place time by hand: meetings that existed before a label are inserted two days old, and
-- pg_temp.age_receipts moves the older top-up's receipts one hour back (the receipts' own UPDATE trigger is switched
-- off for that one statement only; section 3h proves the trigger while it is on). Order kept: the old meeting (two
-- days), run A's receipts (two hours), the first top-up's (one hour), then the second top-up's and the late meeting.

-- 0. Helpers.
create temp table refusals(n serial primary key, state text, msg text);
-- Runs one statement that returns one jsonb value as seed user N under an API role. A refusal comes back as
-- {"sqlstate","message"} and its MESSAGE_TEXT is kept for section 7.
create function pg_temp.act(p_who integer, p_sql text, p_role text default 'authenticated') returns jsonb language plpgsql as $t$
declare v jsonb; v_state text; v_msg text;
begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000000'||p_who,true);
 begin
  execute format('set local role %I', p_role);
  execute p_sql into v;
  reset role;
  return v;
 exception when others then
  get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text;
 end;
 insert into refusals(state,msg) values (v_state,v_msg);
 return jsonb_build_object('sqlstate',v_state,'message',v_msg);
end $t$;
-- As act, then reads p_check (one jsonb value) as postgres, then rolls both back.
create function pg_temp.probe(p_who integer, p_sql text, p_check text) returns jsonb language plpgsql as $t$
declare v jsonb; v_check jsonb; v_msg text;
begin
 begin
  v := pg_temp.act(p_who, p_sql);
  execute p_check into v_check;
  raise exception using errcode='RLBCK', message=jsonb_build_object('call',v,'check',v_check)::text;
 exception when sqlstate 'RLBCK' then
  get stacked diagnostics v_msg = message_text;
 end;
 return v_msg::jsonb;
end $t$;
-- One statement as postgres, always rolled back: 'ok' or its SQLSTATE and text.
create function pg_temp.rolled(p_sql text) returns text language plpgsql as $t$
declare v_state text; v_msg text;
begin
 begin
  execute p_sql;
  raise exception using errcode='RLBCK', message='ok';
 exception when others then
  get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text;
 end;
 if v_state='RLBCK' then return 'ok'; end if;
 return v_state||' '||v_msg;
end $t$;
create function pg_temp.j(p_key text) returns jsonb language sql as $t$ select current_setting('test.'||p_key)::jsonb $t$;
create function pg_temp.run(p_key text) returns uuid language sql as $t$ select current_setting('test.'||p_key)::uuid $t$;
create function pg_temp.org() returns uuid language sql as $t$ select '11111111-1111-4111-8111-111111111111'::uuid $t$;
create function pg_temp.cls(p_code text) returns uuid language sql as $t$
 select id from public.classes where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:'||p_code $t$;
create function pg_temp.c(p_n integer) returns uuid language sql as $t$ select ('d1000000-0000-4000-8000-0000000000c'||p_n)::uuid $t$;
create function pg_temp.room(p_n integer) returns uuid language sql as $t$ select ('b1000000-0000-4000-8000-00000000000'||p_n)::uuid $t$;
create function pg_temp.h(p_c text) returns text language sql as $t$ select repeat(p_c,64) $t$;
create function pg_temp.begin_run(p_plan text, p_window text, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select to_jsonb(public.begin_migration_run(%L,%L::jsonb,%L::date,%L,%L))', repeat(p_plan,64),
  jsonb_build_array(jsonb_build_object('role','classdb','sha256',repeat('b',64))), '2026-10-06', p_window, '00000000000000f1')) $t$;
create function pg_temp.topup(p_parent uuid, p_plan text, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select to_jsonb(public.begin_migration_topup(%L,%L,%L))', p_parent, repeat(p_plan,64), '00000000000000f1')) $t$;
create function pg_temp.close(p_run uuid, p_status text, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select to_jsonb(public.close_migration_run(%L,%L,%L)::text)', p_run, p_status, '{}')) $t$;
create function pg_temp.undo(p_run uuid, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select public.undo_migration_run(%L)', p_run)) $t$;
create function pg_temp.meta(p_run uuid, p_rows jsonb, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select public.import_class_metadata(%L,%L::jsonb)', p_run, p_rows)) $t$;
create function pg_temp.courses(p_run uuid, p_rows jsonb, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select public.import_operational_courses(%L,%L::jsonb)', p_run, p_rows)) $t$;
create function pg_temp.sessions(p_run uuid, p_class uuid, p_who integer default 1) returns jsonb language sql as $t$
 select pg_temp.act(p_who, format('select public.import_class_sessions(%L,%L,%L::date,%L::date)', p_run, p_class, '2027-03-01', '2027-03-14')) $t$;
-- An admin's own edit in the app: one expression, its result as text.
create function pg_temp.adm(p_expr text) returns jsonb language sql as $t$ select pg_temp.act(1, format('select to_jsonb((%s)::text)', p_expr)) $t$;
create function pg_temp.crow(p_row integer, p_id uuid, p_name text) returns jsonb language sql as $t$
 select jsonb_build_object('row',p_row,'course_id',p_id,'name',p_name,'kind','local','restrict_teachers',false,'teachers','[]'::jsonb) $t$;
create function pg_temp.link(p_course uuid, p_expected uuid) returns jsonb language sql as $t$
 select jsonb_build_object('action','link','course_id',p_course,'expected_course',p_expected) $t$;
create function pg_temp.det(p_room uuid, p_round integer, p_colour text, p_revision bigint) returns jsonb language sql as $t$
 select jsonb_build_object('action','set','room_id',p_room,'round',p_round,'colour',p_colour,'expected_revision',p_revision) $t$;
create function pg_temp.un() returns jsonb language sql as $t$ select '{"action":"unmapped"}'::jsonb $t$;
-- A metadata row; a SQL NULL step is left out of the row.
create function pg_temp.mrow(p_row integer, p_class uuid, p_hash text, p_course jsonb default null, p_details jsonb default null) returns jsonb language sql as $t$
 select jsonb_build_object('row',p_row,'class_id',p_class,'decision_sha256',repeat(p_hash,64))
  || case when p_course is null then '{}'::jsonb else jsonb_build_object('course',p_course) end
  || case when p_details is null then '{}'::jsonb else jsonb_build_object('details',p_details) end $t$;
create function pg_temp.page(variadic p_rows jsonb[]) returns jsonb language sql as $t$ select to_jsonb(p_rows) $t$;
-- What a class holds now.
create function pg_temp.state(p_class uuid) returns jsonb language sql as $t$
 select jsonb_build_object('course',(select cc.course_id from public.class_operational_courses cc where cc.class_id=p_class),
  'room',d.default_room_id,'round',d.current_round,'colour',d.colour,'revision',d.revision)
 from (select 1) one left join public.class_operations_details d on d.class_id=p_class $t$;
create function pg_temp.st(p_course uuid, p_room uuid, p_round integer, p_colour text, p_revision bigint) returns jsonb language sql as $t$
 select jsonb_build_object('course',p_course,'room',p_room,'round',p_round,'colour',p_colour,'revision',p_revision) $t$;
create function pg_temp.receipts(p_run uuid, p_class uuid default null) returns integer language sql as $t$
 select count(*)::integer from import_private.migration_run_steps s where s.run_id=p_run and (p_class is null or s.class_id=p_class) $t$;
create function pg_temp.receipt(p_run uuid, p_step text, p_class uuid) returns jsonb language sql as $t$
 select jsonb_build_object('outcome',s.outcome)||s.result from import_private.migration_run_steps s where s.run_id=p_run and s.step=p_step and s.class_id=p_class $t$;
create function pg_temp.keys(p jsonb) returns text language sql as $t$ select coalesce(string_agg(k,',' order by k),'') from jsonb_object_keys(p) k $t$;
create function pg_temp.one_error(p_state text) returns jsonb language sql as $t$
 select jsonb_build_array(jsonb_build_object('row',1,'sqlstate',p_state,'constraint',null)) $t$;
create function pg_temp.mkclasses(p_run uuid, variadic p_codes text[]) returns jsonb language sql as $t$
 select pg_temp.act(1, format('select public.import_classes(%L,%L::jsonb)', p_run, (select jsonb_agg(
  jsonb_build_object('row',t.n,'source_ref','classdb:'||t.code,'name',t.code||' · Demo Course · Sat 10:00','teacher_ref','app:00000000000d0a01',
   'learning_platform','algonova','code',t.code,'branch','Demo Branch','starts_on','2026-10-03')
  || case when t.code='rimd-d' then jsonb_build_object('weekly_pattern',jsonb_build_array(jsonb_build_object('day',6,'start','10:00','minutes',90,
    'room_id',pg_temp.room(4)))) else '{}'::jsonb end order by t.n) from unnest(p_codes) with ordinality t(code,n)))) $t$;
create function pg_temp.counts() returns jsonb language sql as $t$
 select jsonb_build_object('meetings',(select count(*) from public.sessions),'accounts',(select count(*) from auth.users),
  'profiles',(select count(*) from public.profiles),'rooms',(select count(*) from public.rooms),'classes',(select count(*) from public.classes)) $t$;
create function pg_temp.age_receipts(p_run uuid, p_by interval) returns integer language plpgsql as $t$
declare v_n integer;
begin
 alter table import_private.migration_run_steps disable trigger migration_run_steps_final;
 update import_private.migration_run_steps set created_at=created_at-p_by where run_id=p_run;
 get diagnostics v_n = row_count;
 alter table import_private.migration_run_steps enable trigger migration_run_steps_final;
 return v_n;
end $t$;
create function pg_temp.undone(p_restored integer, p_changed integer, p_dependent integer, p_blocked integer, p_courses integer, p_kept integer,
 p_classes integer default 0) returns jsonb language sql as $t$
 select jsonb_build_object('classes',p_classes,'rooms',0,'links',0,'people','[]'::jsonb,'restored',p_restored,'kept_changed',p_changed,
  'kept_dependent',p_dependent,'kept_blocked',p_blocked,'courses',p_courses,'courses_kept',p_kept) $t$;

-- ---------------------------------------------------------------------------------------------------------------
-- 1. Privileges (static).
select ok(not has_function_privilege(r,f,'execute'), r||' cannot execute '||f)
 from unnest(array['anon','service_role']) r cross join unnest(array['public.begin_migration_topup(uuid,text,text)',
  'public.import_operational_courses(uuid,jsonb)','public.import_class_metadata(uuid,jsonb)',
  'public.import_class_sessions(uuid,uuid,date,date,text,text,text[],date[],boolean)']) f;
select ok(has_function_privilege('authenticated',f,'execute'), 'a signed-in browser may call '||f)
 from unnest(array['public.begin_migration_topup(uuid,text,text)','public.import_operational_courses(uuid,jsonb)',
  'public.import_class_metadata(uuid,jsonb)','public.import_class_sessions(uuid,uuid,date,date,text,text,text[],date[],boolean)']) f;
select is((select coalesce(string_agg(p.proname,',' order by p.proname),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where ((n.nspname='public' and p.proname in ('begin_migration_topup','import_operational_courses','import_class_metadata','import_class_sessions',
    'close_migration_run','undo_migration_run')) or (n.nspname='import_private' and p.proname in ('open_run','open_run_or_topup')))
   and (not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog'])),'',
 'the four new RPCs, close, undo and the two run openers are fixed-path security definers');
select is((select count(*)::integer from unnest(array['anon','authenticated','service_role']) r
  cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
  where has_table_privilege(r,'import_private.migration_run_steps',p)),0,
 'no API role has any privilege on the receipts table');
select is((select count(*)::integer from information_schema.role_table_grants where table_schema='import_private' and table_name='migration_run_steps'
  and grantee in ('anon','authenticated','service_role','PUBLIC')),0,'the receipts table has no grant to an API role or to PUBLIC');
select ok((select relrowsecurity from pg_class where oid='import_private.migration_run_steps'::regclass)
  and not exists(select 1 from pg_policies where schemaname='import_private' and tablename='migration_run_steps'),
 'row level security is on for the receipts table, with no policy');
select is((select count(*)::integer from unnest(array['anon','authenticated','service_role']) r
  cross join unnest(array['import_private.reject_step_change()','import_private.guard_topup_item()','import_private.open_run_or_topup(uuid,uuid)',
   'import_private.open_run(uuid,uuid)']) f where has_function_privilege(r,f,'execute')),0,
 'no API role can execute the private receipt, top-up and run-opening functions');

-- ---------------------------------------------------------------------------------------------------------------
-- 2. A run with no receipts closes as before (today's CLI). It also gives "another applied run" for section 4.
select set_config('test.z', pg_temp.begin_run('a','RIMD0')#>>'{}', true);
select is(pg_temp.act(1, format('select public.import_link_teachers(%L,%L::jsonb)', pg_temp.run('z'),
  '[{"row":1,"email":"demo.teacher.a@example.test","ref":"app:00000000000d0a01"}]'))->>'linked','1','fixture: run Z links the teacher');
select is(pg_temp.mkclasses(pg_temp.run('z'),'rimd-z')->>'created','1','fixture: run Z creates class rimd-z');
select is(pg_temp.close(pg_temp.run('z'),'applied'),'""'::jsonb,'a run with no receipts closes applied as before (no labelling gate)');
select is((select status from import_private.migration_runs where id=pg_temp.run('z')),'applied','run Z is applied');

-- ---------------------------------------------------------------------------------------------------------------
-- 3. An ordinary run on the labelled path: run A with classes rimd-a .. rimd-f.
select set_config('test.a', pg_temp.begin_run('b','RIMD1')#>>'{}', true);
select is(pg_temp.mkclasses(pg_temp.run('a'),'rimd-a','rimd-b','rimd-c','rimd-d','rimd-e','rimd-f')->>'created','6','fixture: run A creates six classes');
-- A meeting that existed before any label (two days old), so a later restore is not held back by it.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,created_at)
select 'e0000000-0000-4000-8000-0000000d0a01',pg_temp.org(),pg_temp.cls('rimd-a'),pg_temp.room(1),'00000000-0000-4000-8000-000000000002',
 '2027-01-09 03:00+00','2027-01-09 04:30+00',now()-interval '2 days';
-- Another school's catalog course.
insert into public.operational_courses(id,org_id,name,kind) values('d2000000-0000-4000-8000-0000000000c1','22222222-2222-4222-8222-222222222222','Demo Course rimd other','local');

-- 3a. A teacher is refused before any input is read; the other school's admin never reaches this school's run.
select is(pg_temp.act(2,q)->>'sqlstate','42501','a teacher gets 42501 before any input error: '||label)
 from (values
  ('import_class_metadata with a malformed page',format($$select public.import_class_metadata(%L,'"not a page"'::jsonb)$$,pg_temp.run('a'))),
  ('import_operational_courses with a malformed page',format($$select public.import_operational_courses(%L,'{"row":"x"}'::jsonb)$$,pg_temp.run('a'))),
  ('begin_migration_topup with a malformed plan hash',format($$select to_jsonb(public.begin_migration_topup(%L,'XYZ','nope'))$$,pg_temp.run('a'))),
  ('import_class_sessions with NULL dates',format($$select public.import_class_sessions(%L,%L,null,null)$$,pg_temp.run('a'),pg_temp.cls('rimd-a')))) t(label,q);
select is(pg_temp.act(8,q)->>'sqlstate','42501','the other school''s admin with this school''s run id is refused (42501): '||label)
 from (values
  ('import_class_metadata',format('select public.import_class_metadata(%L,%L::jsonb)',pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-a'),'1',pg_temp.un(),pg_temp.un())))),
  ('import_operational_courses',format('select public.import_operational_courses(%L,%L::jsonb)',pg_temp.run('a'),pg_temp.page(pg_temp.crow(1,pg_temp.c(9),'Demo Course rimd nine')))),
  ('import_class_sessions',format('select public.import_class_sessions(%L,%L,%L::date,%L::date)',pg_temp.run('a'),pg_temp.cls('rimd-a'),'2027-03-01','2027-03-14')),
  ('begin_migration_topup on this school''s applied run',format('select to_jsonb(public.begin_migration_topup(%L,%L,%L))',pg_temp.run('z'),repeat('7',64),'00000000000000f1')),
  ('close_migration_run',format($$select to_jsonb(public.close_migration_run(%L,'failed','{}')::text)$$,pg_temp.run('a'))),
  ('undo_migration_run',format('select public.undo_migration_run(%L)',pg_temp.run('a')))) t(label,q);
select is(array[pg_temp.receipts(pg_temp.run('a')),(select count(*)::integer from public.operational_courses where id=pg_temp.c(9)),
  (select count(*)::integer from import_private.migration_runs where parent_run_id is not null)],array[0,0,0],
 'those refused calls wrote no receipt, no course and no top-up');

-- 3b. Catalog courses of the run.
select set_config('test.r', pg_temp.courses(pg_temp.run('a'),pg_temp.page(pg_temp.crow(1,pg_temp.c(1),'Demo Course rimd one'),
 pg_temp.crow(2,pg_temp.c(2),'Demo Course rimd two'),pg_temp.crow(3,pg_temp.c(3),'Demo Course rimd three')))::text, true);
select is(pg_temp.j('r')-'courses','{"created":3,"existing":0,"errors":[]}'::jsonb,'import_operational_courses creates three catalog courses');
select is(pg_temp.j('r')->'courses'->0,jsonb_build_object('row',1,'id',pg_temp.c(1),'created',true,'replayed',false),'a created course answers row, id, created true, replayed false');
select is((select count(*)::integer from import_private.migration_run_items where run_id=pg_temp.run('a') and entity='course'),3,'each created course is a course item of the run');
select is(pg_temp.courses(pg_temp.run('a'),pg_temp.page(pg_temp.crow(1,pg_temp.c(1),'Demo Course rimd one')))->'courses'->0,
 jsonb_build_object('row',1,'id',pg_temp.c(1),'created',true,'replayed',true),'the same course row sent again answers created true, replayed true (a lost reply)');
select is(pg_temp.courses(pg_temp.run('a'),pg_temp.page(pg_temp.crow(1,pg_temp.c(1),'Demo Course rimd renamed')))->'errors',pg_temp.one_error('40001'),
 'another payload on a course that exists is a 40001 row error');
select is((select name||'/'||revision from public.operational_courses where id=pg_temp.c(1)),'Demo Course rimd one/1','... and the course keeps its name and revision');
select is(pg_temp.courses(pg_temp.run('a'),pg_temp.page(pg_temp.crow(1,pg_temp.c(7),'Demo Course rimd seven'),
  pg_temp.crow(2,upper(pg_temp.c(7)::text)::uuid,'Demo Course rimd seven b')||jsonb_build_object('course_id',upper(pg_temp.c(7)::text)))),
 '{"sqlstate":"22023","message":"Invalid course rows"}'::jsonb,'a course page that repeats an id in mixed case is refused whole');
select set_config('test.r', pg_temp.courses(pg_temp.run('a'),pg_temp.page(pg_temp.crow(1,'d2000000-0000-4000-8000-0000000000c1','Demo Course rimd taken')))::text, true);
select ok(jsonb_array_length(pg_temp.j('r')->'errors')=1 and (pg_temp.j('r')->>'created')::integer=0 and pg_temp.keys(pg_temp.j('r')->'errors'->0)='constraint,row,sqlstate',
 'a course id that belongs to the other school is a row error (row, sqlstate, constraint only)');
select is((select org_id::text||'/'||name||'/'||revision from public.operational_courses where id='d2000000-0000-4000-8000-0000000000c1'),
 '22222222-2222-4222-8222-222222222222/Demo Course rimd other/1','... and the other school''s course is not written');
select is((select count(*)::integer from import_private.migration_run_items where entity='course' and entity_id='d2000000-0000-4000-8000-0000000000c1'),0,
 '... and it is no item of this run');

-- 3c. Metadata shape refusals. Each is a row error 22023 with no write; rimd-f has no receipt afterwards.
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(r))->'errors',pg_temp.one_error('22023'),'a metadata row is refused (22023 row error): '||label)
 from (values
  ('an extra key in course',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',pg_temp.link(pg_temp.c(1),null)||'{"name":"x"}',null)),
  ('an extra key in details',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,pg_temp.det(null,1,null,0)||'{"note":"x"}')),
  ('an extra key beside unmapped',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1','{"action":"unmapped","course_id":null}',null)),
  ('colour #GGGGGG',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,pg_temp.det(null,1,'#GGGGGG',0))),
  ('round 0',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,pg_temp.det(null,0,null,0))),
  ('round 10000',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,pg_temp.det(null,10000,null,0))),
  ('round 5.5',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,pg_temp.det(null,1,null,0)||'{"round":5.5}')),
  ('a missing expected_revision',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,pg_temp.det(null,1,null,0)-'expected_revision')),
  ('a missing expected_course',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',pg_temp.link(pg_temp.c(1),null)-'expected_course',null)),
  ('neither step',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',null,null)),
  ('an upper-case decision hash',pg_temp.mrow(1,pg_temp.cls('rimd-f'),'A',pg_temp.un(),null))) t(label,r);
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-f'),'1',pg_temp.un(),null)||'{"name":"x"}')),
 '{"sqlstate":"22023","message":"Invalid page"}'::jsonb,'a key outside the row allow-list refuses the whole page');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-e'),'1',pg_temp.un(),pg_temp.un()),
  pg_temp.mrow(2,pg_temp.cls('rimd-f'),'1',pg_temp.un(),pg_temp.un())||jsonb_build_object('class_id',upper(pg_temp.cls('rimd-e')::text)))),
 '{"sqlstate":"22023","message":"Invalid metadata rows"}'::jsonb,'a page that repeats a class id in mixed case is refused whole');
select is(array[pg_temp.receipts(pg_temp.run('a')),(select count(*)::integer from public.class_operational_courses where class_id=pg_temp.cls('rimd-f')),
  (select count(*)::integer from public.class_operations_details where class_id=pg_temp.cls('rimd-f'))],array[0,0,0],
 'no refused shape wrote a receipt, a course link or details');

-- 3d. Scope: another school's class, another school's course, a class no run created.
select set_config('test.r', pg_temp.meta(pg_temp.run('a'),pg_temp.page(
 pg_temp.mrow(1,'c2000000-0000-4000-8000-000000000001','1',pg_temp.link(pg_temp.c(1),null),pg_temp.det(null,1,null,0)),
 pg_temp.mrow(2,pg_temp.cls('rimd-f'),'1',pg_temp.link('d2000000-0000-4000-8000-0000000000c1',null),null),
 pg_temp.mrow(3,'c1000000-0000-4000-8000-000000000001','1',pg_temp.link(pg_temp.c(1),null),null)))::text, true);
select is(pg_temp.j('r')->'errors','[{"row":1,"sqlstate":"42501","constraint":null},{"row":2,"sqlstate":"22023","constraint":null},{"row":3,"sqlstate":"42501","constraint":null}]'::jsonb,
 'this school''s run with another school''s class id (42501), another school''s course id (22023) and a manually created class (42501) are row errors');
select is(pg_temp.j('r')-'errors','{"applied":0,"reused":0,"unmapped":0,"replayed":0,"classes":[]}'::jsonb,'... with nothing counted and no class answered');
select is(array[pg_temp.receipts(pg_temp.run('a')),
  (select count(*)::integer from public.class_operational_courses where class_id in ('c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001',pg_temp.cls('rimd-f'))),
  (select count(*)::integer from public.class_operations_details where class_id='c2000000-0000-4000-8000-000000000001')],array[0,0,0],
 '... and no write: no receipt, no course link, no details on any of the three');

-- 3e. Outcomes: applied (rimd-a), unmapped (rimd-b), reused (rimd-c, which the admin set by hand first).
select is(pg_temp.adm(format('public.set_class_operational_course(%L,%L,null)',pg_temp.cls('rimd-c'),pg_temp.c(1))),'""'::jsonb,'fixture: the admin links rimd-c by hand');
select ok(pg_temp.adm(format('public.set_class_operations_details(%L,0,%L,2,%L)',pg_temp.cls('rimd-c'),pg_temp.room(2),'#112233')) ? 'sqlstate' is false,
 'fixture: the admin sets rimd-c''s details by hand');
select set_config('test.r', pg_temp.meta(pg_temp.run('a'),pg_temp.page(
 pg_temp.mrow(1,pg_temp.cls('rimd-a'),'1',pg_temp.link(pg_temp.c(1),null),pg_temp.det(pg_temp.room(1),3,'#AABBCC',0)),
 pg_temp.mrow(2,pg_temp.cls('rimd-b'),'2',pg_temp.un(),pg_temp.un()),
 pg_temp.mrow(3,pg_temp.cls('rimd-c'),'3',pg_temp.link(pg_temp.c(1),null),pg_temp.det(pg_temp.room(2),2,'#112233',1))))::text, true);
select is(pg_temp.j('r')-'classes','{"applied":2,"reused":2,"unmapped":2,"replayed":0,"errors":[]}'::jsonb,'one page: two steps applied, two reused, two unmapped');
select is(pg_temp.j('r')->'classes'->0,jsonb_build_object('row',1,'class_id',pg_temp.cls('rimd-a'),
  'course',jsonb_build_object('course_before',null,'course_after',pg_temp.c(1),'outcome','applied','replayed',false),
  'details',jsonb_build_object('revision_before',0,'room_before',null,'round_before',null,'colour_before',null,
   'revision_after',1,'room_after',pg_temp.room(1),'round_after',3,'colour_after','#aabbcc','outcome','applied','replayed',false)),
 'applied: the reply carries before and after ids, revision, round and colour, with outcome and replayed false');
select is(pg_temp.state(pg_temp.cls('rimd-a')),pg_temp.st(pg_temp.c(1),pg_temp.room(1),3,'#aabbcc',1),'applied: the class holds the course, room and round, and the upper-case colour is stored lower-case');
select is(pg_temp.receipt(pg_temp.run('a'),'course',pg_temp.cls('rimd-a')),jsonb_build_object('outcome','applied','course_before',null,'course_after',pg_temp.c(1)),
 'applied: the course receipt holds exactly course_before and course_after');
select is(pg_temp.receipt(pg_temp.run('a'),'details',pg_temp.cls('rimd-a')),jsonb_build_object('outcome','applied','revision_before',0,'room_before',null,'round_before',null,
  'colour_before',null,'revision_after',1,'room_after',pg_temp.room(1),'round_after',3,'colour_after','#aabbcc'),
 'applied: the details receipt holds exactly the eight before/after keys');
select is(array[pg_temp.receipt(pg_temp.run('a'),'course',pg_temp.cls('rimd-b')),pg_temp.receipt(pg_temp.run('a'),'details',pg_temp.cls('rimd-b'))],
 array[jsonb_build_object('outcome','unmapped','course_before',null,'course_after',null),
  jsonb_build_object('outcome','unmapped','revision_before',0,'room_before',null,'round_before',null,'colour_before',null,
   'revision_after',0,'room_after',null,'round_after',null,'colour_after',null)],
 'unmapped: both receipts are written with equal before and after, and exactly the allowed keys');
select is(pg_temp.state(pg_temp.cls('rimd-b')),pg_temp.st(null,null,null,null,null),'unmapped: nothing is written on the class');
select is(array[pg_temp.receipt(pg_temp.run('a'),'course',pg_temp.cls('rimd-c')),pg_temp.receipt(pg_temp.run('a'),'details',pg_temp.cls('rimd-c'))],
 array[jsonb_build_object('outcome','reused','course_before',pg_temp.c(1),'course_after',pg_temp.c(1)),
  jsonb_build_object('outcome','reused','revision_before',1,'room_before',pg_temp.room(2),'round_before',2,'colour_before','#112233',
   'revision_after',1,'room_after',pg_temp.room(2),'round_after',2,'colour_after','#112233')],
 'reused: the class already held the decided values; both receipts say so with exactly the allowed keys');
select is(pg_temp.state(pg_temp.cls('rimd-c')),pg_temp.st(pg_temp.c(1),pg_temp.room(2),2,'#112233',1),'reused: no revision bump');
select ok(exists(select 1 from public.audit_log where action='migration.class_metadata_imported' and entity_id=pg_temp.run('a')::text
  and detail='{"applied":2,"reused":2,"unmapped":2,"replayed":0,"errors":0}'::jsonb),'the page is audited with counts only');

-- 3f. Replay.
select set_config('test.r', pg_temp.meta(pg_temp.run('a'),pg_temp.page(
 pg_temp.mrow(1,pg_temp.cls('rimd-a'),'1',pg_temp.link(pg_temp.c(1),null),pg_temp.det(pg_temp.room(1),3,'#AABBCC',0))))::text, true);
select is(pg_temp.j('r')-'classes','{"applied":0,"reused":0,"unmapped":0,"replayed":2,"errors":[]}'::jsonb,'the same decision hash sent again counts two replayed steps');
select is(pg_temp.j('r')->'classes'->0,jsonb_build_object('row',1,'class_id',pg_temp.cls('rimd-a'),
  'course',jsonb_build_object('course_before',null,'course_after',pg_temp.c(1),'outcome','applied','replayed',true),
  'details',jsonb_build_object('revision_before',0,'room_before',null,'round_before',null,'colour_before',null,
   'revision_after',1,'room_after',pg_temp.room(1),'round_after',3,'colour_after','#aabbcc','outcome','applied','replayed',true)),
 'a replay returns the stored result with replayed true');
select is(array[(pg_temp.state(pg_temp.cls('rimd-a'))->>'revision')::integer,pg_temp.receipts(pg_temp.run('a'),pg_temp.cls('rimd-a')),pg_temp.receipts(pg_temp.run('a'))],
 array[1,2,6],'a replay bumps no revision and writes no new receipt');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(
  pg_temp.mrow(1,pg_temp.cls('rimd-a'),'9',pg_temp.link(pg_temp.c(2),pg_temp.c(1)),pg_temp.det(pg_temp.room(2),7,'#000000',1))))-'classes',
 jsonb_build_object('applied',0,'reused',0,'unmapped',0,'replayed',0,'errors',pg_temp.one_error('22023')),
 'the same class with another decision hash is 22023 (Decision changed), reported for the row');
select is(array[pg_temp.state(pg_temp.cls('rimd-a')),pg_temp.receipt(pg_temp.run('a'),'details',pg_temp.cls('rimd-a'))->'round_after',to_jsonb(pg_temp.receipts(pg_temp.run('a')))],
 array[pg_temp.st(pg_temp.c(1),pg_temp.room(1),3,'#aabbcc',1),'3'::jsonb,'6'::jsonb],'... and it changes nothing: class, receipt and receipt count as before');
select is((select decision_sha256 from import_private.migration_run_steps where run_id=pg_temp.run('a') and step='course' and class_id=pg_temp.cls('rimd-a')),repeat('1',64),
 '... and the receipt keeps the first decision hash');

-- 3g. One row is one unit: its course step succeeds, its details step is stale, both roll back; the next row applies.
select set_config('test.r', pg_temp.meta(pg_temp.run('a'),pg_temp.page(
 pg_temp.mrow(1,pg_temp.cls('rimd-d'),'4',pg_temp.link(pg_temp.c(1),null),pg_temp.det(null,7,null,7)),
 pg_temp.mrow(2,pg_temp.cls('rimd-e'),'5',pg_temp.link(pg_temp.c(2),null),pg_temp.det(null,1,null,0))))::text, true);
select is(pg_temp.j('r')-'classes',jsonb_build_object('applied',2,'reused',0,'unmapped',0,'replayed',0,'errors',pg_temp.one_error('40001')),
 'a row whose details step is stale is a 40001 row error and its course step is not counted; the other row applies');
select is(array[pg_temp.state(pg_temp.cls('rimd-d')),to_jsonb(pg_temp.receipts(pg_temp.run('a'),pg_temp.cls('rimd-d')))],array[pg_temp.st(null,null,null,null,null),'0'::jsonb],
 '... the failed row keeps no course link and no receipt (its course step rolled back with it)');
select is(array[pg_temp.state(pg_temp.cls('rimd-e')),to_jsonb(pg_temp.receipts(pg_temp.run('a'),pg_temp.cls('rimd-e')))],array[pg_temp.st(pg_temp.c(2),null,1,null,1),'2'::jsonb],
 '... the other row holds its course, its details (no room, no colour) and both receipts');
select is(jsonb_array_length(pg_temp.j('r')->'classes'),1,'... and only the row that stands is answered in classes');
-- A stale snapshot after the admin's own edit: 40001 and the admin's value stays.
select is(pg_temp.adm(format('public.set_class_operational_course(%L,%L,null)',pg_temp.cls('rimd-d'),pg_temp.c(2))),'""'::jsonb,'fixture: the admin links rimd-d by hand');
select ok(pg_temp.adm(format('public.set_class_operations_details(%L,0,null,5,null)',pg_temp.cls('rimd-d'))) ? 'sqlstate' is false,'fixture: the admin sets rimd-d''s round by hand');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-d'),'4',pg_temp.link(pg_temp.c(1),null),null)))->'errors',pg_temp.one_error('40001'),
 'a course link whose expected_course is stale after an admin edit is 40001');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-d'),'4',null,pg_temp.det(null,9,null,0))))->'errors',pg_temp.one_error('40001'),
 'details whose expected_revision is stale after an admin edit are 40001');
select is(array[pg_temp.state(pg_temp.cls('rimd-d')),to_jsonb(pg_temp.receipts(pg_temp.run('a'),pg_temp.cls('rimd-d')))],array[pg_temp.st(pg_temp.c(2),null,5,null,1),'0'::jsonb],
 '... and the admin''s course and round stay, with no receipt');

-- 3h. Receipts are final and hold ids, numbers and colours only.
select throws_ok(format($$update import_private.migration_run_steps set outcome='reused' where run_id=%L$$,pg_temp.run('a')),'55000','Receipts are final',
 'as postgres, UPDATE of a receipt raises 55000');
select throws_ok('truncate import_private.migration_run_steps','55000','Receipts are final','as postgres, TRUNCATE of the receipts raises 55000');
select is(pg_temp.receipts(pg_temp.run('a')),8,'... and the eight receipts of run A stand');
select is(array[octet_length(jsonb_build_object('colour_after',repeat('x',1004))::text),octet_length(jsonb_build_object('colour_after',repeat('x',1005))::text)],array[1024,1025],
 'fixture: the two result sizes are 1024 and 1025 bytes');
-- Relief 30 Oct: H0b (claude/history-h0c) added migration_run_steps_result_values, so a 1004-character colour no longer
-- passes; the 1024-byte bound itself stays in migration_run_steps_result_check and is pinned by its definition.
select ok((select pg_get_constraintdef(oid) from pg_constraint where conrelid='import_private.migration_run_steps'::regclass
  and conname='migration_run_steps_result_check') like '%octet_length((result)::text) <= 1024%','the result CHECK still caps a receipt at 1024 bytes');
select is(pg_temp.rolled(format($$insert into import_private.migration_run_steps(org_id,run_id,step,class_id,decision_sha256,outcome,result)
  values(%L,%L,'course',gen_random_uuid(),repeat('9',64),'unmapped',%L::jsonb)$$,pg_temp.org(),pg_temp.run('a'),
  '{"course_before":null,"course_after":"'||gen_random_uuid()||'","revision_before":0,"revision_after":1,"room_before":null,"room_after":null,"round_before":null,"round_after":5,"colour_before":null,"colour_after":"#0a0b0c"}')),'ok',
 'a full ten-key result with valid values passes both CHECKs (rolled back)');
select throws_ok(format($$insert into import_private.migration_run_steps(org_id,run_id,step,class_id,decision_sha256,outcome,result)
  values(%L,%L,'course',gen_random_uuid(),repeat('9',64),'unmapped',jsonb_build_object('colour_after',repeat('x',1005)))$$,pg_temp.org(),pg_temp.run('a')),'23514',null,
 'a 1025-byte result fails the CHECK');
select throws_ok(format($$insert into import_private.migration_run_steps(org_id,run_id,step,class_id,decision_sha256,outcome,result)
  values(%L,%L,'details',gen_random_uuid(),repeat('9',64),'unmapped','{"course_before":null,"course_after":null,"revision_before":0,"revision_after":0,
   "room_before":null,"room_after":null,"round_before":null,"round_after":null,"colour_before":null,"colour_after":null,"class_name":null}')$$,pg_temp.org(),pg_temp.run('a')),'23514',null,
 'an eleventh key in a result fails the CHECK');
select throws_ok(format($$insert into import_private.migration_run_steps(org_id,run_id,step,class_id,decision_sha256,outcome,result)
  values(%L,%L,'course',gen_random_uuid(),repeat('9',64),'unmapped','[]')$$,pg_temp.org(),pg_temp.run('a')),'23514',null,'a result that is not an object fails the CHECK');

-- 3i. The sessions step and the close gate.
select is(pg_temp.sessions(pg_temp.run('a'),pg_temp.cls('rimd-d')),'{"sqlstate":"55000","message":"Mapping pending"}'::jsonb,
 'import_class_sessions raises Mapping pending for a class with no receipt');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-d'),'4',pg_temp.un(),null)))->>'unmapped','1','fixture: rimd-d gets its course receipt only');
select is(pg_temp.sessions(pg_temp.run('a'),pg_temp.cls('rimd-d')),'{"sqlstate":"55000","message":"Mapping pending"}'::jsonb,
 'import_class_sessions raises Mapping pending for a class with one receipt');
select is((select count(*)::integer from public.sessions where class_id=pg_temp.cls('rimd-d')),0,'... and no meeting was made');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-d'),'4',null,pg_temp.un())))->>'unmapped','1','fixture: rimd-d gets its details receipt');
select is(pg_temp.sessions(pg_temp.run('a'),pg_temp.cls('rimd-d'))-'clashes','{"created":2,"skipped":0,"closed_days":0,"clash_count":0,"dry_run":false}'::jsonb,
 'import_class_sessions passes with both receipts and makes the two weekly meetings');
select is((select array_agg(round_number order by starts_at) from public.sessions where class_id=pg_temp.cls('rimd-d')),array[5,5],
 '... and the new meetings take the class''s current round');
select is(pg_temp.sessions(pg_temp.run('a'),'c1000000-0000-4000-8000-000000000001'),'{"sqlstate":"55000","message":"Mapping pending"}'::jsonb,
 'import_class_sessions refuses a class that is not labelled in this run');
-- rimd-f has no receipt; every other class has both.
select is(pg_temp.close(pg_temp.run('a'),'applied'),'{"sqlstate":"55000","message":"Mapping pending"}'::jsonb,
 'a run with receipts and one unlabelled class does not close applied (Mapping pending)');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-f'),'6',pg_temp.un(),null)))->>'unmapped','1','fixture: rimd-f gets its course receipt only');
select is(pg_temp.close(pg_temp.run('a'),'applied'),'{"sqlstate":"55000","message":"Mapping pending"}'::jsonb,
 'one receipt on a class is not enough: close applied still raises Mapping pending');
select is((select status from import_private.migration_runs where id=pg_temp.run('a')),'open','... and the run stays open');
select is(pg_temp.probe(1,format($$select to_jsonb(public.close_migration_run(%L,'failed','{}')::text)$$,pg_temp.run('a')),
  format('select to_jsonb(status) from import_private.migration_runs where id=%L',pg_temp.run('a'))),'{"call":"","check":"failed"}'::jsonb,
 'closing the half-labelled run as failed is allowed (rolled back here)');
-- A parent that is still open.
select is(pg_temp.topup(pg_temp.run('a'),'c'),'{"sqlstate":"55000","message":"Parent run unavailable"}'::jsonb,'a top-up of an open run is refused (55000)');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-f'),'6',null,pg_temp.un())))->>'unmapped','1','fixture: rimd-f gets its details receipt');
select is(pg_temp.close(pg_temp.run('a'),'applied'),'""'::jsonb,'with both receipts on every class the run closes applied');
select is(pg_temp.meta(pg_temp.run('a'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-a'),'1',pg_temp.un(),null))),'{"sqlstate":"42501","message":"Run unavailable"}'::jsonb,
 'a closed run takes no more metadata pages');
select is(pg_temp.age_receipts(pg_temp.run('a'),interval '2 hours'),12,'fixture: run A''s twelve receipts are two hours old');

-- ---------------------------------------------------------------------------------------------------------------
-- 4. Top-ups.
-- 4a. The parent must be an applied, non-top-up run of the admin's school.
insert into import_private.migration_runs(id,org_id,created_by,plan_sha256,ref_key_fingerprint,files,go_live,run_window,status) values
 ('e2000000-0000-4000-8000-0000000d0af1',pg_temp.org(),'00000000-0000-4000-8000-000000000001',repeat('5',64),'00000000000000f1','[{"role":"classdb","sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}]','2026-10-06','RIMDF','failed'),
 ('e2000000-0000-4000-8000-0000000d0af2',pg_temp.org(),'00000000-0000-4000-8000-000000000001',repeat('6',64),'00000000000000f1','[{"role":"classdb","sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}]','2026-10-06','RIMDU','undone'),
 ('e2000000-0000-4000-8000-0000000d0af3','22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000008',repeat('8',64),'00000000000000f1','[{"role":"classdb","sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}]','2026-10-06','RIMDB','applied');
select is(pg_temp.topup(p,'c'),'{"sqlstate":"55000","message":"Parent run unavailable"}'::jsonb,'a top-up is refused (55000) when its parent is '||label)
 from (values ('failed','e2000000-0000-4000-8000-0000000d0af1'::uuid),('undone','e2000000-0000-4000-8000-0000000d0af2'::uuid)) t(label,p);
select is(pg_temp.topup(p,'c'),'{"sqlstate":"42501","message":"Run unavailable"}'::jsonb,'a top-up is refused (42501) when its parent is '||label)
 from (values ('another school''s applied run','e2000000-0000-4000-8000-0000000d0af3'::uuid),('unknown','e2000000-0000-4000-8000-0000000d0aff'::uuid)) t(label,p);
select is(pg_temp.topup(pg_temp.run('a'),'c',8),'{"sqlstate":"42501","message":"Run unavailable"}'::jsonb,'the other school''s admin cannot top up this school''s applied run');
select is(pg_temp.act(1,format('select to_jsonb(public.begin_migration_topup(%L,%L,%L))',pg_temp.run('a'),v,f))->>'sqlstate','22023','a top-up refuses '||label)
 from (values ('a short plan hash','abc','00000000000000f1'),('an upper-case plan hash',repeat('C',64),'00000000000000f1'),('a malformed key fingerprint',repeat('c',64),'F1')) t(label,v,f);
select is(pg_temp.act(1,format('select to_jsonb(public.begin_migration_topup(%L,%L,%L))',pg_temp.run('a'),repeat('c',64),'00000000000000f2')),
 '{"sqlstate":"22023","message":"Ref key changed"}'::jsonb,'a top-up with another ref key is refused while the school''s runs stand');
select is((select count(*)::integer from import_private.migration_runs where parent_run_id is not null),0,'no refused call opened a top-up');

-- 4b. Start and resume.
select set_config('test.t1', pg_temp.topup(pg_temp.run('a'),'c')#>>'{}', true);
select is((select row(p.status,t.status,t.parent_run_id=p.id,t.files=p.files,t.go_live=p.go_live,t.run_window=p.run_window,t.created_by)::text
  from import_private.migration_runs t join import_private.migration_runs p on p.id=pg_temp.run('a') where t.id=pg_temp.run('t1')),
 row('applied','open',true,true,true,true,'00000000-0000-4000-8000-000000000001'::uuid)::text,
 'an admin opens a top-up on an applied run; it copies the parent''s files, go-live and window');
select is(pg_temp.topup(pg_temp.run('a'),'c'),to_jsonb(pg_temp.run('t1')),'the same plan and parent resumes the same top-up id');
select is(pg_temp.topup(pg_temp.run('z'),'c'),'{"sqlstate":"55000","message":"Run open"}'::jsonb,'the same plan on another parent is refused while the top-up is open');
select is(pg_temp.topup(pg_temp.run('a'),'d'),'{"sqlstate":"55000","message":"Run open"}'::jsonb,'another plan on the same parent is refused while the top-up is open');
select is(pg_temp.topup(pg_temp.run('t1'),'c'),'{"sqlstate":"55000","message":"Parent run unavailable"}'::jsonb,'an open top-up cannot be a parent');
select is((select array_agg(detail order by id) from public.audit_log where action='migration.topup_started' and entity_id=pg_temp.run('t1')::text
  and actor_id='00000000-0000-4000-8000-000000000001'),array[jsonb_build_object('parent',pg_temp.run('a'))],'the top-up start is audited once, with the parent id only');
select is(pg_temp.begin_run('e','RIMD2'),'{"sqlstate":"55000","message":"Run open"}'::jsonb,'begin_migration_run with another plan is refused while the top-up is open');
-- Relief P3 1 (begin_migration_run resuming an open top-up by plan hash) is fixed in H0b: it is now refused.
select is(pg_temp.begin_run('c','RIMD2'),'{"sqlstate":"55000","message":"Run open"}'::jsonb,
 'begin_migration_run with an open top-up''s plan hash is refused 55000 Run open (Relief P3 1 fixed in H0b)');
select is((select count(*)::integer from import_private.migration_runs where org_id=pg_temp.org() and status='open'),1,'... and the school still has one open run, the top-up');

-- 4c. A top-up creates no rooms, teacher links, classes, people or meetings.
select is(pg_temp.act(1,q,r),'{"sqlstate":"55000","message":"Top-up run"}'::jsonb,label||' raises 55000 Top-up run on a top-up')
 from (values
  ('import_rooms',format('select public.import_rooms(%L,%L::jsonb)',pg_temp.run('t1'),'[{"row":1,"name":"Demo Room rimd"}]'),'authenticated'),
  ('import_link_teachers',format('select public.import_link_teachers(%L,%L::jsonb)',pg_temp.run('t1'),'[{"row":1,"email":"demo.teacher.other@example.test","ref":"app:00000000000d0a02"}]'),'authenticated'),
  ('import_classes',format('select public.import_classes(%L,%L::jsonb)',pg_temp.run('t1'),
    '[{"row":1,"source_ref":"classdb:rimd-t","name":"rimd-t · Demo Course · Sun 09:00","teacher_ref":"app:00000000000d0a01","learning_platform":"algonova","code":"rimd-t"}]'),'authenticated'),
  ('record_migration_run_items',format('select to_jsonb(public.record_migration_run_items(%L,%L,%L,array[%L]::uuid[]))','00000000-0000-4000-8000-000000000001',
    pg_temp.run('t1'),'person','00000000-0000-4000-8000-0000000d0a09'),'service_role'),
  ('import_class_sessions',format('select public.import_class_sessions(%L,%L,%L::date,%L::date)',pg_temp.run('t1'),pg_temp.cls('rimd-a'),'2027-03-01','2027-03-14'),'authenticated')) t(label,q,r);
select is(array[(select count(*)::integer from public.rooms where name='Demo Room rimd'),(select count(*)::integer from public.person_refs where source_ref='app:00000000000d0a02'),
  (select count(*)::integer from public.classes where source_ref='classdb:rimd-t'),(select count(*)::integer from public.sessions where class_id=pg_temp.cls('rimd-a')),
  (select count(*)::integer from import_private.migration_run_items where run_id=pg_temp.run('t1'))],array[0,0,0,1,0],
 '... and none of them made a room, a link, a class, a meeting or a run item');
select throws_ok(format($$insert into import_private.migration_run_items(org_id,run_id,entity,entity_id,ref) values(%L,%L,%L,gen_random_uuid(),%L)$$,pg_temp.org(),pg_temp.run('t1'),e,r),
  '55000','Top-up run','a direct '||e||' item insert for a top-up is refused by the trigger')
 from (values ('room',''),('class',''),('person',''),('link','app:00000000000d0a03')) t(e,r);
select is(pg_temp.rolled(format($$insert into import_private.migration_run_items(org_id,run_id,entity,entity_id) values(%L,%L,'class',gen_random_uuid())$$,pg_temp.org(),pg_temp.run('z'))),'ok',
 'the same direct class item insert passes for an ordinary run (rolled back): the trigger holds top-ups only');

-- 4d. A top-up may create catalog courses and labels only its parent's classes.
select is(pg_temp.courses(pg_temp.run('t1'),pg_temp.page(pg_temp.crow(1,pg_temp.c(4),'Demo Course rimd four'),pg_temp.crow(2,pg_temp.c(5),'Demo Course rimd five'),
  pg_temp.crow(3,pg_temp.c(6),'Demo Course rimd six')))-'courses','{"created":3,"existing":0,"errors":[]}'::jsonb,'a top-up creates three catalog courses');
select is((select array_agg(entity||':'||entity_id order by entity_id) from import_private.migration_run_items where run_id=pg_temp.run('t1')),
 array['course:'||pg_temp.c(4),'course:'||pg_temp.c(5),'course:'||pg_temp.c(6)],'... which are the top-up''s only items');
select set_config('test.r', pg_temp.meta(pg_temp.run('t1'),pg_temp.page(
 pg_temp.mrow(1,pg_temp.cls('rimd-z'),'1',pg_temp.un(),pg_temp.un()),
 pg_temp.mrow(2,'c1000000-0000-4000-8000-000000000001','1',pg_temp.un(),pg_temp.un()),
 pg_temp.mrow(3,pg_temp.cls('rimd-a'),'1',pg_temp.link(pg_temp.c(2),pg_temp.c(1)),pg_temp.det(pg_temp.room(2),4,'#00FF00',1)),
 pg_temp.mrow(4,pg_temp.cls('rimd-b'),'2',pg_temp.link(pg_temp.c(4),null),pg_temp.det(pg_temp.room(1),1,'#123456',0)),
 pg_temp.mrow(5,pg_temp.cls('rimd-c'),'3',pg_temp.un(),pg_temp.det(pg_temp.room(2),8,'#112233',1)),
 pg_temp.mrow(6,pg_temp.cls('rimd-e'),'5',pg_temp.link(pg_temp.c(3),pg_temp.c(2)),pg_temp.un()),
 pg_temp.mrow(7,pg_temp.cls('rimd-f'),'6',pg_temp.link(pg_temp.c(2),null),null)))::text, true);
select is(pg_temp.j('r')->'errors','[{"row":1,"sqlstate":"42501","constraint":null},{"row":2,"sqlstate":"42501","constraint":null}]'::jsonb,
 'a top-up refuses a class of another applied run and a manually created class (42501 row errors)');
select is(pg_temp.j('r')-'classes'-'errors','{"applied":7,"reused":0,"unmapped":2,"replayed":0}'::jsonb,'... and accepts its parent run''s classes: seven steps applied, two unmapped');
select is(array[pg_temp.receipts(pg_temp.run('t1'),pg_temp.cls('rimd-z')),pg_temp.receipts(pg_temp.run('t1'),'c1000000-0000-4000-8000-000000000001'),pg_temp.receipts(pg_temp.run('t1'))],
 array[0,0,9],'... with no receipt for the two refused classes');
select is(array[pg_temp.state(pg_temp.cls('rimd-a')),pg_temp.state(pg_temp.cls('rimd-b')),pg_temp.state(pg_temp.cls('rimd-c')),pg_temp.state(pg_temp.cls('rimd-e')),pg_temp.state(pg_temp.cls('rimd-f'))],
 array[pg_temp.st(pg_temp.c(2),pg_temp.room(2),4,'#00ff00',2),pg_temp.st(pg_temp.c(4),pg_temp.room(1),1,'#123456',1),pg_temp.st(pg_temp.c(1),pg_temp.room(2),8,'#112233',2),
  pg_temp.st(pg_temp.c(3),null,1,null,1),pg_temp.st(pg_temp.c(2),null,null,null,null)],'the top-up''s labels are on the five parent classes');
select is(pg_temp.receipt(pg_temp.run('t1'),'details',pg_temp.cls('rimd-a')),jsonb_build_object('outcome','applied','revision_before',1,'room_before',pg_temp.room(1),'round_before',3,
  'colour_before','#aabbcc','revision_after',2,'room_after',pg_temp.room(2),'round_after',4,'colour_after','#00ff00'),'the top-up''s receipt records the parent run''s values as before');
select is(pg_temp.close(pg_temp.run('t1'),'applied'),'{"sqlstate":"55000","message":"Mapping pending"}'::jsonb,
 'a top-up with a class that has one receipt does not close applied (Mapping pending)');
select is(pg_temp.meta(pg_temp.run('t1'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-f'),'6',null,pg_temp.un())))->>'unmapped','1','fixture: rimd-f gets its details receipt in the top-up');
select is(pg_temp.close(pg_temp.run('t1'),'applied'),'""'::jsonb,'the top-up closes applied once each class it labelled has both receipts');
select is(pg_temp.topup(pg_temp.run('t1'),'d'),'{"sqlstate":"55000","message":"Parent run unavailable"}'::jsonb,'an applied top-up cannot be a parent (a top-up of a top-up is refused, 55000)');
select is(pg_temp.undo(pg_temp.run('a')),'{"sqlstate":"55000","message":"Run has top-ups"}'::jsonb,'undo of the parent raises Run has top-ups while its top-up stands');
select is(array[(select status from import_private.migration_runs where id=pg_temp.run('a')),(select count(*)::text from public.classes where source_ref like 'classdb:rimd-%')],
 array['applied','7'],'... and the parent and its classes are untouched');

-- 4e. After the first top-up: the admin's own edits, a meeting booked on rimd-f, then a second top-up on rimd-a.
select ok(pg_temp.adm(format('public.set_class_operations_details(%L,1,%L,2,%L)',pg_temp.cls('rimd-b'),pg_temp.room(1),'#123456')) ? 'sqlstate' is false,
 'fixture: the admin changes rimd-b''s round after the import');
select is(pg_temp.adm(format('public.set_class_operational_course(%L,%L,%L)',pg_temp.cls('rimd-e'),pg_temp.c(1),pg_temp.c(3))),'""'::jsonb,'fixture: the admin relinks rimd-e after the import');
select is(pg_temp.adm(format('public.set_class_operational_course(%L,%L,null)',pg_temp.cls('rimd-z'),pg_temp.c(5))),'""'::jsonb,'fixture: the admin links a top-up course to rimd-z');
select ok(pg_temp.adm(format($$public.save_operational_course(%L,1,'Demo Course rimd six edited','local','active',false,'{}')$$,pg_temp.c(6))) ? 'sqlstate' is false,
 'fixture: the admin renames another top-up course');
select is(pg_temp.age_receipts(pg_temp.run('t1'),interval '1 hour'),10,'fixture: the first top-up''s ten receipts are one hour old');
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
select 'e0000000-0000-4000-8000-0000000d0a02',pg_temp.org(),pg_temp.cls('rimd-f'),pg_temp.room(1),'00000000-0000-4000-8000-000000000002','2027-01-16 03:00+00','2027-01-16 04:30+00';
select set_config('test.t2', pg_temp.topup(pg_temp.run('a'),'d')#>>'{}', true);
select isnt(pg_temp.run('t2'),pg_temp.run('t1'),'a second top-up of the same parent is a new run');
select is(pg_temp.meta(pg_temp.run('t2'),pg_temp.page(pg_temp.mrow(1,pg_temp.cls('rimd-a'),'1',pg_temp.link(pg_temp.c(3),pg_temp.c(2)),pg_temp.det(pg_temp.room(3),6,'#FF0000',2))))-'classes',
 '{"applied":2,"reused":0,"unmapped":0,"replayed":0,"errors":[]}'::jsonb,'the second top-up relabels rimd-a (course and details)');
select is(pg_temp.state(pg_temp.cls('rimd-a')),pg_temp.st(pg_temp.c(3),pg_temp.room(3),6,'#ff0000',3),'rimd-a holds the second top-up''s values');
select is(pg_temp.close(pg_temp.run('t2'),'applied'),'""'::jsonb,'the second top-up closes applied');

-- ---------------------------------------------------------------------------------------------------------------
-- 5. Undo.
-- 5a. Two top-ups on one class are undone newest first.
select is(pg_temp.undo(pg_temp.run('t1')),'{"sqlstate":"55000","message":"Run has later labels"}'::jsonb,
 'undoing the older top-up first raises Run has later labels');
select is(array[pg_temp.state(pg_temp.cls('rimd-a'))::text,(select status from import_private.migration_runs where id=pg_temp.run('t1'))],
 array[pg_temp.st(pg_temp.c(3),pg_temp.room(3),6,'#ff0000',3)::text,'applied'],'... and nothing moved');
select set_config('test.before', pg_temp.counts()::text, true);
select is(pg_temp.undo(pg_temp.run('t2')),pg_temp.undone(2,0,0,0,0,0),'undo of the newest top-up restores its course and its details (restored 2, nothing kept)');
select is(pg_temp.state(pg_temp.cls('rimd-a')),pg_temp.st(pg_temp.c(2),pg_temp.room(2),4,'#00ff00',4),
 'a top-up undo puts the course and the details back to the before values (the older top-up''s), through a new revision');
select is(pg_temp.counts(),pg_temp.j('before'),'... with the meetings, accounts, profiles, rooms and classes counts unchanged');
select is((select status from import_private.migration_runs where id=pg_temp.run('t2')),'undone','... and the top-up is marked undone');
select is(pg_temp.undo(pg_temp.run('t2')),pg_temp.undone(0,0,0,0,0,0),'a second undo returns the six new keys at 0');
select is((select array_agg(detail order by id) from public.audit_log where action='migration.run_undone' and entity_id=pg_temp.run('t2')::text),
 array['{"classes":0,"rooms":0,"links":0,"people":0,"restored":2,"kept_changed":0,"kept_dependent":0,"kept_blocked":0,"courses":0,"courses_kept":0}'::jsonb],
 '... and writes no second audit row; the one row holds counts only');
select is(pg_temp.undo(pg_temp.run('a')),'{"sqlstate":"55000","message":"Run has top-ups"}'::jsonb,'the parent still cannot be undone while the older top-up stands');

-- 5b. The older top-up: restores, the admin's edits kept, a booked meeting kept, run-created courses.
select set_config('test.before', pg_temp.counts()::text, true);
select set_config('test.u', pg_temp.undo(pg_temp.run('t1'))::text, true);
select is(pg_temp.j('u'),pg_temp.undone(4,2,1,0,1,2),
 'undo of the older top-up: 4 restored, 2 kept_changed, 1 kept_dependent, 0 kept_blocked, 1 course deleted, 2 courses_kept');
select is(pg_temp.state(pg_temp.cls('rimd-a')),pg_temp.st(pg_temp.c(1),pg_temp.room(1),3,'#aabbcc',5),
 'newest-first restores both: rimd-a is back at the parent run''s course, room, round and colour');
select is(pg_temp.state(pg_temp.cls('rimd-c')),pg_temp.st(pg_temp.c(1),pg_temp.room(2),2,'#112233',3),'details the top-up changed on rimd-c are back at the before values');
select is(pg_temp.state(pg_temp.cls('rimd-b')),pg_temp.st(null,pg_temp.room(1),2,'#123456',2),
 'details the admin edited after the import are kept (kept_changed, the admin''s round stays) while the same class''s course link is restored to none');
select is(pg_temp.state(pg_temp.cls('rimd-e')),pg_temp.st(pg_temp.c(1),null,1,null,1),'a course link the admin changed after the import is kept (kept_changed, the admin''s course stays)');
select is(pg_temp.state(pg_temp.cls('rimd-f')),pg_temp.st(pg_temp.c(2),null,null,null,null),'a class with a meeting booked after the receipt keeps the imported course (kept_dependent)');
select is(array[(select count(*)::integer from public.operational_courses where id=pg_temp.c(4)),
  (select count(*)::integer from public.operational_courses where id=pg_temp.c(5) and revision=1),
  (select count(*)::integer from public.operational_courses where id=pg_temp.c(6) and revision=2)],array[0,1,1],
 'a run-created course is deleted when unused (after its link was restored away) and kept when linked to a class or edited');
select is((select course_id from public.class_operational_courses where class_id=pg_temp.cls('rimd-z')),pg_temp.c(5),'... and the admin''s link to the kept course stands');
select is(pg_temp.counts(),pg_temp.j('before'),'the older top-up''s undo also leaves the meetings, accounts, profiles, rooms and classes counts unchanged');
select is(pg_temp.undo(pg_temp.run('t1')),pg_temp.undone(0,0,0,0,0,0),'a second undo of the older top-up returns the six new keys at 0');
select is((select count(*)::integer from public.audit_log where action='migration.run_undone' and entity_id=pg_temp.run('t1')::text),1,'... and writes no second audit row');
select is(array[pg_temp.receipts(pg_temp.run('t1')),pg_temp.receipts(pg_temp.run('t2')),pg_temp.receipts(pg_temp.run('a'))],array[10,2,12],'undo deletes no receipt');

-- 5c. The parent, once both top-ups are undone.
select is(pg_temp.undo(pg_temp.run('a')),pg_temp.undone(0,0,0,0,3,0,6),
 'the parent undo succeeds once its top-ups are undone: six classes and its three unused courses go, nothing is restored on deleted classes');
select is(array[(select count(*)::integer from public.classes where source_ref like 'classdb:rimd-%'),
  (select count(*)::integer from public.operational_courses where id in (pg_temp.c(1),pg_temp.c(2),pg_temp.c(3))),
  (select count(*)::integer from public.sessions where id in ('e0000000-0000-4000-8000-0000000d0a01','e0000000-0000-4000-8000-0000000d0a02')),
  (select count(*)::integer from public.operational_courses where id in (pg_temp.c(5),pg_temp.c(6)))],array[1,0,0,2],
 '... only run Z''s class is left, the parent''s meetings went with its classes, and the two kept top-up courses stay');

-- 5d. Audit rows of the new actions hold counts and ids only.
select is((select count(*)::integer from public.audit_log a, jsonb_each(a.detail) e
  where a.entity='migration_runs' and a.entity_id in (pg_temp.run('z')::text,pg_temp.run('a')::text,pg_temp.run('t1')::text,pg_temp.run('t2')::text)
   and a.action in ('migration.topup_started','migration.courses_imported','migration.class_metadata_imported','migration.run_undone')
   and not (jsonb_typeof(e.value)='number' or (a.action='migration.topup_started' and e.key='parent'
    and (e.value#>>'{}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))),0,
 'the audit details of the new actions hold only counts, and the parent run id for a top-up start');
select is((select coalesce(string_agg(distinct a.action||':'||pg_temp.keys(a.detail),' | ' order by a.action||':'||pg_temp.keys(a.detail)),'') from public.audit_log a
  where a.entity='migration_runs' and a.entity_id in (pg_temp.run('a')::text,pg_temp.run('t1')::text,pg_temp.run('t2')::text)
   and a.action in ('migration.topup_started','migration.courses_imported','migration.class_metadata_imported','migration.run_undone')),
 'migration.class_metadata_imported:applied,errors,replayed,reused,unmapped | migration.courses_imported:created,errors,existing | '
 ||'migration.run_undone:classes,courses,courses_kept,kept_blocked,kept_changed,kept_dependent,links,people,restored,rooms | migration.topup_started:parent',
 '... under exactly these keys');
select is((select count(*)::integer from public.audit_log a where a.entity='migration_runs'
  and a.entity_id in (pg_temp.run('z')::text,pg_temp.run('a')::text,pg_temp.run('t1')::text,pg_temp.run('t2')::text)
  and a.detail::text ~* '(rimd|demo|course rimd|#[0-9a-f]{6}|example\.test)'),0,
 '... and no class code, name, colour or free text is in any audit row of the four runs');

-- ---------------------------------------------------------------------------------------------------------------
-- 6. Receipts, read at the end: only the allowed keys, and no string other than a uuid or '#rrggbb'.
select is((select count(*)::integer from import_private.migration_run_steps s, jsonb_object_keys(s.result) k
  where (s.step='course' and k not in ('course_before','course_after'))
   or (s.step='details' and k not in ('revision_before','revision_after','room_before','room_after','round_before','round_after','colour_before','colour_after'))),0,
 'every receipt holds only the keys of its step');
select is((select count(*)::integer from import_private.migration_run_steps s where pg_temp.keys(s.result)
  <> case s.step when 'course' then 'course_after,course_before' else 'colour_after,colour_before,revision_after,revision_before,room_after,room_before,round_after,round_before' end),0,
 'every receipt holds all the keys of its step');
select is((select count(*)::integer from import_private.migration_run_steps s, jsonb_each(s.result) e
  where jsonb_typeof(e.value) not in ('string','number','null')
   or (jsonb_typeof(e.value)='string' and (e.value#>>'{}') !~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|#[0-9a-f]{6})$')),0,
 'no receipt holds a string other than a uuid or a lower-case #rrggbb colour');
select is((select count(*)::integer from import_private.migration_run_steps),24,'the four runs hold 24 receipts in all');

-- ---------------------------------------------------------------------------------------------------------------
-- 7. Error hygiene: MESSAGE_TEXT of the refusals (GET STACKED DIAGNOSTICS in pg_temp.act) carries no row value.
select is(pg_temp.act(1,format('select public.import_class_metadata(%L,%L::jsonb)',pg_temp.run('z'),pg_temp.page(
  pg_temp.mrow(1,pg_temp.cls('rimd-z'),'1',pg_temp.un(),pg_temp.un())||jsonb_build_object('name','rimd-z · Demo Course · Sat 10:00'))))->>'message','Run unavailable',
 'a closed run refuses a page that carries a class name with the fixed text only');
select ok((select count(*) from refusals where msg='Top-up run')>=5 and (select count(*) from refusals where msg='Invalid metadata rows')=1
  and (select count(*) from refusals where msg='Mapping pending')>=5 and (select count(*) from refusals where msg='Run has later labels')=1,
 'the Top-up run, Invalid metadata rows, Mapping pending and Run has later labels refusals were captured with their MESSAGE_TEXT');
select is((select coalesce(string_agg(distinct msg,' | ' order by msg),'') from refusals
  where msg in ('Top-up run','Invalid metadata rows','Mapping pending')
   and msg ~* '(rimd|demo|sat 10:00|example\.test|#[0-9a-f]{6}|[0-9a-f]{8}-[0-9a-f]{4}-)'),'',
 'those three refusals contain none of the synthetic class codes, names, colours or ids');
select is((select coalesce(string_agg(distinct msg,' | ' order by msg),'') from refusals
  where msg ~* '(rimd|demo|sat 10:00|example\.test|#[0-9a-f]{6}|[0-9a-f]{8}-[0-9a-f]{4}-)'),'',
 'no refusal captured in this file contains a synthetic class code, name, colour, email or id');
select is((select coalesce(string_agg(distinct msg,' | ' order by msg),'') from refusals),
 'Import unavailable | Invalid course rows | Invalid metadata rows | Invalid page | Invalid run | Mapping pending | Parent run unavailable | Ref key changed | '
 ||'Run has later labels | Run has top-ups | Run open | Run unavailable | Top-up run',
 'every refusal raised in this file used one of the fixed texts');

select * from finish();
rollback;
