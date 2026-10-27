begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(32);

-- GPT card 13 Remind in app (20261027100000_report_asks, Owner answer a 27 Oct 09:27): an admin asks one teacher to
-- write the reports missing now; the teacher reads back only the asked meetings still not written. Seed people: 1 admin A,
-- 2 teacher A, 3 other teacher A, 4 pupil A, 6 parent A, 7 frozen admin A, 8 admin B. Synthetic: class RMD301 of
-- teacher A with a planted made-up pupil name; meetings m1 plain draft, m2 no report, m3 submitted, m4 not started,
-- m6 sent-back draft, m7 rejected.
-- Rolls back.
delete from public.ops_settings where org_id in('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');
insert into public.ops_settings(org_id,report_reminder_enabled) values('22222222-2222-4222-8222-222222222222',true);

select ok(not has_function_privilege('anon','public.remind_reports(uuid)','execute')
 and not has_function_privilege('anon','public.my_report_ask()','execute'),'anonymous callers cannot ask or read an ask');
select ok(not has_function_privilege('authenticated','public.report_missing_ids(uuid,uuid)','execute'),'the missing-list helper is internal');
select ok(not has_table_privilege('authenticated','public.report_asks','select')
 and not has_table_privilege('authenticated','public.report_asks','insert,update,delete'),'nobody signed in reads or writes the table directly');
select ok((select bool_and(prosecdef and proconfig=array['search_path=pg_catalog']) from pg_proc where oid in(
 'public.remind_reports(uuid)'::regprocedure,'public.my_report_ask()'::regprocedure,'public.report_missing_ids(uuid,uuid)'::regprocedure)),
 'all three run as definer with a fixed search path');
select ok((select relrowsecurity from pg_class where oid='public.report_asks'::regclass),'RLS is on for report_asks');

-- A. Off: no settings row, then a row with the switch off.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'55000','Reminder off',
 'without a settings row asking is off');
reset role;
insert into public.ops_settings(org_id,report_reminder_enabled) values('11111111-1111-4111-8111-111111111111',false);
set local role authenticated;
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'55000','Reminder off',
 'with the switch off asking is off');
reset role;

-- B. Only admins of the teacher's school, even with the switch on.
update public.ops_settings set report_reminder_enabled=true where org_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a teacher cannot ask');
select throws_ok($$select * from public.report_asks$$,'42501',null,'a teacher cannot read the table');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a parent cannot ask');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a pupil cannot ask');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a frozen admin cannot ask');
select throws_ok($$select public.my_report_ask()$$,'42501','Sign-in required','a frozen account reads no ask');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
select throws_ok($$select public.remind_reports('00000000-0000-4000-8000-000000000002')$$,'22023','Invalid teacher',
 'an admin of another school cannot ask this school''s teacher');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select throws_ok($$select public.remind_reports(null)$$,'22023','Invalid teacher','no teacher is refused');
reset role;

-- C. Our meetings, then the ask.
insert into public.classes(id,org_id,name,teacher_id,status,code) values
 ('ae000000-0000-4000-8000-000000000301','11111111-1111-4111-8111-111111111111','Test Class Zzyzx Planted-Pupil',
  '00000000-0000-4000-8000-000000000002','active','rmd301');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status)
select ('ad000000-0000-4000-8000-'||lpad((300+i)::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111'::uuid,
 'ae000000-0000-4000-8000-000000000301'::uuid,'00000000-0000-4000-8000-000000000002'::uuid,at,at+interval '1 hour','scheduled'
from (values (1,'2001-02-01 03:00Z'::timestamptz),(2,'2001-02-02 03:00Z'),(3,'2001-02-03 03:00Z'),(4,now()+interval '1 day'),
 (6,'2001-02-06 03:00Z'),(7,'2001-02-07 03:00Z')) v(i,at);
insert into public.teaching_logs(org_id,session_id,author_id,status,review_reason) values
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-000000000002','draft',null),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000303','00000000-0000-4000-8000-000000000002','submitted',null),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000306','00000000-0000-4000-8000-000000000002','draft','Synthetic fix'),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000307','00000000-0000-4000-8000-000000000002','rejected','Synthetic fix');
select set_config('ra.base',cardinality(public.report_missing_ids('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002'))::text,true);

