-- Builder-authored, NOT builder-executed. Relief owns pgTAP in an authorized synthetic DB window.
-- Set 6 and Set 7 saved choices (Relief REQUEST 82646):
--  (a) the same student saves, reloads and edits a choice;
--  (b) another student cannot read or overwrite it;
--  (c) no XP, completion, achievement or score row can be created for these lessons, also by forged RPC calls;
--  (d) legacy saved progress still loads.
-- Synthetic seed rows and one synthetic peer only. Every write below is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Preconditions from the seed (this file changes none of them outside the transaction).
select is((select count(*)::integer from public.lessons where id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),2,'Set 6 and Set 7 sessions exist');
select ok((select bool_and(not completion_enabled and xp_reward=0 and check_ids='[]'::jsonb and content_version='hkico-sc-supplied-2026-11-v1') from public.lessons where id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),'Set 6 and Set 7 are zero-point sessions that take no graded evidence');
select is((select count(*)::integer from public.lesson_progress where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),0,'no saved progress for Set 6 or Set 7 in the seed');

-- Fail closed while the sessions are not open for the class (the seed state).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select throws_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006','{"v":2,"answers":{}}','hkico-sc-supplied-2026-11-v1')$$,'42501','Lesson unavailable','no save while Set 6 is not open for the class');
reset role;

