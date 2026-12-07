-- HKICO nine paper sets (plan docs/superpowers/plans/2026-12-04-hkico-nine-sets.md; Director 13:56 A).
-- Synthetic install only (scope/resource rows, a 3-question synthetic key): no paper content and no real key.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Rows from the migration: one course + version, three modules, nine lessons, closed until the private install.
select is((select count(*) from public.lessons where course_id='d1000000-0000-4000-8000-000000000031'),9::bigint,'nine paper lessons');
select is((select count(*) from public.lessons where course_id='d1000000-0000-4000-8000-000000000031' and kind='trace' and not completion_enabled and xp_reward=0 and content_version='hkico-papers-2026-12-v1' and check_ids='[]'::jsonb),9::bigint,'every paper is a trace lesson outside completion and XP');
select is((select count(*) from public.lessons where course_id='d1000000-0000-4000-8000-000000000031' and open_to_org_version is not null),0::bigint,'no paper opens before the private install');
select is((select count(*) from public.modules where course_id='d1000000-0000-4000-8000-000000000031'),3::bigint,'Scratch, Blockly and Python modules');
select is((select count(*) from public.restricted_test_keys k join public.lessons l on l.id=k.lesson_id where l.course_id='d1000000-0000-4000-8000-000000000031'),0::bigint,'no paper key rows shipped');
select ok((select not attnotnull from pg_attribute where attrelid='public.restricted_lesson_scopes'::regclass and attname='class_id'),'a scope may be class-free');

-- Synthetic private install: Scratch 4 (marked, 3 steps), Blockly 4 (no key), Blockly 6 (paused: null rows).
update public.lessons set open_to_org_version=content_version where id in ('f1810000-0000-4000-8000-000000001004','f1810000-0000-4000-8000-000000002004','f1810000-0000-4000-8000-000000002006');
insert into public.restricted_lesson_scopes(id,org_id,class_id,course_id,course_version_id,lesson_id,content_version,enabled)
select ('a1810000-0000-4000-8000-00000000'||right(l.id::text,4))::uuid,l.org_id,null,l.course_id,'d1000000-0000-4000-8000-000000000131',l.id,l.content_version,true
from public.lessons l where l.id in ('f1810000-0000-4000-8000-000000001004','f1810000-0000-4000-8000-000000002004','f1810000-0000-4000-8000-000000002006');
select throws_ok($$insert into public.restricted_lesson_scopes(org_id,class_id,course_id,course_version_id,lesson_id,content_version,enabled)
 values('11111111-1111-4111-8111-111111111111',null,'d1000000-0000-4000-8000-000000000031','d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001004','hkico-papers-2026-12-v1',true)$$,'23505',null,'one class-free scope per lesson and version');
insert into public.restricted_lesson_resources(scope_id,resource,media_id,object_path,content_type)
select s.id,'lesson','','payload/'||repeat(right(s.lesson_id::text,1),64)||'.json','application/json' from public.restricted_lesson_scopes s where s.class_id is null;
insert into public.restricted_test_keys(org_id,lesson_id,content_version,step,right_id)
select l.org_id,l.id,l.content_version,k.step,k.right_id from public.lessons l
cross join (values (1,'a'),(2,'c'),(3,'e')) k(step,right_id) where l.id='f1810000-0000-4000-8000-000000001004';
insert into public.restricted_test_keys(org_id,lesson_id,content_version,step,right_id)
select l.org_id,l.id,l.content_version,k.step,null from public.lessons l cross join generate_series(1,3) k(step) where l.id='f1810000-0000-4000-8000-000000002006';