set local role authenticated;
select is(public.remind_reports('00000000-0000-4000-8000-000000000002'),jsonb_build_object('total',current_setting('ra.base')::integer),
 'the admin gets the count only');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select ok((select array_agg(k order by k) from jsonb_object_keys(public.my_report_ask()) k)=array['asked_at','sessions'],
 'the teacher reads when and which meetings, never who asked');
select ok(public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000301'
 and public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000302','a plain draft and a meeting with no report are asked');
select ok(not public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000303'
 and not public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000304','a submitted report and a meeting not started are not');
select ok(not public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000306'
 and not public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000307','a sent-back draft and a rejected report are not (they sit under Sent back)');
select ok(public.my_report_ask()::text !~* 'zzyzx|planted|test class|rmd301','no class name or code leaves; the page names its own meetings');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select is(public.my_report_ask(),null,'another teacher sees no ask');
reset role;

-- D. Written later: m2 drops off; a meeting that went missing after the ask is not added.
insert into public.teaching_logs(org_id,session_id,author_id,status,review_reason) values
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000302','00000000-0000-4000-8000-000000000002','submitted',null);
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status) values
 ('ad000000-0000-4000-8000-000000000305','11111111-1111-4111-8111-111111111111','ae000000-0000-4000-8000-000000000301',
  '00000000-0000-4000-8000-000000000002','2001-02-05 03:00Z','2001-02-05 04:00Z','scheduled');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select ok(not public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000302','a report written after the ask leaves the list');
select ok(not public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000305','a meeting missing only after the ask is not added');
-- E. Asking again replaces the list.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is((public.remind_reports('00000000-0000-4000-8000-000000000002')->>'total')::integer,current_setting('ra.base')::integer,
 'asking again counts what is missing now (m2 written, m5 added)');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select ok(public.my_report_ask()->'sessions' ? 'ad000000-0000-4000-8000-000000000305','asking again takes in the new meeting');
reset role;

-- F. All written: no ask shows. Nothing missing: asking clears the old ask.
update public.report_asks set session_ids=array['ad000000-0000-4000-8000-000000000302'::uuid]
 where teacher_id='00000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select is(public.my_report_ask(),null,'when every asked report is written the ask is gone');
reset role;
insert into public.report_asks(org_id,teacher_id,session_ids,asked_by) values('11111111-1111-4111-8111-111111111111',
 '00000000-0000-4000-8000-000000000006',array['ad000000-0000-4000-8000-000000000301'::uuid],'00000000-0000-4000-8000-000000000001');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select is(public.remind_reports('00000000-0000-4000-8000-000000000006'),jsonb_build_object('total',0),'nothing missing gives 0');
reset role;
select ok(not exists(select 1 from public.report_asks where teacher_id='00000000-0000-4000-8000-000000000006'),'and clears the old ask');

-- G. Each ask is audited with the count only; refused calls write nothing. Switch off hides the ask.
select is((select count(*)::integer from public.audit_log where action='report_reminder.asked' and created_at>=now()),3,
 'one audit row per ask, none when refused');
select ok((select bool_and(detail=jsonb_build_object('count',(detail->>'count')::integer) and actor_id='00000000-0000-4000-8000-000000000001'
 and entity='profiles') from public.audit_log where action='report_reminder.asked' and created_at>=now()),
 'audit rows name the admin and the teacher, and keep the count only');
update public.report_asks set session_ids=array['ad000000-0000-4000-8000-000000000305'::uuid]
 where teacher_id='00000000-0000-4000-8000-000000000002';
update public.ops_settings set report_reminder_enabled=false where org_id='11111111-1111-4111-8111-111111111111';
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select is(public.my_report_ask(),null,'with the switch off the teacher sees no ask');
reset role;

select * from finish();
rollback;
