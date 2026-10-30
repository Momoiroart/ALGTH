begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(21);

-- GPT card 13 (20261027010000_report_reminder, Owner deck answer 26 Oct): the Copy reminder read gives an admin only the
-- count and, for the oldest 20, the class code and meeting start. Seed people: 1 admin A, 2 teacher A, 4 pupil A,
-- 3 other teacher A, 6 parent A, 7 frozen admin A, 8 admin B. Synthetic: class RMD201 of teacher A whose name holds a
-- planted made-up pupil name, 23 meetings with no report beyond a plain draft and six that do not count. Rolls back.
delete from public.ops_settings where org_id in('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');
insert into public.ops_settings(org_id,report_reminder_enabled) values('22222222-2222-4222-8222-222222222222',true);

select ok(not has_function_privilege('anon','public.report_reminder(uuid)','execute'),'anonymous callers cannot use the reminder');
select ok((select prosecdef and proconfig=array['search_path=pg_catalog'] from pg_proc where oid='public.report_reminder(uuid)'::regprocedure),
 'the reminder runs as definer with a fixed search path');
select is((select column_default from information_schema.columns where table_schema='public' and table_name='ops_settings'
 and column_name='report_reminder_enabled'),'false','the switch is off by default');

-- A. Off: no settings row, then a row with the switch off.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'55000','Reminder off',
 'without a settings row the reminder is off');
reset role;
insert into public.ops_settings(org_id,report_reminder_enabled) values('11111111-1111-4111-8111-111111111111',false);
set local role authenticated;
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'55000','Reminder off',
 'with the switch off the reminder is off');
reset role;
update public.ops_settings set report_reminder_enabled=true where org_id='11111111-1111-4111-8111-111111111111';

-- B. Only admins, even with the switch on.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a teacher is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a parent is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a pupil is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'42501','Admin required','a frozen admin is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
select throws_ok($$select public.report_reminder('00000000-0000-4000-8000-000000000002')$$,'22023','Invalid teacher',
 'an admin of another school is refused for this school''s teacher');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select throws_ok($$select public.report_reminder(null)$$,'22023','Invalid teacher','no teacher is refused');
-- The seed's own missing meetings for teacher A, before ours.
select set_config('rr.base',(public.report_reminder('00000000-0000-4000-8000-000000000002')->>'total'),true);
reset role;

-- C. 23 meetings that count (21 from 2 Jan 2001, a plain draft on 4 Dec 2000, another teacher's report on 7 Dec 2000)
-- and six that do not. Imported logs cannot be inserted any more (guard_retired_imported_log), so they are not seeded.
insert into public.classes(id,org_id,name,teacher_id,status,code) values
 ('ae000000-0000-4000-8000-000000000201','11111111-1111-4111-8111-111111111111','Test Class Zzyzx Planted-Pupil',
  '00000000-0000-4000-8000-000000000002','active','rmd201');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status)
select ('ad000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111'::uuid,
 'ae000000-0000-4000-8000-000000000201'::uuid,'00000000-0000-4000-8000-000000000002'::uuid,at,at+interval '1 hour',st
from (values
 (1,'2000-12-01 03:00Z'::timestamptz,'scheduled'),   -- submitted report: does not count
 (2,'2000-12-02 03:00Z','scheduled'),                -- sent back, saved as draft: does not count
 (3,'2000-12-03 03:00Z','cancelled'),                -- cancelled: does not count
 (4,'2000-12-04 03:00Z','scheduled'),                -- plain draft: counts, the oldest line
 (5,'2999-01-05 03:00Z','scheduled'),               -- not started (fixed far future, clear of the seed series): does not count
 (6,'2000-12-05 03:00Z','scheduled'),                -- rejected report: does not count
 (7,'2000-12-06 03:00Z','scheduled'),                -- approved report: does not count
 (8,'2000-12-07 03:00Z','scheduled')                 -- only another teacher's report: counts
) v(i,at,st)
union all
select ('ad000000-0000-4000-8000-'||lpad((100+i)::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111'::uuid,
 'ae000000-0000-4000-8000-000000000201'::uuid,'00000000-0000-4000-8000-000000000002'::uuid,
 '2001-01-01 03:00Z'::timestamptz+i*interval '1 day','2001-01-01 04:00Z'::timestamptz+i*interval '1 day','scheduled'
from generate_series(1,21) i;
insert into public.teaching_logs(org_id,session_id,author_id,status,review_reason) values
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','submitted',null),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','draft','Synthetic reason'),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002','draft',null),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000002','rejected',null),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000002','approved',null),
 ('11111111-1111-4111-8111-111111111111','ad000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000003','submitted',null);

set local role authenticated;
select is((public.report_reminder('00000000-0000-4000-8000-000000000002')->>'total')::integer,current_setting('rr.base')::integer+23,
 'the count has every started, scheduled meeting with no report of their own beyond a plain draft');
select is(jsonb_array_length(public.report_reminder('00000000-0000-4000-8000-000000000002')->'lines'),20,'at most 20 lines');
select ok((select bool_or((x->>'starts_at')::timestamptz='2000-12-07 03:00Z') from jsonb_array_elements(
 public.report_reminder('00000000-0000-4000-8000-000000000002')->'lines') x),'another teacher''s report does not count as written');
-- Lines: 4 Dec, 7 Dec, then 2 to 19 Jan 2001; 20 Jan 2001 onward is left out.
select is((select max((x->>'starts_at')::timestamptz) from jsonb_array_elements(
 public.report_reminder('00000000-0000-4000-8000-000000000002')->'lines') x),'2001-01-19 03:00Z'::timestamptz,
 'the 20th line is the newest one kept; the 21st is left out');
select ok((select bool_and((select array_agg(k order by k) from jsonb_object_keys(x) k)=array['code','starts_at'])
 from jsonb_array_elements(public.report_reminder('00000000-0000-4000-8000-000000000002')->'lines') x),
 'each line has the class code and the start only');
select ok((select bool_and(x->>'code'='rmd201') and min((x->>'starts_at')::timestamptz)='2000-12-04 03:00Z'
 from jsonb_array_elements(public.report_reminder('00000000-0000-4000-8000-000000000002')->'lines') x),
 'the oldest 20 come first, starting with the plain draft');
select ok(public.report_reminder('00000000-0000-4000-8000-000000000002')::text !~* 'zzyzx|planted|test class|synthetic',
 'no class name, planted pupil name or reason leaves');
reset role;

-- D. Each call is audited with the counts only: 8 calls above (the base read and 7 in C); refused calls write nothing.
select is((select detail from public.audit_log where action='report_reminder.copied' and org_id='11111111-1111-4111-8111-111111111111'
 order by id desc limit 1),jsonb_build_object('count',current_setting('rr.base')::integer+23,'lines',20),
 'the audit row keeps the count and the line count, never the text');
select is((select count(*)::integer from public.audit_log where action='report_reminder.copied' and created_at>=now()),8,'one audit row per call, none when refused');
select ok((select actor_id='00000000-0000-4000-8000-000000000001' and entity='profiles' and entity_id='00000000-0000-4000-8000-000000000002'
 from public.audit_log where action='report_reminder.copied' order by id desc limit 1),'the audit row names the admin and the teacher asked about');

select * from finish();
rollback;