-- A classless student of the same org.
delete from public.class_members where student_id='00000000-0000-4000-8000-000000000005';
select ok(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005',null,'d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001004','lesson') ? 'object_path','classless: Edge authorises the Scratch 4 paper');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005',null,'d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001005','lesson'),null,'classless: a paper not opened by the install is refused');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005',null,'d1000000-0000-4000-8000-000000000108','f1800000-0000-4000-8000-000000000006','lesson'),null,'classless: SET 6 keeps class-only access');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000009',null,'d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001004','lesson'),null,'another org: refused');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000002',null,'d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001004','lesson'),null,'a teacher: refused');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='hkico-papers' and x->'class_id'='null'::jsonb and x->>'access_state'='open'),3::bigint,'classless: the three installed papers are listed');
-- The RLS reading gates widen only with can_view_lesson/can_view_course: a classless student reads through them
-- (foundation.sql course_read/module_read/lesson_read), so the prerequisites must hold here, not just the RPCs.
select is(public.can_view_lesson('f1810000-0000-4000-8000-000000001004'),true,'classless: can_view_lesson opens the installed Scratch 4 paper');
select is(public.can_view_lesson('f1810000-0000-4000-8000-000000001005'),false,'classless: can_view_lesson keeps a paper not opened by the install closed');
select is(public.can_view_lesson('f1800000-0000-4000-8000-000000000006'),false,'classless: can_view_lesson keeps SET 6 class-only');
select is(public.can_view_course('d1000000-0000-4000-8000-000000000031'),true,'classless: can_view_course opens the papers course');
select is(public.can_view_course('00000000-0000-4000-8000-000000000000'),false,'classless: can_view_course refuses an unknown course');
select is((public.get_test_state('f1810000-0000-4000-8000-000000001004',null))->>'questions','3','classless: test state for Scratch 4');
select is((public.check_test_answer('f1810000-0000-4000-8000-000000001004',null,1,'a'))->>'correct','true','classless: a right choice is marked right');
select is((public.check_test_answer('f1810000-0000-4000-8000-000000001004',null,2,'a'))->>'correct','false','classless: a wrong choice is marked wrong');
select is((public.check_test_answer('f1810000-0000-4000-8000-000000001004',null,2,'c'))->>'choice','a','classless: the first locked choice stays');
select lives_ok($$select public.check_test_answer('f1810000-0000-4000-8000-000000001004',null,3,'e')$$,'classless: last answer');
select is((public.finish_test_round('f1810000-0000-4000-8000-000000001004',null))->>'score','2','classless: server score 2 of 3');
select is((public.get_test_state('f1810000-0000-4000-8000-000000001004',null))->>'best','2','classless: own result reads back');
select throws_ok($$select public.check_test_answer('f1810000-0000-4000-8000-000000002004',null,1,'a')$$,'22023',null,'Blockly 4: Scratch 4 keys never mark it');
select is((public.check_test_answer('f1810000-0000-4000-8000-000000002006',null,1,'b'))->>'correct',null,'Blockly 6 (paused): the choice saves with no right/wrong');
select throws_ok($$select public.finish_test_round('f1810000-0000-4000-8000-000000002006',null)$$,'22023',null,'Blockly 6 (paused): no score');
select throws_ok($$select public.get_test_state('f1810000-0000-4000-8000-000000001005',null)$$,'42501',null,'a paper not opened by the install stays closed');
select throws_ok($$select public.get_test_state('f1800000-0000-4000-8000-000000000006',null)$$,'42501',null,'SET 6 without a class stays closed');
reset role;

-- Unflagging the version (or publishing a new one) closes it again; another student cannot read this one's rounds.
update public.lessons set open_to_org_version='hkico-papers-2026-12-v0' where id='f1810000-0000-4000-8000-000000001004';
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005',null,'d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001004','lesson'),null,'flag on another version: refused');
update public.lessons set open_to_org_version=content_version where id='f1810000-0000-4000-8000-000000001004';
update public.courses set published=false where id='d1000000-0000-4000-8000-000000000031';
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005',null,'d1000000-0000-4000-8000-000000000131','f1810000-0000-4000-8000-000000001004','lesson'),null,'unpublished course: refused');
update public.courses set published=true where id='d1000000-0000-4000-8000-000000000031';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select throws_ok($$select public.get_test_state('f1810000-0000-4000-8000-000000001004',null)$$,'42501',null,'another org cannot open or read the round');
reset role;
select * from finish();
rollback;
