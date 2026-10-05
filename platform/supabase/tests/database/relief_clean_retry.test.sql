begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Relief, 5 Oct 2026: 20261005140000_clean_retry (CLAUDE 15:49 DONE 53c4dbdd; the Owner 14:24 "Yes, a clean retry
-- restores full", 15:52 hints stay free). A POSN retry opened by Practise again and passed without "Show one answer"
-- sets clean_retry_at once; no XP, ledger, gift or event; Luau refused; answer_revealed never changes after completion.
-- Synthetic seed learner 5 only, POSN 2560 Q1/Q2 opened for its class inside this transaction; the rollback undoes all.
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';
delete from public.activity_events where student_id='00000000-0000-4000-8000-000000000005';
delete from public.predictions where student_id='00000000-0000-4000-8000-000000000005';
delete from public.inventory where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
insert into public.class_courses(org_id,class_id,course_id,version_id)
 select org_id,'c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000003','d1000000-0000-4000-8000-000000000103' from public.classes where id='c1000000-0000-4000-8000-000000000002' on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
 select c.org_id,c.id,'d1000000-0000-4000-8000-000000000003',x.lesson,'open' from public.classes c,(values('f1300000-0000-4000-8000-000025600001'::uuid),('f1300000-0000-4000-8000-000025600002'::uuid)) x(lesson)
 where c.id='c1000000-0000-4000-8000-000000000002'
 on conflict(org_id,class_id,lesson_id) do update set state='open',open_at=null;

-- Schema, privileges and the new function's shape.
select has_column('public','lesson_progress','retry_started_at','retry_started_at added');
select has_column('public','lesson_progress','retry_attempts','retry_attempts added');
select col_not_null('public','lesson_progress','retry_revealed','retry_revealed is not null');
select col_default_is('public','lesson_progress','retry_revealed','false','retry_revealed defaults to false');
select has_column('public','lesson_progress','clean_retry_at','clean_retry_at added');
select throws_ok($$insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,retry_attempts) select org_id,'00000000-0000-4000-8000-000000000005',id,content_version,-1 from public.lessons where id='f1300000-0000-4000-8000-000025600003'$$,'23514',null,'retry_attempts cannot be negative');
select ok(not has_table_privilege('authenticated','public.lesson_progress','update'),'clients cannot update lesson_progress');
select ok(not exists(select 1 from (values('retry_started_at'),('retry_attempts'),('retry_revealed'),('clean_retry_at')) c(n) where has_column_privilege('authenticated','public.lesson_progress',c.n,'update') or has_column_privilege('authenticated','public.lesson_progress',c.n,'insert')),'clients cannot write any retry column');
select ok(has_column_privilege('authenticated','public.lesson_progress','clean_retry_at','select'),'clients may read clean_retry_at (RLS keeps it to their own rows)');
select ok((select prosecdef from pg_proc where oid='public.start_lesson_retry(uuid)'::regprocedure),'start_lesson_retry is security definer');
select ok((select proconfig from pg_proc where oid='public.start_lesson_retry(uuid)'::regprocedure)@>array['search_path=pg_catalog'],'start_lesson_retry pins search_path');
select ok(not has_function_privilege('anon','public.start_lesson_retry(uuid)','execute'),'anon cannot start a retry');
select ok(not exists(select 1 from pg_proc p,aclexplode(p.proacl) a where p.oid in ('public.start_lesson_retry(uuid)'::regprocedure,'public.use_lesson_hint(uuid,integer)'::regprocedure,'public.complete_lesson(uuid,jsonb)'::regprocedure) and a.grantee=0),'PUBLIC holds no execute on the three functions');
select ok(has_function_privilege('authenticated','public.start_lesson_retry(uuid)','execute'),'authenticated may start a retry');
select ok((select bool_and(prosecdef and proconfig@>array['search_path=pg_catalog']) from pg_proc where oid in ('public.use_lesson_hint(uuid,integer)'::regprocedure,'public.complete_lesson(uuid,jsonb)'::regprocedure)),'use_lesson_hint and complete_lesson keep security definer and search_path');

