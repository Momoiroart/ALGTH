begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(32);

-- Relief R1 for GPT 8d112e6 (20261002121500_report_end_boundary, Owner approval 2 Oct): a teacher may save a draft
-- during the class; submitting or approving the report waits for the meeting's scheduled end, read from the live server
-- clock (clock_timestamp()) after the locks, never this transaction's earlier now(). The end instant itself is allowed.
-- Seed people: 1 admin A, 3 another teacher of school A, 8 admin B. Synthetic people: teachers EB101-EB107 of school A
-- (one class and one meeting each, so meetings around now never double-book a teacher) and EB108, a teacher of school
-- B. Meeting times are relative to now(), this transaction's start. Everything rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';   -- no cutover line
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('eb000000-0000-4000-8000-000000000'||(100+n))::uuid,'authenticated','authenticated',
 'test.eb'||(100+n)||'@example.test','$2a$10$synthetic.hash.eb',now(),now()
from generate_series(1,8) n;
insert into public.profiles(id,org_id,display_name,status)
select ('eb000000-0000-4000-8000-000000000'||(100+n))::uuid,
 (case when n=8 then '22222222-2222-4222-8222-222222222222' else '11111111-1111-4111-8111-111111111111' end)::uuid,
 'Test Teacher EB'||(100+n),'active'
from generate_series(1,8) n;
insert into public.user_roles(user_id,org_id,role)
select p.id,p.org_id,'teacher' from public.profiles p
where p.id in (select ('eb000000-0000-4000-8000-000000000'||(100+n))::uuid from generate_series(1,8) n);
insert into public.classes(id,org_id,name,teacher_id,status)
select ('eb000000-0000-4000-8000-000000000'||(200+n))::uuid,'11111111-1111-4111-8111-111111111111','Test Class EB'||(200+n),
 ('eb000000-0000-4000-8000-000000000'||(100+n))::uuid,'active'
from generate_series(1,7) n;
-- M301 ends in a minute, M302 ended a minute ago, M303 ends exactly at now(), M304 ended two hours ago (moved later in
-- D), M305 runs for another half hour.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('eb000000-0000-4000-8000-000000000301','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000201',
  'eb000000-0000-4000-8000-000000000101',now()-interval '59 minutes',now()+interval '1 minute'),
 ('eb000000-0000-4000-8000-000000000302','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000202',
  'eb000000-0000-4000-8000-000000000102',now()-interval '61 minutes',now()-interval '1 minute'),
 ('eb000000-0000-4000-8000-000000000303','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000203',
  'eb000000-0000-4000-8000-000000000103',now()-interval '60 minutes',now()),
 ('eb000000-0000-4000-8000-000000000304','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000204',
  'eb000000-0000-4000-8000-000000000104',now()-interval '3 hours',now()-interval '2 hours'),
 ('eb000000-0000-4000-8000-000000000305','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000205',
  'eb000000-0000-4000-8000-000000000105',now()-interval '30 minutes',now()+interval '30 minutes');
-- Drafts L402 and L403; L405 is a report of the running M305 that is already 'submitted' (as the old start-only rule
-- allowed before this migration).
insert into public.teaching_logs(id,org_id,session_id,author_id,status,submitted_at) values
 ('eb000000-0000-4000-8000-000000000402','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000302',
  'eb000000-0000-4000-8000-000000000102','draft',null),
 ('eb000000-0000-4000-8000-000000000403','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000303',
  'eb000000-0000-4000-8000-000000000103','draft',null),
 ('eb000000-0000-4000-8000-000000000405','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000305',
  'eb000000-0000-4000-8000-000000000105','submitted',now()-interval '20 minutes');

-- The end instant itself cannot be hit on a live clock, so the strict comparison is pinned on the installed bodies.
select ok((select prosrc from pg_catalog.pg_proc where oid='public.submit_teaching_log(uuid)'::regprocedure)
  ~ 'if s\.ends_at>clock_timestamp\(\) then raise exception ''Session has not ended'' using errcode=''P0001''; end if;',
 'submit refuses only while the end is still ahead of the live clock (strictly, so the end instant is allowed)');
