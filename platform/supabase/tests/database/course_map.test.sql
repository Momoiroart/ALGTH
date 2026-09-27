-- get_my_course_map returns each class's own lesson access (one row per class and lesson).
-- Student 5 is enrolled in "Demo Other Class"; here they also join "Demo Class A". Both classes
-- use the Luau course, and only class A has opened "use-a-variable".
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005');
update public.class_lesson_access set state='open',open_at=null where class_id='c1000000-0000-4000-8000-000000000001' and lesson_id='f1100000-0000-4000-8000-000000000002';

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
create temp view my_map as select x->>'class_id' class_id,x->>'id' lesson_id,x->>'access_state' access_state,x from jsonb_array_elements(public.get_my_course_map()) x;

select is((select access_state from my_map where lesson_id='f1100000-0000-4000-8000-000000000002' and class_id='c1000000-0000-4000-8000-000000000001'),'open','class A shows its own unlock');
select is((select access_state from my_map where lesson_id='f1100000-0000-4000-8000-000000000002' and class_id='c1000000-0000-4000-8000-000000000002'),'locked','other class keeps the lesson locked');
select is((select count(*) from my_map where lesson_id='f1100000-0000-4000-8000-000000000002'),2::bigint,'one row per class for the same lesson');
select is((select count(distinct class_id) from my_map),2::bigint,'only the two classes the student belongs to');
select ok(not exists(select 1 from my_map where class_id not in ('c1000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000002')),'no rows from classes the student is not in');
select ok(not exists(select 1 from my_map where x ? 'code' or x ? 'answer' or x ? 'solution'),'map still exposes no lesson content');
select ok(not exists(select 1 from my_map m join public.class_lesson_access a on a.lesson_id::text=m.lesson_id and a.class_id::text=m.class_id where a.state='hidden'),'hidden lessons stay out, per class');
reset role;

select * from finish();
rollback;
