begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(56);

-- Relief R1 on GPT 8d112e6, migration 20261002153000_pay_course_recovery (Owner rule, TEAM_CHAT 2 Oct 15:11): an admin
-- sets the course for pay on a meeting with no pay template (pay kind regular, no course level) while its half-month
-- is open and unpaid, before or after approval, audited; the separate Recalculate then prices the report from a
-- confirmed rate. lock_pay_period refuses a period that still holds an approved report whose reasons are exactly
-- ['no-rate'], and still locks when the only unpaid reason is another one.
-- Relief R2 on GPT dbab398, migration 20261002170000_pay_recovery_scope_and_extra_moves (Relief 16:43 item 1): after
-- approval the course for pay changes only while the report's reasons are exactly ['no-rate']. A priced report
-- (reasons empty, payable) or one unpaid for another reason is refused with 55000 'Only unpriced approved reports can
-- change pay courses', and the refusal writes no audit row and changes no course levels. Before approval (no report,
-- a draft, a submitted or a returned report) the change is still allowed in an open, unpaid period. Section 11: an
-- exact no-rate report blocks its period's lock, so it must stay repairable when another approved report on the same
-- meeting is unpaid for no attendance as well.
-- Seed people: 1 admin A (+teacher), 2 teacher A, 3 other teacher A, 4 pupil A, 7 frozen admin A (+teacher), 8 admin B
-- (+teacher). Synthetic fixtures use ...7c ids and 'Test ...' names, all in 2024 half-months on weekdays, with their
-- own confirmed rates from 1 June 2024 (Python Start 650/90, Coding Knight 540/90), so the expected amounts do not
-- depend on the seed's rates. Everything rolls back.

