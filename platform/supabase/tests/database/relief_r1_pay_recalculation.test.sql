begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(40);

-- Relief R1 (GPT batch 8d112e6, migration 20261002120000_teaching_pay_recalculation): an admin previews, then confirms,
-- an explicit and audited pay correction of an approved, unpaid report. Seed people: 1 admin A (+teacher), 2 teacher A,
-- 3 teacher Other A, 7 frozen admin A, 8 admin B. Seed rates from 2020-01-01: python-start 600/90, coding-knight 500/90.
-- Synthetic class, meetings, reports, pay periods, payouts and one unconfirmed rate; everything rolls back.
--   1101 teacher A, 22 Sep: approved while its meeting had no pay course (no-rate, 0); the course is python-start now.
--   1102 teacher A, 11 Aug: in a locked, paid period.   1103 teacher A, 8 Sep: in a payout; its period row is unlocked.
--   1104 the admin's own report.   1105 a submitted report.
--   1106 teacher Other, 24 Sep: recorded not-taught and no-attendance and was unpriced; the legacy inputs now say the
--        meeting was taught with 3 present, and coding-knight is priced.
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000001c01','11111111-1111-4111-8111-111111111111','Test Class R1','00000000-0000-4000-8000-000000000002','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
 ('00000000-0000-4000-8000-000000001501','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001c01','00000000-0000-4000-8000-000000000002','2026-09-22 06:07+07','2026-09-22 07:37+07','{python-start}'),
 ('00000000-0000-4000-8000-000000001502','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001c01','00000000-0000-4000-8000-000000000002','2026-08-11 06:07+07','2026-08-11 07:37+07','{python-start}'),
 ('00000000-0000-4000-8000-000000001503','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001c01','00000000-0000-4000-8000-000000000002','2026-09-08 06:07+07','2026-09-08 07:37+07','{python-start}'),
 ('00000000-0000-4000-8000-000000001504','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001c01','00000000-0000-4000-8000-000000000001','2026-09-22 08:07+07','2026-09-22 09:37+07','{python-start}'),
 ('00000000-0000-4000-8000-000000001505','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001c01','00000000-0000-4000-8000-000000000002','2026-09-23 06:07+07','2026-09-23 07:37+07','{python-start}'),
 ('00000000-0000-4000-8000-000000001506','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001c01','00000000-0000-4000-8000-000000000003','2026-09-24 06:07+07','2026-09-24 07:37+07','{coding-knight}');
insert into public.teaching_logs(id,org_id,session_id,author_id,lessons,guests,present,total,english,is_ta,note,status,submitted_at,
 reviewed_by,reviewed_at,review_reason,payable,pay_amount,pay_detail,created_at,updated_at) values
 ('00000000-0000-4000-8000-000000001101','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001501','00000000-0000-4000-8000-000000000002',
  '{demo-1}',1,2,3,false,false,'Synthetic report R1','approved','2026-09-22 08:00+07',
  '00000000-0000-4000-8000-000000000001','2026-09-23 09:30+07','Synthetic approval note',false,0,
  '{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}','2026-09-22 07:40+07','2026-09-23 09:30+07'),
 ('00000000-0000-4000-8000-000000001102','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001502','00000000-0000-4000-8000-000000000002',
  '{demo-1}',0,2,2,false,false,'Synthetic report R2','approved','2026-08-11 08:00+07',
  '00000000-0000-4000-8000-000000000001','2026-08-12 09:30+07',null,true,600,
  (select jsonb_build_object('amount',600,'eligible',true,'reasons','[]'::jsonb,'rate_id',r.id,'rate',600,'per_minutes',90) from public.pay_rates r
   where r.org_id='11111111-1111-4111-8111-111111111111' and r.pay_kind='regular' and r.course_level='python-start' and r.valid_from='2020-01-01'),
  '2026-08-11 07:40+07','2026-08-12 09:30+07'),
 ('00000000-0000-4000-8000-000000001103','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001503','00000000-0000-4000-8000-000000000002',
  '{demo-1}',0,2,2,false,false,'Synthetic report R3','approved','2026-09-08 08:00+07',
  '00000000-0000-4000-8000-000000000001','2026-09-09 09:30+07',null,true,600,
  (select jsonb_build_object('amount',600,'eligible',true,'reasons','[]'::jsonb,'rate_id',r.id,'rate',600,'per_minutes',90) from public.pay_rates r
   where r.org_id='11111111-1111-4111-8111-111111111111' and r.pay_kind='regular' and r.course_level='python-start' and r.valid_from='2020-01-01'),
  '2026-09-08 07:40+07','2026-09-09 09:30+07'),
 ('00000000-0000-4000-8000-000000001104','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001504','00000000-0000-4000-8000-000000000001',
  '{demo-1}',0,2,2,false,false,'Synthetic report R4','approved','2026-09-22 10:00+07',
  '00000000-0000-4000-8000-000000000007','2026-09-23 10:00+07',null,false,0,
  '{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}','2026-09-22 09:40+07','2026-09-23 10:00+07'),
 ('00000000-0000-4000-8000-000000001105','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001505','00000000-0000-4000-8000-000000000002',
  '{demo-1}',0,2,2,false,false,'Synthetic report R5','submitted','2026-09-23 08:00+07',
  null,null,null,false,null,null,'2026-09-23 07:40+07','2026-09-23 08:00+07'),
 ('00000000-0000-4000-8000-000000001106','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001506','00000000-0000-4000-8000-000000000003',
  '{demo-1}',0,3,3,false,false,'Synthetic legacy report R6','approved','2026-09-24 08:00+07',
  '00000000-0000-4000-8000-000000000001','2026-09-25 09:00+07',null,false,0,
  '{"amount":0,"eligible":false,"reasons":["not-taught","no-attendance","no-rate"],"rate_id":null,"rate":null,"per_minutes":null}','2026-09-24 07:40+07','2026-09-25 09:00+07');
