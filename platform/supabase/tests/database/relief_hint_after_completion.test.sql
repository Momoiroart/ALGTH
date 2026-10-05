begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Relief, 5 Oct 2026: 20261005130000_hint_after_completion (the 12:23 review, item 3).
-- "Show one answer" (index 3) after a pass changes nothing, so a lesson passed on one's own stays mastered;
-- before the pass index 3 is recorded exactly as before; hints 1-2 after a pass are still recorded.
-- Synthetic seed learner 5 only; the final rollback restores whatever the demo held.
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';
delete from public.activity_events where student_id='00000000-0000-4000-8000-000000000005';
delete from public.predictions where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';

-- The function and its grants as the original migration stated them.
select ok((select prosecdef from pg_proc where oid='public.use_lesson_hint(uuid,integer)'::regprocedure),'use_lesson_hint stays security definer');
select ok((select proconfig from pg_proc where oid='public.use_lesson_hint(uuid,integer)'::regprocedure)@>array['search_path=pg_catalog'],'use_lesson_hint keeps search_path=pg_catalog');
select ok(not has_function_privilege('anon','public.use_lesson_hint(uuid,integer)','execute'),'anon cannot run use_lesson_hint');
select ok(not exists(select 1 from pg_proc p,aclexplode(p.proacl) a where p.oid='public.use_lesson_hint(uuid,integer)'::regprocedure and a.grantee=0),'PUBLIC holds no execute on use_lesson_hint');
select ok(has_function_privilege('authenticated','public.use_lesson_hint(uuid,integer)','execute'),'authenticated may run use_lesson_hint');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;

-- Before the pass: index 3 is recorded as before (checked inside a savepoint, then undone).
savepoint before_pass;
select is(public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',3)->>'answer_revealed','true','before the pass, the answer is recorded as revealed');
select is((select hints_used from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),3,'before the pass, hints_used becomes 3');
select is((select completed_at from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),null,'before the pass, the reveal does not complete the lesson');
rollback to savepoint before_pass;

-- The guards before index 3 still come first.
select throws_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',4)$$,'22023',null,'index 4 is still invalid');
select throws_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',null)$$,'22023',null,'a null index is still invalid');
select throws_ok($$select public.use_lesson_hint('f2000000-0000-4000-8000-000000000001',3)$$,'42501',null,'a foreign lesson is still denied');
select throws_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000002',3)$$,'42501',null,'a locked lesson is still denied');

-- Pass on one's own.
select lives_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(1)','demo-v1')$$,'draft saved');
select lives_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000001','print(1)','{"checks":[{"id":"demo-check","passed":true}]}','demo-v1')$$,'passing run recorded');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000001','{"checks":[{"id":"demo-check","passed":true}]}')->>'completed','true','lesson completed without hints');
select is((select updated_at from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001') is not null,true,'progress row exists after the pass');

-- After the pass: index 3 changes nothing and returns the row as it is.
create temp table relief_before on commit drop as select * from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001';
select is(public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',3),(select to_jsonb(p) from public.lesson_progress p where lesson_id='f1000000-0000-4000-8000-000000000001'),'after the pass, index 3 returns the stored row');
select is((select to_jsonb(p) from public.lesson_progress p where lesson_id='f1000000-0000-4000-8000-000000000001'),(select to_jsonb(b) from relief_before b),'after the pass, index 3 changes no column (updated_at included)');
select lives_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',3)$$,'a second post-pass reveal is still quiet');
select is((select answer_revealed from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),false,'a lesson passed on one''s own stays mastered (answer_revealed false)');
select is((select status from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),'completed','status stays completed');

-- Hints 1 and 2 after the pass are recorded as before and do not reveal the answer.
select is(public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',2)->>'hints_used','2','after the pass, hint 2 is recorded');
select lives_ok($$select public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',1)$$,'after the pass, hint 1 is safe');
select is((select hints_used from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),2,'hint history stays monotonic');
select is((select answer_revealed from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),false,'hints 1-2 after the pass keep the lesson mastered');
select is(public.use_lesson_hint('f1000000-0000-4000-8000-000000000001',3)->>'answer_revealed','false','index 3 after hint 2 still records nothing');
select is((select hints_used from public.lesson_progress where lesson_id='f1000000-0000-4000-8000-000000000001'),2,'and leaves hints_used at 2');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000001','{"checks":[{"id":"demo-check","passed":true}]}')->>'xpAwarded','0','completing again awards nothing');
select is((select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005'),1::bigint,'one award row only');
reset role;

select * from finish();
rollback;
