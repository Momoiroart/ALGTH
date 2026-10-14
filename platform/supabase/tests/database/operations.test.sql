begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
-- The synthetic August meeting predates the seed's default enrollment time.
-- Keep the fixture chronology valid inside this rolled-back transaction only.
update public.class_members set joined_at='2026-08-01T00:00:00Z'
where class_id='c1000000-0000-4000-8000-000000000001'
and student_id='00000000-0000-4000-8000-000000000004';
select no_plan();

-- Fixed-date synthetic session for pay and period checks (well in the past).
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels) values
 ('5e900000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-08-01 03:30Z','2026-08-01 05:00Z','{python-start}'),
 ('5e900000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','2026-08-02 03:30Z','2026-08-02 05:00Z','{coding-knight}');

-- Own future meeting, independent of bookings removed or edited in the demo.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
 ('5e900000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years',date_trunc('day',now())+interval '100 years 90 minutes','{python-start}');

select ok(c.relrowsecurity,t.name||' has RLS enabled') from (values ('rooms'),('sessions'),('pay_rates'),('pay_periods'),('teaching_logs'),('attendance'),('payouts'),('audit_log')) t(name)
join pg_class c on c.oid=('public.'||t.name)::regclass;
select ok(p.prosecdef and p.proconfig @> array['search_path=pg_catalog'],p.proname||' pins definer search path') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in ('compute_session_pay','schedule_sessions','update_session','cancel_session','save_teaching_log','submit_teaching_log','teaching_log_evidence','review_teaching_log','confirm_pay_rate','lock_pay_period','my_pay_summary','write_audit');

