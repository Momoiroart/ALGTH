begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- T1 P4·C (GPT, 20261120120000_set_operational_course_lesson.sql): an admin links a sold course to the lesson course it
-- teaches. Admin only, same school, published lesson course with lessons, revision check, retry-safe, one audit row.
-- Synthetic rows only (c4d…); all of it rolls back.
create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;

insert into public.operational_courses(id,org_id,name,kind) values
 ('c4d00000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','C4D synthetic course','custom');
insert into public.courses(id,org_id,slug,title,published) values
 ('c4d00000-0000-4000-8000-0000000000c1','11111111-1111-4111-8111-111111111111','c4d-draft','{"en":"C4D draft","th":"C4D draft"}',false),
 ('c4d00000-0000-4000-8000-0000000000c2','11111111-1111-4111-8111-111111111111','c4d-empty','{"en":"C4D empty","th":"C4D empty"}',true);

-- 1. Who may call it.
select has_function('public','set_operational_course_lesson',array['uuid','bigint','uuid'],'the RPC exists');
set local role anon;
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,null)$$,'42501',null,'anon cannot call it');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'d1000000-0000-4000-8000-000000000005')$$,
  '42501','Admin required','a teacher cannot link courses');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'d1000000-0000-4000-8000-000000000005')$$,
  '42501','Course unavailable','School B admin cannot touch a School A course');
reset role;

-- 2. School A admin: refused lesson courses, then the link, the retry and the stale revision.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'c4d00000-0000-4000-8000-0000000000c1')$$,
  '22023','Lesson course unavailable','an unpublished lesson course is refused');
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'c4d00000-0000-4000-8000-0000000000c2')$$,
  '22023','Lesson course unavailable','a lesson course with no lessons is refused');
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'d2000000-0000-4000-8000-000000000001')$$,
  '22023','Lesson course unavailable','another school''s lesson course is refused');
select is((select lesson_course_id from public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'d1000000-0000-4000-8000-000000000005')),
  'd1000000-0000-4000-8000-000000000005'::uuid,'the admin links the course to HKICO Python');
select is((select revision from public.operational_courses where id='c4d00000-0000-4000-8000-000000000001'),2::bigint,'the revision went up by one');
select is((select revision from public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,'d1000000-0000-4000-8000-000000000005')),
  2::bigint,'the same request again (lost reply) changes nothing');
select throws_ok($$select public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',1,null)$$,
  '40001','Course changed','a stale revision is refused');
select is((select lesson_course_id from public.set_operational_course_lesson('c4d00000-0000-4000-8000-000000000001',2,null)),
  null::uuid,'the admin can clear the link');
reset role;

-- 3. One audit row per real change, none for the retry.
select is((select count(*) from public.audit_log where action='set_operational_course_lesson'
  and entity_id='c4d00000-0000-4000-8000-000000000001'),2::bigint,'two audit rows: link and clear');
select is((select detail->>'previous_lesson_course' from public.audit_log where action='set_operational_course_lesson'
  and entity_id='c4d00000-0000-4000-8000-000000000001' and detail->>'lesson_course' is null),
  'd1000000-0000-4000-8000-000000000005','the clear row names the course it replaced');

select * from finish();
rollback;