-- State independence (a retained demo DB): inside this transaction school A has no cutover and pay locks on.
update public.ops_settings set cutover_at=null,pay_locks_enabled=true where org_id='11111111-1111-4111-8111-111111111111';
insert into public.pay_rates(id,org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 ('ae7c0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','regular','python-start',650,90,'2024-06-01','00000000-0000-4000-8000-000000000001',now()),
 ('ae7c0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','regular','coding-knight',540,90,'2024-06-01','00000000-0000-4000-8000-000000000001',now());
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca7c0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Test Class R1 pay course','00000000-0000-4000-8000-000000000002','active'),
 ('ca7c0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Test Class R1 assistant','00000000-0000-4000-8000-000000000003','active');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','2024-01-01 00:00+07');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,status,cancel_reason,unscheduled,created_by) values
 -- 1-15 Aug: the meeting with no pay template (S1).
 ('5e7c0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-05 10:00+07','2024-08-05 11:30+07','regular','{}','scheduled',null,false,null),
 -- 16-31 Aug (never locked here): an extra meeting the teacher recorded, its report still awaiting approval (S2), an IL
 -- meeting (S7), a cancelled meeting (S8), a meeting with imported history (S9) and admin A's own meeting (S10).
 ('5e7c0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-19 10:00+07','2024-08-19 11:30+07','regular','{}','scheduled',null,true,'00000000-0000-4000-8000-000000000002'),
 ('5e7c0000-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-20 10:00+07','2024-08-20 11:00+07','IL','{}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-000000000008','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-21 10:00+07','2024-08-21 11:30+07','regular','{}','cancelled','Test reason',false,null),
 ('5e7c0000-0000-4000-8000-000000000009','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-22 10:00+07','2024-08-22 11:30+07','regular','{}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-00000000000a','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','2024-08-23 10:00+07','2024-08-23 11:30+07','regular','{}','scheduled',null,false,null),
 -- 16-31 Jul: priced, but nobody present (S3). 1-15 Jul: no course level and nobody present (S4).
 ('5e7c0000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-07-22 10:00+07','2024-07-22 11:30+07','regular','{python-start}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-07-08 10:00+07','2024-07-08 11:30+07','regular','{}','scheduled',null,false,null),
 -- 16-30 Jun: paid to its teacher (S5). 1-15 Jun: paid to its assistant only (S6). Both periods were left unlocked.
 ('5e7c0000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-06-24 10:00+07','2024-06-24 11:30+07','regular','{}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','2024-06-10 10:00+07','2024-06-10 11:30+07','regular','{}','scheduled',null,false,null),
 -- R2. 16-31 Aug: a meeting with no report (S11), one with a draft report (S12) and one whose report is returned (S14).
 -- 1-15 Sep: a meeting other teacher A leads in teacher A's class (S13), with teacher A reporting as its assistant.
 ('5e7c0000-0000-4000-8000-00000000000b','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-26 10:00+07','2024-08-26 11:30+07','regular','{}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-00000000000c','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-27 10:00+07','2024-08-27 11:30+07','regular','{}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-00000000000e','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2024-08-28 10:00+07','2024-08-28 11:30+07','regular','{}','scheduled',null,false,null),
 ('5e7c0000-0000-4000-8000-00000000000d','11111111-1111-4111-8111-111111111111','ca7c0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','2024-09-02 10:00+07','2024-09-02 11:30+07','regular','{}','scheduled',null,false,null);
-- School B: an approved unpriced report in the dates of school A's 16-31 Jul period.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('5e7c0000-0000-4000-8000-0000000000b1','22222222-2222-4222-8222-222222222222','c2000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000008','2024-07-23 10:00+07','2024-07-23 11:30+07');
-- Legacy imported rows are made as if they existed before 20261005174500 (H0 decision 13): the guard is off for this
-- one insert only (Relief, 5 Oct). A no-op where the guard does not exist yet; the test's rollback undoes it.
do $guard$ begin if exists(select 1 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log') then
 alter table public.teaching_logs disable trigger guard_retired_imported_log; end if; end $guard$;
insert into public.teaching_logs(org_id,session_id,author_id,present,total,is_ta,status,submitted_at,reviewed_at,payable,pay_amount,pay_detail) values
 ('22222222-2222-4222-8222-222222222222','5e7c0000-0000-4000-8000-0000000000b1','00000000-0000-4000-8000-000000000008',1,1,false,'approved',now(),now(),false,0,
  '{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'),
 ('11111111-1111-4111-8111-111111111111','5e7c0000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002',1,1,false,'approved',now(),now(),false,0,
  '{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'),
 ('11111111-1111-4111-8111-111111111111','5e7c0000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000003',1,1,false,'approved',now(),now(),false,0,
  '{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'),
 ('11111111-1111-4111-8111-111111111111','5e7c0000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000002',1,1,true,'approved',now(),now(),false,0,
  '{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'),
 ('11111111-1111-4111-8111-111111111111','5e7c0000-0000-4000-8000-000000000009','00000000-0000-4000-8000-000000000003',0,0,false,'imported',null,null,false,null,null);
do $guard$ begin if exists(select 1 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log') then
 alter table public.teaching_logs enable always trigger guard_retired_imported_log; end if; end $guard$;
insert into public.pay_periods(org_id,start_date,end_date,payday) values
 ('11111111-1111-4111-8111-111111111111','2024-06-16','2024-06-30','2024-07-01'),
 ('11111111-1111-4111-8111-111111111111','2024-06-01','2024-06-15','2024-06-16');
insert into public.payouts(org_id,period_start,teacher_id,amount,log_count) values
 ('11111111-1111-4111-8111-111111111111','2024-06-16','00000000-0000-4000-8000-000000000002',0,1),
 ('11111111-1111-4111-8111-111111111111','2024-06-01','00000000-0000-4000-8000-000000000002',0,1);

-- 1. Surface.
select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p where p.oid='public.set_session_pay_courses(uuid,text[],text)'::regprocedure)
  and has_function_privilege('authenticated','public.set_session_pay_courses(uuid,text[],text)','execute')
  and not has_function_privilege('anon','public.set_session_pay_courses(uuid,text[],text)','execute')
  and not has_function_privilege('service_role','public.set_session_pay_courses(uuid,text[],text)','execute'),
 'set_session_pay_courses is a fixed-path security definer for signed-in users only');
select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p where p.oid='public.lock_pay_period(date)'::regprocedure)
  and has_function_privilege('authenticated','public.lock_pay_period(date)','execute')
  and not has_function_privilege('anon','public.lock_pay_period(date)','execute'),
 'the replaced lock_pay_period stays a fixed-path security definer for signed-in users, not anonymous callers');

