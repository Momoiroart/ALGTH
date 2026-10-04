begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W5 (Claude a48b3d4c, 20261004170000_bulk_lesson_access.sql): set_class_lesson_access_bulk opens or hides many
-- lessons of one class's course atomically. Authority, Algonova and decline refusals; argument and scope refusals;
-- per-row behaviour for existing (open with future open_at, hidden, locked) and missing rows; compare-and-set staleness;
-- request-id replay (incl. the ABA case); nothing outside class_lesson_access, the audit row and the request record is
-- written. Synthetic rows (a50…); everything rolls back. REPEATABLE READ and two-session races: relief w5 race harness.
-- Course X d5000a50-…01 (versions X1 …11, X2 …12; lessons f5000a50-…01-08), course Y …02 (version Y1 …21, lesson …91).
-- Classes ca000a50-…: K1 active (teacher A), K2 paused (A), K3 pending review (A), K4 no teacher, K5 archived (A),
-- K6 declined (A), K7 algonova (A).

create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;

-- Fixtures (as postgres).
insert into public.courses(id,org_id,slug,title) values
 ('d5000a50-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','a50-course-x','{"en":"A50 X","th":"A50 X"}'),
 ('d5000a50-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','a50-course-y','{"en":"A50 Y","th":"A50 Y"}');
insert into public.course_versions(id,org_id,course_id,version,published) values
 ('d5000a50-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000001','a50-x1',true),
 ('d5000a50-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000001','a50-x2',true),
 ('d5000a50-0000-4000-8000-000000000021','11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000002','a50-y1',true);
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values
 ('d5000a50-0000-4000-8000-000000000031','11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000001','a50-mx','{"en":"MX"}',1),
 ('d5000a50-0000-4000-8000-000000000032','11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000002','a50-my','{"en":"MY"}',1);
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order)
select ('f5000a50-0000-4000-8000-00000000000'||n)::uuid,'11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000001',
 'd5000a50-0000-4000-8000-000000000031','a50-l'||n,'{"en":"L"}',n from generate_series(1,8) n;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order) values
 ('f5000a50-0000-4000-8000-000000000091','11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000002','d5000a50-0000-4000-8000-000000000032','a50-y1','{"en":"Y"}',1);
insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review,learning_platform) values
 ('ca000a50-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','A50 K1','00000000-0000-4000-8000-000000000002','active',false,'ours'),
 ('ca000a50-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','A50 K2','00000000-0000-4000-8000-000000000002','paused',false,'ours'),
 ('ca000a50-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','A50 K3','00000000-0000-4000-8000-000000000002','active',true,'ours'),
 ('ca000a50-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','A50 K4',null,'active',false,'ours'),
 ('ca000a50-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','A50 K5','00000000-0000-4000-8000-000000000002','active',false,'ours'),
 ('ca000a50-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','A50 K6','00000000-0000-4000-8000-000000000002','active',false,'ours'),
 ('ca000a50-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','A50 K7','00000000-0000-4000-8000-000000000002','active',false,'algonova');
insert into public.class_courses(org_id,class_id,course_id,version_id)
select '11111111-1111-4111-8111-111111111111',('ca000a50-0000-4000-8000-00000000000'||n)::uuid,'d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011'
from generate_series(1,6) n;
update public.classes set status='archived' where id='ca000a50-0000-4000-8000-000000000005';
update public.classes set status='archived',needs_admin_review=true,declined_at=now(),declined_by='00000000-0000-4000-8000-000000000001',decline_reason='a50 test'
 where id='ca000a50-0000-4000-8000-000000000006';
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state,open_at) values
 ('11111111-1111-4111-8111-111111111111','ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','f5000a50-0000-4000-8000-000000000001','open','2027-03-01 03:00:00.123456+00'),
 ('11111111-1111-4111-8111-111111111111','ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','f5000a50-0000-4000-8000-000000000002','hidden',null),
 ('11111111-1111-4111-8111-111111111111','ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','f5000a50-0000-4000-8000-000000000003','locked',null),
 ('11111111-1111-4111-8111-111111111111','ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','f5000a50-0000-4000-8000-000000000005','open',null),
 ('11111111-1111-4111-8111-111111111111','ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','f5000a50-0000-4000-8000-000000000006','hidden',null),
 ('11111111-1111-4111-8111-111111111111','ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','f5000a50-0000-4000-8000-000000000007','locked',null);

-- Fingerprints of what must never change.
create temporary table a50_before as
select 'lesson_progress' t, md5(coalesce(string_agg(x::text,'|' order by x::text),'')) h from public.lesson_progress x
union all select 'code_snapshots', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.code_snapshots x
union all select 'xp_ledger', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.xp_ledger x
union all select 'student_achievements', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.student_achievements x
union all select 'classes', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.classes x
union all select 'class_courses', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.class_courses x;
create temporary table a50_rows as select lesson_id, state, open_at from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001';
grant select on a50_rows, a50_before to authenticated;

