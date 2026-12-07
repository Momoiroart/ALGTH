begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Mars Academy CP4: the third M1 lesson 'mars-m1l3' ("Initial arrangement and planning", kind mars, five planning
-- checks) joins mars-m1l1/m1l2 as an open-without-a-class lesson while open_to_org_version equals content_version.
-- Drafted with the additive migration 20261207110000_mars_m1l3_arrangement.sql; it runs only when a local Supabase
-- (Docker) is available and was NOT executed in the light CP4 pass (no DB allowed).
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';

select is((select count(*) from public.lessons where slug='mars-m1l3' and kind='mars' and open_to_org_version=content_version and content_version='mars-m1-2026-12-v2' and completion_enabled and check_ids='["arrange-north","plan-two-turns","plan-long","plan-fix","build-plan"]'::jsonb),1::bigint,'M1L3 is a mars game lesson, open at v2, one check per planning mission');
select is((select sort_order from public.lessons where slug='mars-m1l3'),3,'M1L3 sorts after M1L1 and M1L2 in module 1');
select is((select count(*) from public.lessons where open_to_org_version is not null and slug not in ('mars-m1l1','mars-m1l2','mars-m1l3')),0::bigint,'only the three Mars M1 lessons are open without a class');

-- A signed-in student with no class opens all three Mars M1 lessons.
delete from public.class_members where student_id='00000000-0000-4000-8000-000000000005';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l3' and x->>'access_state'='open' and x->'class_id'='null'::jsonb),1::bigint,'classless: map lists Mars M1L3 open with no class');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug' like 'mars-%'),3::bigint,'classless: all three Mars M1 lessons are listed');
select ok(public.can_view_lesson((select id from public.lessons where slug='mars-m1l3')),'classless: M1L3 readable by direct link');
select lives_ok($$select public.save_lesson_draft((select id from public.lessons where slug='mars-m1l3'),'{"v":2}','mars-m1-2026-12-v2')$$,'classless: M1L3 draft saves');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l3'),'{"checks":[{"id":"arrange-north","passed":true},{"id":"plan-two-turns","passed":true},{"id":"plan-long","passed":true},{"id":"plan-fix","passed":true},{"id":"build-plan","passed":true}]}')$$,'22023',null,'classless: no M1L3 award before a recorded run');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l3'),'{"v":2}','{"checks":[{"id":"arrange-north","passed":true},{"id":"plan-two-turns","passed":false},{"id":"plan-long","passed":false},{"id":"plan-fix","passed":false},{"id":"build-plan","passed":false}]}','mars-m1-2026-12-v2')$$,'classless: a failing M1L3 run records');
select throws_ok($$select public.complete_lesson((select id from public.lessons where slug='mars-m1l3'),'{"checks":[{"id":"arrange-north","passed":true},{"id":"plan-two-turns","passed":true},{"id":"plan-long","passed":true},{"id":"plan-fix","passed":true},{"id":"build-plan","passed":true}]}')$$,'22023',null,'classless: a forged M1L3 pass after a failing run is refused');
select lives_ok($$select public.record_lesson_run((select id from public.lessons where slug='mars-m1l3'),'{"v":2}','{"checks":[{"id":"arrange-north","passed":true},{"id":"plan-two-turns","passed":true},{"id":"plan-long","passed":true},{"id":"plan-fix","passed":true},{"id":"build-plan","passed":true}]}','mars-m1-2026-12-v2')$$,'classless: the passing M1L3 run records');
select cmp_ok((public.complete_lesson((select id from public.lessons where slug='mars-m1l3'),'{"checks":[{"id":"arrange-north","passed":true},{"id":"plan-two-turns","passed":true},{"id":"plan-long","passed":true},{"id":"plan-fix","passed":true},{"id":"build-plan","passed":true}]}')->>'xpAwarded')::int,'>',0,'classless: M1L3 completes with XP');
select is(public.complete_lesson((select id from public.lessons where slug='mars-m1l3'),'{"checks":[{"id":"arrange-north","passed":true},{"id":"plan-two-turns","passed":true},{"id":"plan-long","passed":true},{"id":"plan-fix","passed":true},{"id":"build-plan","passed":true}]}')->>'xpAwarded','0','classless: a second M1L3 completion awards nothing');
reset role;

-- A version bump without moving the flag closes M1L3 again.
update public.lessons set content_version='mars-m1-2026-12-v3' where slug='mars-m1l3';
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l3'),0::bigint,'a newer unflagged M1L3 version is not listed');
reset role;
update public.lessons set content_version='mars-m1-2026-12-v2' where slug='mars-m1l3';

-- Another org's student sees nothing of Mars.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select is((select count(*) from public.lessons where slug='mars-m1l3'),0::bigint,'other org: M1L3 not readable');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'slug'='mars-m1l3'),0::bigint,'other org: M1L3 not listed');
reset role;
select * from finish();
rollback;