-- 2. Reports through the real functions: teacher A reports S1-S4 (one pupil present at S1 and S2, nobody at S3 and
-- S4) and submits them; admin A approves S1, S3 and S4. S2 stays submitted.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select (public.save_teaching_log(v.id,'{}',jsonb_build_array(jsonb_build_object('student_id','00000000-0000-4000-8000-000000000004','present',v.present)),0,'Synthetic note',false,false)).status
from (values ('5e7c0000-0000-4000-8000-000000000001'::uuid,true),('5e7c0000-0000-4000-8000-000000000002'::uuid,true),
 ('5e7c0000-0000-4000-8000-000000000003'::uuid,false),('5e7c0000-0000-4000-8000-000000000004'::uuid,false)) v(id,present);
select (public.submit_teaching_log(l.id)).status from public.teaching_logs l
where l.session_id in ('5e7c0000-0000-4000-8000-000000000001','5e7c0000-0000-4000-8000-000000000002','5e7c0000-0000-4000-8000-000000000003','5e7c0000-0000-4000-8000-000000000004')
order by l.session_id;
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select (public.review_teaching_log(l.id,true)).status from public.teaching_logs l
where l.session_id in ('5e7c0000-0000-4000-8000-000000000001','5e7c0000-0000-4000-8000-000000000003','5e7c0000-0000-4000-8000-000000000004')
order by l.session_id;
select is((select string_agg(right(session_id::text,1)||':'||status||':'||payable||':'||pay_amount||':'||(pay_detail->'reasons')::text,' | ' order by session_id)
  from public.teaching_logs where session_id in ('5e7c0000-0000-4000-8000-000000000001','5e7c0000-0000-4000-8000-000000000003','5e7c0000-0000-4000-8000-000000000004')),
 '1:approved:false:0.00:["no-rate"] | 3:approved:false:650.00:["no-attendance"] | 4:approved:false:0.00:["no-attendance", "no-rate"]',
 'approval of the meeting with no course level records no pay with reasons exactly [no-rate]; the two reports without attendance carry other reasons');
select throws_ok($$select public.lock_pay_period('2024-08-10')$$,'55000','Resolve unpriced reports before locking pay period',
 'a period holding an approved report priced only as no-rate cannot be locked');
reset role;
create temp table r1_snapshot as
 select id,status,payable,pay_amount,pay_detail from public.teaching_logs where session_id='5e7c0000-0000-4000-8000-000000000001';

-- 3. Who may set the course for pay, and what input is accepted.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}','Synthetic reason')$$,
 '42501','Admin required','a teacher cannot set the course for pay, even on their own meeting');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}','Synthetic reason')$$,
 '42501','Admin required','another teacher of the school cannot set the course for pay');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}','Synthetic reason')$$,
 '42501','Admin required','a frozen admin cannot set the course for pay');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}','Synthetic reason')$$,
 '42501','Session unavailable','another school''s admin cannot set the course for pay');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}',E' \t\r\n ')$$,
 '22023','A reason is required to set pay courses','a blank reason is refused');
select throws_ok(format('select public.set_session_pay_courses(%L,%L::text[],%L)','5e7c0000-0000-4000-8000-000000000001',v.levels,'Synthetic reason'),
 '22023','Invalid pay courses','course levels '||v.label||' are refused')
from (values ('{}','with no course'),('{python-snake}','outside the course catalog'),('{python-start,python-start}','with a repeat'),
 ('{coding-knight,mars-academy,game-design,python-start,front-end}','with more than four courses')) v(levels,label);
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-00000000000a','{python-start}','Synthetic reason')$$,
 '42501','You cannot change your own pay course','an admin cannot set the course for pay on their own meeting');
select throws_ok(format('select public.set_session_pay_courses(%L,%L::text[],%L)',v.id,'{python-start}','Synthetic reason'),
 '55000','Only regular nonhistorical meetings can change pay courses','the course for pay of '||v.label||' cannot be set')
from (values ('5e7c0000-0000-4000-8000-000000000007','an IL meeting'),('5e7c0000-0000-4000-8000-000000000008','a cancelled meeting'),
 ('5e7c0000-0000-4000-8000-000000000009','a meeting with imported history')) v(id,label);

-- 4. After approval, in an open and unpaid period: set the course, audited; the snapshot waits for Recalculate.
select is(public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}',E'  Course was missing on the calendar \n'),
 '{"session_id":"5e7c0000-0000-4000-8000-000000000001","course_levels":["python-start"]}'::jsonb,
 'an admin sets the course for pay on the approved, unpaid meeting of an open period');
select is((select course_levels from public.sessions where id='5e7c0000-0000-4000-8000-000000000001'),array['python-start'],
 'the meeting now carries the course for pay');
