begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- The seeded students may have learned in the app since the last reset (browser tests, Owner previews).
-- Start this test from a clean slate inside its own transaction; the final rollback restores their progress.
delete from public.world_placements where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.inventory where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.student_achievements where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.xp_ledger where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.activity_events where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.notebook_entries where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.code_snapshots where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.predictions where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
delete from public.lesson_progress where student_id in ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005');
select ok(c.relrowsecurity,t.name||' RLS enabled') from (values('lesson_progress'),('predictions'),('code_snapshots'),('notebook_entries'),('activity_events'),('xp_ledger'),('items'),('inventory'),('world_placements'),('achievements'),('student_achievements'),('compliments')) t(name) join pg_class c on c.oid=('public.'||t.name)::regclass;
insert into public.items(id,name,kind) values('test-tree','{"en":"Tree"}','decoration'),('test-star','{"en":"Star"}','decoration');
insert into public.achievements(id,name) values('first-lesson','{"en":"First lesson"}') on conflict do nothing;
set local role anon;
select throws_ok($$select public.complete_lesson('f1000000-0000-4000-8000-000000000001','{}')$$,'42501',null,'anonymous cannot complete');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(1)','demo-v1')$$,'42501',null,'first-login student blocked from learning RPC');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select throws_ok($$select public.save_lesson_draft('f2000000-0000-4000-8000-000000000001','x','demo-v1')$$,'42501',null,'foreign lesson denied');
select throws_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000002','x','demo-v1')$$,'42501',null,'locked lesson denied');
select throws_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','x','old')$$,'22023',null,'stale content denied');
select lives_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(1)','demo-v1')$$,'own draft persists');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'kind'='luau'),18::bigint,'map includes all18 safe Luau titles');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'kind'='luau' and x->>'access_state'='open'),1::bigint,'map exposes one open real lesson');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'kind'='trace' and x->>'course_slug'='posn'),37::bigint,'map lists the 37 POSN C written-test lessons');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='posn-python'),51::bigint,'map lists the 51 POSN Python lessons (L1 to L5 and the final in module 1, PY2 L1 to L4 and the final in decisions, PY3 L1 to L5, Q33 and the final in while loops, PY4 L1 to L4 and the final in loop patterns, PY5 L1 to L5 and the final in nested loops, PY6 L1 to L6 and the final in lists, PY7 L1 to L4 and the final in strings, PY9 L1 to L4 and the final in functions and toolkit, PY10 L1 to L4 and the final in think like an algorithm)');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='hkico-python'),29::bigint,'map lists the 29 HKICO Python lessons (module 1: L1 to L5 and the final; module 2: L1 to L4 and the final; module 3: L1 to L5 and the final; module 4: L1 to L5 and the final; module 5: L1 to L5 and the final)');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='hkico-blockly'),4::bigint,'map lists the 4 HKICO Blockly lessons (module 1: L1 to L4)');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='hkico-scratch'),4::bigint,'map lists the 4 HKICO Scratch lessons (module 1: L1 to L4)');
select ok(not exists(select 1 from jsonb_array_elements(public.get_my_course_map()) x where x ? 'code' or x ? 'answer'),'map does not expose solutions');
select is((select draft_code from public.lesson_progress),'print(1)','saved exact draft');
select is((select attempts from public.lesson_progress),0,'draft does not invent attempt');
select lives_ok($$select public.record_prediction('f1000000-0000-4000-8000-000000000001','{"choice":"pass"}')$$,'prediction before run');
select throws_ok($$select public.complete_lesson('f1000000-0000-4000-8000-000000000001','{"checks":[{"id":"demo-check","passed":true}]}')$$,'22023',null,'cannot award before run');
select throws_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000001','x','{"checks":[{"id":"demo-check"}]}','demo-v1')$$,'22023',null,'missing boolean cannot pass');
select throws_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000001','x','{"checks":[{"id":"invented","passed":true}]}','demo-v1')$$,'22023',null,'invented check IDs denied');
select throws_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000001','x','{"checks":[{"id":"demo-check","passed":true},{"id":"demo-check","passed":true}]}','demo-v1')$$,'22023',null,'duplicate IDs denied');
select lives_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000001','print(1)','{"checks":[{"id":"demo-check","passed":true}]}','demo-v1')$$,'record passing browser evidence');
select ok((select correct from public.predictions),'first prediction correct');
select throws_ok($$select public.record_prediction('f1000000-0000-4000-8000-000000000001','{"choice":"more"}')$$,'42501',null,'prediction locked after run');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000001','{"checks":[{"id":"demo-check","passed":true}]}')->>'xpAwarded','80','base + nohint + correct prediction');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000001','{"checks":[{"id":"demo-check","passed":true}]}')->>'xpAwarded','0','duplicate completion awards nothing');
select is((select count(*) from public.xp_ledger),1::bigint,'one award ledger row');
select is((select count(*) from public.student_achievements),1::bigint,'first lesson achievement');
select throws_ok($$update public.xp_ledger set amount=80$$,'42501',null,'client cannot mutate XP');
select throws_ok($$update public.lesson_progress set hints_used=0$$,'42501',null,'client cannot erase hint history');
select lives_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',3)$$,'answer after the pass is safe and not recorded (20261005130000)');
select lives_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',1)$$,'revisiting first hint safe');
select is((select hints_used from public.lesson_progress),1,'hint history monotonic (the post-pass answer is not counted)');
select ok(not (select answer_revealed from public.lesson_progress),'a lesson passed without the answer stays mastered');
select lives_ok($$select public.save_notebook('f1000000-0000-4000-8000-000000000001','Synthetic note')$$,'save own notebook');
select throws_ok($$select public.record_learning_time('f1000000-0000-4000-8000-000000000001',121)$$,'22023',null,'unbounded timer rejected');
select lives_ok($$select public.record_learning_time('f1000000-0000-4000-8000-000000000001',120)$$,'timer accepts bounded interval');
select is((select time_spent_seconds from public.lesson_progress),0,'same-transaction immediate report cannot inflate time');
select throws_ok($$select public.save_world_placement(null,'test-tree',0,0,0,0)$$,'42501',null,'unowned world item denied');
reset role;
insert into public.inventory(org_id,student_id,item_id,source) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','test-tree','test');
set local role authenticated;
select lives_ok($$select public.save_world_placement(null,'test-tree',1,2,3,90)$$,'owned item can be placed');
select throws_ok($$select public.save_world_placement(null,'test-tree',101,0,0,0)$$,'22023',null,'world coordinate bounded');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*) from public.lesson_progress),0::bigint,'other-class teacher cannot see learning');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
-- Scoped to the demo student this file reset: the teacher also teaches e2e fixture classes, whose rows may remain.
select is((select count(*) from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'),1::bigint,'assigned teacher sees learning');
select throws_ok($$select public.save_notebook('f1000000-0000-4000-8000-000000000001','overwrite')$$,'42501',null,'teacher cannot write child note');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select is((select count(*) from public.notebook_entries),0::bigint,'unverified guardian cannot see this note');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select count(*) from public.lesson_progress),0::bigint,'foreign admin denied progress');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select is((select count(*) from public.items),0::bigint,'frozen actor denied catalog');
select throws_ok($$select public.complete_lesson('f1000000-0000-4000-8000-000000000001','{}')$$,'42501',null,'frozen actor denied completion');
reset role;
-- Additional deterministic awards exercise no-hint denial, prediction lock and level gifts.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order) values
('f1000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','award-test-2','{"en":"Award test 2"}',11),
('f1000000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','award-test-3','{"en":"Award test 3"}',12);
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) select org_id,'c1000000-0000-4000-8000-000000000002',course_id,id,'open' from public.lessons where slug in ('award-test-2','award-test-3');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select lives_ok($$select public.record_prediction('f1000000-0000-4000-8000-000000000011','{"choice":"more"}')$$,'predict needs more work before first run');
select lives_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000011','broken','{"checks":[{"id":"demo-check","passed":false}]}','demo-v1')$$,'failed run recorded');
select throws_ok($$select public.complete_lesson('f1000000-0000-4000-8000-000000000011','{"checks":[{"id":"demo-check","passed":true}]}')$$,'22023',null,'cannot substitute passing result after failed run');
select lives_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000011',3)$$,'answer used on unfinished lesson');
select lives_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000011','reset','demo-v1')$$,'reset draft after help');
select ok((select answer_revealed from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000011'),'draft reset cannot erase help');
select lives_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000011','fixed','{"checks":[{"id":"demo-check","passed":true}]}','demo-v1')$$,'fixed run recorded');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000011','{"checks":[{"id":"demo-check","passed":true}]}')->>'xpAwarded','60','answer costs nohint bonus, first failed prediction remains correct');
select lives_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000012','good','{"checks":[{"id":"demo-check","passed":true}]}','demo-v1')$$,'third lesson passing run');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000012','{"checks":[{"id":"demo-check","passed":true}]}')->>'level','2','210XP crosses200 boundary');
select is((select sum(amount) from public.xp_ledger),210::bigint,'ledger total exact');
select is((select count(*) from public.inventory where source='level_up'),1::bigint,'level crossing grants one unowned catalog gift');
reset role;

select * from finish();rollback;




