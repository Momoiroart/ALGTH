begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W1: the operational course catalog (20261004101500_operational_courses.sql): who reads the three tables,
-- the admin RPCs (validation, create/retry/revision, teacher eligibility, audit), class assignment, the booking
-- guard on sessions, archived courses and Algonova separation. Synthetic people, classes and meetings (w1…); all of
-- it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000000a1'||lpad(n::text,3,'0'))::uuid,'authenticated','authenticated','w1-'||n||'@example.test','{}','{}',now(),now()
from generate_series(1,4) n;
-- 001/002 active teachers, 003 inactive teacher, 004 a student (never eligible).
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-0000000a1001','11111111-1111-4111-8111-111111111111','W1 teacher one','active'),
 ('00000000-0000-4000-8000-0000000a1002','11111111-1111-4111-8111-111111111111','W1 teacher two','active'),
 ('00000000-0000-4000-8000-0000000a1003','11111111-1111-4111-8111-111111111111','W1 teacher frozen','frozen'),
 ('00000000-0000-4000-8000-0000000a1004','11111111-1111-4111-8111-111111111111','W1 student','active');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000a1001','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000a1002','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000a1003','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000a1004','11111111-1111-4111-8111-111111111111','student');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000a10-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','W1 class one','00000000-0000-4000-8000-0000000a1001','active'),
 ('ca000a10-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','W1 class two','00000000-0000-4000-8000-0000000a1002','active'),
 ('ca000a10-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','W1 class three','00000000-0000-4000-8000-0000000a1001','active'),
 ('ca000a10-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','W1 class four','00000000-0000-4000-8000-0000000a1002','active');
-- Class one: a future meeting by teacher one. Class two: a past meeting by teacher one (historic) and a future one by
-- teacher two.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('5e000a10-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca000a10-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000a1001','2027-03-01 03:00Z','2027-03-01 04:00Z'),
 ('5e000a10-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca000a10-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000a1001','2026-01-06 03:00Z','2026-01-06 04:00Z'),
 ('5e000a10-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca000a10-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000a1002','2027-03-02 03:00Z','2027-03-02 04:00Z'),
 ('5e000a10-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','ca000a10-0000-4000-8000-000000000004','00000000-0000-4000-8000-0000000a1001','2027-03-03 03:00Z','2027-03-03 04:00Z');
create temporary table w1_counts as select
 (select count(*) from public.class_courses) as class_courses,
 (select count(*) from public.class_lesson_access) as access,
 (select count(*) from public.courses) as courses;
grant select on w1_counts to authenticated;

create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;

-- 1. Anonymous: nothing.
set local role anon;
select throws_ok('select * from public.operational_courses','42501',null,'anon cannot read the catalog');
select throws_ok('select * from public.class_operational_courses','42501',null,'anon cannot read class courses');
reset role;