-- 1. Grants.
select ok(has_function_privilege('authenticated','public.set_class_lesson_access_bulk(uuid,uuid,uuid,text,jsonb,uuid)','execute'),'authenticated may execute');
select ok(not has_function_privilege('anon','public.set_class_lesson_access_bulk(uuid,uuid,uuid,text,jsonb,uuid)','execute'),'anon may not execute');
select ok(not has_function_privilege('service_role','public.set_class_lesson_access_bulk(uuid,uuid,uuid,text,jsonb,uuid)','execute'),'service_role may not execute');
select ok(not has_table_privilege('authenticated','public.lesson_access_requests','select') and not has_table_privilege('anon','public.lesson_access_requests','select')
 and not has_table_privilege('service_role','public.lesson_access_requests','select'),'no API role can read the request records');
select ok((select relrowsecurity from pg_class where oid='public.lesson_access_requests'::regclass),'request records have RLS on');

-- 2. Arguments (admin, K1): 22023 'Invalid lesson access selection', nothing written.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null}]',null)$$,'22023','Invalid lesson access selection','a NULL request id is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','locked',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','locked is not a bulk target');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011',null,
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','a NULL target is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '{"lesson_id":"f5000a50-0000-4000-8000-000000000003"}','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','items that are not an array are refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','zero items are refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 (select jsonb_agg(jsonb_build_object('lesson_id',gen_random_uuid()::text,'expected_status','locked','expected_open_at',null)) from generate_series(1,501)),'e5000a50-0000-4000-8000-0000000000f0')$$,
 '22023','Invalid lesson access selection','501 items are refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 (select jsonb_agg(jsonb_build_object('lesson_id',gen_random_uuid()::text,'expected_status','locked','expected_open_at',null)) from generate_series(1,500)),'e5000a50-0000-4000-8000-0000000000f0')$$,
 '40001','Lesson selection changed','500 items pass the argument check (then fail scope: unknown lessons)');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '["f5000a50-0000-4000-8000-000000000003"]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','an item that is not an object is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null,"name":"x"}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','an extra key is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked"}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','a missing expected_open_at key is refused (even when null)');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-xyz","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','a bad uuid is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":5,"expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','a numeric lesson id is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"opened","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','an unknown expected status is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":1798772400}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','a numeric open_at is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456"}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','an open_at without an offset is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-13-45T03:00:00+00:00"}]','e5000a50-0000-4000-8000-0000000000f0')$$,'22023','Invalid lesson access selection','an impossible open_at date is refused (22023, not a raw data error)');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},{"lesson_id":"F5000A50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f0')$$,
 '22023','Invalid lesson access selection','the same lesson twice (other case) is refused');

-- 3. Scope (admin, K1): 40001 'Lesson selection changed'.
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000002','d5000a50-0000-4000-8000-000000000021','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000091","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f1')$$,'40001','Lesson selection changed','a course not on the class is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000012','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f1')$$,'40001','Lesson selection changed','a version the class does not use is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},{"lesson_id":"f5000a50-0000-4000-8000-000000000091","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f1')$$,
 '40001','Lesson selection changed','a lesson of another course is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f2000000-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f1')$$,'40001','Lesson selection changed','another school''s lesson is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-0000000000ff","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f1')$$,'40001','Lesson selection changed','an unknown lesson id is refused');

-- 4. Stale selections (admin, K1): 40001 'Lesson access changed', every row unchanged, no audit.
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"open","expected_open_at":null},{"lesson_id":"f5000a50-0000-4000-8000-000000000007","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f2')$$,
 '40001','Lesson access changed','one stale state refuses the whole selection');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123Z"}]','e5000a50-0000-4000-8000-0000000000f2')$$,
 '40001','Lesson access changed','an open_at that lost its microseconds (a JS Date) is stale');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','open',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-0000000000f2')$$,
 '40001','Lesson access changed','a missing row is (locked, NULL): expecting hidden is stale');
reset role;
select results_eq($$select lesson_id::text, state, open_at::text from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' order by 1$$,
 $$select lesson_id::text, state, open_at::text from a50_rows order by 1$$,'after every refusal the access rows are unchanged');
