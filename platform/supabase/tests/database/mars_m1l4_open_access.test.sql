begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Mars Academy CP5: the fourth M1 lesson 'mars-m1l4' ("Events", kind mars, five event checks) joins mars-m1l1..l3 as
-- an open-without-a-class lesson while open_to_org_version equals content_version. Drafted with the additive migration
-- 20261207120000_mars_m1l4_events.sql; it runs only when a local Supabase (Docker) is available and was NOT executed
-- in the light CP5 pass (no DB allowed).
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';

select is((select count(*) from public.lessons where slug='mars-m1l4' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and completion_enabled and check_ids='["signal-drop","signal-twice","signal-turn","signal-fix","build-events"]'::jsonb),1::bigint,'M1L4 is a mars game lesson, open at v2, one check per event mission');
select is((select sort_order from public.lessons where slug='mars-m1l4'),4,'M1L4 sorts last in module 1');
select is((select count(*) from public.lessons where open_to_org_version is not null and slug not in ('mars-m1l1','mars-m1l2','mars-m1l3','mars-m1l4')),0::bigint,'only the four Mars M1 lessons are open without a class');

-- A signed-in student with no class opens all four Mars M1 lessons.
delete from public.class_members where student_id='00000000-0000-4000-8000-000000000005';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l4' and x->>'access_state'='open' and x->'class_id'='null'::jsonb),1::bigint,'classless: map lists Mars M1L4 open with no class');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug' like 'mars-%'),4::bigint,'classless: all four Mars M1 lessons are listed');
select ok(public.can_view_lesson((select id from public.lessons where slug='mars-m1l4')),'classless: M1L4 readable by direct link');
select lives_ok($$select public.save_lesson_draft((select id from public.lessons where slug='mars-m1l4'),'{"v":2}','mars-m1-2026-12-v2')$$,'classless: M1L4 draft saves');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l4'),'{"checks":[{"id":"signal-drop","passed":true},{"id":"signal-twice","passed":true},{"id":"signal-turn","passed":true},{"id":"signal-fix","passed":true},{"id":"build-events","passed":true}]}')$$,'22023',null,'classless: no M1L4 award before a recorded run');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l4'),'{"v":2}','{"checks":[{"id":"signal-drop","passed":true},{"id":"signal-twice","passed":false},{"id":"signal-turn","passed":false},{"id":"signal-fix","passed":false},{"id":"build-events","passed":false}]}','mars-m1-2026-12-v2')$$,'classless: a failing M1L4 run records');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l4'),'{"checks":[{"id":"signal-drop","passed":true},{"id":"signal-twice","passed":true},{"id":"signal-turn","passed":true},{"id":"signal-fix","passed":true},{"id":"build-events","passed":true}]}')$$,'22023',null,'classless: a forged M1L4 pass after a failing run is refused');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l4'),'{"v":2}','{"checks":[{"id":"signal-drop","passed":true},{"id":"signal-twice","passed":true},{"id":"signal-turn","passed":true},{"id":"signal-fix","passed":true},{"id":"build-events","passed":true}]}','mars-m1-2026-12-v2')$$,'classless: the passing M1L4 run records');
select cmp_ok((public.complete_lesson((select id from public.lessons where slug='mars-m1l4'),'{"checks":[{"id":"signal-drop","passed":true},{"id":"signal-twice","passed":true},{"id":"signal-turn","passed":true},{"id":"signal-fix","passed":true},{"id":"build-events","passed":true}]}')->>'xpAwarded')::int,'>',0,'classless: M1L4 completes with XP');
select is(public.complete_lesson((select id from public.lessons where slug='mars-m1l4'),'{"checks":[{"id":"signal-drop","passed":true},{"id":"signal-twice","passed":true},{"id":"signal-turn","passed":true},{"id":"signal-fix","passed":true},{"id":"build-events","passed":true}]}')->>'xpAwarded','0','classless: a second M1L4 completion awards nothing');
reset role;

-- A version bump without moving the flag closes M1L4 again.
update public.lessons set content_version='mars-m1-2026-12-v3' where slug='mars-m1l4';
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l4'),0::bigint,'a newer unflagged M1L4 version is not listed');
reset role;
update public.lessons set content_version='mars-m1-2026-12-v2' where slug='mars-m1l4';

-- Another org's student sees nothing of Mars.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select is((select count(*) from public.lessons where slug='mars-m1l4'),0::bigint,'other org: M1L4 not readable');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l4'),0::bigint,'other org: M1L4 not listed');
reset role;
select * from finish();
rollback;