-- 2. Admin A creates courses through the RPC.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.save_operational_course('c0000a10-0000-4000-8000-000000000001',0,'  Python Start Year1-2 ','local','active',false,'{}')).name,'Python Start Year1-2','create trims the name');
select is((select revision from public.operational_courses where id='c0000a10-0000-4000-8000-000000000001'),1::bigint,'a new course starts at revision 1');
select is((public.save_operational_course('c0000a10-0000-4000-8000-000000000001',0,'Python Start Year1-2','local','active',false,'{}')).revision,1::bigint,'a retried create (same id and payload) returns the saved row');
select is((select count(*) from public.audit_log where entity='operational_courses' and entity_id='c0000a10-0000-4000-8000-000000000001'),1::bigint,'the retry writes no second audit row');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000001',0,'Python Start Y1','local','active',false,'{}')$$,'40001',null,'a stale revision with a different payload is refused');
select is((public.save_operational_course('c0000a10-0000-4000-8000-000000000001',1,'Python Start Y1-2','local','active',false,'{}')).revision,2::bigint,'an update with the current revision bumps it');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'python start y1-2','custom','active',false,'{}')$$,'23505',null,'names are unique per school, ignoring case');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'   ','custom','active',false,'{}')$$,'22023',null,'a blank name is refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,repeat('x',121),'custom','active',false,'{}')$$,'22023',null,'a name over 120 characters is refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Bad'||chr(10)||'name','custom','active',false,'{}')$$,'22023',null,'a control character is refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','mainline','active',false,'{}')$$,'22023',null,'an unknown kind is refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','custom','active',true,'{}')$$,'22023',null,'restricted with no teachers is refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','custom','active',false,'{00000000-0000-4000-8000-0000000a1001}')$$,'22023',null,'teachers on an unrestricted course are refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','custom','active',true,array['00000000-0000-4000-8000-0000000a1001'::uuid,null])$$,'22023',null,'a null teacher id is refused');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','custom','active',true,'{00000000-0000-4000-8000-0000000a1004}')$$,'22023','Teacher unavailable','a student is not an eligible teacher');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','custom','active',true,'{00000000-0000-4000-8000-0000000a1003}')$$,'22023','Teacher unavailable','an inactive teacher cannot be newly added');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000002',0,'Other','custom','active',true,'{00000000-0000-4000-8000-000000000009}')$$,'22023','Teacher unavailable','a user of another school is not an eligible teacher');
-- A restricted course for teacher two only, and an Algonova course.
select is((public.save_operational_course('c0000a10-0000-4000-8000-000000000003',0,'HKICO-Group','custom','active',true,'{00000000-0000-4000-8000-0000000a1002,00000000-0000-4000-8000-0000000a1002}')).restrict_teachers,true,'a restricted course saves');
select is((select count(*) from public.operational_course_teachers where course_id='c0000a10-0000-4000-8000-000000000003'),1::bigint,'duplicate teacher ids are stored once');
select is((public.save_operational_course('c0000a10-0000-4000-8000-000000000004',0,'Coding Knight','algonova','active',false,'{}')).kind,'algonova','an Algonova course saves');

-- 3. Class assignment.
select lives_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001','c0000a10-0000-4000-8000-000000000001',null)$$,'assign an unrestricted course to class one');
select lives_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001','c0000a10-0000-4000-8000-000000000001','c0000a10-0000-4000-8000-000000000004')$$,'the same assignment again is a no-op, whatever was expected');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001','c0000a10-0000-4000-8000-000000000004',null)$$,'40001',null,'a stale expected course is refused');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001','c0000a10-0000-4000-8000-000000000003','c0000a10-0000-4000-8000-000000000001')$$,'55000',null,'a restricted course whose teachers miss a booked meeting is refused');
select lives_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000002','c0000a10-0000-4000-8000-000000000003',null)$$,'class two (teacher two) takes the restricted course');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000004','c0000a10-0000-4000-8000-000000000003',null)$$,'55000','Course teachers conflict with booked meetings','an eligible class teacher but a booked meeting by someone else is refused');
-- Fix 3 (23405f9): the class's own teacher counts, even with no meetings booked.
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000003','c0000a10-0000-4000-8000-000000000003',null)$$,'55000','Course teachers conflict with assigned classes','a restricted course that leaves out the class teacher is refused (no meetings booked)');
select lives_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000003','c0000a10-0000-4000-8000-000000000001',null)$$,'class three takes the unrestricted course');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000001',2,'Python Start Y1-2','local','active',true,'{00000000-0000-4000-8000-0000000a1002}')$$,'55000','Course teachers conflict with assigned classes','restricting a course away from an assigned class teacher is refused');
select lives_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000003',null,'c0000a10-0000-4000-8000-000000000001')$$,'class three clears its course again');
select is((select count(*) from public.audit_log where action='set_class_operational_course' and entity_id in ('ca000a10-0000-4000-8000-000000000001','ca000a10-0000-4000-8000-000000000002')),2::bigint,'each real assignment is audited once');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000001',2,'Python Start Y1-2','local','active',true,'{00000000-0000-4000-8000-0000000a1002}')$$,'55000',null,'restricting a course away from a booked teacher is refused');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-0000000000ff','c0000a10-0000-4000-8000-000000000001',null)$$,'42501',null,'an unknown class is refused');
reset role;
-- Counted as the table owner, as the baseline was.
select is((select class_courses from w1_counts),(select count(*) from public.class_courses),'no class_courses written');
select is((select access from w1_counts),(select count(*) from public.class_lesson_access),'no lesson access written');
select is((select courses from w1_counts),(select count(*) from public.courses),'no learning course written');