select is((select count(*)::int from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%'),0,'no audit row after refusals');
select is((select count(*)::int from public.lesson_access_requests),0,'no request recorded after refusals');

-- 5. Target hidden (admin, K1): open with future open_at, hidden, locked, missing.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is(public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456+00:00"},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001'),
 '{"class_id":"ca000a50-0000-4000-8000-000000000001","course_id":"d5000a50-0000-4000-8000-000000000001","version_id":"d5000a50-0000-4000-8000-000000000011","target":"hidden","changed":3,"unchanged":1,"total":4,"replayed":false}'::jsonb,
 'hide: 3 changed (open+future, locked, missing), 1 unchanged (already hidden)');
reset role;
select results_eq($$select lesson_id::text, state, open_at from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' and lesson_id::text like 'f5000a50-0000-4000-8000-00000000000_' and right(lesson_id::text,1) in ('1','2','3','4') order by 1$$,
 $$select * from (values ('f5000a50-0000-4000-8000-000000000001','hidden',null::timestamptz),('f5000a50-0000-4000-8000-000000000002','hidden',null),
   ('f5000a50-0000-4000-8000-000000000003','hidden',null),('f5000a50-0000-4000-8000-000000000004','hidden',null)) v$$,'all four are hidden with no open_at');
select results_eq($$select org_id::text, course_id::text from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' and lesson_id='f5000a50-0000-4000-8000-000000000004'$$,
 $$select * from (values ('11111111-1111-4111-8111-111111111111','d5000a50-0000-4000-8000-000000000001')) v$$,'the inserted row has the school and the course');
select results_eq($$select lesson_id::text, state, open_at::text from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' and right(lesson_id::text,1) in ('5','6','7','8') order by 1$$,
 $$select lesson_id::text, state, open_at::text from a50_rows where right(lesson_id::text,1) in ('5','6','7','8') order by 1$$,'unselected lessons are untouched');
select is((select count(*)::int from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%'),1,'one audit row');
select results_eq($$select actor_id::text, entity, entity_id, (select array_agg(k order by k) from jsonb_object_keys(detail) k)::text, detail->'lesson_ids', detail->>'changed', detail->>'unchanged', detail->>'total', detail->>'target'
 from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%'$$,
 $$select * from (values ('00000000-0000-4000-8000-000000000001','classes','ca000a50-0000-4000-8000-000000000001','{changed,course_id,lesson_ids,target,total,unchanged,version_id}',
   '["f5000a50-0000-4000-8000-000000000001","f5000a50-0000-4000-8000-000000000003","f5000a50-0000-4000-8000-000000000004"]'::jsonb,'3','1','4','hidden')) v$$,
 'the audit row has exactly ids, counts and the target (changed lessons only, sorted)');
select is((select count(*)::int from public.lesson_access_requests where request_id='e5000a50-0000-4000-8000-000000000001' and class_id='ca000a50-0000-4000-8000-000000000001'
 and actor_id='00000000-0000-4000-8000-000000000001'),1,'the request is recorded with its class and caller');

-- 6. Replay and the ABA case.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is(public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456+00:00"},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001'),
 '{"class_id":"ca000a50-0000-4000-8000-000000000001","course_id":"d5000a50-0000-4000-8000-000000000001","version_id":"d5000a50-0000-4000-8000-000000000011","target":"hidden","changed":3,"unchanged":1,"total":4,"replayed":true}'::jsonb,
 'the same request again returns the stored result with replayed true');
reset role;
update public.class_lesson_access set state='locked' where class_id='ca000a50-0000-4000-8000-000000000001' and lesson_id='f5000a50-0000-4000-8000-000000000003';
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456+00:00"},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001'))->>'replayed','true',
 'ABA: after a third party set a lesson back, the old request id still replays');
reset role;
select is((select state from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' and lesson_id='f5000a50-0000-4000-8000-000000000003'),'locked',
 'ABA: the replay did not overwrite the later change');
select is((select count(*)::int from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%'),1,'replays write no audit row');
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','open',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000002')$$,
 '40001','Lesson access changed','a new request with the screen''s (now stale) state is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000002','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001')$$,
 '22023','Invalid lesson access selection','a request id reused for another class is refused');
-- 9da4cac4: the replay is bound to the action too (course, version, target, items hash).
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456+00:00"},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000005","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001')$$,
 '22023','Invalid lesson access selection','a reused id with other lessons (same count) is refused, not reported as saved');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','open',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456+00:00"},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001')$$,
 '22023','Invalid lesson access selection','a reused id with another target is refused');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001')$$,
 '22023','Invalid lesson access selection','a reused id with other expected states is refused');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000004","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000003","expected_status":"locked","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"open","expected_open_at":"2027-03-01T03:00:00.123456+00:00"}]','e5000a50-0000-4000-8000-000000000001'))->>'replayed','true',
 'the same payload in another item order still replays');