-- 20261007012000 moved the approval body into review_teaching_log_before_mixed unchanged (Relief checked: identical to
-- 20261002121500's); review_teaching_log wraps it with the room-schedule lock and the mixed-pay refresh.
select ok((select prosrc from pg_catalog.pg_proc where oid=coalesce(to_regprocedure('public.review_teaching_log_before_mixed(uuid,boolean,text)'),'public.review_teaching_log(uuid,boolean,text)'::regprocedure))
  ~ 'if p_approve then\s+if s\.ends_at>clock_timestamp\(\) then raise exception ''Session has not ended'' using errcode=''P0001''; end if;',
 'approval (not rejection) refuses only while the end is still ahead of the live clock');

-- A. A draft during the class; the submit waits for the end. Other teachers get the ownership refusal (42501), never a
-- hint about the meeting's timing.
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000101","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('eb000000-0000-4000-8000-000000000301','{}','[]',0,'Draft during the class',false,false)$$,
 'a teacher saves a draft while the class is running');
reset role;
select set_config('relief.l401',(select id::text from public.teaching_logs where session_id='eb000000-0000-4000-8000-000000000301'),true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.submit_teaching_log(current_setting('relief.l401')::uuid)$$,'42501','Only your own draft can be submitted',
 'another teacher of the school cannot submit the draft');
reset role;
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000108","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.submit_teaching_log(current_setting('relief.l401')::uuid)$$,'42501','Only your own draft can be submitted',
 'a teacher of another school cannot submit the draft');
reset role;
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000101","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.submit_teaching_log(current_setting('relief.l401')::uuid)$$,'P0001','Session has not ended',
 'its own teacher cannot submit it a minute before the scheduled end');
select lives_ok($$select public.save_teaching_log('eb000000-0000-4000-8000-000000000301','{}','[]',0,'Draft edited after the refused submit',false,false)$$,
 'the draft stays editable during the class');
reset role;
select is((select status||' '||coalesce(submitted_at::text,'never')||' '||note from public.teaching_logs where id=current_setting('relief.l401')::uuid),
 'draft never Draft edited after the refused submit','the refused submit left an unsubmitted draft that keeps the later edit');

-- B. After the end, and at the end instant: M303 ended at now(), this transaction's start.
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000102","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.submit_teaching_log('eb000000-0000-4000-8000-000000000402')$$,
 'a report of a meeting that ended a minute ago can be submitted');
reset role;
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000103","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.submit_teaching_log('eb000000-0000-4000-8000-000000000403')$$,
 'a report of a meeting that ended at now() (the end instant) can be submitted');
reset role;
select is((select array_agg(status order by id) from public.teaching_logs
  where id in ('eb000000-0000-4000-8000-000000000402','eb000000-0000-4000-8000-000000000403')),
 array['submitted','submitted'],'both reports are submitted');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000402',true)$$,
 'an admin approves the report of a meeting that ended a minute ago');
select lives_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000403',true)$$,
 'an admin approves the report of a meeting that ended at the end instant');
reset role;
select is((select array_agg(status||' '||reviewed_by order by id) from public.teaching_logs
  where id in ('eb000000-0000-4000-8000-000000000402','eb000000-0000-4000-8000-000000000403')),
 array['approved 00000000-0000-4000-8000-000000000001','approved 00000000-0000-4000-8000-000000000001'],
 'both reports are approved by the admin');

-- C. A report submitted before this rule (L405) while its meeting still runs: the approval waits for the end.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000405',true)$$,'42501','Only submitted logs can be reviewed',
 'an admin of another school cannot approve it');
reset role;
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000105","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000405',true)$$,'42501','Admin required',
 'its teacher cannot approve it');
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000405',true)$$,'P0001','Session has not ended',
 'an admin cannot approve a submitted report before its meeting ends');
reset role;
select is((select status||' '||payable||' '||coalesce(pay_amount::text,'none')||' '||coalesce(reviewed_by::text,'none')||' '||coalesce(reviewed_at::text,'none')
  from public.teaching_logs where id='eb000000-0000-4000-8000-000000000405'),
 'submitted false none none none','the refused approval left the report untouched');
set local role authenticated;
select lives_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000405',false,'Submitted before the class ended')$$,
 'the admin can still return it before the end (only approval waits)');
reset role;
select is((select status||' '||review_reason from public.teaching_logs where id='eb000000-0000-4000-8000-000000000405'),
 'rejected Submitted before the class ended','the report goes back to its teacher with the reason');