-- 4. The booking guard: on class two only teacher two may be booked.
select throws_ok($$insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('5e000a10-0000-4000-8000-000000000010','11111111-1111-4111-8111-111111111111','ca000a10-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000a1001','2027-03-09 03:00Z','2027-03-09 04:00Z')$$,'22023','Teacher not eligible for course','booking an ineligible teacher is refused');
select throws_ok($$update public.sessions set teacher_id='00000000-0000-4000-8000-0000000a1001' where id='5e000a10-0000-4000-8000-000000000003'$$,'22023','Teacher not eligible for course','moving a meeting to an ineligible teacher is refused');
select lives_ok($$update public.sessions set cancel_reason=null where id='5e000a10-0000-4000-8000-000000000002'$$,'an update that changes no booking field passes (the historic meeting by teacher one)');
select lives_ok($$update public.sessions set ends_at='2026-01-06 04:30Z' where id='5e000a10-0000-4000-8000-000000000002'$$,'a past meeting by teacher one can still have its time corrected (fix 4)');
select throws_ok($$update public.sessions set starts_at='2027-04-06 03:00Z',ends_at='2027-04-06 04:00Z' where id='5e000a10-0000-4000-8000-000000000002'$$,'22023','Teacher not eligible for course','moving that past meeting into the future checks the teacher');
select lives_ok($$update public.sessions set status='cancelled',cancel_reason='w1 test' where id='5e000a10-0000-4000-8000-000000000003'$$,'cancelling a meeting passes');

-- 5. Reads by role.
select pg_temp.as_user('00000000-0000-4000-8000-0000000a1001');
select is((select count(*) from public.class_operational_courses where class_id::text like 'ca000a10%'),2::bigint,'teacher one reads class one (current) and class two (historic meeting)');
select is((select count(*) from public.operational_courses where id::text like 'c0000a10%'),2::bigint,'teacher one reads only the two assigned courses');
select is((select count(*) from public.operational_course_teachers),0::bigint,'a teacher reads no eligibility rows');
select throws_ok($$select public.save_operational_course('c0000a10-0000-4000-8000-000000000005',0,'Teacher course','custom','active',false,'{}')$$,'42501',null,'a teacher cannot save a course');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001',null,'c0000a10-0000-4000-8000-000000000001')$$,'42501',null,'a teacher cannot assign a course');
select throws_ok($$insert into public.operational_courses(id,org_id,name,kind) values(gen_random_uuid(),'11111111-1111-4111-8111-111111111111','Direct','custom')$$,'42501',null,'no direct table writes');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-0000000a1004');
select is((select count(*) from public.operational_courses)+(select count(*) from public.class_operational_courses)+(select count(*) from public.operational_course_teachers),0::bigint,'a student reads nothing');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000006');
select is((select count(*) from public.operational_courses)+(select count(*) from public.class_operational_courses),0::bigint,'a parent reads nothing');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select is((select count(*) from public.operational_courses where id::text like 'c0000a10%'),0::bigint,'another school''s admin reads none of school A''s courses');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001',null,'c0000a10-0000-4000-8000-000000000001')$$,'42501',null,'another school''s admin cannot touch school A''s class');
reset role;

-- 6. Archive: kept on the class that has it, refused for new assignments.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.save_operational_course('c0000a10-0000-4000-8000-000000000004',1,'Coding Knight','algonova','archived',false,'{}')).status,'archived','archive a course');
select throws_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001','c0000a10-0000-4000-8000-000000000004','c0000a10-0000-4000-8000-000000000001')$$,'22023','Course unavailable','an archived course is not assignable');
select is((select count(*) from public.class_operational_courses where class_id='ca000a10-0000-4000-8000-000000000001' and course_id='c0000a10-0000-4000-8000-000000000001'),1::bigint,'class one keeps its course');
select lives_ok($$select public.set_class_operational_course('ca000a10-0000-4000-8000-000000000001',null,'c0000a10-0000-4000-8000-000000000001')$$,'clearing a class course works');
reset role;

select * from finish();
rollback;
