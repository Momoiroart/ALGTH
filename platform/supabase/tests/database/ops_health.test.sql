begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(21);

-- Relief R16 (docs/MIGRATION_PLAN.md 8.6): the admin health check. Seed people: 1 admin A (+teacher), 2 teacher A.
-- Synthetic fixtures use ...0b.. ids, 'Test ...' names and zz9b.. codes; the meetings belong to a synthetic teacher, so
-- no seed meeting can overlap them. Each count is read as a change from a baseline, so seed rows never matter.
-- Everything rolls back.
create function pg_temp.take(p_name text) returns void language plpgsql as $t$
begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
 execute 'set local role authenticated';
 perform set_config('test.'||p_name,public.ops_health()::text,true);
 execute 'reset role';
end $t$;
create function pg_temp.val(p_name text, p_key text) returns integer language sql as $t$
 select (current_setting('test.'||p_name)::jsonb->>p_key)::integer $t$;
create function pg_temp.delta(p_name text, p_key text) returns integer language sql as $t$
 select pg_temp.val(p_name,p_key)-pg_temp.val('base',p_key) $t$;
create function pg_temp.session(p_id text, p_class text, p_starts timestamptz, p_status text default 'scheduled') returns void language sql as $t$
 insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason)
 values(('00000000-0000-4000-8000-000000000'||p_id)::uuid,'11111111-1111-4111-8111-111111111111',('00000000-0000-4000-8000-000000000'||p_class)::uuid,
  '00000000-0000-4000-8000-000000000b01',p_starts,p_starts+interval '1 hour',p_status,case when p_status='cancelled' then 'Test reason' end) $t$;
create function pg_temp.log(p_session text, p_status text, p_submitted timestamptz default null, p_updated timestamptz default now()) returns void language sql as $t$
 insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at,updated_at)
 values('11111111-1111-4111-8111-111111111111',('00000000-0000-4000-8000-000000000'||p_session)::uuid,'00000000-0000-4000-8000-000000000b01',
  p_status,p_submitted,p_updated) $t$;

-- 1. Surface and refusals.
select ok((select p.prosecdef and p.provolatile='s' and p.proconfig=array['search_path=pg_catalog'] from pg_proc p
  where p.oid='public.ops_health()'::regprocedure),'the health check is a stable, fixed-path security definer');
select ok(has_function_privilege('authenticated','public.ops_health()','execute')
  and not has_function_privilege('anon','public.ops_health()','execute')
  and not has_function_privilege('service_role','public.ops_health()','execute'),
 'signed-in users may call it (it checks for an admin itself); anon and service_role may not');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.ops_health()$$,'42501',null,'a teacher cannot read the health check');
reset role;

-- 2. Baselines: one with no ops_settings row, then the cutover line 10 days ago and both switches off.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
select pg_temp.take('bare');
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111',now()-interval '10 days',false,false);
select pg_temp.take('base');
select ok((select bool_and(jsonb_typeof(value)='number') from jsonb_each(current_setting('test.base')::jsonb)),
 'the health check returns numbers only');
select is((select array_agg(key order by key collate "C") from jsonb_each(current_setting('test.base')::jsonb)),
 array['classes_sessions_end_within_14d','classes_without_session_next_7d','imports_enabled_must_be_0','migration_runs_open_must_be_0',
  'nologin_bad_account_must_be_0','nologin_orphans_must_be_0','pay_locks_enabled_must_be_0','reports_draft_over_48h','reports_returned',
  'reports_waiting','reports_waiting_over_48h','roster_pupils_without_class','sessions_unreported_over_48h','teachers_active',
  'teachers_never_signed_in'],
 'the health check has exactly the planned keys');
select is(array[pg_temp.val('base','pay_locks_enabled_must_be_0'),pg_temp.val('base','imports_enabled_must_be_0')],array[0,0],
 'both switches off count 0');

-- 3. A synthetic teacher who never signed in, and three weekly classes: B11 active since 20 days ago, B12 paused,
-- B13 starting in 10 days.
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000b01','authenticated','authenticated',
 'test.teacher.b01@example.test','$2a$10$synthetic.hash.b01',now(),now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000b01','11111111-1111-4111-8111-111111111111','Test Teacher B01','active');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000b01','11111111-1111-4111-8111-111111111111','teacher');
insert into public.classes(id,org_id,name,teacher_id,status,learning_platform,code,branch,weekly_pattern,starts_on)
select ('00000000-0000-4000-8000-000000000'||id)::uuid,'11111111-1111-4111-8111-111111111111','Test Class '||upper(id),
 '00000000-0000-4000-8000-000000000b01',status,'algonova','zz9'||id,'Test Branch','[{"day":1,"start":"10:00","minutes":90}]'::jsonb,
 public.bangkok_date(now())+starts
from (values ('b11','active',-20),('b12','paused',-20),('b13','active',10)) t(id,status,starts);

