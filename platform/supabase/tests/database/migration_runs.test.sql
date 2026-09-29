begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(57);

-- Relief R5 (docs/MIGRATION_PLAN.md 7.1; K14, K15, K21): migration runs and the admin import_* wrappers.
-- Seed people: 1 admin A (+teacher), 2 teacher A, 3 other teacher, 4 pupil. Synthetic fixtures use ...0a0x ids,
-- 'Test ...' names and zz9xx codes. Everything rolls back.
create temp table marks(label text primary key, id bigint);
create function pg_temp.as_admin() returns void language sql as $t$ select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true) $t$;
create function pg_temp.run() returns uuid language sql as $t$ select current_setting('test.run')::uuid $t$;
create function pg_temp.files() returns jsonb language sql as $t$ select jsonb_build_array(jsonb_build_object('role','classdb','sha256',repeat('b',64))) $t$;

-- 1. Private tables and function surface.
select is((select count(*)::integer from information_schema.role_table_grants where table_schema='import_private'
  and table_name in ('migration_runs','migration_run_items') and grantee in ('anon','authenticated','service_role')),0,
 'the run tables have no client grants');
select ok((select bool_and(relrowsecurity) from pg_class where oid in ('import_private.migration_runs'::regclass,'import_private.migration_run_items'::regclass)),
 'row level security is on for both run tables');