reset role;
select is((select jsonb_build_object('status',l.status,'payable',l.payable,'amount',l.pay_amount,'detail',l.pay_detail) from public.teaching_logs l
  where l.session_id='5e7c0000-0000-4000-8000-000000000001'),
 (select jsonb_build_object('status',b.status,'payable',b.payable,'amount',b.pay_amount,'detail',b.pay_detail) from r1_snapshot b),
 'setting the course does not reprice: the approved snapshot (unpriced, no-rate) is unchanged until Recalculate');
select is((select jsonb_agg(jsonb_build_object('actor',actor_id,'org',org_id,'entity',entity,'detail',detail)) from public.audit_log
  where action='session.pay_courses_changed' and entity_id='5e7c0000-0000-4000-8000-000000000001'),
 jsonb_build_array(jsonb_build_object('actor','00000000-0000-4000-8000-000000000001','org','11111111-1111-4111-8111-111111111111','entity','sessions',
  'detail',jsonb_build_object('reason','Course was missing on the calendar','before',jsonb_build_object('course_levels','[]'::jsonb),
   'after',jsonb_build_object('course_levels',jsonb_build_array('python-start')),
   'context',jsonb_build_object('class_id','ca7c0000-0000-4000-8000-000000000001','teacher_id','00000000-0000-4000-8000-000000000002',
    'starts_at','2024-08-05 10:00+07'::timestamptz,'ends_at','2024-08-05 11:30+07'::timestamptz,'period_start','2024-08-01'::date,'period_end','2024-08-15'::date)))),
 'the change is audited once by the admin, with the trimmed reason, the course levels before and after, and the meeting and period');
set local role authenticated;
select is(public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{python-start}','Retry after a lost response'),
 '{"session_id":"5e7c0000-0000-4000-8000-000000000001","course_levels":["python-start"]}'::jsonb,
 'retrying the same selection returns the stored course levels');
select is((select count(*)::integer from public.audit_log where action='session.pay_courses_changed' and entity_id='5e7c0000-0000-4000-8000-000000000001'),1,
 'the retry adds no second audit row');
select throws_ok($$select public.lock_pay_period('2024-08-10')$$,'55000','Resolve unpriced reports before locking pay period',
 'until Recalculate prices the report, the period still cannot be locked');

-- 5. Recalculate prices the report from the confirmed rate; the period then locks and pays it.
select is((select jsonb_build_object('changed',p->'changed','payable',p#>'{after,payable}','amount',p#>'{after,amount}','reasons',p#>'{after,detail,reasons}','rate_id',p#>'{after,detail,rate_id}')
  from (select public.preview_teaching_pay(l.id) p from public.teaching_logs l where l.session_id='5e7c0000-0000-4000-8000-000000000001') x),
 '{"changed":true,"payable":true,"amount":650,"reasons":[],"rate_id":"ae7c0000-0000-4000-8000-000000000001"}'::jsonb,
 'the recalculation preview now prices the report from the confirmed Python Start rate');
select lives_ok($$select public.recalculate_teaching_pay(l.id,'Price the report after setting its course',public.preview_teaching_pay(l.id))
  from public.teaching_logs l where l.session_id='5e7c0000-0000-4000-8000-000000000001'$$,
 'Recalculate accepts the confirmed preview');
select is((select array[status,payable::text,pay_amount::text,(pay_detail->'reasons')::text,pay_detail->>'rate_id'] from public.teaching_logs
  where session_id='5e7c0000-0000-4000-8000-000000000001'),
 array['approved','true','650.00','[]','ae7c0000-0000-4000-8000-000000000001'],
 'the report stays approved and is now payable: 650.00 THB from the confirmed rate');
-- R2: once priced, the course for pay stays as it is, although the period is still open and unpaid.
reset role;
select set_config('relief.audit_mark',(select count(*) from public.audit_log)::text,true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{coding-knight}','Synthetic reason')$$,
 '55000','Only unpriced approved reports can change pay courses',
 'once Recalculate has priced the approved report (reasons empty, payable), its course for pay can no longer change');
reset role;
select is((select jsonb_build_object('audit_rows_added',count(*)-current_setting('relief.audit_mark')::bigint,
   'course_levels',(select to_jsonb(course_levels) from public.sessions where id='5e7c0000-0000-4000-8000-000000000001')) from public.audit_log),
 '{"audit_rows_added":0,"course_levels":["python-start"]}'::jsonb,
 'that refusal writes no audit row and keeps the course for pay');
set local role authenticated;
select lives_ok($$select public.lock_pay_period('2024-08-10')$$,'once the report is priced, the period locks');
select is((select string_agg(teacher_id||':'||amount||':'||log_count,',') from public.payouts
  where org_id='11111111-1111-4111-8111-111111111111' and period_start='2024-08-01'),
 '00000000-0000-4000-8000-000000000002:650.00:1','the lock pays the recalculated amount');

-- 6. Locked or paid periods refuse a change.
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000001','{coding-knight}','Synthetic reason')$$,
 '55000','Pay period is locked','the course for pay cannot change in a locked period');
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000005','{python-start}','Synthetic reason')$$,
 '55000','Report has already been paid','a meeting whose teacher was paid for the period cannot change, even if the period was left unlocked');
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000006','{python-start}','Synthetic reason')$$,
 '55000','Report has already been paid','a meeting whose assistant was paid for the period cannot change');

