-- Authored only. Relief runs on a verified synthetic backend, transaction rolls back.
-- Synthetic lesson, synthetic 4-question key (a, c, e, then step 4 unmarked); no paper content and no real key.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
select ok((select relrowsecurity from pg_class where oid='public.restricted_test_keys'::regclass),'key RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.restricted_test_rounds'::regclass),'round RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.restricted_test_answers'::regclass),'answer RLS enabled');
select is((select count(*) from public.restricted_test_keys),0::bigint,'no key shipped in the migration');
select ok(not has_table_privilege('authenticated','public.restricted_test_keys','SELECT') and not has_table_privilege('anon','public.restricted_test_keys','SELECT'),'key hidden from clients');
select ok(not has_table_privilege('authenticated','public.restricted_test_answers','INSERT') and not has_table_privilege('authenticated','public.restricted_test_answers','UPDATE')
 and not has_table_privilege('authenticated','public.restricted_test_rounds','INSERT') and not has_table_privilege('authenticated','public.restricted_test_rounds','UPDATE'),'clients cannot write answers or rounds directly');
select ok(not has_function_privilege('authenticated','public.restricted_test_scope(uuid,uuid)','EXECUTE')
 and not has_function_privilege('authenticated','public.restricted_test_state(uuid,uuid,text)','EXECUTE')
 and not has_function_privilege('authenticated','public.restricted_test_marked(uuid,text)','EXECUTE'),'private helpers not callable by clients');
select ok((select not attnotnull from pg_attribute where attrelid='public.restricted_test_keys'::regclass and attname='right_id'),'a key row may be unmarked (null right choice)');
select ok((select not attnotnull from pg_attribute where attrelid='public.restricted_test_answers'::regclass and attname='correct'),'an answer on an unmarked question has no right/wrong');
select ok(not has_function_privilege('anon','public.check_test_answer(uuid,uuid,integer,text)','EXECUTE')
 and not has_function_privilege('anon','public.get_test_state(uuid,uuid)','EXECUTE'),'anonymous cannot call the test RPCs');
select ok(has_function_privilege('authenticated','public.check_test_answer(uuid,uuid,integer,text)','EXECUTE')
 and has_function_privilege('authenticated','public.finish_test_round(uuid,uuid)','EXECUTE')
 and has_function_privilege('authenticated','public.start_test_round(uuid,uuid)','EXECUTE')
 and has_function_privilege('authenticated','public.get_test_state(uuid,uuid)','EXECUTE'),'signed-in users may call the test RPCs (the scope check decides)');

insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids,completion_enabled)
values('f1890000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000007','e1700000-0000-4000-8000-000000000001','synthetic-scored','{"en":"Synthetic","th":"ทดสอบ"}',1001,'trace',0,'scored-test-v1','[]',false);
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000007','f1890000-0000-4000-8000-000000000004','open');
insert into public.restricted_lesson_scopes(id,org_id,class_id,course_id,course_version_id,lesson_id,content_version,enabled)
select 'a1890000-0000-4000-8000-000000000002',org_id,class_id,course_id,version_id,'f1890000-0000-4000-8000-000000000004','scored-test-v1',true
from public.class_courses where class_id='c1000000-0000-4000-8000-000000000002' and course_id='d1000000-0000-4000-8000-000000000007';
-- The same insert shape the export's keys.private.sql uses: org and content version come from the lesson row.
insert into public.restricted_test_keys(org_id,lesson_id,content_version,step,right_id)
select l.org_id,l.id,l.content_version,k.step,k.right_id from public.lessons l
cross join (values (1,'a'),(2,'c'),(3,'e'),(4,null::text)) k(step,right_id) where l.id='f1890000-0000-4000-8000-000000000004';
select throws_ok($$insert into public.restricted_test_keys values('11111111-1111-4111-8111-111111111111','f1890000-0000-4000-8000-000000000004','scored-test-v1',5,'f')$$,'23514',null,'key outside a-e rejected');
select throws_ok($$insert into public.restricted_test_keys values('11111111-1111-4111-8111-111111111111','f1890000-0000-4000-8000-000000000004','scored-test-v1',5,'A')$$,'23514',null,'upper-case key rejected');
select throws_ok($$insert into public.restricted_test_keys values('11111111-1111-4111-8111-111111111111','f1890000-0000-4000-8000-000000000004','scored-test-v1',5,'')$$,'23514',null,'empty key rejected (unmarked is null, never empty)');
create temp table xp_before as select count(*) n from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
create temp table progress_before as select count(*) n from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';

-- As the synthetic student.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select * from public.restricted_test_keys$$,'42501',null,'student cannot read the key table');
select throws_ok($$select * from public.restricted_test_answers$$,'42501',null,'student cannot read the answer table directly');

-- Empty state: round 1, nothing answered, best null; total = marked questions, questions = every key row.
select is(public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002'),
 '{"round":1,"finished":false,"score":null,"total":3,"questions":4,"unmarked":[4],"best":null,"answers":[]}'::jsonb,'no rounds yet: empty round 1, best null, 3 marked of 4, step 4 unmarked');
select ok(not (public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')::text ~ 'right'),'state never names a right choice');

-- First check opens round 1 and locks the choice.
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'b'),
 '{"round":1,"step":1,"choice":"b","correct":false}'::jsonb,'wrong choice is marked wrong and opens round 1');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'a'),
 '{"round":1,"step":1,"choice":"b","correct":false}'::jsonb,'lock holds: a second choice returns the first choice and mark');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',2,'c'),
 '{"round":1,"step":2,"choice":"c","correct":true}'::jsonb,'right choice is marked right');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',4,'d'),
 '{"round":1,"step":4,"choice":"d","correct":null}'::jsonb,'unmarked step locks the choice with no right/wrong');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',4,'a'),
 '{"round":1,"step":4,"choice":"d","correct":null}'::jsonb,'unmarked step lock holds too');
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',5,'a')$$,'22023',null,'step with no key row refused');
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',3,'f')$$,'22023',null,'choice outside a-e refused');
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',3,null)$$,'22023',null,'empty choice refused');
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',3,'a,b')$$,'22023',null,'more than one choice refused');
select is(public.start_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->>'round','1','no new round while the current one is open');
select is(jsonb_array_length(public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->'answers'),3,'three answers locked, the open round kept');

