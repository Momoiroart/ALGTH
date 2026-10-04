begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W1 companion (Claude 776aaa0, 20261004112600_class_teacher_course_guard.sql): changing a class's teacher
-- to one off its restricted catalog course's list is refused (22023); the guard only tries the org schedule lock
-- (55P03 when busy, never waits); same teacher and name-only updates are not checked; archived courses still
-- restrict; unrestricted and no-course classes are free; the decline and state guards keep precedence. The
-- REPEATABLE READ and two-session cases run outside this file (relief c776 race harness). Synthetic rows (c7…).
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000000c700'||n)::uuid,'authenticated','authenticated','c7-'||n||'@example.test','{}','{}',now(),now() from generate_series(1,4) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-0000000c700'||n)::uuid,'11111111-1111-4111-8111-111111111111','C7 person '||n,'active' from generate_series(1,4) n;
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000c7001','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000c7002','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000c7003','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000c7004','11111111-1111-4111-8111-111111111111','student');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000c70-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','C7 restricted class','00000000-0000-4000-8000-0000000c7001','active'),
 ('ca000c70-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','C7 open-course class','00000000-0000-4000-8000-0000000c7001','active'),
 ('ca000c70-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','C7 no-course class','00000000-0000-4000-8000-0000000c7001','active');
insert into public.operational_courses(id,org_id,name,kind,restrict_teachers) values
 ('c0000c70-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','C7 restricted','custom',true),
 ('c0000c70-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','C7 open','custom',false);
insert into public.operational_course_teachers(org_id,course_id,teacher_id) values
 ('11111111-1111-4111-8111-111111111111','c0000c70-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000c7001');
insert into public.class_operational_courses(org_id,class_id,course_id) values
 ('11111111-1111-4111-8111-111111111111','ca000c70-0000-4000-8000-000000000001','c0000c70-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','ca000c70-0000-4000-8000-000000000002','c0000c70-0000-4000-8000-000000000002');

select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7002' where id='ca000c70-0000-4000-8000-000000000001'$$,
 '22023','Teacher not eligible for course','a teacher off the restricted list is refused');
select lives_ok($$update public.classes set name='C7 restricted class (renamed)' where id='ca000c70-0000-4000-8000-000000000001'$$,'a name-only update is not checked');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7001',learning_platform=learning_platform where id='ca000c70-0000-4000-8000-000000000001'$$,'saving the same teacher (class-form shape) is not checked');
insert into public.operational_course_teachers(org_id,course_id,teacher_id) values
 ('11111111-1111-4111-8111-111111111111','c0000c70-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000c7002');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7002' where id='ca000c70-0000-4000-8000-000000000001'$$,'a teacher on the list is allowed');
update public.operational_courses set status='archived' where id='c0000c70-0000-4000-8000-000000000001';
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7003' where id='ca000c70-0000-4000-8000-000000000001'$$,
 '22023','Teacher not eligible for course','an archived course still restricts its class');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7003' where id='ca000c70-0000-4000-8000-000000000002'$$,'an unrestricted course does not restrict');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7003' where id='ca000c70-0000-4000-8000-000000000003'$$,'a class with no course is free');
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7004' where id='ca000c70-0000-4000-8000-000000000003'$$,
 '42501',null,'a non-teacher is refused by the class state guard first');
update public.classes set status='archived',needs_admin_review=true,declined_at=now(),declined_by='00000000-0000-4000-8000-000000000001',decline_reason='c7 test' where id='ca000c70-0000-4000-8000-000000000002';
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-0000000c7001' where id='ca000c70-0000-4000-8000-000000000002'$$,
 '55000',null,'a declined class keeps the decline guard''s refusal first');
select ok(not has_function_privilege('authenticated','public.try_lock_room_schedule(uuid)','execute') and not has_function_privilege('anon','public.guard_class_teacher_course()','execute'),'neither function is executable by API roles');

select * from finish();
rollback;