-- 7. Before approval: two courses set (in any order) on the extra meeting's submitted report are stored sorted, and
-- approval prices the report at the higher confirmed rate.
select is(public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000002','{python-start,coding-knight}','Course was missing before approval'),
 '{"session_id":"5e7c0000-0000-4000-8000-000000000002","course_levels":["coding-knight","python-start"]}'::jsonb,
 'an admin sets two courses for pay while the report still awaits approval; they are stored in canonical order');
select (public.review_teaching_log(l.id,true)).status from public.teaching_logs l where l.session_id='5e7c0000-0000-4000-8000-000000000002';
select is((select array[status,payable::text,pay_amount::text,(pay_detail->'reasons')::text,pay_detail->>'rate_id'] from public.teaching_logs
  where session_id='5e7c0000-0000-4000-8000-000000000002'),
 array['approved','true','650.00','[]','ae7c0000-0000-4000-8000-000000000001'],
 'approval then prices the report from the higher confirmed rate (Python Start 650, not Coding Knight 540)');
-- R2: a report priced at approval (reasons empty, payable) keeps its courses for pay in its open, unpaid period.
reset role;
select set_config('relief.audit_mark',(select count(*) from public.audit_log)::text,true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000002','{coding-knight}','Synthetic reason')$$,
 '55000','Only unpriced approved reports can change pay courses',
 'after approval, a priced report (reasons empty, payable) refuses another course for pay in its open, unpaid period');
reset role;
select is((select jsonb_build_object('audit_rows_added',count(*)-current_setting('relief.audit_mark')::bigint,
   'course_levels',(select to_jsonb(course_levels) from public.sessions where id='5e7c0000-0000-4000-8000-000000000002')) from public.audit_log),
 '{"audit_rows_added":0,"course_levels":["coding-knight","python-start"]}'::jsonb,
 'that refusal writes no audit row and keeps both courses for pay');
set local role authenticated;

-- 7b. R2: after approval, a report unpaid for another reason keeps its course for pay. 16-31 Jul (S3) and 1-15 Jul
-- (S4) are still open and unpaid here; section 8 locks them.
reset role;
select set_config('relief.audit_mark',(select count(*) from public.audit_log)::text,true);
set local role authenticated;
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000003','{coding-knight}','Synthetic reason')$$,
 '55000','Only unpriced approved reports can change pay courses',
 'after approval, a report unpaid for another reason (reasons [no-attendance]) refuses another course for pay');
select throws_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-000000000004','{python-start}','Synthetic reason')$$,
 '55000','Only unpriced approved reports can change pay courses',
 'after approval, a report whose reasons are [no-attendance, no-rate], not exactly [no-rate], refuses a course for pay');
reset role;
select is((select jsonb_build_object('audit_rows_added',count(*)-current_setting('relief.audit_mark')::bigint,
   'course_levels',(select jsonb_object_agg(right(s.id::text,1),s.course_levels) from public.sessions s
    where s.id in ('5e7c0000-0000-4000-8000-000000000003','5e7c0000-0000-4000-8000-000000000004'))) from public.audit_log),
 '{"audit_rows_added":0,"course_levels":{"3":["python-start"],"4":[]}}'::jsonb,
 'those refusals write no audit row and change no course levels');
set local role authenticated;