-- Pay parity with packages/pay (same vectors as index.test.ts).
create function pg_temp.pay(k text,l text[],m int,p int,e boolean,t boolean,s text default 'taught',d date default '2026-09-20') returns jsonb language sql as
$$ select public.compute_session_pay('11111111-1111-4111-8111-111111111111',k,l,m,p,e,t,s,d,'2026-09-26') $$;
select is((pg_temp.pay('regular','{coding-knight}',90,1,false,false)->>'amount')::numeric,500::numeric,'Coding Knight 500/90');
select is((pg_temp.pay('regular','{mars-academy}',90,1,false,false)->>'amount')::numeric,500::numeric,'Mars Academy 500/90');
select is((pg_temp.pay('regular','{python-start}',90,1,false,false)->>'amount')::numeric,600::numeric,'Python Start 600/90');
select is((pg_temp.pay('regular','{coding-knight,python-pro}',90,1,false,false)->>'amount')::numeric,600::numeric,'mixed courses use highest rate');
select is((pg_temp.pay('regular','{python-start}',90,3,false,false)->>'amount')::numeric,700::numeric,'attendance bonus at 3 present');
select is((pg_temp.pay('regular','{python-start}',90,2,false,false)->>'amount')::numeric,600::numeric,'no attendance bonus below 3');
select is((pg_temp.pay('regular','{python-start}',180,3,true,false)->>'amount')::numeric,1600::numeric,'bonuses scale with duration');
select is((pg_temp.pay('regular','{python-start}',90,3,true,true)->>'amount')::numeric,400::numeric,'TA halves the whole amount');
select is((pg_temp.pay('regular','{python-start}',100,1,false,true)->>'amount')::numeric,333.33::numeric,'rounds to two decimals');
select is((pg_temp.pay('CUD','{}',90,4,true,true)->>'amount')::numeric,450::numeric,'CUD 900/90, no bonuses, TA applies');
select is((pg_temp.pay('IL','{}',60,1,false,false)->>'amount')::numeric,300::numeric,'IL 300/60');
select is((pg_temp.pay('IL','{}',60,3,true,true)->>'amount')::numeric,250::numeric,'IL bonuses and TA');
select is(pg_temp.pay('IL','{}',90,1,false,false)->'reasons','["il-duration"]'::jsonb,'IL other than 60 minutes needs review');
select is(pg_temp.pay('regular','{python-start}',90,0,false,false)->'reasons','["no-attendance"]'::jsonb,'zero attendance needs review');
select is(pg_temp.pay('regular','{python-start}',90,1,false,false,'taught','2026-09-27')->'reasons','["future-date"]'::jsonb,'future teaching date is not payable');
select is(pg_temp.pay('regular','{python-start}',90,1,false,false,'imported')->'reasons','["imported-history"]'::jsonb,'imported history is not payable');
select is(pg_temp.pay('regular','{python-start}',90,1,false,false)->'eligible','true'::jsonb,'normal taught session is eligible');
select is(pg_temp.pay('regular','{unknown-course}',90,1,false,false)->'reasons','["no-rate"]'::jsonb,'unknown course has no rate and is not invented');
select is((select start_date||' '||end_date||' '||payday from public.pay_period_for('2026-12-20')),'2026-12-16 2026-12-31 2027-01-01','second period pays on next month 1st');
select is((select end_date from public.pay_period_for('2024-02-20')),'2024-02-29'::date,'leap February');
select throws_ok($$insert into public.teaching_logs(org_id,author_id,status,payable) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported',true)$$,'23514',null,'imported history cannot be payable');

-- Double booking is rejected by the database.
select throws_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','2026-08-01 04:00Z','2026-08-01 05:30Z')$$,'23P01',null,'room cannot be double-booked');
select throws_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','2026-08-01 04:59Z','2026-08-01 06:00Z')$$,'23P01',null,'teacher cannot be double-booked');
select lives_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','2026-08-01 05:00Z','2026-08-01 06:30Z')$$,'back-to-back sessions are allowed');

set local role anon;
select throws_ok('select * from public.'||t.name,'42501',null,'anonymous cannot read '||t.name) from (values ('rooms'),('sessions'),('pay_rates'),('teaching_logs'),('payouts'),('audit_log')) t(name);
reset role;

-- Student A: own class times only, no pay, logs or audit.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select is((select count(*) from public.sessions where class_id<>'c1000000-0000-4000-8000-000000000001'),0::bigint,'student sees only own class sessions');
select ok((select count(*) from public.sessions)>=6,'student sees own class times');
select is((select count(*) from public.pay_rates),0::bigint,'student cannot read pay rates');
select is((select count(*) from public.teaching_logs),0::bigint,'student cannot read teaching logs');
select is((select count(*) from public.audit_log),0::bigint,'student cannot read audit log');
select throws_ok($$select public.schedule_sessions('c1000000-0000-4000-8000-000000000001',null,null,now(),90,1)$$,'42501',null,'student cannot schedule');
reset role;

-- Parent A: child's class times only.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select ok((select count(*) from public.sessions)>=6 and (select count(*) from public.sessions where class_id<>'c1000000-0000-4000-8000-000000000001')=0,'parent sees only linked child class times');
select is((select count(*) from public.teaching_logs),0::bigint,'parent cannot read teaching logs');
reset role;

-- Teacher A: own sessions, logs; no scheduling, reviewing or audit.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*) from public.sessions where teacher_id<>'00000000-0000-4000-8000-000000000002' and class_id<>'c1000000-0000-4000-8000-000000000001'),0::bigint,'teacher does not see other teachers classes');
select ok((select count(*) from public.pay_rates)=9,'teacher can read the org pay rates');
select throws_ok($$insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',now(),now()+interval '1 hour')$$,'42501',null,'teacher cannot insert sessions directly');
select throws_ok($$select public.schedule_sessions('c1000000-0000-4000-8000-000000000001',null,null,now()+interval '300 days',90,1)$$,'42501',null,'teacher cannot schedule');
select throws_ok($$select public.save_teaching_log('5e900000-0000-4000-8000-000000000002','{M1L1}','[]',0,'',false,false)$$,'42501',null,'teacher cannot log another teacher session');
select throws_ok($$select public.save_teaching_log('5e900000-0000-4000-8000-000000000003','{M1L1}','[]',0,'',false,false)$$,'22023',null,'teacher cannot log a future session');
select throws_ok($$select public.save_teaching_log('5e900000-0000-4000-8000-000000000001','{M1L1}','[{"student_id":"00000000-0000-4000-8000-000000000005","present":true}]',0,'',false,false)$$,'22023',null,'attendance must list class members');
select lives_ok($$select public.save_teaching_log('5e900000-0000-4000-8000-000000000001','{M1L1}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'Synthetic note',false,false)$$,'teacher saves a draft log');
select is((select present||'/'||total from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'),'1/1','present and total come from the roster');
select lives_ok($$select public.submit_teaching_log((select id from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'))$$,'teacher submits the log');
select throws_ok($$select public.save_teaching_log('5e900000-0000-4000-8000-000000000001','{M1L2}','[]',0,'',false,false)$$,'42501',null,'submitted log is locked');
select throws_ok($$select public.review_teaching_log((select id from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'),true)$$,'42501',null,'teacher cannot approve');
select is((select count(*) from public.audit_log),0::bigint,'teacher cannot read audit log');
select throws_ok($$update public.teaching_logs set payable=true$$,'42501',null,'teacher cannot write logs directly');
reset role;

-- Other teacher: cannot see teacher A's log.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select is((select count(*) from public.teaching_logs),0::bigint,'teacher cannot see another teacher log');
reset role;

-- Admin A: evidence, review, rates, lock.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select ok((public.teaching_log_evidence((select id from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'))->'flags') ? 'present-without-activity','evidence check flags present students without activity');
select throws_ok($$select public.review_teaching_log((select id from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'),false,'  ')$$,'22023',null,'reject needs a reason');
select lives_ok($$select public.review_teaching_log((select id from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'),true)$$,'admin approves');
select is((select pay_amount from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'),600.00::numeric,'approval captures Python Start 90 minutes = 600');
select ok((select payable from public.teaching_logs where session_id='5e900000-0000-4000-8000-000000000001'),'approved log is payable');
select ok(exists(select 1 from public.audit_log where entity='teaching_logs' and detail->>'after'='approved' and actor_id='00000000-0000-4000-8000-000000000001'),'approval is in the audit log');
reset role;
-- Isolate date validation from unrelated demo reports; the enclosing test rolls back.
update public.sessions set status='cancelled'
where org_id='11111111-1111-4111-8111-111111111111' and mixed_pay_mode='highest'
 and public.bangkok_date(starts_at) between
 (select start_date from public.pay_period_for(public.bangkok_date(now()))) and
 (select end_date from public.pay_period_for(public.bangkok_date(now())));
set local role authenticated;
select throws_ok($$select public.lock_pay_period(public.bangkok_date(now()))$$,'22023',null,'current period cannot be locked');
rollback to set local role authenticated;
select is((select amount from public.lock_pay_period('2026-08-01') where teacher_id='00000000-0000-4000-8000-000000000002'),600.00::numeric,'locking snapshots the teacher total');
select throws_ok($$select public.lock_pay_period('2026-08-10')$$,'42501',null,'a period locks once');
select throws_ok($$select public.cancel_session('5e900000-0000-4000-8000-000000000001','late')$$,'42501',null,'session with an approved log cannot be cancelled');
select lives_ok($$select public.schedule_sessions('c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002',null,'2027-01-09 03:30Z',90,4)$$,'admin schedules 4 weekly sessions');
select throws_ok($$select public.schedule_sessions('c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000002',null,'2027-01-16 03:30Z',90,2)$$,'23P01',null,'overlapping batch is rejected as a whole');
select is((select count(*) from public.sessions where starts_at>='2027-01-01' and starts_at<'2027-02-01'),4::bigint,'no partial schedule was saved');
select lives_ok($$select public.cancel_session((select id from public.sessions where starts_at='2027-01-16 03:30Z'),'Holiday')$$,'admin cancels a session');
select lives_ok($$select public.schedule_sessions('c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000002',null,'2027-01-16 03:30Z',90,1)$$,'cancelled slot can be reused');
reset role;

-- Admin B: other organization sees nothing of A.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select count(*) from public.sessions where org_id='11111111-1111-4111-8111-111111111111'),0::bigint,'other org admin cannot see sessions');
select is((select count(*) from public.teaching_logs where org_id='11111111-1111-4111-8111-111111111111'),0::bigint,'other org admin cannot see logs');
select is((select count(*) from public.audit_log where org_id='11111111-1111-4111-8111-111111111111'),0::bigint,'other org admin cannot see audit');
select throws_ok($$select public.review_teaching_log((select id from public.teaching_logs limit 1),true)$$,'42501',null,'other org admin cannot review');
reset role;

select * from finish();
rollback;