set local role anon;
select throws_ok($$select public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')$$,'42501',null,'anon is refused');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;

-- The start rules.
select throws_ok($$select public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')$$,'22023','A completed written-test lesson is required','no progress row: no retry');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":false},{"id":"posn-2560-q1:1","passed":false}]}','posn-2026-09-v1')$$,'a failed hand-in recorded');
select throws_ok($$select public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')$$,'22023','A completed written-test lesson is required','not completed: no retry');
select throws_ok($$select public.start_lesson_retry('f2000000-0000-4000-8000-000000000001')$$,'42501',null,'a foreign lesson is denied');
select lives_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(1)','demo-v1')$$,'Luau draft');
select lives_ok($$select public.record_lesson_run('f1000000-0000-4000-8000-000000000001','print(1)','{"checks":[{"id":"demo-check","passed":true}]}','demo-v1')$$,'Luau pass recorded');
select is(public.complete_lesson('f1000000-0000-4000-8000-000000000001','{"checks":[{"id":"demo-check","passed":true}]}')->>'completed','true','Luau lesson completed');
select throws_ok($$select public.start_lesson_retry('f1000000-0000-4000-8000-000000000001')$$,'22023','A completed written-test lesson is required','a completed Luau lesson gets no retry');

-- Q1: the answer shown before the first pass, so it is completed at half points.
select is(public.use_lesson_hint('f1300000-0000-4000-8000-000025600001',3)->>'answer_revealed','true','the answer shown before the pass is recorded');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'passing hand-in');
create temp table relief_first on commit drop as select public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}') as reply;
select is((select reply->>'xpAwarded' from relief_first),'50','first pass after the answer: 50 XP, no bonus');
select is((select array_agg(k order by k) from relief_first,jsonb_object_keys(reply) k),array['alreadyCompleted','completed','level','totalXp','xpAwarded'],'the first-completion reply keeps its keys (no cleanRetry)');
create temp table relief_xp on commit drop as select (select count(*) from public.xp_ledger) as rows,(select coalesce(sum(amount),0) from public.xp_ledger) as total,(select count(*) from public.activity_events where kind='lesson_completed') as events,(select count(*) from public.inventory) as gifts;
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'cleanRetry','false','a repeat pass with no retry is not clean');
select is((select clean_retry_at from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),null,'no mark without a retry');

-- Retry 1: opened, passed without a new run, then the answer shown inside it.
select is(public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')->>'retry_revealed','false','Practise again opens a retry');
select ok((select retry_started_at is not null and retry_attempts=attempts and not retry_revealed from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),'the retry records the attempts it opened at');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'cleanRetry','false','a pass needs a run made in the retry');
select is(public.use_lesson_hint('f1300000-0000-4000-8000-000025600001',3)->>'retry_revealed','true','the answer shown in a retry marks the retry');
select ok((select answer_revealed and hints_used=3 from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),'answer_revealed and hints_used do not change after completion');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'a run in the retry');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'cleanRetry','false','a pass after the answer in the retry is not clean');
select is((select clean_retry_at from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),null,'and sets no mark');

