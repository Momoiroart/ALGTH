begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Mars Academy CP3 (Owner #11777): the second M1 lesson 'mars-m1l2' ("Loops", kind mars, five loop checks) joins
-- mars-m1l1 as an open-without-a-class lesson for signed-in same-org students, while open_to_org_version equals the
-- published content_version. Everything else keeps class access. All inside this transaction; rollback restores the seed.
-- This file is drafted with the additive migration 20261207100000_mars_m1l2_loops.sql and runs only when a local
-- Supabase (Docker) is available; it was NOT executed in the light CP3 pass (no DB/browser allowed).
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';

select is((select count(*) from public.lessons where slug='mars-m1l2' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and completion_enabled and check_ids='["repeat-straight","repeat-turn","repeat-count","repeat-fix","build-loops"]'::jsonb),1::bigint,'M1L2 is a mars game lesson, open at v2, one check per loop mission');
select is((select sort_order from public.lessons where slug='mars-m1l2'),2,'M1L2 sorts after M1L1 in module 1');
select is((select count(*) from public.lessons where open_to_org_version is not null and slug not in ('mars-m1l1','mars-m1l2')),0::bigint,'only the two Mars M1 lessons are open without a class');

-- A signed-in student with no class opens both Mars M1 lessons.
delete from public.class_members where student_id='00000000-0000-4000-8000-000000000005';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l2' and x->>'access_state'='open' and x->'class_id'='null'::jsonb),1::bigint,'classless: map lists Mars M1L2 open with no class');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug' like 'mars-%'),2::bigint,'classless: both Mars M1 lessons are listed');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'<>'mars'),0::bigint,'classless: nothing else is listed');
select ok(public.can_view_lesson((select id from public.lessons where slug='mars-m1l2')),'classless: M1L2 readable by direct link');
select lives_ok($$select public.save_lesson_draft((select id from public.lessons where slug='mars-m1l2'),'{"v":2}','mars-m1-2026-12-v2')$$,'classless: M1L2 draft saves');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l2'),'{"checks":[{"id":"repeat-straight","passed":true},{"id":"repeat-turn","passed":true},{"id":"repeat-count","passed":true},{"id":"repeat-fix","passed":true},{"id":"build-loops","passed":true}]}')$$,'22023',null,'classless: no M1L2 award before a recorded run');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l2'),'{"v":2}','{"checks":[{"id":"repeat-straight","passed":true},{"id":"repeat-turn","passed":false},{"id":"repeat-count","passed":false},{"id":"repeat-fix","passed":false},{"id":"build-loops","passed":false}]}','mars-m1-2026-12-v2')$$,'classless: a failing M1L2 run records');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l2'),'{"checks":[{"id":"repeat-straight","passed":true},{"id":"repeat-turn","passed":true},{"id":"repeat-count","passed":true},{"id":"repeat-fix","passed":true},{"id":"build-loops","passed":true}]}')$$,'22023',null,'classless: a forged M1L2 pass after a failing run is refused');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l2'),'{"v":2}','{"checks":[{"id":"repeat-straight","passed":true},{"id":"repeat-turn","passed":true},{"id":"repeat-count","passed":true},{"id":"repeat-fix","passed":true},{"id":"build-loops","passed":true}]}','mars-m1-2026-12-v2')$$,'classless: the passing M1L2 run records');
select cmp_ok((public.complete_lesson((select id from public.lessons where slug='mars-m1l2'),'{"checks":[{"id":"repeat-straight","passed":true},{"id":"repeat-turn","passed":true},{"id":"repeat-count","passed":true},{"id":"repeat-fix","passed":true},{"id":"build-loops","passed":true}]}')->>'xpAwarded')::int,'>',0,'classless: M1L2 completes with XP');
select is(public.complete_lesson((select id from public.lessons where slug='mars-m1l2'),'{"checks":[{"id":"repeat-straight","passed":true},{"id":"repeat-turn","passed":true},{"id":"repeat-count","passed":true},{"id":"repeat-fix","passed":true},{"id":"build-loops","passed":true}]}')->>'xpAwarded','0','classless: a second M1L2 completion awards nothing');
reset role;

-- A version bump without moving the flag closes M1L2 again (same rule line 46 of mars_open_access.test.sql proves for M1L1).
update public.lessons set content_version='mars-m1-2026-12-v3' where slug='mars-m1l2';
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l2'),0::bigint,'a newer unflagged M1L2 version is not listed');
select throws_ok($$select public.save_lesson_draft((select id from public.lessons where slug='mars-m1l2'),'x','mars-m1-2026-12-v3')$$,'42501',null,'a newer unflagged M1L2 version cannot be saved');
reset role;
update public.lessons set content_version='mars-m1-2026-12-v2' where slug='mars-m1l2';

-- Another org's student sees nothing of Mars.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select is((select count(*) from public.lessons where slug='mars-m1l2'),0::bigint,'other org: M1L2 not readable');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l2'),0::bigint,'other org: M1L2 not listed');
reset role;
select * from finish();
rollback;
