begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- CLAUDE for Relief, 16 Oct 2026: 20261016130000_code_cases (POSN Python B3). A coding lesson's cases are gate steps
-- 'case-<n>' in lesson_step_keys; code_case_inputs hands an enrolled learner the inputs (hidden ones too, never an expected
-- output); check_code_cases judges the outputs, pays a case's points once for a first clean answer, gives a rescue only
-- for a visible case, and the gate needs one Check with every case right. "Show me how" ('how') opens after 3 Checks,
-- pays nothing after an all-right Check, and spoils a clean retry. check_lesson_step refuses a coding lesson's steps.
-- Written by the builder, not run by the builder (Relief runs pgTAP). Synthetic seed learner 5 and a synthetic pycode
-- lesson made inside this transaction; the rollback undoes all.
-- The lesson: case-1 visible, input 2/3, prints 5; case-2 hidden, input 10/25, prints 35; 'how' worth 8 (half: 4).
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids)
 values('f1390000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-code','{"en":"Test coding lesson","th":"บทเรียนทดสอบ"}',999,'pycode',0,'posn-test-v1','["posn-pytest-code:cases"]');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,right_lines,input,visible) values
 ('f1390000-0000-4000-8000-000000000001','case-1',encode(sha256(convert_to('5','UTF8')),'hex'),2,true,array['5'],E'2\n3',true),
 ('f1390000-0000-4000-8000-000000000001','case-2',encode(sha256(convert_to('35','UTF8')),'hex'),3,true,'{}',E'10\n25',false),
 ('f1390000-0000-4000-8000-000000000001','how',encode(sha256(convert_to('a = int(input())','UTF8')),'hex'),8,false,array['a = int(input())','b = int(input())','print(a + b)'],null,false);
insert into public.class_courses(org_id,class_id,course_id,version_id)
 select org_id,'c1000000-0000-4000-8000-000000000002',x.course,x.version from public.classes,(values('d1000000-0000-4000-8000-000000000003'::uuid,'d1000000-0000-4000-8000-000000000103'::uuid),('d1000000-0000-4000-8000-000000000004'::uuid,'d1000000-0000-4000-8000-000000000104'::uuid)) x(course,version) where id='c1000000-0000-4000-8000-000000000002' on conflict do nothing;
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id in ('f1390000-0000-4000-8000-000000000001','f1300000-0000-4000-8000-000025600001');
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005' and lesson_id in ('f1390000-0000-4000-8000-000000000001','f1300000-0000-4000-8000-000025600001');
create temp table code_inputs_before on commit drop as select count(*) as n from public.lesson_step_keys k join public.lessons l on l.id=k.lesson_id where k.input is not null and l.kind<>'pycode';
grant select on code_inputs_before to authenticated;

-- Schema and privileges.
select has_column('public','lesson_step_keys','input','lesson_step_keys.input added');
select col_not_null('public','lesson_step_keys','visible','visible is not null');
select col_default_is('public','lesson_step_keys','visible','false','visible defaults to false');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,right_lines,input) values('f1390000-0000-4000-8000-000000000001','case-3',repeat('a',64),true,array['x'],'1')$$,'23514',null,'a hidden case cannot store right lines');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input,visible) values('f1390000-0000-4000-8000-000000000001','case-4',repeat('a',64),true,repeat('x',4001),true)$$,'23514',null,'an input over 4000 bytes is refused');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input) values('f1390000-0000-4000-8000-000000000001','case-5',repeat('a',64),false,'1')$$,'23514',null,'a step with an input must be a gate');
select ok(not has_table_privilege('authenticated','public.lesson_step_keys','select') and not has_table_privilege('anon','public.lesson_step_keys','select'),'no client role can read lesson_step_keys');
select ok((select bool_and(prosecdef and proconfig@>array['search_path=pg_catalog']) from pg_proc where oid in ('public.code_case_inputs(uuid)'::regprocedure,'public.check_code_cases(uuid,text,jsonb)'::regprocedure,'public.start_lesson_retry(uuid)'::regprocedure)),'the RPCs are security definer with search_path pinned');
select ok(not exists(select 1 from pg_proc p,aclexplode(p.proacl) a where p.oid in ('public.code_case_inputs(uuid)'::regprocedure,'public.check_code_cases(uuid,text,jsonb)'::regprocedure,'public.start_lesson_retry(uuid)'::regprocedure) and a.grantee=0),'PUBLIC holds no execute');
select ok(not has_function_privilege('anon','public.code_case_inputs(uuid)','execute') and not has_function_privilege('anon','public.check_code_cases(uuid,text,jsonb)','execute'),'anon cannot call them');
select ok(has_function_privilege('authenticated','public.code_case_inputs(uuid)','execute') and has_function_privilege('authenticated','public.check_code_cases(uuid,text,jsonb)','execute'),'authenticated may call them');