insert into public.attendance(org_id,log_id,student_id,present,comment) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001101','00000000-0000-4000-8000-000000000004',true,'Synthetic attendance note'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000001101','00000000-0000-4000-8000-000000000005',false,'');
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values
 ('11111111-1111-4111-8111-111111111111','2026-08-01','2026-08-15','2026-08-16','00000000-0000-4000-8000-000000000001','2026-08-17 10:00+07'),
 ('11111111-1111-4111-8111-111111111111','2026-09-01','2026-09-15','2026-09-16',null,null);
insert into public.payouts(org_id,period_start,teacher_id,amount,log_count) values
 ('11111111-1111-4111-8111-111111111111','2026-08-01','00000000-0000-4000-8000-000000000002',600,1),
 ('11111111-1111-4111-8111-111111111111','2026-09-01','00000000-0000-4000-8000-000000000002',600,1);
-- A new python-start rate from 16 September, entered service-side and not yet confirmed.
insert into public.pay_rates(id,org_id,pay_kind,course_level,amount,per_minutes,valid_from)
values('00000000-0000-4000-8000-000000001a01','11111111-1111-4111-8111-111111111111','regular','python-start',650,90,'2026-09-16');

select ok((select bool_and(p.prosecdef and p.proconfig=array['search_path=pg_catalog']) from pg_proc p where p.oid in
   ('public.preview_teaching_pay(uuid)'::regprocedure,'public.recalculate_teaching_pay(uuid,text,jsonb)'::regprocedure,'public.teaching_pay_preview_locked(uuid)'::regprocedure))
  and has_function_privilege('authenticated','public.preview_teaching_pay(uuid)','execute')
  and has_function_privilege('authenticated','public.recalculate_teaching_pay(uuid,text,jsonb)','execute')
  and not has_function_privilege('anon','public.preview_teaching_pay(uuid)','execute')
  and not has_function_privilege('anon','public.recalculate_teaching_pay(uuid,text,jsonb)','execute')
  and not has_function_privilege('service_role','public.preview_teaching_pay(uuid)','execute')
  and not has_function_privilege('service_role','public.recalculate_teaching_pay(uuid,text,jsonb)','execute')
  and not has_function_privilege('authenticated','public.teaching_pay_preview_locked(uuid)','execute')
  and not has_function_privilege('anon','public.teaching_pay_preview_locked(uuid)','execute')
  and not has_function_privilege('service_role','public.teaching_pay_preview_locked(uuid)','execute'),
 'preview and confirm are fixed-path security definers for signed-in users only; the shared locking helper is callable by no client role');

-- Who may not correct pay.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001101')$$,'42501','Admin required','a teacher cannot preview a pay correction');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101',null,null)$$,'42501','Admin required',
 'a teacher cannot confirm one (authority is checked before the reason)');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001101')$$,'42501','Admin required','a frozen admin cannot preview a pay correction');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001101')$$,'42501','Log unavailable','an admin of another school cannot preview this school''s report');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101','Cross-school fix',null)$$,'42501','Log unavailable',
 'an admin of another school cannot correct this school''s report');
reset role;

