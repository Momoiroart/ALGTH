begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- CLAUDE for Relief, 16 Oct 2026: 20261016130000_code_cases (POSN Python CP-A). A Python lesson (kind 'trace') mixes
-- choice steps with code steps: a code step <step> keeps its cases as gate rows '<step>:case-<n>' and its "Show me how"
-- model program as the non-gate row '<step>:how' in lesson_step_keys. code_case_inputs(lesson, step) hands an enrolled
-- learner that step's inputs (hidden ones too, never an expected output); check_code_cases(lesson, step, code, outputs)
-- judges one step's outputs, pays a case's points once for a first clean answer, gives a rescue only for a visible case,
-- and the gate needs one Check with every case of that step right. '<step>:how' opens after 3 Checks, pays nothing
-- after an all-right Check, and spoils a clean retry. check_lesson_step refuses a step id with ':'.
-- Written by the builder, not run by the builder (Relief runs pgTAP). Synthetic seed learner 5 and a synthetic Python
-- lesson made inside this transaction; the rollback undoes all.
-- No C or Luau lesson key has an input (taken before the fixture; the seed's Python lessons are in courses 004 and 005,
-- and the HKICO Blockly and Scratch lessons, which use code cases too, in 006 and 007).
create temp table code_inputs_before on commit drop as select count(*) as n from public.lesson_step_keys k join public.lessons l on l.id=k.lesson_id where k.input is not null and l.course_id not in ('d1000000-0000-4000-8000-000000000004','d1000000-0000-4000-8000-000000000005','d1000000-0000-4000-8000-000000000006','d1000000-0000-4000-8000-000000000007'); -- the code-case courses: POSN Python, HKICO Python, HKICO Blockly, HKICO Scratch
grant select on code_inputs_before to authenticated;
-- The lesson: 'challenge' a choice gate (right: b, 5 points). Code step fix: case-1 visible 2/3 prints 5, case-2 hidden
-- 10/25 prints 35, case-3 hidden 7/8 prints 15; fix:how worth 8 (half: 4). Code step write: case-1 visible 4/3 prints
-- 12, case-2 hidden 5/5 prints 25; write:how worth 4.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids)
 values('f1390000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-code','{"en":"Test coding lesson","th":"บทเรียนทดสอบ"}',999,'trace',0,'posn-test-v1','["posn-pytest-code:challenge"]');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,right_ids,right_lines,input,visible) values
 ('f1390000-0000-4000-8000-000000000001','challenge',encode(sha256(convert_to('b','UTF8')),'hex'),5,true,array['b'],'{}',null,false),
 ('f1390000-0000-4000-8000-000000000001','fix:case-1',encode(sha256(convert_to('5','UTF8')),'hex'),2,true,'{}',array['5'],E'2\n3',true),
 ('f1390000-0000-4000-8000-000000000001','fix:case-2',encode(sha256(convert_to('35','UTF8')),'hex'),3,true,'{}','{}',E'10\n25',false),
 ('f1390000-0000-4000-8000-000000000001','fix:case-3',encode(sha256(convert_to('15','UTF8')),'hex'),3,true,'{}','{}',E'7\n8',false),
 ('f1390000-0000-4000-8000-000000000001','fix:how',encode(sha256(convert_to('a = int(input())','UTF8')),'hex'),8,false,'{}',array['a = int(input())','b = int(input())','print(a + b)'],null,false),
 ('f1390000-0000-4000-8000-000000000001','write:case-1',encode(sha256(convert_to('12','UTF8')),'hex'),2,true,'{}',array['12'],E'4\n3',true),
 ('f1390000-0000-4000-8000-000000000001','write:case-2',encode(sha256(convert_to('25','UTF8')),'hex'),2,true,'{}','{}',E'5\n5',false),
 ('f1390000-0000-4000-8000-000000000001','write:how',encode(sha256(convert_to('print(a * b)','UTF8')),'hex'),4,false,'{}',array['a = int(input())','b = int(input())','print(a * b)'],null,false);