set local role anon;
select throws_ok($$select public.code_case_inputs('f1390000-0000-4000-8000-000000000001')$$,'42501',null,'anon is refused the inputs');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;

-- No student read of keys; inputs only to a learner the lesson is open for.
select throws_ok($$select * from public.lesson_step_keys$$,'42501',null,'a student cannot read lesson_step_keys');
select throws_ok($$select public.code_case_inputs('f1390000-0000-4000-8000-000000000001')$$,'42501',null,'the lesson not open for the class: no inputs');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','[]')$$,'42501',null,'the lesson not open for the class: no check');
reset role;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
 select c.org_id,c.id,x.course,x.lesson,'open' from public.classes c,(values('f1390000-0000-4000-8000-000000000001'::uuid,'d1000000-0000-4000-8000-000000000004'::uuid),('f1300000-0000-4000-8000-000025600001'::uuid,'d1000000-0000-4000-8000-000000000003'::uuid)) x(lesson,course)
 where c.id='c1000000-0000-4000-8000-000000000002'
 on conflict(org_id,class_id,lesson_id) do update set state='open',open_at=null;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is(public.code_case_inputs('f1390000-0000-4000-8000-000000000001'),'[{"id":"case-1","input":"2\n3","visible":true},{"id":"case-2","input":"10\n25","visible":false}]'::jsonb,
 'an enrolled learner gets every case input, visible first; no expected output, no how');