reset role;
select is((select count(*)::int from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%'),1,'mismatched replays write no audit row');
select is((select state from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' and lesson_id='f5000a50-0000-4000-8000-000000000005'),
 (select state from a50_rows where lesson_id='f5000a50-0000-4000-8000-000000000005'),'a mismatched replay changed nothing');
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000001')$$,
 '22023','Invalid lesson access selection','a request id reused by another caller is refused');

-- 7. Target open (admin, K1): open with future open_at, hidden, already open, missing; open_at cleared.
reset role;
update public.class_lesson_access set state='open', open_at='2027-04-01 00:00:00+00' where class_id='ca000a50-0000-4000-8000-000000000001' and lesson_id='f5000a50-0000-4000-8000-000000000007';
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is(public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','open',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000005","expected_status":"open","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000006","expected_status":"hidden","expected_open_at":null},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000007","expected_status":"open","expected_open_at":"2027-04-01T00:00:00+00:00"},
   {"lesson_id":"f5000a50-0000-4000-8000-000000000008","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000003'),
 '{"class_id":"ca000a50-0000-4000-8000-000000000001","course_id":"d5000a50-0000-4000-8000-000000000001","version_id":"d5000a50-0000-4000-8000-000000000011","target":"open","changed":3,"unchanged":1,"total":4,"replayed":false}'::jsonb,
 'open: 3 changed (hidden, open+future, missing), 1 unchanged (already open now)');
reset role;
select results_eq($$select lesson_id::text, state, open_at from public.class_lesson_access where class_id='ca000a50-0000-4000-8000-000000000001' and right(lesson_id::text,1) in ('5','6','7','8') order by 1$$,
 $$select * from (values ('f5000a50-0000-4000-8000-000000000005','open',null::timestamptz),('f5000a50-0000-4000-8000-000000000006','open',null),
   ('f5000a50-0000-4000-8000-000000000007','open',null),('f5000a50-0000-4000-8000-000000000008','open',null)) v$$,'all four are open now, with no open_at');
select is((select count(*)::int from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%'),2,'a second audit row for the second action');

-- 8. Authority.
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000010'))->>'unchanged','1',
 'the class''s own teacher (active, reviewed class) may call it');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000002','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000011'))->>'changed','1',
 'the own teacher of a paused class may call it');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000003','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','a class waiting for review is refused to its teacher');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000004','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','a class with no teacher is refused to a teacher');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000005','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','an archived class is refused to its teacher');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000006','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','a declined class is refused to its teacher');
select pg_temp.as_user('00000000-0000-4000-8000-000000000003');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','another teacher is refused');
select pg_temp.as_user('00000000-0000-4000-8000-000000000006');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','a parent is refused');
select pg_temp.as_user('00000000-0000-4000-8000-000000000004');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','a pupil is refused');
select pg_temp.as_user('00000000-0000-4000-8000-000000000007');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','a frozen admin is refused');
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000012')$$,'42501','Class access denied','another school''s admin is refused');
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000004','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000013'))->>'changed','1','an admin may change a class with no teacher');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000005','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000014'))->>'changed','1','an admin may change an archived (not declined) class');
select is((public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000003','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000015'))->>'changed','1','an admin may change a class waiting for review');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000006','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000016')$$,'55000','Declined class is closed','a declined class is closed to admins too');
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000007','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000001","expected_status":"locked","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000016')$$,'42501','Class learns on another platform','an Algonova class is refused');
select throws_ok($$select count(*) from public.lesson_access_requests$$,'42501',null,'an admin cannot read the request records');
reset role;
set local role anon;
select throws_ok($$select public.set_class_lesson_access_bulk('ca000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000001','d5000a50-0000-4000-8000-000000000011','hidden',
 '[{"lesson_id":"f5000a50-0000-4000-8000-000000000002","expected_status":"hidden","expected_open_at":null}]','e5000a50-0000-4000-8000-000000000017')$$,'42501',null,'anon cannot call it');
reset role;

-- 9. Nothing else changed.
select results_eq($$select t, h from a50_before order by t$$,
 $$select t, h from (
  select 'lesson_progress' t, md5(coalesce(string_agg(x::text,'|' order by x::text),'')) h from public.lesson_progress x
  union all select 'code_snapshots', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.code_snapshots x
  union all select 'xp_ledger', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.xp_ledger x
  union all select 'student_achievements', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.student_achievements x
  union all select 'classes', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.classes x
  union all select 'class_courses', md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from public.class_courses x) y order by t$$,
 'progress, snapshots, XP, achievements, classes and class_courses are byte-for-byte unchanged');
select is((select count(*)::int from public.audit_log where action='class.lesson_access_bulk_set' and entity_id like 'ca000a50-%' and (detail::text ~ 'A50 K|"name"|display_name|LocalDemo')),0,'no audit row carries a name');

select * from finish();
rollback;