-- D. A meeting moved later after its draft was written: first by its teacher into a running slot, then by an admin to
-- tomorrow. A draft never blocks a move; the end check then refuses the submit.
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000104","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('eb000000-0000-4000-8000-000000000304','{}','[]',0,'Written after the class',false,false)$$,
 'a teacher writes the draft after the meeting ended');
select lives_ok($$select public.move_my_session('eb000000-0000-4000-8000-000000000304',now()-interval '30 minutes')$$,
 'the teacher then moves the meeting later, to a slot that is still running');
reset role;
select set_config('relief.l404',(select id::text from public.teaching_logs where session_id='eb000000-0000-4000-8000-000000000304'),true);
set local role authenticated;
select throws_ok($$select public.submit_teaching_log(current_setting('relief.l404')::uuid)$$,'P0001','Session has not ended',
 'after the move, the draft cannot be submitted before the new end');
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.update_session('eb000000-0000-4000-8000-000000000304',now()+interval '1 day',now()+interval '1 day 1 hour',null,null)$$,
 'an admin moves the meeting to tomorrow');
reset role;
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000104","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.submit_teaching_log(current_setting('relief.l404')::uuid)$$,'P0001','Session has not ended',
 'a meeting moved into the future is refused by the end check (it has not even started)');
select throws_ok($$select public.save_teaching_log('eb000000-0000-4000-8000-000000000304','{}','[]',0,'Edited before the new start',false,false)$$,
 '22023','Session has not started','and its draft cannot be edited before the new start');
reset role;
select is((select l.status||' '||l.note||' '||(s.starts_at>now()) from public.teaching_logs l join public.sessions s on s.id=l.session_id
  where l.id=current_setting('relief.l404')::uuid),
 'draft Written after the class true','the moved meeting is in the future and its report is still the unsubmitted draft');

-- E. The live clock, not the transaction start. M306 and M307 end two seconds after the server clock reads now; both
-- decisions are refused, the test waits until the clock passes both ends, and the same transaction (whose now() is
-- still before the ends) then submits and approves.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('eb000000-0000-4000-8000-000000000306','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000206',
  'eb000000-0000-4000-8000-000000000106',now()-interval '30 minutes',clock_timestamp()+interval '2 seconds'),
 ('eb000000-0000-4000-8000-000000000307','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000207',
  'eb000000-0000-4000-8000-000000000107',now()-interval '30 minutes',clock_timestamp()+interval '2 seconds');
insert into public.teaching_logs(id,org_id,session_id,author_id,status,submitted_at) values
 ('eb000000-0000-4000-8000-000000000406','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000306',
  'eb000000-0000-4000-8000-000000000106','draft',null),
 ('eb000000-0000-4000-8000-000000000407','11111111-1111-4111-8111-111111111111','eb000000-0000-4000-8000-000000000307',
  'eb000000-0000-4000-8000-000000000107','submitted',now());
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000106","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.submit_teaching_log('eb000000-0000-4000-8000-000000000406')$$,'P0001','Session has not ended',
 'two seconds before the end, the teacher cannot submit');
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000407',true)$$,'P0001','Session has not ended',
 'two seconds before the end, the admin cannot approve');
reset role;
select pg_sleep(greatest(0,extract(epoch from (select max(ends_at) from public.sessions
  where id in ('eb000000-0000-4000-8000-000000000306','eb000000-0000-4000-8000-000000000307'))-clock_timestamp()))+0.05);
select set_config('request.jwt.claims','{"sub":"eb000000-0000-4000-8000-000000000106","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.submit_teaching_log('eb000000-0000-4000-8000-000000000406')$$,
 'once the server clock passes the end, the teacher submits in the same transaction');
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log('eb000000-0000-4000-8000-000000000407',true)$$,
 'and the admin approves in the same transaction');
reset role;
select ok((select bool_and(now()<s.ends_at) from public.sessions s
   where s.id in ('eb000000-0000-4000-8000-000000000306','eb000000-0000-4000-8000-000000000307'))
  and (select status from public.teaching_logs where id='eb000000-0000-4000-8000-000000000406')='submitted'
  and (select status from public.teaching_logs where id='eb000000-0000-4000-8000-000000000407')='approved',
 'both decisions used the live clock: this transaction''s now() is still before both ends');

select * from finish();
rollback;