insert into public.class_courses(org_id,class_id,course_id,version_id)
 select org_id,'c1000000-0000-4000-8000-000000000002',x.course,x.version from public.classes,(values('d1000000-0000-4000-8000-000000000003'::uuid,'d1000000-0000-4000-8000-000000000103'::uuid),('d1000000-0000-4000-8000-000000000004'::uuid,'d1000000-0000-4000-8000-000000000104'::uuid)) x(course,version) where id='c1000000-0000-4000-8000-000000000002' on conflict do nothing;
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id in ('f1390000-0000-4000-8000-000000000001','f1300000-0000-4000-8000-000025600001');
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005' and lesson_id in ('f1390000-0000-4000-8000-000000000001','f1300000-0000-4000-8000-000025600001');

-- Schema and privileges.
select has_column('public','lesson_step_keys','input','lesson_step_keys.input added');
select col_not_null('public','lesson_step_keys','visible','visible is not null');
select col_default_is('public','lesson_step_keys','visible','false','visible defaults to false');
select ok(to_regprocedure('public.code_case_inputs(uuid)') is null and to_regprocedure('public.check_code_cases(uuid,text,jsonb)') is null,'only the per-step signatures exist');
select ok(not has_table_privilege('authenticated','public.lesson_step_keys','select') and not has_table_privilege('anon','public.lesson_step_keys','select'),'no client role can read lesson_step_keys');
select ok((select bool_and(prosecdef and proconfig@>array['search_path=pg_catalog']) from pg_proc where oid in ('public.code_case_inputs(uuid,text)'::regprocedure,'public.check_code_cases(uuid,text,text,jsonb)'::regprocedure)),'the RPCs are security definer with search_path pinned');
select ok(not exists(select 1 from pg_proc p,aclexplode(p.proacl) a where p.oid in ('public.code_case_inputs(uuid,text)'::regprocedure,'public.check_code_cases(uuid,text,text,jsonb)'::regprocedure) and a.grantee=0),'PUBLIC holds no execute');
select ok(not has_function_privilege('anon','public.code_case_inputs(uuid,text)','execute') and not has_function_privilege('anon','public.check_code_cases(uuid,text,text,jsonb)','execute'),'anon cannot call them');
select ok(has_function_privilege('authenticated','public.code_case_inputs(uuid,text)','execute') and has_function_privilege('authenticated','public.check_code_cases(uuid,text,text,jsonb)','execute'),'authenticated may call them');
select ok((select prosrc from pg_proc where oid='public.start_lesson_retry(uuid)'::regprocedure) like '%l.kind is distinct from ''trace''%','start_lesson_retry is 20261005140000''s: a trace lesson (a Python lesson) retries');

-- Constraints (23514).
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,right_lines,input) values('f1390000-0000-4000-8000-000000000001','fix:case-4',repeat('a',64),true,array['x'],'1')$$,'23514',null,'a hidden case cannot store right lines');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input,visible) values('f1390000-0000-4000-8000-000000000001','fix:case-4',repeat('a',64),true,repeat('x',4001),true)$$,'23514',null,'an input over 4000 bytes is refused');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input) values('f1390000-0000-4000-8000-000000000001','fix:case-4',repeat('a',64),false,'1')$$,'23514',null,'a case row must be a gate');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input) values('f1390000-0000-4000-8000-000000000001','fix:case-0',repeat('a',64),true,'1')$$,'23514',null,'case numbers start at 1');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input) values('f1390000-0000-4000-8000-000000000001','case-4',repeat('a',64),true,'1')$$,'23514',null,'a row with an input needs a <step>:case-<n> id');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate) values('f1390000-0000-4000-8000-000000000001','fix:model',repeat('a',64),false)$$,'23514',null,'a step id may end only in :case-<n> or :how');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate,input) values('f1390000-0000-4000-8000-000000000001','fix:case-100',repeat('a',64),true,'1')$$,'23514',null,'at most 99 cases per step');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate) values('f1390000-0000-4000-8000-000000000001','fix:case-4',repeat('a',64),true)$$,'23514',null,'a case row needs an input');
select throws_ok($$insert into public.lesson_step_keys(lesson_id,step,answer_hash,gate) values('f1390000-0000-4000-8000-000000000001','run:how',repeat('a',64),true)$$,'23514',null,'a :how row is never a gate');

set local role anon;
select throws_ok($$select public.code_case_inputs('f1390000-0000-4000-8000-000000000001','fix')$$,'42501',null,'anon is refused the inputs');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;