-- A coding lesson has no one-step checks: no case passed on its own, no try on how outside a Check.
select throws_ok($$select public.check_lesson_step('f1390000-0000-4000-8000-000000000001','case-1','5')$$,'22023','Unknown step','check_lesson_step refuses a case of a coding lesson');
select throws_ok($$select public.check_lesson_step('f1390000-0000-4000-8000-000000000001','how','a = int(input())')$$,'22023','Unknown step','check_lesson_step refuses how of a coding lesson');
select is((select count(*) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001'),0::bigint,'the refused step checks left no answer row');

-- Refused shapes.
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','[{"id":"case-1","out":"5"},{"id":"case-9","out":"35"}]')$$,'22023','Cases do not match lesson','an unknown case id is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','[{"id":"case-1","out":"5"}]')$$,'22023','Cases do not match lesson','a missing case is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','[{"id":"case-1","out":"5"},{"id":"case-1","out":"5"},{"id":"case-2","out":"35"}]')$$,'22023','Cases do not match lesson','a repeated case is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x',(select jsonb_agg(jsonb_build_object('id','case-'||n,'out','')) from generate_series(1,51) n))$$,'22023','Invalid outputs','more than 50 cases are refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001',repeat('x',50001),'[{"id":"case-1","out":"5"},{"id":"case-2","out":"35"}]')$$,'22023','Invalid program','a program over 50000 bytes is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','{"case-1":"5"}')$$,'22023','Invalid outputs','outputs must be an array');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','[{"id":"case-1","out":5},{"id":"case-2","out":"35"}]')$$,'22023','Invalid outputs','an output must be text');
select throws_ok($$select public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','case-2')$$,'22023','Unknown step','a case (a gate) is never revealed');

-- Check 1: the visible case wrong, the hidden right (first try: its 3 points).
create temp table check1 on commit drop as select public.check_code_cases('f1390000-0000-4000-8000-000000000001','print(a, b)','[{"id":"case-1","out":"23\n","error":null,"timedOut":false},{"id":"case-2","out":"35\n","error":null,"timedOut":false}]') as reply;
select is((select reply from check1),'{"correct":false,"awarded":3,"cases":[{"id":"case-1","passed":false,"visible":true,"rescue":{"line":1,"lines":1}},{"id":"case-2","passed":true,"visible":false}]}'::jsonb,
 'check 1: visible wrong with a rescue line, hidden right, 3 points for the first clean hidden case');
select throws_ok($$select public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','how')$$,'22023','Not available yet','Show me how is closed after 1 Check');

-- Check 2: the visible right now, the hidden wrong: passed false and no rescue; nothing paid (not a first try).
create temp table check2 on commit drop as select public.check_code_cases('f1390000-0000-4000-8000-000000000001','print(5)','[{"id":"case-1","out":"5\n"},{"id":"case-2","out":"5\n"}]') as reply;
select is((select reply from check2),'{"correct":false,"awarded":0,"cases":[{"id":"case-1","passed":true,"visible":true},{"id":"case-2","passed":false,"visible":false}]}'::jsonb,
 'check 2: a wrong hidden case says passed false without a rescue; no points for a later right answer');
select throws_ok($$select public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','how')$$,'22023','Not available yet','Show me how is closed after 2 Checks');

-- Every case has been right once, but never in one Check: a crafted pass is refused.
select lives_ok($$select public.record_lesson_run('f1390000-0000-4000-8000-000000000001','x','{"checks":[{"id":"posn-pytest-code:cases","passed":true}]}','posn-test-v1')$$,'a crafted passing run is recorded');
select throws_ok($$select public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:cases","passed":true}]}')$$,'22023',null,'complete_lesson is refused: no Check had every case right');
select ok((select bool_and(correct_at is null) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'case-%'),'no case has correct_at before an all-right Check');

-- Check 3: right output but an error or a timeout is not right.
select is((select jsonb_agg(c->'passed' order by c->>'id') from jsonb_array_elements(public.check_code_cases('f1390000-0000-4000-8000-000000000001','x','[{"id":"case-1","out":"5","error":"EOFError: EOF when reading a line"},{"id":"case-2","out":"35","timedOut":true}]')->'cases') c),
 '[false,false]'::jsonb,'check 3: a case that stopped with an error or ran too long is not right');

-- After 3 Checks Show me how opens: the model program, half of 8.
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','how'),'{"awarded":4,"answer":["a = int(input())","b = int(input())","print(a + b)"]}'::jsonb,'Show me how after 3 Checks: the model program at half points');

-- Check 4: every case right (CRLF and trailing newlines normalised): correct, nothing paid again.
select is(public.check_code_cases('f1390000-0000-4000-8000-000000000001','a = int(input())','[{"id":"case-1","out":"5\r\n"},{"id":"case-2","out":"35\n\n"}]'),
 '{"correct":true,"awarded":0,"cases":[{"id":"case-1","passed":true,"visible":true},{"id":"case-2","passed":true,"visible":false}]}'::jsonb,'check 4: all right in one Check is correct; points are paid once');
select is((select sum(points)::integer from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'case-%'),3,'case points total 3: only the first clean answer paid');
select is((select tries from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='how'),4,'every Check is a try on how');
select ok((select correct from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='how'),'an all-right Check marks how right');
select lives_ok($$select public.record_lesson_run('f1390000-0000-4000-8000-000000000001','a = int(input())','{"checks":[{"id":"posn-pytest-code:cases","passed":true}]}','posn-test-v1')$$,'the passing run is recorded');
select is(public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:cases","passed":true}]}')->>'completed','true','the lesson completes after an all-right Check');

-- Practise again works for a coding lesson, and needs a new all-right Check.
select is(public.start_lesson_retry('f1390000-0000-4000-8000-000000000001')->>'retry_revealed','false','a completed coding lesson opens a retry');
-- now() is the transaction's start: date the earlier all-right Check before the retry, as it would be in real time.
reset role;
update public.lesson_step_answers set correct_at=correct_at-interval '1 minute' where lesson_id='f1390000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select lives_ok($$select public.record_lesson_run('f1390000-0000-4000-8000-000000000001','a = int(input())','{"checks":[{"id":"posn-pytest-code:cases","passed":true}]}','posn-test-v1')$$,'a run in the retry');
select throws_ok($$select public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:cases","passed":true}]}')$$,'22023',null,'the retry needs a new all-right Check');

-- how after an all-right Check pays nothing, and a reveal in the retry spoils the clean retry. A fresh how row (as if
-- never revealed) shows the pay rule: the first all-right Check inserts it right.
reset role;
delete from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='how';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select count(*) from (select public.check_code_cases('f1390000-0000-4000-8000-000000000001','a = int(input())','[{"id":"case-1","out":"5"},{"id":"case-2","out":"35"}]')->>'correct' c from generate_series(1,3)) x where c='true'),3::bigint,'3 all-right Checks in the retry');
select is((select retry_revealed from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000001'),false,'the retry is clean before Show me how');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','how')->'awarded','0'::jsonb,'Show me how after an all-right Check pays nothing');
select is((select points from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='how'),0,'how holds no points');
select is((select retry_revealed from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000001'),true,'a reveal in the Practise-again round spoils the clean retry');

-- C lessons unchanged: no cases, no coding check; no other lesson has an input.
select is(public.code_case_inputs('f1300000-0000-4000-8000-000025600001'),'[]'::jsonb,'a C lesson has no case inputs');
select throws_ok($$select public.check_code_cases('f1300000-0000-4000-8000-000025600001','x','[]')$$,'22023','Not a coding lesson','a C lesson has no coding check');
select is((select n from code_inputs_before),0::bigint,'no step or C lesson key has an input');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'a C lesson run as before');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'completed','true','a C lesson still completes on its run alone');

select * from finish();
rollback;
