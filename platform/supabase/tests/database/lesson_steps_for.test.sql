begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- CLAUDE for Relief, 14 Nov 2026: 20261114021500_lesson_steps_for (GPT P7 REQUEST 01:52, split agreed 01:56). The read
-- behind GPT's pupil_lesson_steps(p_session): per pupil, their latest lesson, the step they are on and how many steps it has.
-- Written by the builder, not run by the builder (Relief runs pgTAP). Synthetic seed learners 4 and 5 (Demo School A) and
-- 9 (Demo School B), three synthetic lessons made inside this transaction (show_me_round_up.test.sql's fixture pattern):
-- X has three step keys, Y has none (both School A), Z is School B's. The rollback undoes all.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values
 ('f1390000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-steps-x','{"en":"Test steps lesson X","th":"บทเรียนทดสอบขั้น X"}',996,'trace',0,'posn-test-v1','["posn-pytest-steps-x:challenge"]'),
 ('f1390000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-steps-y','{"en":"Test steps lesson Y","th":"บทเรียนทดสอบขั้น Y"}',997,'trace',0,'posn-test-v1','["demo-check"]'),
 -- Z belongs to Demo School B (seed course and module d2000000-...001), so learner 9's progress row keeps its own school.
 ('f1390000-0000-4000-8000-000000000013','22222222-2222-4222-8222-222222222222','d2000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001',
  'posn-pytest-steps-z','{"en":"Test steps lesson Z","th":"บทเรียนทดสอบขั้น Z"}',998,'trace',0,'posn-test-v1','["demo-check"]');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate) values
 ('f1390000-0000-4000-8000-000000000011','one',encode(sha256(convert_to('b','UTF8')),'hex'),1,false),
 ('f1390000-0000-4000-8000-000000000011','two',encode(sha256(convert_to('b','UTF8')),'hex'),1,false),
 ('f1390000-0000-4000-8000-000000000011','challenge',encode(sha256(convert_to('b','UTF8')),'hex'),5,true);
delete from public.lesson_step_answers where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.lesson_progress where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000009');

-- Shape and access: SECURITY DEFINER, search_path pinned, stable (reads only), no caller but service_role.
select ok((select prosecdef and proconfig@>array['search_path=pg_catalog'] and provolatile='s' from pg_proc where oid='public.lesson_steps_for(uuid,uuid[])'::regprocedure),
 'lesson_steps_for is security definer, stable, search_path pinned');
select ok(not has_function_privilege('anon','public.lesson_steps_for(uuid,uuid[])','execute')
 and not has_function_privilege('authenticated','public.lesson_steps_for(uuid,uuid[])','execute'),'anon and authenticated cannot call it (only through GPT''s session check)');
select ok(has_function_privilege('service_role','public.lesson_steps_for(uuid,uuid[])','execute'),'service_role can call it');
select ok(not exists(select 1 from information_schema.routine_privileges where specific_schema='public' and routine_name='lesson_steps_for' and grantee='PUBLIC'),'no PUBLIC execute');

-- No progress yet: no rows; an empty or null list: no rows.
select is((select count(*) from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005']::uuid[])),0::bigint,'a pupil who has not started a lesson gets no row');
select is((select count(*) from public.lesson_steps_for('11111111-1111-4111-8111-111111111111','{}')),0::bigint,'an empty list gives no rows');
select is((select count(*) from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',null)),0::bigint,'a null list gives no rows');

-- Learner 5: Y older, X newer, so X is the lesson now. One right answer, one wrong: on step 2 of 3.
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,updated_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1390000-0000-4000-8000-000000000012','posn-test-v1','started','2099-01-01 08:00+00'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1390000-0000-4000-8000-000000000011','posn-test-v1','started','2099-01-02 08:00+00');
insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,tries,correct,points,first_correct_at,correct_at,updated_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1390000-0000-4000-8000-000000000011','one',1,true,1,'2099-01-02 08:01+00','2099-01-02 08:01+00','2099-01-02 08:01+00'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1390000-0000-4000-8000-000000000011','two',2,false,0,null,null,'2099-01-02 08:03+00');
select results_eq($$select lesson_id,step,steps,updated_at from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])$$,
 $$values ('f1390000-0000-4000-8000-000000000011'::uuid,2,3,'2099-01-02 08:03+00'::timestamptz)$$,
 'latest lesson X: 1 right answer = step 2 of 3; updated_at = the newest answer');