-- Retry 2: hints 1-2 only (free, the Owner 15:52), a failed run, then a pass: clean.
select is(public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')->>'retry_revealed','false','a fresh retry clears the retry reveal');
select lives_ok($$select public.use_lesson_hint('f1300000-0000-4000-8000-000025600001',1)$$,'hint 1 in the retry');
select lives_ok($$select public.use_lesson_hint('f1300000-0000-4000-8000-000025600001',2)$$,'hint 2 in the retry');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":false}]}','posn-2026-09-v1')$$,'a failed run in the retry');
select throws_ok($$select public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')$$,'22023',null,'a pass needs the last run to be that pass');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'a passing run in the retry');
create temp table relief_clean on commit drop as select public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}') as reply;
select is((select reply->>'cleanRetry' from relief_clean),'true','a clean retry pass is clean');
select is((select reply->>'xpAwarded' from relief_clean),'0','and awards no XP');
select ok((select clean_retry_at is not null from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),'clean_retry_at is set');
select ok((select answer_revealed from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),'answer_revealed stays true (the history is kept)');
select ok((select x.rows=(select count(*) from public.xp_ledger) and x.total=(select coalesce(sum(amount),0) from public.xp_ledger) and x.events=(select count(*) from public.activity_events where kind='lesson_completed') and x.gifts=(select count(*) from public.inventory) from relief_xp x),'no ledger row, XP, event or gift from any repeat pass');
reset role;
update public.lesson_progress set clean_retry_at='2000-01-01 00:00+00' where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='f1300000-0000-4000-8000-000025600001';
set local role authenticated;

-- After the mark: set once, never cleared, whatever follows.
select is(public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')->>'clean_retry_at','2000-01-01T00:00:00+00:00','a new retry keeps the mark');
select lives_ok($$select public.use_lesson_hint('f1300000-0000-4000-8000-000025600001',3)$$,'the answer in a later retry');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'a later run');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'cleanRetry','false','a later spoiled retry is not clean');
select is((select clean_retry_at from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),'2000-01-01 00:00+00'::timestamptz,'and does not clear the mark');
select is(public.start_lesson_retry('f1300000-0000-4000-8000-000025600001')->>'retry_revealed','false','another retry');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600001','x','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}','posn-2026-09-v1')$$,'another run');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600001','{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}')->>'cleanRetry','true','a second clean retry is clean');
select is((select clean_retry_at from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600001'),'2000-01-01 00:00+00'::timestamptz,'and leaves the first mark as it was');

-- Q2: mastered on the first try; a retry and a reveal in it change nothing that counts.
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600002','x','{"checks":[{"id":"posn-2560-q2:0","passed":true},{"id":"posn-2560-q2:1","passed":true}]}','posn-2026-09-v1')$$,'Q2 passing hand-in');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600002','{"checks":[{"id":"posn-2560-q2:0","passed":true},{"id":"posn-2560-q2:1","passed":true}]}')->>'xpAwarded','70','Q2 first clean pass: 70 XP');
select lives_ok($$select public.start_lesson_retry('f1300000-0000-4000-8000-000025600002')$$,'a mastered lesson may practise again');
select lives_ok($$select public.use_lesson_hint('f1300000-0000-4000-8000-000025600002',3)$$,'the answer in its retry');
select ok((select not answer_revealed and retry_revealed from public.lesson_progress where lesson_id='f1300000-0000-4000-8000-000025600002'),'a mastered lesson stays mastered (answer_revealed false)');
select lives_ok($$select public.record_lesson_run('f1300000-0000-4000-8000-000025600002','x','{"checks":[{"id":"posn-2560-q2:0","passed":true},{"id":"posn-2560-q2:1","passed":true}]}','posn-2026-09-v1')$$,'Q2 run');
select is(public.complete_lesson('f1300000-0000-4000-8000-000025600002','{"checks":[{"id":"posn-2560-q2:0","passed":true},{"id":"posn-2560-q2:1","passed":true}]}')->>'cleanRetry','false','cleanRetry is only for a lesson at half points');

-- The mastered rule as the app reads it (completed and (not answer_revealed or clean_retry_at)), own rows only.
select is((select count(*) from public.lesson_progress where status='completed' and (not answer_revealed or clean_retry_at is not null)),3::bigint,'Q1 (clean retry), Q2 and the Luau lesson count as mastered');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select is((select count(*) from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005'),0::bigint,'another learner cannot read learner 5''s retry columns');
reset role;

select * from finish();
rollback;
