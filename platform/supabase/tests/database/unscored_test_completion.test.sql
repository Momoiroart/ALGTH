-- Builder-authored, NOT builder-executed. Relief owns pgTAP in an authorized synthetic DB window.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

select col_not_null('public','lessons','completion_enabled','completion contract is explicit and not nullable');
select is((select count(*)::integer from public.modules where course_id='d1000000-0000-4000-8000-000000000008'),2,'supplied course has exactly two modules');
select is((select count(*)::integer from public.lessons where course_id='d1000000-0000-4000-8000-000000000008'),2,'supplied course has exactly two sessions');
select ok((select not published from public.courses where id='d1000000-0000-4000-8000-000000000008'),'preparation course is unpublished');
select ok((select not published from public.course_versions where id='d1000000-0000-4000-8000-000000000108'),'preparation version is unpublished');
select is((select count(*)::integer from public.class_courses where course_id='d1000000-0000-4000-8000-000000000008'),0,'preparation course has no class pin');
select is((select count(*)::integer from public.class_lesson_access where course_id='d1000000-0000-4000-8000-000000000008'),0,'preparation sessions have no access grants');
select ok((select bool_and(not completion_enabled and xp_reward=0 and check_ids='[]'::jsonb and content_version='hkico-sc-supplied-2026-11-v1') from public.lessons where course_id='d1000000-0000-4000-8000-000000000008'),'both sessions are zero-point and cannot accept graded evidence');
select is((select count(*)::integer from public.lesson_step_keys k join public.lessons l on l.id=k.lesson_id where l.course_id='d1000000-0000-4000-8000-000000000008'),0,'no supplied-paper production keys');
select ok((select bool_and(completion_enabled) from public.lessons where course_id='d1000000-0000-4000-8000-000000000007'),'legacy Scratch completion remains enabled');
select ok((select relrowsecurity from pg_class where oid='public.lessons'::regclass),'existing lesson RLS stays enabled');
select throws_ok($$update public.lessons set completion_enabled=true where id='f1800000-0000-4000-8000-000000000006'$$,'23514',null,'an enabled lesson still requires nonempty check IDs');

-- Isolated synthetic lessons within an existing synthetic seed course. The ordinary one
-- omits the new column, exercising the default rather than setting true explicitly.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values
('f1890000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000007','e1700000-0000-4000-8000-000000000001','synthetic-legacy-completion','{"en":"Synthetic legacy","th":"ทดสอบเดิม"}',998,'trace',0,'synthetic-completion-v1','["synthetic-check"]');
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids,completion_enabled) values
('f1890000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000007','e1700000-0000-4000-8000-000000000001','synthetic-unscored-test','{"en":"Synthetic unscored","th":"ทดสอบไม่ให้คะแนน"}',999,'trace',0,'synthetic-completion-v1','[]',false);
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
select '11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000007',id,'open'
from public.lessons where id in ('f1890000-0000-4000-8000-000000000001','f1890000-0000-4000-8000-000000000002');
create temporary table unscored_before as select
(select count(*) from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005') as achievements,
(select count(*) from public.inventory where student_id='00000000-0000-4000-8000-000000000005') as inventory;
grant select on unscored_before to authenticated;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select lives_ok($$select public.save_lesson_draft('f1890000-0000-4000-8000-000000000002','saved synthetic picks','synthetic-completion-v1')$$,'unscored session still saves answers');
select is((select draft_code from public.lesson_progress where lesson_id='f1890000-0000-4000-8000-000000000002' and student_id=auth.uid()),'saved synthetic picks','saved picks persist');
select throws_ok($$select public.record_lesson_run('f1890000-0000-4000-8000-000000000002','','{"checks":[]}','synthetic-completion-v1')$$,'22023','Lesson does not accept graded results','empty-check forged passing run rejected');
select throws_ok($$select public.record_lesson_run('f1890000-0000-4000-8000-000000000002','','{"checks":[{"id":"invented","passed":true}]}','synthetic-completion-v1')$$,'22023','Lesson does not accept graded results','invented passing check rejected');
select throws_ok($$select public.complete_lesson('f1890000-0000-4000-8000-000000000002','{"checks":[]}')$$,'22023',null,'direct completion without run rejected');
reset role;
-- Simulate stale/preexisting passing progress: the completion RPC must still consult
-- the server lesson row, not trust the saved passing result or a client-supplied flag.
update public.lesson_progress set attempts=1,last_run_result='{"checks":[]}' where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1890000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select public.complete_lesson('f1890000-0000-4000-8000-000000000002','{"checks":[]}')$$,'22023','Lesson does not accept graded results','stale recorded pass cannot bypass unscored contract');
select throws_ok($$select public.validate_learning_result(l,'{"checks":[]}') from public.lessons l where id='f1890000-0000-4000-8000-000000000002'$$,'42501',null,'internal validator remains private');
select throws_ok($$select public.record_lesson_run('f1890000-0000-4000-8000-000000000002','','{"checks":[],"completion_enabled":true}','synthetic-completion-v1')$$,'22023','Lesson does not accept graded results','run payload flag cannot override server-owned lesson contract');
reset role;
update public.lesson_progress set last_run_result='{"checks":[],"completion_enabled":true}' where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1890000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select public.complete_lesson('f1890000-0000-4000-8000-000000000002','{"checks":[],"completion_enabled":true}')$$,'22023','Lesson does not accept graded results','matching stale payload flag cannot override server-owned lesson contract');
select is((select count(*) from public.xp_ledger where lesson_id='f1890000-0000-4000-8000-000000000002'),0::bigint,'no XP written');
select is((select count(*) from public.activity_events where lesson_id='f1890000-0000-4000-8000-000000000002' and kind in ('run','lesson_completed')),0::bigint,'no run or completion event written');
select is((select count(*) from public.code_snapshots where lesson_id='f1890000-0000-4000-8000-000000000002'),0::bigint,'no fabricated run snapshot');
select ok((select completed_at is null and status='started' from public.lesson_progress where lesson_id='f1890000-0000-4000-8000-000000000002' and student_id=auth.uid()),'session remains uncompleted');
select is((select count(*) from public.student_achievements where student_id=auth.uid()),(select achievements from unscored_before),'no achievement awarded');
select is((select count(*) from public.inventory where student_id=auth.uid()),(select inventory from unscored_before),'no inventory reward awarded');
-- The ordinary default-true lesson follows the unchanged validation/completion path.
select throws_ok($$select public.record_lesson_run('f1890000-0000-4000-8000-000000000001','','{"checks":[{"id":"wrong-id","passed":true}]}','synthetic-completion-v1')$$,'22023','Check IDs do not match lesson','legacy check identity validation preserved');
select lives_ok($$select public.record_lesson_run('f1890000-0000-4000-8000-000000000001','','{"checks":[{"id":"synthetic-check","passed":true}]}','synthetic-completion-v1')$$,'ordinary recorded passing evidence preserved');
select is(public.complete_lesson('f1890000-0000-4000-8000-000000000001','{"checks":[{"id":"synthetic-check","passed":true}]}')->>'completed','true','ordinary completion preserved');
select is(public.complete_lesson('f1890000-0000-4000-8000-000000000001','{"checks":[{"id":"synthetic-check","passed":true}]}')->>'xpAwarded','0','ordinary repeat completion remains idempotent');
reset role;
select * from finish();
rollback;