-- No student read of keys; inputs only to a learner the lesson is open for.
select throws_ok($$select * from public.lesson_step_keys$$,'42501',null,'a student cannot read lesson_step_keys');
select throws_ok($$select public.code_case_inputs('f1390000-0000-4000-8000-000000000001','fix')$$,'42501',null,'the lesson not open for the class: no inputs');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[]')$$,'42501',null,'the lesson not open for the class: no check');
reset role;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
 select c.org_id,c.id,x.course,x.lesson,'open' from public.classes c,(values('f1390000-0000-4000-8000-000000000001'::uuid,'d1000000-0000-4000-8000-000000000004'::uuid),('f1300000-0000-4000-8000-000025600001'::uuid,'d1000000-0000-4000-8000-000000000003'::uuid)) x(lesson,course)
 where c.id='c1000000-0000-4000-8000-000000000002'
 on conflict(org_id,class_id,lesson_id) do update set state='open',open_at=null;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;

-- Inputs: only the asked step's cases, by case number, hidden ones flagged; no expected output, no how.
select is(public.code_case_inputs('f1390000-0000-4000-8000-000000000001','fix'),'[{"id":"case-1","input":"2\n3","visible":true},{"id":"case-2","input":"10\n25","visible":false},{"id":"case-3","input":"7\n8","visible":false}]'::jsonb,
 'fix: its three cases only, visible flagged, ids case-<n>');
select is(public.code_case_inputs('f1390000-0000-4000-8000-000000000001','write'),'[{"id":"case-1","input":"4\n3","visible":true},{"id":"case-2","input":"5\n5","visible":false}]'::jsonb,'write: its two cases only');
select is(public.code_case_inputs('f1390000-0000-4000-8000-000000000001','challenge'),'[]'::jsonb,'a choice step has no case inputs');
select is(public.code_case_inputs('f1390000-0000-4000-8000-000000000001','fix:case-1'),'[]'::jsonb,'a full case id is not a step');

-- check_lesson_step refuses a case or how row and writes nothing; the step with no cases has no code check.
select throws_ok($$select public.check_lesson_step('f1390000-0000-4000-8000-000000000001','fix:case-1','5')$$,'22023','Unknown step','check_lesson_step refuses a case row');
select throws_ok($$select public.check_lesson_step('f1390000-0000-4000-8000-000000000001','fix:how','a = int(input())')$$,'22023','Unknown step','check_lesson_step refuses a how row');
select is((select count(*) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001'),0::bigint,'the refused step checks left no answer row');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','challenge','x','[]')$$,'22023','Not a code step','check_code_cases on a choice step is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','nope','x','[]')$$,'22023','Not a code step','check_code_cases on an unknown step is refused');