-- Which reports may not be corrected (admin A).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001104')$$,'42501','You cannot recalculate your own log',
 'an admin cannot preview a correction of their own report');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001104','Own fix',null)$$,'42501','You cannot recalculate your own log',
 'an admin cannot correct their own report');
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001102')$$,'55000','Pay period is locked',
 'a report in a locked pay period cannot be previewed');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001102','Late fix',null)$$,'55000','Pay period is locked',
 'a report in a locked pay period cannot be corrected');
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001103')$$,'55000','Report has already been paid',
 'a report already in a payout cannot be previewed, even when its period row is unlocked');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001103','Late fix',null)$$,'55000','Report has already been paid',
 'a report already in a payout cannot be corrected');
select throws_ok($$select public.preview_teaching_pay('00000000-0000-4000-8000-000000001105')$$,'55000','Only approved reports can be recalculated',
 'a submitted report cannot be recalculated (it is priced at approval)');

-- Preview: the approved snapshot against the current calculation; nothing is written.
select lives_ok($$select set_config('r1.p1',public.preview_teaching_pay('00000000-0000-4000-8000-000000001101')::text,true)$$,
 'the admin previews the correction of teacher A''s approved report');
reset role;
select is((select jsonb_build_object('log_id',p->'log_id','changed',p->'changed','before',p->'before','after',p->'after',
   'teacher',p#>'{context,teacher_id}','period',p#>'{context,period_start}','reviewed_at',p#>'{context,reviewed_at}','token',p->>'token'=md5((p-'token')::text))
  from (select current_setting('r1.p1',true)::jsonb p) x),
 (select jsonb_build_object('log_id','00000000-0000-4000-8000-000000001101','changed',true,
   'before',jsonb_build_object('payable',false,'amount',0,'detail','{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'::jsonb),
   'after',jsonb_build_object('payable',true,'amount',600,'detail',jsonb_build_object('amount',600,'eligible',true,'reasons','[]'::jsonb,'rate_id',r.id,'rate',600,'per_minutes',90)),
   'teacher','00000000-0000-4000-8000-000000000002','period','2026-09-16','reviewed_at',to_jsonb('2026-09-23 09:30+07'::timestamptz),'token',true)
  from public.pay_rates r where r.org_id='11111111-1111-4111-8111-111111111111' and r.pay_kind='regular' and r.course_level='python-start' and r.valid_from='2020-01-01'),
 'the preview shows the approved snapshot, the current calculation for the repaired course, and a token for exactly that preview');
select ok(exists(select 1 from pg_locks k where k.locktype='relation' and k.relation='public.pay_rates'::regclass and k.mode='ShareLock' and k.granted and k.pid=pg_backend_pid())
  and exists(select 1 from pg_locks k,(select hashtextextended('11111111-1111-4111-8111-111111111111:'||'2026-09-16'::date::text,0) v) h
   where k.locktype='advisory' and k.granted and k.pid=pg_backend_pid() and k.objsubid=1
    and k.classid::bigint=((h.v>>32)&4294967295) and k.objid::bigint=(h.v&4294967295)),
 'the preview holds pay rates in SHARE mode and the same pay-period lock key as approval and period closing');
select is((select jsonb_build_object('payable',l.payable,'amount',l.pay_amount,'detail',l.pay_detail,'updated_at',l.updated_at,
   'audit_rows',(select count(*) from public.audit_log a where a.action='teaching_log.pay_recalculated'))
  from public.teaching_logs l where l.id='00000000-0000-4000-8000-000000001101'),
 jsonb_build_object('payable',false,'amount',0,'detail','{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'::jsonb,
  'updated_at','2026-09-23 09:30+07'::timestamptz,'audit_rows',0),
 'previewing changes nothing and writes no audit row');

-- The result changes between preview and confirmation: a new rate is confirmed. There is no automatic repricing.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.confirm_pay_rate('00000000-0000-4000-8000-000000001a01')$$,'the admin confirms the new python-start rate from 16 September');
reset role;
select is((select jsonb_build_object('rate_confirmed',(select r.confirmed_at is not null from public.pay_rates r where r.id='00000000-0000-4000-8000-000000001a01'),
   'payable',l.payable,'amount',l.pay_amount,'detail',l.pay_detail,'updated_at',l.updated_at)
  from public.teaching_logs l where l.id='00000000-0000-4000-8000-000000001101'),
 jsonb_build_object('rate_confirmed',true,'payable',false,'amount',0,
  'detail','{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'::jsonb,'updated_at','2026-09-23 09:30+07'::timestamptz),
 'confirming a rate does not reprice the approved report');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101','Course repaired',current_setting('r1.p1',true)::jsonb)$$,
 '40001','Pay preview changed; preview again','a preview made before the rate changed cannot be confirmed');