-- 8. Another unpaid reason does not block the lock (the CSV rule: only exactly ['no-rate'] is unpriced).
select lives_ok($$select public.lock_pay_period('2024-07-20')$$,
 'a period whose only unpaid report has no attendance still locks (another school''s unpriced report does not count)');
select is((select (select (locked_at is not null)::text from public.pay_periods where org_id='11111111-1111-4111-8111-111111111111' and start_date='2024-07-16')
  ||'/'||(select count(*) from public.payouts where org_id='11111111-1111-4111-8111-111111111111' and period_start='2024-07-16')),
 'true/0','that period is locked and its unpaid report earns no payout');
select lives_ok($$select public.lock_pay_period('2024-07-10')$$,'a report with no attendance and no rate does not block the lock either');
select throws_ok($$select public.lock_pay_period(null)$$,'22023','Pay period date is required','a lock without a date is refused');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.lock_pay_period('2024-05-10')$$,'42501','Admin required','a teacher cannot lock a pay period');
reset role;

-- 9. R2: before approval the change is still allowed in the open, unpaid 16-31 Aug period: with no report (S11), a
-- draft (S12) or a report returned to the teacher (S14); section 7 covered a submitted one (S2).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select (public.save_teaching_log(v.id,'{}',jsonb_build_array(jsonb_build_object('student_id','00000000-0000-4000-8000-000000000004','present',true)),0,'Synthetic note',false,false)).status
from (values ('5e7c0000-0000-4000-8000-00000000000c'::uuid),('5e7c0000-0000-4000-8000-00000000000e'::uuid)) v(id);
select (public.submit_teaching_log(l.id)).status from public.teaching_logs l where l.session_id='5e7c0000-0000-4000-8000-00000000000e';
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select (public.review_teaching_log(l.id,false,'Synthetic: please add the lesson')).status from public.teaching_logs l
where l.session_id='5e7c0000-0000-4000-8000-00000000000e';
select is(public.set_session_pay_courses('5e7c0000-0000-4000-8000-00000000000b','{coding-knight}','Course was missing before any report'),
 '{"session_id":"5e7c0000-0000-4000-8000-00000000000b","course_levels":["coding-knight"]}'::jsonb,
 'before any report, an admin sets the course for pay');
select is(public.set_session_pay_courses('5e7c0000-0000-4000-8000-00000000000c','{python-start}','Course was missing on the draft'),
 '{"session_id":"5e7c0000-0000-4000-8000-00000000000c","course_levels":["python-start"]}'::jsonb,
 'while the report is a draft, an admin sets the course for pay');
select is(public.set_session_pay_courses('5e7c0000-0000-4000-8000-00000000000e','{python-start}','Course was missing on the returned report'),
 '{"session_id":"5e7c0000-0000-4000-8000-00000000000e","course_levels":["python-start"]}'::jsonb,
 'while the report is returned to the teacher (rejected), an admin sets the course for pay');
reset role;
select is((select string_agg(right(s.id::text,1)||':'||s.course_levels::text||':'||coalesce((select string_agg(l.status,',') from public.teaching_logs l
   where l.session_id=s.id),'no report'),' | ' order by s.id)
  from public.sessions s where s.id in ('5e7c0000-0000-4000-8000-00000000000b','5e7c0000-0000-4000-8000-00000000000c','5e7c0000-0000-4000-8000-00000000000e')),
 'b:{coding-knight}:no report | c:{python-start}:draft | e:{python-start}:rejected',
 'those meetings now carry their courses for pay, and their reports keep their state');