-- Refused shapes.
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[{"id":"case-1","out":"5"},{"id":"case-2","out":"35"},{"id":"case-9","out":"15"}]')$$,'22023','Cases do not match step','an unknown case id is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[{"id":"case-1","out":"5"},{"id":"case-2","out":"35"}]')$$,'22023','Cases do not match step','a missing case is refused (write''s ids are not fix''s)');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[{"id":"case-1","out":"5"},{"id":"case-1","out":"5"},{"id":"case-2","out":"35"},{"id":"case-3","out":"15"}]')$$,'22023','Cases do not match step','a repeated case is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[{"id":"write:case-1","out":"5"},{"id":"case-2","out":"35"},{"id":"case-3","out":"15"}]')$$,'22023','Cases do not match step','a full id from another step is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x',(select jsonb_agg(jsonb_build_object('id','case-'||n,'out','')) from generate_series(1,51) n))$$,'22023','Invalid outputs','more than 50 cases are refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix',repeat('x',50001),'[{"id":"case-1","out":"5"},{"id":"case-2","out":"35"},{"id":"case-3","out":"15"}]')$$,'22023','Invalid program','a program over 50000 bytes is refused');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','{"case-1":"5"}')$$,'22023','Invalid outputs','outputs must be an array');
select throws_ok($$select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[{"id":"case-1","out":5},{"id":"case-2","out":"35"},{"id":"case-3","out":"15"}]')$$,'22023','Invalid outputs','an output must be text');
select throws_ok($$select public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','fix:case-2')$$,'22023','Unknown step','a case (a gate) is never revealed');
select is((select count(*) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001'),0::bigint,'the refused Checks left no answer row');

-- fix Check 1: the visible case wrong, the hidden ones right (first try: 3 + 3 points).
create temp table check1 on commit drop as select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','print(a, b)','[{"id":"case-1","out":"23\n","error":null,"timedOut":false},{"id":"case-2","out":"35\n","error":null,"timedOut":false},{"id":"case-3","out":"15\n","error":null,"timedOut":false}]') as reply;
select is((select reply from check1),'{"correct":false,"awarded":6,"cases":[{"id":"case-1","passed":false,"visible":true,"rescue":{"line":1,"lines":1}},{"id":"case-2","passed":true,"visible":false},{"id":"case-3","passed":true,"visible":false}]}'::jsonb,
 'fix check 1: visible wrong with a rescue line, hidden right, 6 points for the first clean hidden cases');
select throws_ok($$select public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','fix:how')$$,'22023','Not available yet','fix:how is closed after 1 Check');

-- fix Check 2: the visible right now, the hidden wrong: passed false and no rescue; nothing paid (not a first try).
create temp table check2 on commit drop as select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','print(5)','[{"id":"case-1","out":"5\n"},{"id":"case-2","out":"5\n"},{"id":"case-3","out":"5\n"}]') as reply;
select is((select reply from check2),'{"correct":false,"awarded":0,"cases":[{"id":"case-1","passed":true,"visible":true},{"id":"case-2","passed":false,"visible":false},{"id":"case-3","passed":false,"visible":false}]}'::jsonb,
 'fix check 2: a wrong hidden case says passed false without a rescue; no points for a later right answer');
select throws_ok($$select public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','fix:how')$$,'22023','Not available yet','fix:how is closed after 2 Checks');

-- Patchwork: every fix case has been right once, but never in one Check: no correct_at, so no pass.
select ok((select bool_and(correct) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'fix:case-%'),'every fix case has been right in some Check');
select ok((select bool_and(correct_at is null) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'fix:case-%'),'patchwork: no fix case has correct_at before an all-right Check');

-- fix Check 3: right output but an error or a timeout is not right.
select is((select jsonb_agg(c->'passed' order by c->>'id') from jsonb_array_elements(public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','x','[{"id":"case-1","out":"5","error":"EOFError: EOF when reading a line"},{"id":"case-2","out":"35","timedOut":true},{"id":"case-3","out":"15"}]')->'cases') c),
 '[false,false,true]'::jsonb,'fix check 3: a case that stopped with an error or ran too long is not right');

-- After 3 failed Checks fix:how opens: the model program, half of 8, paid once.
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','fix:how'),'{"awarded":4,"answer":["a = int(input())","b = int(input())","print(a + b)"]}'::jsonb,'fix:how after 3 failed Checks: the model program at half points');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','fix:how')->'awarded','0'::jsonb,'a second reveal pays nothing');
select is((select points from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='fix:how'),4,'fix:how holds its half once');

-- fix Check 4: every case right (CRLF and trailing newlines normalised): correct, nothing paid again.
select is(public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','a = int(input())','[{"id":"case-1","out":"5\r\n"},{"id":"case-2","out":"35\n\n"},{"id":"case-3","out":"15"}]'),
 '{"correct":true,"awarded":0,"cases":[{"id":"case-1","passed":true,"visible":true},{"id":"case-2","passed":true,"visible":false},{"id":"case-3","passed":true,"visible":false}]}'::jsonb,'fix check 4: all right in one Check is correct; points are paid once');
select ok((select bool_and(correct_at is not null) from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'fix:case-%'),'the all-right Check sets correct_at on every fix case');
select is((select sum(points)::integer from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'fix:case-%'),6,'fix case points total 6: only the first clean answers paid');
select is((select tries from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='fix:how'),4,'every fix Check is a try on fix:how');
select ok(not exists(select 1 from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step like 'write:%'),'a fix Check writes nothing on write');

-- fix passed, write and the challenge not yet: the lesson cannot finish.
select lives_ok($$select public.record_lesson_run('f1390000-0000-4000-8000-000000000001','x','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}','posn-test-v1')$$,'a crafted passing run is recorded');
select throws_ok($$select public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}')$$,'22023',null,'fix all right alone: complete_lesson is refused (write and the challenge are gates)');

-- write: an all-right first Check pays both cases; two more make 3 tries on write:how, which then pays nothing.
select is(public.check_code_cases('f1390000-0000-4000-8000-000000000001','write','print(a * b)','[{"id":"case-1","out":"12\n"},{"id":"case-2","out":"25\n"}]'),
 '{"correct":true,"awarded":4,"cases":[{"id":"case-1","passed":true,"visible":true},{"id":"case-2","passed":true,"visible":false}]}'::jsonb,'write check 1: all right on the first try pays both cases');
select is((select count(*) from (select public.check_code_cases('f1390000-0000-4000-8000-000000000001','write','print(a * b)','[{"id":"case-1","out":"12"},{"id":"case-2","out":"25"}]')->>'correct' c from generate_series(1,2)) x where c='true'),2::bigint,'write checks 2 and 3: all right');
select ok((select correct and tries=3 from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='write:how'),'write:how: 3 tries, marked right by an all-right Check');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','write:how'),'{"awarded":0,"answer":["a = int(input())","b = int(input())","print(a * b)"]}'::jsonb,'write:how after an all-right Check pays nothing');
select is((select points from public.lesson_step_answers where lesson_id='f1390000-0000-4000-8000-000000000001' and step='write:how'),0,'write:how holds no points');
select throws_ok($$select public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}')$$,'22023',null,'fix and write passed, the challenge not yet: still refused');

-- The challenge (a choice step of the same lesson) is checked as before; then the lesson completes.
select is(public.check_lesson_step('f1390000-0000-4000-8000-000000000001','challenge','b')-'run','{"correct":true,"awarded":5,"tries":1}'::jsonb,'check_lesson_step works on the challenge of a lesson with code steps');
select lives_ok($$select public.record_lesson_run('f1390000-0000-4000-8000-000000000001','x','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}','posn-test-v1')$$,'the passing run is recorded');
select is(public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}')->>'completed','true','every gate right: the lesson completes');

-- Practise again: the retry needs new all-right Checks; a reveal in it spoils the clean retry.
select is(public.start_lesson_retry('f1390000-0000-4000-8000-000000000001')->>'retry_revealed','false','a completed Python lesson opens a retry');
-- now() is the transaction's start: date the earlier answers before the retry, as they would be in real time.
reset role;
update public.lesson_step_answers set correct_at=correct_at-interval '1 minute' where lesson_id='f1390000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select lives_ok($$select public.record_lesson_run('f1390000-0000-4000-8000-000000000001','x','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}','posn-test-v1')$$,'a run in the retry');
select throws_ok($$select public.complete_lesson('f1390000-0000-4000-8000-000000000001','{"checks":[{"id":"posn-pytest-code:challenge","passed":true}]}')$$,'22023',null,'the retry needs new all-right Checks');
select is((select count(*) from (select public.check_code_cases('f1390000-0000-4000-8000-000000000001','fix','print(0)','[{"id":"case-1","out":"0"},{"id":"case-2","out":"0"},{"id":"case-3","out":"0"}]')->>'correct' c from generate_series(1,3)) x where c='false'),3::bigint,'3 failed fix Checks in the retry');
select is((select retry_revealed from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000001'),false,'the retry is clean before Show me how');
select is(public.reveal_lesson_step('f1390000-0000-4000-8000-000000000001','fix:how')->'awarded','0'::jsonb,'fix:how in the retry pays nothing again');
select is((select retry_revealed from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1390000-0000-4000-8000-000000000001'),true,'a reveal in the Practise-again round spoils the clean retry');

-- C lessons unchanged: no cases, no code check; no C or Luau key has an input.
select is(public.code_case_inputs('f1300000-0000-4000-8000-000025600001','q1'),'[]'::jsonb,'a C lesson has no case inputs');
select throws_ok($$select public.check_code_cases('f1300000-0000-4000-8000-000025600001','q1','x','[]')$$,'22023','Not a code step','a C lesson has no code check');
select is((select n from code_inputs_before),0::bigint,'no C or Luau lesson key has an input');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'a C lesson run as before');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'completed','true','a C lesson still completes on its run alone');

select * from finish();
rollback;
