begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- CLAUDE for Relief, 21 Oct 2026: 20261021180000_predict_run_gate (the Owner 17:45, "Replay only after right/Hint 2").
-- check_lesson_step hands back a predict step's run (runs '*', whose output is the answer) only for a right answer or
-- once the learner has opened Hint 2; a choice's own run (runs-><pick>) still comes back on any pick.
-- Written by the builder, not run by the builder (Relief runs pgTAP). Synthetic seed learner 5 and a synthetic Python
-- lesson made inside this transaction; the rollback undoes all.
-- The lesson: 'predict' (right: c; runs '*' prints 3) and 'pick' (right: b; each pick has its own run).
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids)
 values('f1390000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-predict','{"en":"Test predict lesson","th":"บทเรียนทดสอบ"}',998,'trace',0,'posn-test-v1','["posn-pytest-predict:predict"]');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,right_ids,runs) values
 ('f1390000-0000-4000-8000-000000000002','predict',encode(sha256(convert_to('c','UTF8')),'hex'),5,false,array['c'],'{"*":{"out":"3\n"}}'),
 ('f1390000-0000-4000-8000-000000000002','pick',encode(sha256(convert_to('b','UTF8')),'hex'),5,false,array['b'],'{"a":{"out":"1\n"},"b":{"out":"2\n"}}');
insert into public.class_courses(org_id,class_id,course_id,version_id)
 select org_id,'c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000004','d1000000-0000-4000-8000-000000000104' from public.classes where id='c1000000-0000-4000-8000-000000000002' on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
 select org_id,id,'d1000000-0000-4000-8000-000000000004','f1390000-0000-4000-8000-000000000002','open' from public.classes where id='c1000000-0000-4000-8000-000000000002'
 on conflict(org_id,class_id,lesson_id) do update set state='open',open_at=null;
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000002';

select ok((select prosrc from pg_proc where oid='public.check_lesson_step(uuid,text,text)'::regprocedure) like '%hints_used>=2%','check_lesson_step is 20261021180000''s');
select ok(not has_function_privilege('anon','public.check_lesson_step(uuid,text,text)','execute') and has_function_privilege('authenticated','public.check_lesson_step(uuid,text,text)','execute'),'grants unchanged: authenticated only');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;

-- Before Hint 2: a wrong predict pick gets no run (the answer stays hidden); the verdict itself is unchanged.
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','predict','a')-'run','{"correct":false,"awarded":0,"tries":1}'::jsonb,'a wrong predict pick: the same verdict');
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','predict','b')->'run','null'::jsonb,'a wrong predict pick before Hint 2: no run');
-- A choice's own run is the child's program, not the answer: it still comes back on a wrong pick.
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','pick','a')->'run','{"out":"1\n"}'::jsonb,'a wrong pick still gets its own run');
-- Hint 1 does not open it.
select lives_ok($$select public.use_lesson_hint('f1390000-0000-4000-8000-000000000002',1)$$,'Hint 1 opened');
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','predict','a')->'run','null'::jsonb,'after Hint 1 only: still no run');
-- Hint 2 opens the replay, even on a wrong pick.
select lives_ok($$select public.use_lesson_hint('f1390000-0000-4000-8000-000000000002',2)$$,'Hint 2 opened');
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','predict','a')->'run','{"out":"3\n"}'::jsonb,'after Hint 2: a wrong pick gets the run');
reset role;

-- A right answer gets the run without any hint (a second learner state: progress cleared).
update public.lesson_progress set hints_used=0,answer_revealed=false where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000002';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','predict','a')->'run','null'::jsonb,'hints cleared: a wrong pick has no run again');
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','predict','c')->'run','{"out":"3\n"}'::jsonb,'a right pick gets the run with no hint');
reset role;

select * from finish();
rollback;
