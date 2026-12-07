begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Mars Academy M1 v2 (Owner #11811; open access as QA passed on e8bffe4a, Director 13:05/13:19): the pilot lesson
-- mars-m1l1 (kind mars, five mission checks) opens to signed-in students of the same org without a class, only while
-- open_to_org_version equals the published content_version. Everything else keeps class access. All inside this transaction; the rollback restores the seed.
-- CP3/CP4/CP5 (branch visual-coding/mars-cp5; migrations 20261207100000_mars_m1l2_loops.sql,
-- 20261207110000_mars_m1l3_arrangement.sql, 20261207120000_mars_m1l4_events.sql): mars-m1l2 "Loops", mars-m1l3 "Initial
-- arrangement and planning" and mars-m1l4 "Events" join M1L1 as further open lessons, so the few counts below that were
-- 1 for "only Mars M1L1" are now 4 for "all Mars M1 lessons"; the slug-specific assertions are unchanged. (This file
-- keeps its own copy on the earlier branches.)
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';

select has_column('public','lessons','open_to_org_version','lessons carry the per-version open flag');
select is((select count(*) from public.lessons where slug='mars-m1l1' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and completion_enabled and check_ids='["straight","turn","zigzag","fix","build"]'::jsonb),1::bigint,'M1L1 is a mars game lesson, open at v2, one check per mission');
-- CP3/CP4/CP5 (20261207100000, 20261207110000, 20261207120000): the next M1 lessons are "Loops" (mars-m1l2),
-- "Initial arrangement and planning" (mars-m1l3) and "Events" (mars-m1l4), NOT the old e8bffe4a coordinates pack.
select is((select count(*) from public.lessons where slug='mars-m1l2' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and check_ids='["repeat-straight","repeat-turn","repeat-count","repeat-fix","build-loops"]'::jsonb),1::bigint,'M1L2 is the CP3 Loops lesson, open at v2, one check per loop mission');
select is((select count(*) from public.lessons where slug='mars-m1l3' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and check_ids='["arrange-north","plan-two-turns","plan-long","plan-fix","build-plan"]'::jsonb),1::bigint,'M1L3 is the CP4 arrangement lesson, open at v2, one check per planning mission');
select is((select count(*) from public.lessons where slug='mars-m1l4' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and check_ids='["signal-drop","signal-twice","signal-turn","signal-fix","build-events"]'::jsonb),1::bigint,'M1L4 is the CP5 events lesson, open at v2, one check per event mission');
select is((select count(*) from public.lessons where open_to_org_version is not null and slug not in ('mars-m1l1','mars-m1l2','mars-m1l3','mars-m1l4')),0::bigint,'no other lesson is open without a class');

-- Control: a classed student keeps class access to a class lesson.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select ok(public.can_view_lesson('f1000000-0000-4000-8000-000000000001'),'classed student still sees the class lesson');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='mars'),4::bigint,'classed student also lists all four Mars M1 lessons');
reset role;