select lives_ok($$select set_config('r1.p2',public.preview_teaching_pay('00000000-0000-4000-8000-000000001101')::text,true)$$,'the admin previews again');
reset role;
select is((select jsonb_build_object('changed',p->'changed','before',p->'before','after',p->'after') from (select current_setting('r1.p2',true)::jsonb p) x),
 jsonb_build_object('changed',true,
  'before',jsonb_build_object('payable',false,'amount',0,'detail','{"amount":0,"eligible":false,"reasons":["no-rate"],"rate_id":null,"rate":null,"per_minutes":null}'::jsonb),
  'after','{"payable":true,"amount":650,"detail":{"amount":650,"eligible":true,"reasons":[],"rate_id":"00000000-0000-4000-8000-000000001a01","rate":650,"per_minutes":90}}'::jsonb),
 'the new preview prices the report at the newly confirmed rate');

-- Confirmation: only the unedited server preview, with a reason.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101','Course repaired',
  jsonb_set(jsonb_set(current_setting('r1.p2',true)::jsonb,'{after,amount}','9999'),'{after,detail,amount}','9999'))$$,
 '40001','Pay preview changed; preview again','a client-edited price is refused; only the server calculation can be confirmed');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101',E' \t\r\n ',current_setting('r1.p2',true)::jsonb)$$,
 '22023','A reason is required to recalculate','a blank reason is refused');
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101',repeat('x',501),current_setting('r1.p2',true)::jsonb)$$,
 '22023','A reason is required to recalculate','a reason over 500 characters is refused');
select lives_ok($$select set_config('r1.ret',(select to_jsonb(x) from public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101',
  E'  Rate confirmed for September\n',current_setting('r1.p2',true)::jsonb) x)::text,true)$$,
 'the admin confirms the previewed correction with a reason');
reset role;
select is((select jsonb_build_object('returned',jsonb_build_object('payable',r->'payable','amount',r->'pay_amount','detail',r->'pay_detail'),
   'stored',jsonb_build_object('payable',l.payable,'amount',l.pay_amount,'detail',l.pay_detail),'updated_now',l.updated_at=now())
  from public.teaching_logs l,(select current_setting('r1.ret',true)::jsonb r) x where l.id='00000000-0000-4000-8000-000000001101'),
 (select jsonb_build_object('returned',p->'after','stored',p->'after','updated_now',true) from (select current_setting('r1.p2',true)::jsonb p) x),
 'the confirmation stores and returns exactly the previewed result and dates the change');
select is((select a.xmin::text from public.audit_log a where a.action='teaching_log.pay_recalculated' and a.entity_id='00000000-0000-4000-8000-000000001101'),
 (select l.xmin::text from public.teaching_logs l where l.id='00000000-0000-4000-8000-000000001101'),
 'the pay change and its audit row are written by the same transaction');
select is((select jsonb_build_object('status',status,'submitted_at',submitted_at,'reviewed_by',reviewed_by,'reviewed_at',reviewed_at,'review_reason',review_reason,
   'created_at',created_at,'author_id',author_id,'session_id',session_id,'lessons',lessons,'guests',guests,'present',present,'total',total,
   'english',english,'is_ta',is_ta,'note',note)
  from public.teaching_logs where id='00000000-0000-4000-8000-000000001101'),
 jsonb_build_object('status','approved','submitted_at','2026-09-22 08:00+07'::timestamptz,'reviewed_by','00000000-0000-4000-8000-000000000001'::uuid,
  'reviewed_at','2026-09-23 09:30+07'::timestamptz,'review_reason','Synthetic approval note','created_at','2026-09-22 07:40+07'::timestamptz,
  'author_id','00000000-0000-4000-8000-000000000002'::uuid,'session_id','00000000-0000-4000-8000-000000001501'::uuid,'lessons',array['demo-1'],
  'guests',1,'present',2,'total',3,'english',false,'is_ta',false,'note','Synthetic report R1'),
 'the approval (who, when and its note), the submission and the teaching evidence are kept');
select is((select jsonb_agg(jsonb_build_object('student',student_id,'present',present,'comment',comment) order by student_id)
  from public.attendance where log_id='00000000-0000-4000-8000-000000001101'),
 '[{"student":"00000000-0000-4000-8000-000000000004","present":true,"comment":"Synthetic attendance note"},
   {"student":"00000000-0000-4000-8000-000000000005","present":false,"comment":""}]'::jsonb,
 'the attendance register is kept');