-- Finish: unanswered step 3 counts wrong, unmarked step 4 never counts; the round is read only.
select is(public.finish_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002'),
 '{"round":1,"finished":true,"score":1,"total":3,"questions":4,"unmarked":[4],"best":1,"answers":[{"step":1,"choice":"b","correct":false},{"step":2,"choice":"c","correct":true},{"step":4,"choice":"d","correct":null}]}'::jsonb,'finish scores 1 of 3, unanswered = wrong, unmarked not counted, best 1');
select is(public.finish_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->>'score','1','finishing twice changes nothing');
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',3,'e')$$,'22023',null,'a finished round takes no more answers');

-- New round: clean choices, best kept from round 1.
select is(public.start_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002'),
 '{"round":2,"finished":false,"score":null,"total":3,"questions":4,"unmarked":[4],"best":1,"answers":[]}'::jsonb,'new round 2 starts clean and keeps best');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'a')->>'correct','true','round 2 marks independently of round 1');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',2,'c')->>'correct','true','round 2 second answer');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',3,'e')->>'correct','true','round 2 third answer');
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',4,'b')->>'correct',null,'round 2 unmarked answer has no mark');
select is(public.finish_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->>'best','3','best is the highest finished round, full marks = 3 of 3 marked');

-- Adults and the wrong class or lesson are refused.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'teacher refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'a')$$,'42501',null,'parent refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select throws_ok($$select public.start_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'admin refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated"}',true);
select throws_ok($$select public.finish_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'unrelated adult refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000001')$$,'42501',null,'other class cannot borrow the scope');
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000099','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'wrong lesson refused');
reset role;
select is((select n from xp_before),(select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005'),'no XP written by the test RPCs');
select is((select n from progress_before),(select count(*) from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'),'no lesson progress row written');
select ok(not exists(select 1 from public.restricted_test_rounds where student_id<>'00000000-0000-4000-8000-000000000005'),'refused actors left no rounds');
select ok(not exists(select 1 from public.restricted_test_rounds where lesson_id='f1890000-0000-4000-8000-000000000004' and total<>3),'every round total counts marked questions only');

-- Every closed condition, checked as the student after each change (claims still name the student).
update public.restricted_lesson_scopes set enabled=false where id='a1890000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'disabled scope refused');
reset role;
update public.restricted_lesson_scopes set enabled=true where id='a1890000-0000-4000-8000-000000000002';
update public.class_lesson_access set state='locked' where lesson_id='f1890000-0000-4000-8000-000000000004';
set local role authenticated;
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'a')$$,'42501',null,'locked access refused');
reset role;
update public.class_lesson_access set state='open',open_at=now()+interval '1 day' where lesson_id='f1890000-0000-4000-8000-000000000004';
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'not yet due refused');
reset role;
update public.class_lesson_access set open_at=null where lesson_id='f1890000-0000-4000-8000-000000000004';
update public.classes set status='archived' where id='c1000000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select public.start_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'archived class refused');
reset role;
update public.classes set status='active' where id='c1000000-0000-4000-8000-000000000002';
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000005';
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'frozen account refused');
reset role;
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000005';
update public.student_profiles set must_change_password=true,onboarding_complete=false where user_id='00000000-0000-4000-8000-000000000005';
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'password-unready refused');
reset role;
update public.student_profiles set must_change_password=false,onboarding_complete=true where user_id='00000000-0000-4000-8000-000000000005';
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','parent');
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'mixed adult/student role refused');
reset role;
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000005' and role='parent';
update public.lessons set content_version='scored-test-v2' where id='f1890000-0000-4000-8000-000000000004';
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'changed content refused while the scope names the old version');
reset role;
update public.restricted_lesson_scopes set content_version='scored-test-v2' where id='a1890000-0000-4000-8000-000000000002';
set local role authenticated;
select is(public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->>'total','0','re-scoped content opens, and old keys never mark new content');
select is(public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->>'questions','0','no key rows for new content: 0 questions');
select is(public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->'unmarked','[]'::jsonb,'no unmarked steps without keys');
select is(public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')->>'best',null,'old rounds never count for new content');
select throws_ok($$select public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'a')$$,'22023',null,'no key for new content: answer refused');
select throws_ok($$select public.finish_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'22023',null,'no key for new content: finish refused');
reset role;
-- A key with only unmarked rows: answers lock, but there is nothing to score, so finishing is refused.
insert into public.restricted_test_keys(org_id,lesson_id,content_version,step,right_id)
values('11111111-1111-4111-8111-111111111111','f1890000-0000-4000-8000-000000000004','scored-test-v2',1,null);
set local role authenticated;
select is(public.check_test_answer('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002',1,'a')->>'correct',null,'all-unmarked key: the choice locks with no mark');
select throws_ok($$select public.finish_test_round('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'22023',null,'all-unmarked key: finish refused (nothing to mark)');
reset role;
delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000002' and student_id='00000000-0000-4000-8000-000000000005';
set local role authenticated;
select throws_ok($$select public.get_test_state('f1890000-0000-4000-8000-000000000004','c1000000-0000-4000-8000-000000000002')$$,'42501',null,'removed membership refused immediately');
reset role;
select * from finish();
rollback;