select is((select jsonb_agg(jsonb_build_object('session',right(a.entity_id,1),'actor',a.actor_id,'reason',a.detail->>'reason',
   'before',a.detail#>'{before,course_levels}','after',a.detail#>'{after,course_levels}','period',a.detail#>>'{context,period_start}') order by a.entity_id)
  from public.audit_log a where a.action='session.pay_courses_changed'
  and a.entity_id in ('5e7c0000-0000-4000-8000-00000000000b','5e7c0000-0000-4000-8000-00000000000c','5e7c0000-0000-4000-8000-00000000000e')),
 '[{"session":"b","actor":"00000000-0000-4000-8000-000000000001","reason":"Course was missing before any report","before":[],"after":["coding-knight"],"period":"2024-08-16"},
   {"session":"c","actor":"00000000-0000-4000-8000-000000000001","reason":"Course was missing on the draft","before":[],"after":["python-start"],"period":"2024-08-16"},
   {"session":"e","actor":"00000000-0000-4000-8000-000000000001","reason":"Course was missing on the returned report","before":[],"after":["python-start"],"period":"2024-08-16"}]'::jsonb,
 'each change before approval is audited once by the admin, with its reason, the course levels before and after, and the period');

-- 10. Across the file only the allowed changes (S1, S2, S11, S12, S14) stored a course for pay, each audited once;
-- no refusal above (sections 3, 5, 6, 7 and 7b) changed a course level or added a pay-course audit row.
select is((select string_agg(right(s.id::text,1)||':'||s.course_levels::text||':'||(select count(*) from public.audit_log a
   where a.action='session.pay_courses_changed' and a.entity_id=s.id::text),' | ' order by s.id)
  from public.sessions s where s.org_id='11111111-1111-4111-8111-111111111111' and s.id::text like '5e7c0000-0000-4000-8000-00000000000_'),
 '1:{python-start}:1 | 2:{coding-knight,python-start}:1 | 3:{python-start}:0 | 4:{}:0 | 5:{}:0 | 6:{}:0 | 7:{}:0 | 8:{}:0 | 9:{}:0 | a:{}:0 | b:{coding-knight}:1 | c:{python-start}:1 | d:{}:0 | e:{python-start}:1',
 'only the allowed changes stored a course for pay, each with one audit row; no refusal changed a course or added a pay-course audit row');

-- 11. R2: two approved reports on one meeting. Other teacher A leads S13 with the pupil present (reasons exactly
-- ['no-rate']); teacher A reports as its assistant with nobody present (['no-attendance','no-rate']). The exact no-rate
-- report blocks the lock of 1-15 Sep, and Recalculate cannot price it while the meeting has no course for pay, so the
-- course change is its only repair (round 1: unpriced approved reports block locking "while still repairable").
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select (public.save_teaching_log('5e7c0000-0000-4000-8000-00000000000d','{}',jsonb_build_array(jsonb_build_object('student_id','00000000-0000-4000-8000-000000000004','present',true)),0,'Synthetic note',false,false)).status;
select (public.submit_teaching_log(l.id)).status from public.teaching_logs l
where l.session_id='5e7c0000-0000-4000-8000-00000000000d' and l.author_id='00000000-0000-4000-8000-000000000003';
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select (public.save_teaching_log('5e7c0000-0000-4000-8000-00000000000d','{}',jsonb_build_array(jsonb_build_object('student_id','00000000-0000-4000-8000-000000000004','present',false)),0,'Synthetic note',false,true)).status;
select (public.submit_teaching_log(l.id)).status from public.teaching_logs l
where l.session_id='5e7c0000-0000-4000-8000-00000000000d' and l.author_id='00000000-0000-4000-8000-000000000002';
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select (public.review_teaching_log(l.id,true)).status from public.teaching_logs l
where l.session_id='5e7c0000-0000-4000-8000-00000000000d' order by l.author_id;
reset role;
select is((select string_agg(right(author_id::text,1)||':'||is_ta||':'||status||':'||payable||':'||(pay_detail->'reasons')::text,' | ' order by author_id)
  from public.teaching_logs where session_id='5e7c0000-0000-4000-8000-00000000000d'),
 '2:true:approved:false:["no-attendance", "no-rate"] | 3:false:approved:false:["no-rate"]',
 'S13 holds two approved reports: the assistant''s unpaid for no attendance and no rate, the lead''s exactly no-rate');
set local role authenticated;
select throws_ok($$select public.lock_pay_period('2024-09-10')$$,'55000','Resolve unpriced reports before locking pay period',
 'the lead''s exact no-rate report blocks the lock of its period');
select is((select p->'changed' from (select public.preview_teaching_pay(l.id) p from public.teaching_logs l
  where l.session_id='5e7c0000-0000-4000-8000-00000000000d' and l.author_id='00000000-0000-4000-8000-000000000003') x),'false'::jsonb,
 'while the meeting has no course for pay, Recalculate cannot price that report (its preview is unchanged)');
select lives_ok($$select public.set_session_pay_courses('5e7c0000-0000-4000-8000-00000000000d','{python-start}','Course was missing on the calendar')$$,
 'the exact no-rate report stays repairable: an admin can set the course for pay although the assistant''s approved report is unpaid for no attendance too');
reset role;

select * from finish();
rollback;
