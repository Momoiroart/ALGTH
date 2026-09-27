begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- A paused class keeps everyone's access (a timetable state); archiving still removes learners.
select throws_ok($$update public.classes set status='frozen' where id='c1000000-0000-4000-8000-000000000002'$$,'23514',null,'only active, paused or archived');
-- Class B: teacher Demo Teacher A (…02), student Demo Student Ready (…05), open lesson f1…01.
update public.classes set status='paused' where id='c1000000-0000-4000-8000-000000000002';
update public.classes set teacher_id='00000000-0000-4000-8000-000000000002' where id='c1000000-0000-4000-8000-000000000002' and teacher_id<>'00000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select ok(exists(select 1 from public.classes where id='c1000000-0000-4000-8000-000000000002'),'student still sees the paused class');
select ok(exists(select 1 from jsonb_array_elements(public.get_my_course_map()) x where x->>'class_id'='c1000000-0000-4000-8000-000000000002'),'student course map still lists the paused class');
select lives_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(1)','demo-v1')$$,'student keeps practising in a paused class');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select ok(public.teaches_class('c1000000-0000-4000-8000-000000000002'),'teacher still teaches the paused class');
select ok(exists(select 1 from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'),'teacher still sees the student''s learning');
reset role;
-- Archive: learners lose the class, the admin keeps it.
update public.classes set status='archived' where id='c1000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select ok(not exists(select 1 from jsonb_array_elements(public.get_my_course_map()) x where x->>'class_id'='c1000000-0000-4000-8000-000000000002'),'archived class leaves the course map');
select throws_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(2)','demo-v1')$$,'42501',null,'no learning in an archived class');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select ok(exists(select 1 from public.classes where id='c1000000-0000-4000-8000-000000000002' and status='archived'),'admin still sees the archived class');
reset role;
select * from finish();
rollback;