select is((select coalesce(string_agg(p.proname,',' order by p.proname),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname in ('begin_migration_run','import_rooms','import_link_teachers','import_classes','close_migration_run',
   'migration_verify','undo_migration_run','record_migration_run_items') and (not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog'])),'',
 'every wrapper is a fixed-path security definer');
select ok(not has_function_privilege('anon','public.import_classes(uuid,jsonb)','execute')
  and not has_function_privilege('authenticated','public.record_migration_run_items(uuid,uuid,text,uuid[])','execute')
  and has_function_privilege('service_role','public.record_migration_run_items(uuid,uuid,text,uuid[])','execute')
  and has_function_privilege('authenticated','public.import_classes(uuid,jsonb)','execute'),
 'browsers may call the wrappers, never the service-role run-item recorder; anon calls nothing');

-- 2. Start and resume a run.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.begin_migration_run(repeat('a',64),pg_temp.files(),'2026-10-06','RD1','00000000000000f1')$$,'42501',null,'a teacher cannot start a migration run');
reset role;
select pg_temp.as_admin();
set local role authenticated;
select throws_ok(format($$select public.begin_migration_run(%L,pg_temp.files(),'2026-10-06','RD1','00000000000000f1')$$,v),'22023',null,'a run refuses '||label)
 from (values ('a short plan hash','abc'),('an upper-case plan hash',repeat('A',64))) t(label,v);
select throws_ok($$select public.begin_migration_run(repeat('a',64),'[{"role":"classdb","sha256":"xyz"}]','2026-10-06','RD1','00000000000000f1')$$,'22023',null,'a run refuses a bad file hash');
select throws_ok($$select public.begin_migration_run(repeat('a',64),pg_temp.files(),'2026-10-06','RD1','0000000000000F1')$$,'22023',null,'a run refuses a malformed key fingerprint');
select throws_ok($$select public.begin_migration_run(repeat('a',64),'[{"role":"classdb","sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","name":"x"}]','2026-10-06','RD1','00000000000000f1')$$,'22023',null,
 'a run refuses a file entry with extra keys (no file names)');
select lives_ok($$select set_config('test.run',public.begin_migration_run(repeat('a',64),pg_temp.files(),'2026-10-06','RD1','00000000000000f1')::text,true)$$,'an admin starts a run');
select is(public.begin_migration_run(repeat('a',64),pg_temp.files(),'2026-10-06','RD1','00000000000000f1'),pg_temp.run(),'the same plan resumes the open run');
select throws_ok($$select public.begin_migration_run(repeat('c',64),pg_temp.files(),'2026-10-06','RD2','00000000000000f2')$$,'22023','Ref key changed',
 'a run with another ref key is refused while an earlier run of the school stands');
reset role;
select is((select count(*)::integer from public.audit_log where action='migration.run_started' and entity_id=pg_temp.run()::text and actor_id='00000000-0000-4000-8000-000000000001'),1,
 'starting a run is audited once, with the actor');

-- 3. Rooms.
select pg_temp.as_admin();
set local role authenticated;
select throws_ok($$select public.import_rooms(pg_temp.run(),'[{"row":1,"name":"Test Room 901","link":"x"}]')$$,'22023',null,'a page with a key outside the allow-list is refused');
select throws_ok($$select public.import_rooms(pg_temp.run(),'[{"row":1,"name":"Test Room 901"},{"row":1,"name":"Test Room 902"}]')$$,'22023',null,'a page with a repeated row number is refused');
select set_config('test.rooms',public.import_rooms(pg_temp.run(),
 '[{"row":1,"name":"Test Room 901","branch":"Test Branch"},{"row":2,"name":" Test Room 902 ","capacity":12,"shared":true},{"row":3,"name":""}]')::text,true);
select is((current_setting('test.rooms')::jsonb->>'created')::integer,2,'two new rooms are created');
select is(current_setting('test.rooms')::jsonb->'errors','[{"row":3,"sqlstate":"22023","constraint":null}]'::jsonb,
 'a bad row is reported by row number and SQLSTATE only, and the others still apply');
select is((public.import_rooms(pg_temp.run(),'[{"row":1,"name":"Test Room 901","branch":"Test Branch"},{"row":2,"name":"Test Room 902"}]')->>'existing')::integer,2,
 're-sending the page reuses the rooms (idempotent)');
select is(public.import_rooms(pg_temp.run(),'[{"row":1,"name":"Test Room 901","branch":"Other Branch"}]')->'errors','[{"row":1,"sqlstate":"23505","constraint":null}]'::jsonb,
 'a room name already used at another branch is a 23505 row error, never that branch''s room (R15a F5)');
reset role;
update public.rooms set active=false where name='Test Room 902' and org_id='11111111-1111-4111-8111-111111111111';
select pg_temp.as_admin();
set local role authenticated;
select is(public.import_rooms(pg_temp.run(),'[{"row":1,"name":"Test Room 902"}]')->'errors','[{"row":1,"sqlstate":"55000","constraint":null}]'::jsonb,
 'an inactive room of that name is a 55000 row error, not reused (R15a F5)');
reset role;
update public.rooms set active=true where name='Test Room 902' and org_id='11111111-1111-4111-8111-111111111111';
select is((select row(branch,capacity,allow_shared)::text from public.rooms where name='Test Room 902' and org_id='11111111-1111-4111-8111-111111111111'),row('',12,true)::text,
 'the room keeps the trimmed canonical name, capacity and sharing the admin chose');
select is((select count(*)::integer from import_private.migration_run_items where run_id=pg_temp.run() and entity='room'),2,'the run records the two rooms it created');

-- 4. Teacher links (the logins were made in the app).
select pg_temp.as_admin();
set local role authenticated;
select set_config('test.links',public.import_link_teachers(pg_temp.run(),jsonb_build_array(
 jsonb_build_object('row',1,'email',' DEMO.Teacher.A@example.test ','ref','app:0000000000000a01'),
 jsonb_build_object('row',2,'email','nobody.901@example.test','ref','app:0000000000000a02'),
 jsonb_build_object('row',3,'email','demo.student.a@students.algorithmics.invalid','ref','app:0000000000000a03'),
 jsonb_build_object('row',4,'email','not an email','ref','app:0000000000000a04'),
 jsonb_build_object('row',5,'email','demo.teacher.other@example.test','ref','reg:0000000000000a05')))::text,true);
select is((current_setting('test.links')::jsonb->>'linked')::integer,1,'an active teacher found by email (any case) is linked to the application ref');
select is(current_setting('test.links')::jsonb->'missing','[{"row":2},{"row":3}]'::jsonb,'an unknown email and a pupil are listed as missing, not linked');
select is((select jsonb_agg(e->'row' order by (e->>'row')::integer) from jsonb_array_elements(current_setting('test.links')::jsonb->'errors') e),'[4,5]'::jsonb,
 'a bad email and a non-application ref are row errors');
select is((public.import_link_teachers(pg_temp.run(),'[{"row":1,"email":"demo.teacher.a@example.test","ref":"app:0000000000000a01"}]')->>'existing')::integer,1,
 're-linking the same teacher is idempotent');
select is(public.import_link_teachers(pg_temp.run(),'[{"row":1,"email":"demo.teacher.other@example.test","ref":"app:0000000000000a01"}]')->'errors',
 '[{"row":1,"sqlstate":"23505","constraint":null}]'::jsonb,'a ref already linked to another teacher is a 23505 row error');
reset role;
select is((select person_id from public.person_refs where source_ref='app:0000000000000a01'),'00000000-0000-4000-8000-000000000002'::uuid,
 'the ref points at the teacher');

-- 5. Classes through K14.
select pg_temp.as_admin();
set local role authenticated;
select set_config('test.classes',public.import_classes(pg_temp.run(),jsonb_build_array(
 jsonb_build_object('row',1,'source_ref','classdb:zz901','name','zz901 · Test Course · Sat 10:00','teacher_ref','app:0000000000000a01',
  'learning_platform','algonova','code','zz901','branch','Test Branch','starts_on','2026-10-03',
  'weekly_pattern',jsonb_build_array(jsonb_build_object('day',6,'start','10:00','minutes',90,
   'room_id',(select id from public.rooms where name='Test Room 901' and org_id='11111111-1111-4111-8111-111111111111')))),
 jsonb_build_object('row',2,'source_ref','classdb:zz902','name','zz902 · Test Course · Sun 09:00','teacher_ref','app:0000000000000fff','learning_platform','algonova'),
 jsonb_build_object('row',3,'source_ref','zz903','name','zz903 · Test','teacher_ref','app:0000000000000a01')))::text,true);
select is((current_setting('test.classes')::jsonb->>'created')::integer,1,'a class is created through upsert_class_records');
select is((select jsonb_agg(jsonb_build_object('row',e->'row','sqlstate',e->'sqlstate') order by (e->>'row')::integer)
  from jsonb_array_elements(current_setting('test.classes')::jsonb->'errors') e),
 '[{"row":2,"sqlstate":"22023"},{"row":3,"sqlstate":"22023"}]'::jsonb,'an unknown teacher ref and a source ref outside classdb: are row errors');
select is((public.import_classes(pg_temp.run(),jsonb_build_array(jsonb_build_object('row',1,'source_ref','classdb:zz901','name','zz901 · changed',
  'teacher_ref','app:0000000000000a01')))->>'existing')::integer,1,'re-sending a known source_ref changes nothing (idempotent)');
select throws_ok($$select public.import_classes(pg_temp.run(),'[{"row":1,"source_ref":"classdb:zz905","name":"zz905 · a","teacher_ref":"app:0000000000000a01"},
 {"row":2,"source_ref":"classdb:zz905","name":"zz905 · b","teacher_ref":"app:0000000000000a01"}]')$$,'22023','Invalid class rows',
 'a page that repeats a source_ref is refused whole: two plan rows never become one class (R15a F1)');
reset role;
select is((select row(name,learning_platform,code,teacher_id)::text from public.classes where source_ref='classdb:zz901'),
 row('zz901 · Test Course · Sat 10:00','algonova','zz901','00000000-0000-4000-8000-000000000002'::uuid)::text,
 'the class learns on algonova, keeps its code and first name, and is taught by the linked teacher');
select is((select count(*)::integer from import_private.migration_run_items where run_id=pg_temp.run() and entity='class'),1,'the run records the class it created');
select ok(exists(select 1 from public.audit_log where action='migration.classes_imported' and entity_id=pg_temp.run()::text
  and detail=jsonb_build_object('created',1,'existing',0,'errors',2)),'the page is audited with counts only');

-- 6. Run items for E5 (service_role, the verified caller as p_actor).
-- A no-login Auth user (K12 shape) behind the roster fixture.
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000a01','authenticated','authenticated',
 'a0000000-0000-4000-8000-000000000a01@nologin.algorithmics.invalid','$2a$10$synthetic.hash.a01',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000a01','11111111-1111-4111-8111-111111111111','Test Pupil A01','roster_only');
insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000a01','11111111-1111-4111-8111-111111111111',null);
set local role service_role;
select is(public.record_migration_run_items('00000000-0000-4000-8000-000000000001',pg_temp.run(),'person',array['00000000-0000-4000-8000-000000000a01'::uuid]),1,
 'E5 records a no-login pupil the run created');
select throws_ok($$select public.record_migration_run_items('00000000-0000-4000-8000-000000000001',pg_temp.run(),'person',array['00000000-0000-4000-8000-000000000004'::uuid])$$,
 '22023',null,'only roster_only people of the school can be recorded');
select throws_ok($$select public.record_migration_run_items('00000000-0000-4000-8000-000000000002',pg_temp.run(),'person',array['00000000-0000-4000-8000-000000000a01'::uuid])$$,
 '42501',null,'a teacher as p_actor is refused');
reset role;

-- 7. Verify (counts only).
select pg_temp.as_admin();
set local role authenticated;
select set_config('test.verify',public.migration_verify(pg_temp.run())::text,true);
reset role;
select ok((select bool_and(jsonb_typeof(value)='number') from jsonb_each(current_setting('test.verify')::jsonb))
  and (select count(*) from jsonb_each(current_setting('test.verify')::jsonb))>=30,'verify returns only counts, for every check');
select ok((current_setting('test.verify')::jsonb->>'classes')::integer>=1 and (current_setting('test.verify')::jsonb->>'roster_with_username_must_be_0')::integer=0
  and (current_setting('test.verify')::jsonb->>'roster_with_other_roles_must_be_0')::integer=0,'verify sees the imported class and a clean roster');
select is((current_setting('test.verify')::jsonb->>'nologin_bad_account_must_be_0')::integer,0,
 'verify finds no bad no-login account (the fixture is a proper K12 user)');

-- 8. Close, then undo.
select pg_temp.as_admin();
set local role authenticated;
select throws_ok($$select public.close_migration_run(pg_temp.run(),'done','{}')$$,'22023',null,'close accepts only applied or failed');
select throws_ok($$select public.close_migration_run(pg_temp.run(),'applied','{"Rooms":2}')$$,'22023',null,'close accepts counts under code-shaped keys only');
select lives_ok($$select public.close_migration_run(pg_temp.run(),'applied','{"rooms":2,"classes":1}')$$,'an admin closes the run as applied');
select throws_ok($$select public.import_rooms(pg_temp.run(),'[{"row":1,"name":"Test Room 903"}]')$$,'42501',null,'a closed run takes no more pages');
reset role;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at) select 'e0000000-0000-4000-8000-000000000a01','11111111-1111-4111-8111-111111111111',
 c.id,(select id from public.rooms where name='Test Room 901' and org_id='11111111-1111-4111-8111-111111111111'),c.teacher_id,'2027-01-09 03:00+00','2027-01-09 04:30+00'
 from public.classes c where c.source_ref='classdb:zz901';
insert into public.teaching_logs(id,org_id,session_id,author_id) values('e1000000-0000-4000-8000-000000000a01','11111111-1111-4111-8111-111111111111',
 'e0000000-0000-4000-8000-000000000a01','00000000-0000-4000-8000-000000000002');
select pg_temp.as_admin();
set local role authenticated;
select throws_ok($$select public.undo_migration_run(pg_temp.run())$$,'42501','Run has reports','undo is refused once a report points at a meeting of the run');
reset role;
delete from public.teaching_logs where id='e1000000-0000-4000-8000-000000000a01';
-- A second run (R15a F2). a01 is also the first run's; a02 is only this run's; a03 is only this run's but still in a class.
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-000000000'||n)::uuid,'authenticated','authenticated',
 'a0000000-0000-4000-8000-000000000'||n||'@nologin.algorithmics.invalid','$2a$10$synthetic.hash.'||n,null,null,now()+interval '100 years',now(),now()
 from unnest(array['a02','a03']) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-000000000'||n)::uuid,'11111111-1111-4111-8111-111111111111','Test Pupil '||upper(n),'roster_only' from unnest(array['a02','a03']) n;
insert into public.student_profiles(user_id,org_id,username)
select ('00000000-0000-4000-8000-000000000'||n)::uuid,'11111111-1111-4111-8111-111111111111',null from unnest(array['a02','a03']) n;
insert into public.class_members(org_id,class_id,student_id)
select '11111111-1111-4111-8111-111111111111',c.id,'00000000-0000-4000-8000-000000000a03' from public.classes c
 where c.org_id='11111111-1111-4111-8111-111111111111' and c.source_ref is null order by c.id limit 1;
select pg_temp.as_admin();
set local role authenticated;
select lives_ok($$select set_config('test.run2',public.begin_migration_run(repeat('d',64),pg_temp.files(),'2026-10-06','RD2','00000000000000f1')::text,true)$$,
 'a second run starts with the same ref key');
reset role;
set local role service_role;
select is(public.record_migration_run_items('00000000-0000-4000-8000-000000000001',current_setting('test.run2')::uuid,'person',
 array['00000000-0000-4000-8000-000000000a01','00000000-0000-4000-8000-000000000a02','00000000-0000-4000-8000-000000000a03']::uuid[]),3,
 'the second run records three people, one of them also the first run''s');
reset role;
select pg_temp.as_admin();
set local role authenticated;
select is(public.undo_migration_run(current_setting('test.run2')::uuid)->'people','["00000000-0000-4000-8000-000000000a02"]'::jsonb,
 'undoing the second run hands E7 only the pupil that no standing run and no class holds (R15a F2)');
reset role;
select pg_temp.as_admin();
set local role authenticated;
select set_config('test.undo',public.undo_migration_run(pg_temp.run())::text,true);
select throws_ok($$select public.undo_migration_run(pg_temp.run())$$,'42501',null,'a run is undone once');
reset role;
select is(current_setting('test.undo')::jsonb,'{"classes":1,"rooms":2,"links":1,"people":["00000000-0000-4000-8000-000000000a01"]}'::jsonb,
 'undo deletes the class, the two unused rooms and the teacher link, and hands the no-login pupil to E7');
select is((select count(*)::integer from public.sessions where id='e0000000-0000-4000-8000-000000000a01'),0,'the class''s meetings went with it');
select is((select count(*)::integer from public.person_refs where source_ref='app:0000000000000a01'),0,'the teacher link is removed; the teacher account stays');
select is((select status from import_private.migration_runs where id=pg_temp.run()),'undone','the run is marked undone');
select ok(exists(select 1 from public.audit_log where action='migration.run_undone' and entity_id=pg_temp.run()::text
  and detail=jsonb_build_object('classes',1,'rooms',2,'links',1,'people',1)),'undo is audited with counts only');
select is((select count(*)::integer from public.profiles where id='00000000-0000-4000-8000-000000000002' and status='active'),1,'the teacher account is untouched');

select * from finish();
rollback;
