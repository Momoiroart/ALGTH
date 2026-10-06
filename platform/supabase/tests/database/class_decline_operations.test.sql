begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- 083000: all actors, schools, classes, meetings, pay history and audit rows in
-- this test are synthetic and transaction-local. No seeded/Owner row changes.
-- NOWAIT/two-connection races require the separate concurrent test harness;
-- a single pgTAP connection cannot honestly certify those interleavings.
select set_config('request.jwt.claim.sub','',true);
insert into public.orgs(id,name) values
 ('83000000-0000-4000-8000-000000000001','Synthetic decline operations school'),
 ('83000000-0000-4000-8000-000000000002','Synthetic decline foreign school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('83010000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'authenticated','authenticated',
 'decline-ops-'||n||'@example.test','{}','{}',now(),now() from generate_series(1,8) n;
insert into public.profiles(id,org_id,display_name,status)
select ('83010000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 ('83000000-0000-4000-8000-'||case when n in (7,8) then '000000000002' else '000000000001' end)::uuid,
 'Synthetic decline actor '||n,case when n=4 then 'frozen' else 'active' end from generate_series(1,8) n;
insert into public.user_roles(user_id,org_id,role)
select p.id,p.org_id,v.role from (values(1,'teacher'),(2,'teacher'),(3,'admin'),(4,'admin'),(5,'parent'),(6,'student'),(7,'admin'),(8,'teacher')) v(n,role)
join public.profiles p on p.id=('83010000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid;
insert into public.student_profiles(user_id,org_id,username)
values('83010000-0000-4000-8000-000000000006','83000000-0000-4000-8000-000000000001','synthetic.decline.ops');

-- 1 mixed history; 2 atomic locked-period refusal; 3 zero-meeting paused;
-- 4 already confirmed; 5 late helper validation refusal; 6 max-length reason;
-- 7 another school; 8 minimum-length reason.
insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review)
select ('ca830000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 ('83000000-0000-4000-8000-'||case when n=7 then '000000000002' else '000000000001' end)::uuid,
 'Synthetic decline class '||n,
 ('83010000-0000-4000-8000-'||case when n=7 then '000000000008' else '000000000001' end)::uuid,
 case when n=3 then 'paused' else 'active' end,n<>4 from generate_series(1,8) n;
insert into public.class_members(org_id,class_id,student_id) values
 ('83000000-0000-4000-8000-000000000001','ca830000-0000-4000-8000-000000000001','83010000-0000-4000-8000-000000000006');

create temp table decline_session_fixture(n integer primary key,class_n integer,day date,status text,unscheduled boolean) on commit drop;
insert into decline_session_fixture values
 (1,1,'1994-01-02','scheduled',true),   -- no log
 (2,1,'1994-01-03','scheduled',true),   -- draft is kept
 (3,1,'1994-01-04','scheduled',true),   -- rejected is kept
 (4,1,'1994-01-05','scheduled',true),   -- teacher + TA submitted: both rejected
 (5,1,'1994-02-06','scheduled',true),   -- approved teacher protects submitted TA
 (6,1,'1994-02-07','scheduled',true),   -- imported TA protects submitted teacher
 (7,1,'1994-03-08','cancelled',true),   -- previously cancelled: even submitted log stays
 (8,1,'2099-01-02','scheduled',true),   -- future meeting also cancelled
 (9,1,'1994-01-09','scheduled',false),  -- regular meeting of the declined class
 (10,2,'1994-04-02','scheduled',true),  -- open period before a locked one
 (11,2,'1994-05-02','scheduled',true),
 (12,5,'1994-06-02','scheduled',true),  -- helper refusal must roll all writes back
 (13,4,'1994-07-02','scheduled',false); -- confirmed class must not be altered
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason,unscheduled,created_by)
select ('5e830000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'83000000-0000-4000-8000-000000000001',
 ('ca830000-0000-4000-8000-'||lpad(class_n::text,12,'0'))::uuid,'83010000-0000-4000-8000-000000000001',
 (day::text||' 03:00Z')::timestamptz,(day::text||' 04:00Z')::timestamptz,status,
 case when status='cancelled' then 'Earlier independent cancellation' end,unscheduled,
 case when unscheduled then '83010000-0000-4000-8000-000000000001'::uuid end from decline_session_fixture;

create temp table decline_log_fixture(n integer primary key,session_n integer,author_n integer,status text,is_ta boolean) on commit drop;
insert into decline_log_fixture values
 (1,2,1,'draft',false),(2,3,1,'rejected',false),
 (3,4,1,'submitted',false),(4,4,2,'submitted',true),
 (5,5,1,'approved',false),(6,5,2,'submitted',true),
 (7,6,1,'submitted',false),(8,6,2,'imported',true),
 (9,7,1,'submitted',false),
 (10,10,1,'submitted',false),(11,11,1,'submitted',false),(12,12,1,'submitted',false);
-- Legacy imported rows are made as if they existed before 20261005174500 (H0 decision 13): the guard is off for this
-- one insert only (Relief, 5 Oct). A no-op where the guard does not exist yet; the test's rollback undoes it.
do $guard$ begin if exists(select 1 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log') then
 alter table public.teaching_logs disable trigger guard_retired_imported_log; end if; end $guard$;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,is_ta,note,review_reason,submitted_at,
 reviewed_by,reviewed_at,present,total,payable,pay_amount,pay_detail)
select ('7e830000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'83000000-0000-4000-8000-000000000001',
 ('5e830000-0000-4000-8000-'||lpad(session_n::text,12,'0'))::uuid,
 ('83010000-0000-4000-8000-'||lpad(author_n::text,12,'0'))::uuid,status,is_ta,'Synthetic preserved report '||n,
 case when status='rejected' then 'Earlier rejection reason' end,
 case when status in ('submitted','approved') then '1994-01-10T04:00Z'::timestamptz end,
 case when status in ('approved','rejected') then '83010000-0000-4000-8000-000000000003'::uuid end,
 case when status in ('approved','rejected') then '1994-01-11T04:00Z'::timestamptz end,
 1,1,status='approved',case when status='approved' or n=3 then 600 else null end,
 case when status='approved' then '{"fixture":"existing approved pay snapshot"}'::jsonb
  when n=3 then '{"fixture":"unapproved cached estimate"}'::jsonb end from decline_log_fixture;
do $guard$ begin if exists(select 1 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log') then
 alter table public.teaching_logs enable always trigger guard_retired_imported_log; end if; end $guard$;
insert into public.attendance(org_id,log_id,student_id,present,comment)
values('83000000-0000-4000-8000-000000000001','7e830000-0000-4000-8000-000000000003',
 '83010000-0000-4000-8000-000000000006',true,'Synthetic evidence remains unchanged');
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values
 ('83000000-0000-4000-8000-000000000001','1994-02-01','1994-02-15','1994-02-16','83010000-0000-4000-8000-000000000003',now()),
 ('83000000-0000-4000-8000-000000000001','1994-03-01','1994-03-15','1994-03-16','83010000-0000-4000-8000-000000000003',now()),
 ('83000000-0000-4000-8000-000000000001','1994-05-01','1994-05-15','1994-05-16','83010000-0000-4000-8000-000000000003',now());
insert into public.payouts(id,org_id,period_start,teacher_id,amount,log_count)
values('fa830000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000001','1994-02-01',
 '83010000-0000-4000-8000-000000000001',600,1);

-- Snapshots include audit and financial rows, not merely the final status flag.
create function pg_temp.decline_snapshot() returns jsonb language sql as $$
 select jsonb_build_object(
  'classes',(select jsonb_agg(to_jsonb(x) order by x.id) from public.classes x where x.org_id in ('83000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000002')),
  'sessions',(select jsonb_agg(to_jsonb(x) order by x.id) from public.sessions x where x.org_id='83000000-0000-4000-8000-000000000001'),
  'logs',(select jsonb_agg(to_jsonb(x) order by x.id) from public.teaching_logs x where x.org_id='83000000-0000-4000-8000-000000000001'),
  'members',(select jsonb_agg(to_jsonb(x) order by x.class_id,x.student_id) from public.class_members x where x.org_id='83000000-0000-4000-8000-000000000001'),
  'attendance',(select jsonb_agg(to_jsonb(x) order by x.log_id,x.student_id) from public.attendance x where x.org_id='83000000-0000-4000-8000-000000000001'),
  'periods',(select jsonb_agg(to_jsonb(x) order by x.start_date) from public.pay_periods x where x.org_id='83000000-0000-4000-8000-000000000001'),
  'payouts',(select jsonb_agg(to_jsonb(x) order by x.id) from public.payouts x where x.org_id='83000000-0000-4000-8000-000000000001'),
  'audit',(select jsonb_agg(to_jsonb(x) order by x.id) from public.audit_log x where x.org_id in ('83000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000002')))
$$;
create temp table decline_before(label text primary key,value jsonb) on commit drop;
insert into decline_before values('initial',pg_temp.decline_snapshot());
create temp table decline_result(label text primary key,value jsonb) on commit drop;
grant select,insert on decline_result to authenticated;

select ok(has_function_privilege('authenticated','public.decline_urgent_class(uuid,text)','EXECUTE'),'authenticated callers can reach the role-checked wrapper');
select ok(not has_function_privilege('anon','public.decline_urgent_class(uuid,text)','EXECUTE'),'anonymous callers have no execute grant');
select ok(not has_function_privilege('service_role','public.decline_urgent_class(uuid,text)','EXECUTE'),'service role cannot bypass the signed-in admin entry point');
select is((select prorettype from pg_proc where oid='public.decline_urgent_class(uuid,text)'::regprocedure),'jsonb'::regtype::oid,'decline returns a JSON count summary');
select ok((select prosecdef from pg_proc where oid='public.decline_urgent_class(uuid,text)'::regprocedure),'wrapper is security definer');
select ok((select proconfig @> array['search_path=pg_catalog'] from pg_proc where oid='public.decline_urgent_class(uuid,text)'::regprocedure),'wrapper has a fixed safe search path');
select ok(not has_function_privilege('authenticated','public.decline_urgent_class_for_current_admin(uuid,text)','EXECUTE')
 and not has_function_privilege('anon','public.decline_urgent_class_for_current_admin(uuid,text)','EXECUTE')
 and not has_function_privilege('service_role','public.decline_urgent_class_for_current_admin(uuid,text)','EXECUTE'),'private helper cannot bypass operations guards');

select set_config('request.jwt.claim.sub','83010000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Teacher attempt')$$,'42501','Admin required','owning teacher cannot decline');
reset role;
select set_config('request.jwt.claim.sub','83010000-0000-4000-8000-000000000005',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Parent attempt')$$,'42501','Admin required','parent cannot decline');
reset role;
select set_config('request.jwt.claim.sub','83010000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Student attempt')$$,'42501','Admin required','student cannot decline');
reset role;
select set_config('request.jwt.claim.sub','83010000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Frozen attempt')$$,'42501','Admin required','frozen admin cannot decline');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Missing actor')$$,'42501','Admin required','authenticated role without an actor cannot decline');
reset role;
select set_config('request.jwt.claim.sub','83010000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Foreign admin attempt')$$,'42501','Class access denied','another school admin cannot decline a local class');
reset role;
select set_config('request.jwt.claim.sub','83010000-0000-4000-8000-000000000003',true);
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000007','Other school')$$,'42501','Class access denied','local admin cannot decline a foreign class');
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000099','Missing class')$$,'42501','Class access denied','missing class is refused');
select throws_ok($$select public.decline_urgent_class(null,'Missing class')$$,'42501','Class access denied','null class is refused');
select throws_ok($$select public.decline_urgent_class_for_current_admin('ca830000-0000-4000-8000-000000000001','Bypass')$$,'42501',null,'even an admin cannot execute the private helper directly');
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000004','Already confirmed')$$,'55000','Class is not waiting for review','confirmed class cannot be declined');
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001',null)$$,'22023',null,'null reason refused');
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','')$$,'22023',null,'empty reason refused');
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001',E' \t\r\n ')$$,'22023',null,'space tab and newline-only reason refused');
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001',repeat('x',501))$$,'22023',null,'501-character reason refused');
reset role;
select is(pg_temp.decline_snapshot(),(select value from decline_before where label='initial'),'all denied calls leave complete class/session/log/pay/audit snapshots unchanged');

-- A later closed period must roll back earlier open-period work too.
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000002','Atomic period refusal')$$,'42501','Pay period is locked','one affected locked period rejects the whole decline');
reset role;
select is(pg_temp.decline_snapshot(),(select value from decline_before where label='initial'),'locked-period refusal leaves both meetings, both submitted reports, class and audit unchanged');

-- Unsupported control characters are rejected by the private helper invoked
-- last. Any preceding session cancellation/log rejection must roll back.
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000005','Bad'||chr(1)||'reason')$$,'22023','Invalid decline reason','helper refuses a control character');
reset role;
select is(pg_temp.decline_snapshot(),(select value from decline_before where label='initial'),'helper refusal rolls back session/report writes and their audit rows');

set local role authenticated;
select lives_ok($$insert into decline_result values('mixed',public.decline_urgent_class('ca830000-0000-4000-8000-000000000001',E' \t Synthetic consolidation reason \r\n '))$$,'admin declines mixed history despite locked periods belonging only to preserved meetings');
reset role;
select is((select value from decline_result where label='mixed'),jsonb_build_object('class_id','ca830000-0000-4000-8000-000000000001','cancelled_count',6,'rejected_count',2,'preserved_count',2),'summary counts meetings once, rejects both submitted authors, and excludes already-cancelled history');
select ok((select status='archived' and needs_admin_review and declined_at is not null and declined_by='83010000-0000-4000-8000-000000000003' and decline_reason='Synthetic consolidation reason' from public.classes where id='ca830000-0000-4000-8000-000000000001'),'decline records trimmed reason and admin while retaining the pending flag without confirmation');
select is((select count(*)::integer from public.sessions where class_id='ca830000-0000-4000-8000-000000000001'),9,'decline does not delete meetings');
select is((select count(*)::integer from public.teaching_logs where id::text like '7e830000-%'),12,'decline does not delete any report');
select is((select count(*)::integer from public.sessions where id in ('5e830000-0000-4000-8000-000000000001','5e830000-0000-4000-8000-000000000002','5e830000-0000-4000-8000-000000000003','5e830000-0000-4000-8000-000000000004','5e830000-0000-4000-8000-000000000008','5e830000-0000-4000-8000-000000000009') and status='cancelled' and cancel_reason='Synthetic consolidation reason'),6,'all eligible past future and regular meetings are cancelled with the trimmed reason');
select is((select count(*)::integer from public.teaching_logs where id in ('7e830000-0000-4000-8000-000000000003','7e830000-0000-4000-8000-000000000004') and status='rejected' and review_reason='Synthetic consolidation reason' and reviewed_by='83010000-0000-4000-8000-000000000003' and reviewed_at is not null and not payable and pay_amount is null and pay_detail is null),2,'submitted teacher and TA reports are rejected with reason and reviewer and lose stale unapproved pay estimates');
select is((select jsonb_agg(to_jsonb(l) order by l.id) from public.teaching_logs l where l.id in ('7e830000-0000-4000-8000-000000000001','7e830000-0000-4000-8000-000000000002')),
 (select jsonb_agg(x order by x->>'id') from decline_before b,jsonb_array_elements(b.value->'logs') x where b.label='initial' and x->>'id' in ('7e830000-0000-4000-8000-000000000001','7e830000-0000-4000-8000-000000000002')),'draft and previously rejected reports stay byte-for-byte unchanged');
select is((select jsonb_agg(to_jsonb(s) order by s.id) from public.sessions s where s.id in ('5e830000-0000-4000-8000-000000000005','5e830000-0000-4000-8000-000000000006','5e830000-0000-4000-8000-000000000007')),
 (select jsonb_agg(x order by x->>'id') from decline_before b,jsonb_array_elements(b.value->'sessions') x where b.label='initial' and x->>'id' in ('5e830000-0000-4000-8000-000000000005','5e830000-0000-4000-8000-000000000006','5e830000-0000-4000-8000-000000000007')),'approved/imported protection and previous cancellation preserve entire meeting rows');
select is((select jsonb_agg(to_jsonb(l) order by l.id) from public.teaching_logs l where l.session_id in ('5e830000-0000-4000-8000-000000000005','5e830000-0000-4000-8000-000000000006','5e830000-0000-4000-8000-000000000007')),
 (select jsonb_agg(x order by x->>'id') from decline_before b,jsonb_array_elements(b.value->'logs') x where b.label='initial' and x->>'session_id' in ('5e830000-0000-4000-8000-000000000005','5e830000-0000-4000-8000-000000000006','5e830000-0000-4000-8000-000000000007')),'all co-author logs on protected or already-cancelled meetings stay unchanged, including submitted reports and approved pay');
select is(pg_temp.decline_snapshot()->'periods',(select value->'periods' from decline_before where label='initial'),'decline does not rewrite any pay period');
select is(pg_temp.decline_snapshot()->'payouts',(select value->'payouts' from decline_before where label='initial'),'existing payout amount and log count remain unchanged');
select is(pg_temp.decline_snapshot()->'members',(select value->'members' from decline_before where label='initial'),'class roster rows remain intact');
select is(pg_temp.decline_snapshot()->'attendance',(select value->'attendance' from decline_before where label='initial'),'attendance evidence remains intact');
select is((select count(*)::integer from public.audit_log where org_id='83000000-0000-4000-8000-000000000001' and entity='classes' and entity_id='ca830000-0000-4000-8000-000000000001' and action='class.urgent_declined'),1,'private helper creates exactly one class decline audit');
select ok(exists(select 1 from public.audit_log where entity_id='ca830000-0000-4000-8000-000000000001' and action='class.urgent_declined' and actor_id='83010000-0000-4000-8000-000000000003' and detail->>'reason'='Synthetic consolidation reason'),'class audit identifies the admin and normalized reason');
select is((select count(*)::integer from public.audit_log where org_id='83000000-0000-4000-8000-000000000001' and entity='classes' and action='class.urgent_confirmed'),0,'decline never writes a false class confirmation audit');
select is((select count(*)::integer from public.audit_log where org_id='83000000-0000-4000-8000-000000000001' and entity='sessions' and action='update' and detail->'after'->>'status'='cancelled'),6,'each newly cancelled meeting keeps the existing session audit');
select is((select count(*)::integer from public.audit_log where org_id='83000000-0000-4000-8000-000000000001' and entity='teaching_logs' and detail->>'before'='submitted' and detail->>'after'='rejected'),2,'each rejected report keeps the existing report audit');

insert into decline_before values('after-mixed',pg_temp.decline_snapshot());
set local role authenticated;
select throws_ok($$select public.decline_urgent_class('ca830000-0000-4000-8000-000000000001','Second decline')$$,'55000','Class already declined','a repeated decline is refused');
select throws_ok($$update public.classes set needs_admin_review=false where id='ca830000-0000-4000-8000-000000000001'$$,'55000','Declined class is closed','ordinary Confirm cannot reopen a declined class');
select throws_ok($$select public.schedule_sessions('ca830000-0000-4000-8000-000000000001',null,null,'2099-02-02T03:00Z',60,1)$$,'42501','Class access denied','scheduling cannot add a new meeting after class decline');
reset role;
select is(pg_temp.decline_snapshot(),(select value from decline_before where label='after-mixed'),'repeat decline, ordinary Confirm and later scheduling create no duplicate audit or other mutations');

set local role authenticated;
select lives_ok($$insert into decline_result values('empty',public.decline_urgent_class('ca830000-0000-4000-8000-000000000003','No meetings planned'))$$,'a pending paused class with zero meetings can be declined');
select lives_ok($$insert into decline_result values('max',public.decline_urgent_class('ca830000-0000-4000-8000-000000000006',repeat('x',500)))$$,'500-character reason is accepted');
select lives_ok($$insert into decline_result values('min',public.decline_urgent_class('ca830000-0000-4000-8000-000000000008','x'))$$,'one-character reason is accepted');
reset role;
select is((select value from decline_result where label='empty'),jsonb_build_object('class_id','ca830000-0000-4000-8000-000000000003','cancelled_count',0,'rejected_count',0,'preserved_count',0),'zero-meeting decline returns explicit zero counts');
select ok((select status='archived' and declined_at is not null from public.classes where id='ca830000-0000-4000-8000-000000000003'),'zero-meeting class still gets the explicit declined state');
select is((select length(decline_reason) from public.classes where id='ca830000-0000-4000-8000-000000000006'),500,'accepted boundary reason is not truncated');
select is((select count(*)::integer from public.audit_log where org_id='83000000-0000-4000-8000-000000000001' and entity='classes' and action='class.urgent_declined'),4,'each successful decline creates exactly one class audit');
select is((select count(*)::integer from public.audit_log where org_id='83000000-0000-4000-8000-000000000001' and entity='classes' and action='class.urgent_confirmed'),0,'all successful declines remain distinct from confirmation');
select is((select jsonb_agg(to_jsonb(c) order by c.id) from public.classes c where c.id in ('ca830000-0000-4000-8000-000000000002','ca830000-0000-4000-8000-000000000004','ca830000-0000-4000-8000-000000000005','ca830000-0000-4000-8000-000000000007')),
 (select jsonb_agg(x order by x->>'id') from decline_before b,jsonb_array_elements(b.value->'classes') x where b.label='initial' and x->>'id' in ('ca830000-0000-4000-8000-000000000002','ca830000-0000-4000-8000-000000000004','ca830000-0000-4000-8000-000000000005','ca830000-0000-4000-8000-000000000007')),'failed, confirmed and foreign classes remain unchanged after other classes succeed');

select * from finish();
rollback;