-- Setup as postgres: pin the preparation course to synthetic class c1..0002 and open both sessions.
insert into public.class_courses(org_id,class_id,course_id,version_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000008','d1000000-0000-4000-8000-000000000108');
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000008','f1800000-0000-4000-8000-000000000006','open'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000008','f1800000-0000-4000-8000-000000000007','open');
-- A synthetic peer in the same class, so the peer has real access to the same two sessions.
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000961','authenticated','authenticated','test.pupil.961@students.algorithmics.invalid',now(),now());
insert into public.profiles(id,org_id,display_name) values('00000000-0000-4000-8000-000000000961','11111111-1111-4111-8111-111111111111','Test Pupil 961');
insert into public.student_profiles(user_id,org_id,username,must_change_password,onboarding_complete) values('00000000-0000-4000-8000-000000000961','11111111-1111-4111-8111-111111111111','test.pupil.961',false,true);
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000961','11111111-1111-4111-8111-111111111111','student');
insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000961');
-- Legacy rows saved before this change, for (d): a v1 saved-choice draft on Set 7 with an older content
-- version, and an ordinary completion-enabled synthetic lesson with older saved progress.
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,draft_code,updated_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1800000-0000-4000-8000-000000000007','hkico-sc-supplied-2026-10-v0','{"v":1,"answers":{"s1":{"answer":"a","correct":false,"awarded":0}},"seen":["s1"]}',now()-interval '30 days');
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values
 ('f1890000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000007','e1700000-0000-4000-8000-000000000001','synthetic-legacy-saved-progress','{"en":"Synthetic legacy progress","th":"ทดสอบความคืบหน้าเดิม"}',997,'trace',0,'synthetic-legacy-v1','["synthetic-check"]');
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000007','f1890000-0000-4000-8000-000000000011','open');
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,draft_code,attempts,hints_used,updated_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1890000-0000-4000-8000-000000000011','synthetic-legacy-v1','legacy synthetic code',2,1,now()-interval '30 days');
create temporary table saved_before as select
 (select count(*) from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005') as achievements,
 (select count(*) from public.inventory where student_id='00000000-0000-4000-8000-000000000005') as inventory,
 (select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005') as xp_rows,
 (select coalesce(sum(amount),0) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005') as xp_total;
grant select on saved_before to authenticated;

-- (a) The same student saves, reloads and edits a choice.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select lives_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006','{"v":2,"at":"s1","savedAt":1,"answers":{"s1":{"answer":"b","correct":false,"awarded":0,"unchecked":true}},"seen":["s1"],"code":{},"wrong":{},"last":{}}','hkico-sc-supplied-2026-11-v1')$$,'(a) Set 6 saves a choice');
select is((select draft_code from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),'{"v":2,"at":"s1","savedAt":1,"answers":{"s1":{"answer":"b","correct":false,"awarded":0,"unchecked":true}},"seen":["s1"],"code":{},"wrong":{},"last":{}}','(a) reload returns the saved draft byte for byte');
select is((select draft_code::jsonb#>>'{answers,s1,answer}' from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),'b','(a) reload returns the saved choice');
select lives_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006','{"v":2,"at":"s2","savedAt":2,"answers":{"s1":{"answer":"c","correct":false,"awarded":0,"unchecked":true},"s2":{"answer":"a","correct":false,"awarded":0,"unchecked":true}},"seen":["s1","s2"],"code":{},"wrong":{},"last":{}}','hkico-sc-supplied-2026-11-v1')$$,'(a) Set 6 edits the choice');
select is((select draft_code::jsonb#>>'{answers,s1,answer}' from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),'c','(a) reload returns the edited choice');
select is((select draft_code::jsonb#>>'{answers,s2,answer}' from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),'a','(a) reload returns the second choice');
select is((select count(*)::integer from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),1,'(a) edits update one row, never a second');
select is((select status from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),'started','(a) a saved choice is not a completion');
select throws_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006','{"v":2,"answers":{}}','hkico-sc-supplied-2026-10-v0')$$,'22023','Invalid draft or version','(a) a stale content version is refused');
select throws_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006',null,'hkico-sc-supplied-2026-11-v1')$$,'22023','Invalid draft or version','(a) an empty save is refused');
select throws_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006',repeat('x',65537),'hkico-sc-supplied-2026-11-v1')$$,'22023','Invalid draft or version','(a) an oversized save is refused');
select is((select draft_code::jsonb#>>'{answers,s1,answer}' from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'),'c','(a) refused saves leave the edited choice in place');
reset role;

-- (b) Another student cannot read or overwrite it.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000961',true);
set local role authenticated;
select is((select count(*)::integer from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'),0,'(b) a classmate reads no saved row of another student');
select throws_ok($$update public.lesson_progress set draft_code='{"v":2,"answers":{}}' where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1800000-0000-4000-8000-000000000006'$$,'42501',null,'(b) a classmate cannot update the saved row directly');
select throws_ok($$delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'$$,'42501',null,'(b) a classmate cannot delete the saved row');
select throws_ok($$insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,draft_code) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1800000-0000-4000-8000-000000000006','hkico-sc-supplied-2026-11-v1','{}')$$,'42501',null,'(b) a classmate cannot insert a row for another student');
select lives_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006','{"v":2,"at":"s1","savedAt":3,"answers":{"s1":{"answer":"d","correct":false,"awarded":0,"unchecked":true}},"seen":["s1"],"code":{},"wrong":{},"last":{}}','hkico-sc-supplied-2026-11-v1')$$,'(b) the classmate saves through the RPC');
select is((select count(*)::integer from public.lesson_progress where lesson_id='f1800000-0000-4000-8000-000000000006'),1,'(b) the classmate sees only one Set 6 row');
select is((select student_id from public.lesson_progress where lesson_id='f1800000-0000-4000-8000-000000000006'),'00000000-0000-4000-8000-000000000961'::uuid,'(b) that row is the classmate own row');
reset role;
select is((select draft_code::jsonb#>>'{answers,s1,answer}' from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1800000-0000-4000-8000-000000000006'),'c','(b) the first student choice is unchanged after the classmate save');
select is((select draft_code::jsonb#>>'{answers,s1,answer}' from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000961' and lesson_id='f1800000-0000-4000-8000-000000000006'),'d','(b) the classmate choice sits in its own row');
-- A student of the other synthetic org.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select is((select count(*)::integer from public.lesson_progress where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),0,'(b) another org reads no Set 6 or Set 7 row');
select throws_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000006','{"v":2,"answers":{}}','hkico-sc-supplied-2026-11-v1')$$,'42501','Lesson unavailable','(b) another org cannot save into Set 6');
reset role;
-- A parent whose link to student 005 is not verified (seed guardian link with verified_at null).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select is((select count(*)::integer from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'),0,'(b) an unverified parent reads no saved row');
reset role;
set local role anon;
select throws_ok($$select count(*) from public.lesson_progress$$,'42501',null,'(b) anon cannot read saved rows');
reset role;

-- (c) No XP, completion, achievement or score row, also by forged RPC calls.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select throws_ok($$select public.record_lesson_run('f1800000-0000-4000-8000-000000000006','','{"checks":[]}','hkico-sc-supplied-2026-11-v1')$$,'22023','Lesson does not accept graded results','(c) an empty forged run is refused');
select throws_ok($$select public.record_lesson_run('f1800000-0000-4000-8000-000000000006','','{"checks":[{"id":"invented","passed":true}]}','hkico-sc-supplied-2026-11-v1')$$,'22023','Lesson does not accept graded results','(c) an invented passing check is refused');
select throws_ok($$select public.record_lesson_run('f1800000-0000-4000-8000-000000000007','','{"checks":[],"completion_enabled":true}','hkico-sc-supplied-2026-11-v1')$$,'22023','Lesson does not accept graded results','(c) a payload flag cannot switch completion on for Set 7');
select throws_ok($$select public.complete_lesson('f1800000-0000-4000-8000-000000000006','{"checks":[]}')$$,'22023',null,'(c) direct completion of Set 6 is refused');
select throws_ok($$select public.complete_lesson('f1800000-0000-4000-8000-000000000007','{"checks":[{"id":"invented","passed":true}]}')$$,'22023',null,'(c) direct completion of Set 7 is refused');
select throws_ok($$select public.check_lesson_step('f1800000-0000-4000-8000-000000000006','s1','b')$$,'22023','Unknown step','(c) no step key, so no scored step answer');
select throws_ok($$select public.reveal_lesson_step('f1800000-0000-4000-8000-000000000006','s1')$$,'22023','Unknown step','(c) no step key, so no paid reveal');
select throws_ok($$select public.validate_learning_result(l,'{"checks":[]}') from public.lessons l where id='f1800000-0000-4000-8000-000000000006'$$,'42501',null,'(c) the internal validator stays private');
select throws_ok($$select public.ensure_lesson_progress(l) from public.lessons l where id='f1800000-0000-4000-8000-000000000006'$$,'42501',null,'(c) the internal progress writer stays private');
select throws_ok($$update public.lesson_progress set status='completed',completed_at=now() where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000006'$$,'42501',null,'(c) a student cannot mark the own row completed');
select throws_ok($$insert into public.xp_ledger default values$$,'42501',null,'(c) no direct XP row');
select throws_ok($$insert into public.student_achievements default values$$,'42501',null,'(c) no direct achievement row');
select throws_ok($$insert into public.inventory default values$$,'42501',null,'(c) no direct reward item');
select throws_ok($$insert into public.lesson_step_answers default values$$,'42501',null,'(c) no direct score row');
select throws_ok($$insert into public.code_snapshots default values$$,'42501',null,'(c) no direct run snapshot');
select throws_ok($$insert into public.activity_events default values$$,'42501',null,'(c) no direct run or completion event');
reset role;
-- Forge stale passing progress as postgres: completion must still read the server lesson row.
update public.lesson_progress set attempts=1,last_run_result='{"checks":[],"completion_enabled":true}' where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1800000-0000-4000-8000-000000000006';
set local role authenticated;
select throws_ok($$select public.complete_lesson('f1800000-0000-4000-8000-000000000006','{"checks":[],"completion_enabled":true}')$$,'22023','Lesson does not accept graded results','(c) forged stale passing progress cannot complete Set 6');
reset role;
select is((select count(*) from public.xp_ledger where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),0::bigint,'(c) no XP row for Set 6 or Set 7');
select is((select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005'),(select xp_rows from saved_before),'(c) XP row count of the student unchanged');
select is((select coalesce(sum(amount),0) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005'),(select xp_total from saved_before),'(c) XP total of the student unchanged');
select is((select count(*) from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005'),(select achievements from saved_before),'(c) no achievement awarded');
select is((select count(*) from public.inventory where student_id='00000000-0000-4000-8000-000000000005'),(select inventory from saved_before),'(c) no reward item awarded');
select is((select count(*) from public.lesson_step_answers where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),0::bigint,'(c) no score row for Set 6 or Set 7');
select is((select count(*) from public.code_snapshots where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),0::bigint,'(c) no run snapshot for Set 6 or Set 7');
select is((select count(*) from public.activity_events where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007') and kind in ('run','lesson_completed')),0::bigint,'(c) no run or completion event for Set 6 or Set 7');
select ok((select bool_and(status='started' and completed_at is null) from public.lesson_progress where lesson_id in ('f1800000-0000-4000-8000-000000000006','f1800000-0000-4000-8000-000000000007')),'(c) every Set 6 and Set 7 row stays uncompleted');

-- (d) Legacy saved progress still loads.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select draft_code from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000007'),'{"v":1,"answers":{"s1":{"answer":"a","correct":false,"awarded":0}},"seen":["s1"]}','(d) a v1 saved draft on Set 7 loads byte for byte');
select is((select content_version from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000007'),'hkico-sc-supplied-2026-10-v0','(d) loading does not rewrite the older content version');
select lives_ok($$select public.save_lesson_draft('f1800000-0000-4000-8000-000000000007','{"v":2,"at":"s1","savedAt":4,"answers":{"s1":{"answer":"b","correct":false,"awarded":0,"unchecked":true}},"seen":["s1"],"code":{},"wrong":{},"last":{}}','hkico-sc-supplied-2026-11-v1')$$,'(d) a new save over the legacy row works');
select is((select count(*)::integer from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000007'),1,'(d) the legacy row is updated, not duplicated');
select is((select draft_code::jsonb#>>'{answers,s1,answer}' from public.lesson_progress where student_id=auth.uid() and lesson_id='f1800000-0000-4000-8000-000000000007'),'b','(d) reload after the save returns the new choice');
select is((select draft_code from public.lesson_progress where student_id=auth.uid() and lesson_id='f1890000-0000-4000-8000-000000000011'),'legacy synthetic code','(d) older progress on an ordinary lesson loads');
select ok((select attempts=2 and hints_used=1 and status='started' from public.lesson_progress where student_id=auth.uid() and lesson_id='f1890000-0000-4000-8000-000000000011'),'(d) older attempts and hints load unchanged');
select lives_ok($$select public.save_lesson_draft('f1890000-0000-4000-8000-000000000011','legacy synthetic code edited','synthetic-legacy-v1')$$,'(d) the ordinary lesson still saves');
select lives_ok($$select public.record_lesson_run('f1890000-0000-4000-8000-000000000011','legacy synthetic code edited','{"checks":[{"id":"synthetic-check","passed":true}]}','synthetic-legacy-v1')$$,'(d) the ordinary run path is unchanged');
select is((select attempts from public.lesson_progress where student_id=auth.uid() and lesson_id='f1890000-0000-4000-8000-000000000011'),3,'(d) the ordinary run counts on top of the older attempts');
reset role;

select * from finish();
rollback;