select is((select jsonb_agg(jsonb_build_object('org',a.org_id,'actor',a.actor_id,'action',a.action,'detail',a.detail))
  from public.audit_log a where a.entity='teaching_logs' and a.entity_id='00000000-0000-4000-8000-000000001101'),
 (select jsonb_build_array(jsonb_build_object('org','11111111-1111-4111-8111-111111111111','actor','00000000-0000-4000-8000-000000000001',
   'action','teaching_log.pay_recalculated','detail',jsonb_build_object('reason','Rate confirmed for September','before',p->'before','after',p->'after',
   'context',p->'context','preview_token',p->'token')))
  from (select current_setting('r1.p2',true)::jsonb p) x),
 'one audit row records who, the trimmed reason, the pay before and after, the context and the preview token');

-- Replays and no-op confirmations are refused.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101','Rate confirmed for September',current_setting('r1.p2',true)::jsonb)$$,
 '40001','Pay preview changed; preview again','replaying the confirmed preview is refused');
select lives_ok($$select set_config('r1.p3',public.preview_teaching_pay('00000000-0000-4000-8000-000000001101')::text,true)$$,'the admin previews the corrected report again');
reset role;
select is((select jsonb_build_object('changed',p->'changed','same',p->'before'=p->'after','after',p->'after') from (select current_setting('r1.p3',true)::jsonb p) x),
 (select jsonb_build_object('changed',false,'same',true,'after',p->'after') from (select current_setting('r1.p2',true)::jsonb p) x),
 'the corrected report previews as unchanged');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001101','Again',current_setting('r1.p3',true)::jsonb)$$,
 '40001','Pay calculation is unchanged; preview again','a no-op confirmation is refused');
reset role;
select is((select jsonb_build_object('audit_rows',(select count(*) from public.audit_log a where a.entity='teaching_logs' and a.entity_id='00000000-0000-4000-8000-000000001101'),
   'stored',jsonb_build_object('payable',l.payable,'amount',l.pay_amount,'detail',l.pay_detail))
  from public.teaching_logs l where l.id='00000000-0000-4000-8000-000000001101'),
 (select jsonb_build_object('audit_rows',1,'stored',p->'after') from (select current_setting('r1.p2',true)::jsonb p) x),
 'the refused replay and no-op confirmations wrote nothing');

-- A pricing correction never erases a recorded lack of teaching or attendance.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select set_config('r1.p6',public.preview_teaching_pay('00000000-0000-4000-8000-000000001106')::text,true)$$,
 'the admin previews the legacy report that recorded no teaching and no attendance');
reset role;
select is((select jsonb_build_object('changed',p->'changed','payable',p#>'{after,payable}','amount',p#>'{after,amount}','eligible',p#>'{after,detail,eligible}',
   'kept',p#>'{after,detail,reasons}' @> '["not-taught","no-attendance"]','reasons',jsonb_array_length(p#>'{after,detail,reasons}'),'rate_id',p#>'{after,detail,rate_id}')
  from (select current_setting('r1.p6',true)::jsonb p) x),
 (select jsonb_build_object('changed',true,'payable',false,'amount',600,'eligible',false,'kept',true,'reasons',2,'rate_id',r.id)
  from public.pay_rates r where r.org_id='11111111-1111-4111-8111-111111111111' and r.pay_kind='regular' and r.course_level='coding-knight' and r.valid_from='2020-01-01'),
 'the preview prices the legacy report but keeps its recorded not-taught and no-attendance reasons (only no-rate goes), so it stays unpaid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.recalculate_teaching_pay('00000000-0000-4000-8000-000000001106','Coding Knight rate applied',current_setting('r1.p6',true)::jsonb)$$,
 'the admin confirms the pricing correction of the legacy report');
reset role;
select is((select jsonb_build_object('payable',payable,'amount',pay_amount,'eligible',pay_detail->'eligible',
   'kept',pay_detail->'reasons' @> '["not-taught","no-attendance"]','reasons',jsonb_array_length(pay_detail->'reasons'),'reviewed_at',reviewed_at)
  from public.teaching_logs where id='00000000-0000-4000-8000-000000001106'),
 jsonb_build_object('payable',false,'amount',600,'eligible',false,'kept',true,'reasons',2,'reviewed_at','2026-09-25 09:00+07'::timestamptz),
 'the stored correction keeps both recorded reasons, stays unpaid and keeps its approval time');

select * from finish();
rollback;