-- The same student without any class.
delete from public.class_members where student_id='00000000-0000-4000-8000-000000000005';
set local role authenticated;
select ok(not public.can_view_lesson('f1000000-0000-4000-8000-000000000001'),'classless: a class lesson stays closed');
select throws_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','x','demo-v1')$$,'42501',null,'classless: class lesson saves denied');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='mars' and x->>'access_state'='open' and x->'class_id'='null'::jsonb),4::bigint,'classless: map lists all four Mars M1 lessons open with no class');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'<>'mars'),0::bigint,'classless: nothing else is listed');
select is((select count(*) from public.lessons where slug='mars-m1l1'),1::bigint,'classless: Mars M1L1 readable by direct link');
select is((select count(*) from public.courses where slug='mars'),1::bigint,'classless: the Mars course is readable');
select is((select count(*) from public.modules m join public.courses c on c.id=m.course_id where c.slug='mars'),1::bigint,'classless: the Mars module is readable');
select lives_ok($$select public.save_lesson_draft((select id from public.lessons where slug='mars-m1l1'),'{"v":2}','mars-m1-2026-12-v2')$$,'classless: draft saves');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l1'),'{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}')$$,'22023',null,'classless: no award before a recorded run');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l1'),'{"v":2}','{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":false},{"id":"zigzag","passed":false},{"id":"fix","passed":false},{"id":"build","passed":false}]}','mars-m1-2026-12-v2')$$,'classless: a failing run records');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l1'),'{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}')$$,'22023',null,'classless: a forged pass after a failing run is refused');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l1'),'{"v":2}','{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}','mars-m1-2026-12-v2')$$,'classless: the passing run records');
select cmp_ok((public.complete_lesson((select id from public.lessons where slug='mars-m1l1'),'{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}')->>'xpAwarded')::int,'>',0,'classless: completes with XP');
select is(public.complete_lesson((select id from public.lessons where slug='mars-m1l1'),'{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}')->>'xpAwarded','0','classless: a second completion awards nothing');
select is((select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005'),1::bigint,'classless: one XP row');
select is((select status from public.lesson_progress l join public.lessons s on s.id=l.lesson_id where s.slug='mars-m1l1'),'completed','classless: own progress reads back completed');
reset role;

-- A version bump without moving the flag closes the lesson again.
update public.lessons set content_version='mars-m1-2026-12-v3' where slug='mars-m1l1';
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l1'),0::bigint,'a newer unflagged version is not listed');
select throws_ok($$select public.save_lesson_draft('f3000000-0000-4000-8000-000000000001','x','mars-m1-2026-12-v3')$$,'42501',null,'a newer unflagged version cannot be saved');
reset role;

-- Director 13:19: a pupil whose only class is on Algonova also opens Mars without a class.
insert into public.classes(id,org_id,name,teacher_id,learning_platform) values('c0000000-0000-4000-8000-000000000991','11111111-1111-4111-8111-111111111111','Mars Test Algonova','00000000-0000-4000-8000-000000000002','algonova');
insert into public.class_members(class_id,org_id,student_id) values('c0000000-0000-4000-8000-000000000991','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005');
update public.lessons set content_version='mars-m1-2026-12-v2' where slug='mars-m1l1';
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='mars' and x->'class_id'='null'::jsonb),4::bigint,'algonova-only pupil: all four Mars M1 lessons listed without a class');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'<>'mars'),0::bigint,'algonova-only pupil: no class lessons listed');
-- M1L1 again on the same account: a further passing run records, a resubmit awards nothing, one XP row stays.
select lives_ok($$select public.record_lesson_run('f3000000-0000-4000-8000-000000000001','{"v":2}','{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}','mars-m1-2026-12-v2')$$,'algonova-only pupil: a passing run records');
select is(public.complete_lesson('f3000000-0000-4000-8000-000000000001','{"checks":[{"id":"straight","passed":true},{"id":"turn","passed":true},{"id":"zigzag","passed":true},{"id":"fix","passed":true},{"id":"build","passed":true}]}')->>'xpAwarded','0','algonova-only pupil: resubmit awards nothing');
select is((select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005'),1::bigint,'still one XP row for Mars M1L1');
reset role;
delete from public.class_members where class_id='c0000000-0000-4000-8000-000000000991';

-- A class that has Mars locked, and one that opens it later: the class rows keep their state, the open row is beside them.
insert into public.classes(id,org_id,name,teacher_id,learning_platform) values('c0000000-0000-4000-8000-000000000992','11111111-1111-4111-8111-111111111111','Mars Test Class','00000000-0000-4000-8000-000000000002','ours');
insert into public.class_members(class_id,org_id,student_id) values('c0000000-0000-4000-8000-000000000992','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005');
insert into public.course_versions(id,org_id,course_id,version,published) values('d2000000-0000-4000-8000-000000000030','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000030','mars-test',true);
insert into public.class_courses(org_id,class_id,course_id,version_id) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000992','d1000000-0000-4000-8000-000000000030','d2000000-0000-4000-8000-000000000030');
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state,open_at) values
 ('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000992','d1000000-0000-4000-8000-000000000030','f3000000-0000-4000-8000-000000000001','open',now()+interval '7 days');
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l1' and x->>'access_state'='locked' and x->'class_id'<>'null'::jsonb),1::bigint,'a class row that opens later keeps its locked state');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l1' and x->>'access_state'='open' and x->'class_id'='null'::jsonb),1::bigint,'and the classless open row is listed beside it');
select lives_ok($$select public.save_lesson_draft('f3000000-0000-4000-8000-000000000001','{"v":2}','mars-m1-2026-12-v2')$$,'locked in class: the open lesson still saves for its own account');
reset role;

-- Another org's student and a guardian see nothing of Mars.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select is((select count(*) from public.lessons where slug like 'mars-%'),0::bigint,'other org: Mars lessons not readable');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='mars'),0::bigint,'other org: Mars not listed');
select throws_ok($$select public.save_lesson_draft('f3000000-0000-4000-8000-000000000001','x','mars-m1-2026-12-v2')$$,'42501',null,'other org: Mars draft denied');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.save_lesson_draft('f3000000-0000-4000-8000-000000000001','x','mars-m1-2026-12-v2')$$,'42501',null,'a parent cannot learn in Mars');
reset role;
set local role anon;
select throws_ok($$select public.save_lesson_draft('f3000000-0000-4000-8000-000000000001','x','mars-m1-2026-12-v2')$$,'42501',null,'anonymous denied');
reset role;
select * from finish();
rollback;
