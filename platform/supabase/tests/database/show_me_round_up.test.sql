begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- CLAUDE for Relief, 26 Oct 2026: 20261026230000_show_me_round_up (Q-O14-1, the Owner 26 Oct 21:57 "b"). "Show me how"
-- pays half a step's practice points rounded up: 1 -> 1, 2 -> 1, 3 -> 2; once only; nothing after a right answer.
-- Written by the builder, not run by the builder (Relief runs pgTAP). Synthetic seed learner 5 and a synthetic lesson made
-- inside this transaction (code_cases.test.sql's fixture pattern); the rollback undoes all.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids)
 values('f1390000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-roundup','{"en":"Test round-up lesson","th":"บทเรียนทดสอบปัดขึ้น"}',998,'trace',0,'posn-test-v1','["posn-pytest-roundup:challenge"]');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,right_ids,right_lines) values
 ('f1390000-0000-4000-8000-000000000002','challenge',encode(sha256(convert_to('b','UTF8')),'hex'),5,true,array['b'],'{}'),
 ('f1390000-0000-4000-8000-000000000002','one',encode(sha256(convert_to('b','UTF8')),'hex'),1,false,array['b'],'{}'),
 ('f1390000-0000-4000-8000-000000000002','two',encode(sha256(convert_to('b','UTF8')),'hex'),2,false,array['b'],'{}'),
 ('f1390000-0000-4000-8000-000000000002','three',encode(sha256(convert_to('b','UTF8')),'hex'),3,false,array['b'],'{}'),
 ('f1390000-0000-4000-8000-000000000002','paid',encode(sha256(convert_to('b','UTF8')),'hex'),1,false,array['b'],'{}');
insert into public.class_courses(org_id,class_id,course_id,version_id)
 select org_id,'c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000004','d1000000-0000-4000-8000-000000000104' from public.classes where id='c1000000-0000-4000-8000-000000000002' on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
 select org_id,id,'d1000000-0000-4000-8000-000000000004','f1390000-0000-4000-8000-000000000002','open' from public.classes where id='c1000000-0000-4000-8000-000000000002'
 on conflict(org_id,class_id,lesson_id) do update set state='open',open_at=null;

select ok((select prosecdef and proconfig@>array['search_path=pg_catalog'] from pg_proc where oid='public.reveal_lesson_step(uuid,text)'::regprocedure),'reveal_lesson_step stays security definer with search_path pinned');
select ok(not has_function_privilege('anon','public.reveal_lesson_step(uuid,text)','execute') and has_function_privilege('authenticated','public.reveal_lesson_step(uuid,text)','execute'),'anon cannot call it; authenticated can');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
-- Three wrong tries on each step opens "Show me how"; 'paid' is answered right on its 3rd try.
select is((select count(*) filter (where r is not null) from (select public.check_lesson_step('f1390000-0000-4000-8000-000000000002',s,'a') r from unnest(array['one','two','three','paid']) s,generate_series(1,2)) x),8::bigint,'two wrong tries on each step');
select is((select count(*) filter (where r is not null) from (select public.check_lesson_step('f1390000-0000-4000-8000-000000000002',s,'a') r from unnest(array['one','two','three']) s) x),3::bigint,'a third wrong try on one, two and three');
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000002','paid','b')->'awarded','0'::jsonb,'a right answer after wrong tries pays nothing');

select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000002','one')->'awarded','1'::jsonb,'a 1-point step pays 1 when shown, not 0');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000002','two')->'awarded','1'::jsonb,'a 2-point step pays 1');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000002','three')->'awarded','2'::jsonb,'a 3-point step pays 2 (half, rounded up)');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000002','one')->'awarded','0'::jsonb,'a second reveal pays nothing');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000002','paid')->'awarded','0'::jsonb,'a step already answered right pays nothing when shown');
select is((select array_agg(points order by step) from public.lesson_step_answers where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000002'),
 array[1,0,2,1],'the rows hold 1, 2 and 1 once (one, paid, three, two)');
select ok((select bool_and(revealed and correct) from public.lesson_step_answers where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000002'),'every shown step is marked shown and right');

select * from finish();
rollback;