-- Every step right: step stays at 3 of 3 (never 4).
update public.lesson_step_answers set correct=true,first_correct_at='2099-01-02 08:04+00',correct_at='2099-01-02 08:04+00',updated_at='2099-01-02 08:04+00'
 where student_id='00000000-0000-4000-8000-000000000005' and step='two';
insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,tries,correct,points,first_correct_at,correct_at,updated_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1390000-0000-4000-8000-000000000011','challenge',1,true,5,'2099-01-02 08:05+00','2099-01-02 08:05+00','2099-01-02 08:05+00');
select is((select step from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])),3,'all 3 right: step 3 of 3, capped');

-- Practise again: answers right before the retry opened do not count; one right since then = step 2.
update public.lesson_progress set retry_started_at='2099-01-03 08:00+00',updated_at='2099-01-03 08:00+00'
 where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000011';
select is((select step from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])),1,'after Practise again: back to step 1');
update public.lesson_step_answers set correct_at='2099-01-03 08:02+00',updated_at='2099-01-03 08:02+00'
 where student_id='00000000-0000-4000-8000-000000000005' and step='one';
select results_eq($$select step,updated_at from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])$$,
 $$values (2,'2099-01-03 08:02+00'::timestamptz)$$,'one right since the retry: step 2, updated at that answer');

-- Learner 4 is on Y, which has no step keys: step 0 of 0. Both pupils in one call: one row each.
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,updated_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','f1390000-0000-4000-8000-000000000012','posn-test-v1','started','2099-01-01 09:00+00');
select results_eq($$select student_id,lesson_id,step,steps from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005']::uuid[]) order by student_id$$,
 $$values ('00000000-0000-4000-8000-000000000004'::uuid,'f1390000-0000-4000-8000-000000000012'::uuid,0,0), ('00000000-0000-4000-8000-000000000005'::uuid,'f1390000-0000-4000-8000-000000000011'::uuid,2,3)$$,
 'a lesson with no step keys gives 0 of 0; one row per pupil');

-- A completed lesson that is still the latest: shown, step from its answers (here 2 of 3 since the retry).
update public.lesson_progress set status='completed',completed_at='2099-01-03 09:00+00',updated_at='2099-01-03 09:00+00'
 where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000011';
select is((select lesson_id from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])),'f1390000-0000-4000-8000-000000000011'::uuid,'a completed latest lesson still counts as the latest');

-- Same updated_at on two lessons: the lowest lesson id, every time.
update public.lesson_progress set updated_at='2099-02-01 08:00+00' where student_id='00000000-0000-4000-8000-000000000005';
select is((select lesson_id from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])),'f1390000-0000-4000-8000-000000000011'::uuid,'a tie picks the lowest lesson id');

-- Other school: learner 9 (Demo School B) is not read through School A, and School B does not see School A's pupils.
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,updated_at) values
 ('22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000009','f1390000-0000-4000-8000-000000000013','posn-test-v1','started','2099-01-01 10:00+00');
select is((select count(*) from public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000009']::uuid[])),0::bigint,'School A cannot read a School B pupil');
select is((select count(*) from public.lesson_steps_for('22222222-2222-4222-8222-222222222222',array['00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005']::uuid[])),0::bigint,'School B cannot read School A pupils');
select is((select count(*) from public.lesson_steps_for('22222222-2222-4222-8222-222222222222',array['00000000-0000-4000-8000-000000000009']::uuid[])),1::bigint,'School B reads its own pupil');

-- Read only: calling it leaves progress, answers and XP as they were.
select is((select count(*) from (select public.lesson_steps_for('11111111-1111-4111-8111-111111111111',array['00000000-0000-4000-8000-000000000005']::uuid[])) x),1::bigint,'one more call');
select is((select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005' and lesson_id in ('f1390000-0000-4000-8000-000000000011','f1390000-0000-4000-8000-000000000012')),0::bigint,'no XP written');

select * from finish();
rollback;