-- 4. Meetings of B11 and their reports (1 hour each; now is the transaction start).
select pg_temp.session('c01','b11',now()-interval '3 days 2 hours');                       -- ended 3 days ago, no report
select pg_temp.session('c02','b11',now()-interval '3 days 4 hours');                       -- submitted 3 days ago
select pg_temp.log('c02','submitted',now()-interval '3 days');
select pg_temp.session('c03','b11',now()-interval '1 day 2 hours');                        -- ended a day ago: not late yet
select pg_temp.session('c04','b11',now()-interval '12 days');                              -- before the cutover line
select pg_temp.session('c05','b11',now()-interval '3 days 6 hours','cancelled');           -- cancelled
select pg_temp.session('c06','b11',now()-interval '3 days 8 hours');                       -- a draft nobody sent
select pg_temp.log('c06','draft',null,now()-interval '3 days');
select pg_temp.session('c07','b11',now()-interval '4 days');                               -- returned for changes
select pg_temp.log('c07','rejected',now()-interval '4 days');
select pg_temp.session('c08','b11',now()-interval '5 days');                               -- approved
select pg_temp.log('c08','approved',now()-interval '5 days');
select pg_temp.session('c09','b11',now()-interval '3 hours');                              -- submitted an hour ago
select pg_temp.log('c09','submitted',now()-interval '1 hour');
select pg_temp.take('now');
select is(array[pg_temp.delta('now','reports_waiting'),pg_temp.delta('now','reports_waiting_over_48h'),
  pg_temp.delta('now','reports_returned'),pg_temp.delta('now','reports_draft_over_48h')],array[2,1,1,1],
 'reports: two waiting (one over 48 hours), one returned, one draft nobody sent for 48 hours');
select is(pg_temp.delta('now','sessions_unreported_over_48h'),3,
 'unreported after 48 hours: no report, a draft and a returned report count; submitted, approved, recent, cancelled and pre-cutover meetings do not');
select is(array[pg_temp.delta('now','teachers_active'),pg_temp.delta('now','teachers_never_signed_in')],array[1,1],
 'the new teacher is active and has never signed in');
select is(array[pg_temp.delta('now','classes_without_session_next_7d'),pg_temp.delta('now','classes_sessions_end_within_14d')],array[1,2],
 'B11 has no meeting in the next 7 days; B11 and B13 run out within 14 days; paused B12 never counts');

-- 5. Scheduling closes the gaps.
select pg_temp.session('c10','b11',now()+interval '1 day');
select pg_temp.take('next');
select is(array[pg_temp.delta('next','classes_without_session_next_7d'),pg_temp.delta('next','classes_sessions_end_within_14d')],array[0,2],
 'a meeting tomorrow clears the 7-day gap, but B11 still runs out within 14 days');
select pg_temp.session('c11','b11',now()+interval '20 days');
select pg_temp.take('later');
select is(pg_temp.delta('later','classes_sessions_end_within_14d'),1,'a meeting in 20 days leaves only B13 running out');
update auth.users set last_sign_in_at=now() where id='00000000-0000-4000-8000-000000000b01';
select pg_temp.take('signed');
select is(pg_temp.delta('signed','teachers_never_signed_in'),0,'a first sign-in clears the teacher from the count');

-- 6. Roster pupils and no-login accounts (K12 shape: .invalid address, unconfirmed, no phone, banned 100 years).
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000b21','authenticated','authenticated',
 'b0000000-0000-4000-8000-000000000b21@nologin.algorithmics.invalid','$2a$10$synthetic.hash.b21',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000b21','11111111-1111-4111-8111-111111111111','Test Pupil B21','roster_only');
insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000b21','11111111-1111-4111-8111-111111111111',null);
select pg_temp.take('pupil');
select is(array[pg_temp.delta('pupil','roster_pupils_without_class'),pg_temp.delta('pupil','nologin_bad_account_must_be_0')],array[1,0],
 'a roster pupil in no class counts; its K12 account is fine');
insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000b11','00000000-0000-4000-8000-000000000b21');
select pg_temp.take('member');
select is(pg_temp.delta('member','roster_pupils_without_class'),0,'joining a class clears the pupil from the count');
update auth.users set banned_until=null where id='00000000-0000-4000-8000-000000000b21';
select pg_temp.take('unbanned');
select is(pg_temp.delta('unbanned','nologin_bad_account_must_be_0'),1,'an unbanned no-login account is flagged');
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-000000000'||id)::uuid,'authenticated','authenticated',
 'b0000000-0000-4000-8000-000000000'||id||'@nologin.algorithmics.invalid','$2a$10$synthetic.hash.'||id,null,null,now()+interval '100 years',
 now()-age,now()-age
from (values ('b31',interval '2 hours'),('b32',interval '10 minutes')) t(id,age);
select pg_temp.take('orphans');
select is(pg_temp.delta('orphans','nologin_orphans_must_be_0'),1,'a no-login user without a profile for over an hour is an orphan; a newer one waits for the sweep');

-- 7. An open migration run, then the switches by their effect.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select public.begin_migration_run(repeat('d',64),jsonb_build_array(jsonb_build_object('role','classdb','sha256',repeat('b',64))),
 '2026-10-06','RD1','00000000000000f1');
reset role;
select pg_temp.take('run');
select is(pg_temp.delta('run','migration_runs_open_must_be_0'),1,'a migration run left open is flagged');
update public.ops_settings set pay_locks_enabled=true where org_id='11111111-1111-4111-8111-111111111111';
select pg_temp.take('locks');
select is(pg_temp.val('locks','pay_locks_enabled_must_be_0'),1,'pay locks switched on are flagged');
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
select pg_temp.take('nosettings');
select is(array[pg_temp.val('nosettings','pay_locks_enabled_must_be_0'),pg_temp.val('nosettings','imports_enabled_must_be_0'),
  pg_temp.val('nosettings','sessions_unreported_over_48h')-pg_temp.val('bare','sessions_unreported_over_48h')],array[1,1,4],
 'with no ops_settings row both switches count as on, and without a cutover line the old meeting counts too');
select ok((select bool_and(jsonb_typeof(value)='number') from jsonb_each(current_setting('test.nosettings')::jsonb)),
 'after every fixture, the health check still returns numbers only');

select * from finish();
rollback;
