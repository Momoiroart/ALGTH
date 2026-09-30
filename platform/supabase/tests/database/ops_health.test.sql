begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(32);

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
create function pg_temp.delta2(p_name text, p_base text, p_key text) returns integer language sql as $t$
 select pg_temp.val(p_name,p_key)-pg_temp.val(p_base,p_key) $t$;
create function pg_temp.session(p_id text, p_class text, p_starts timestamptz, p_status text default 'scheduled', p_teacher text default 'b01',
 p_org uuid default '11111111-1111-4111-8111-111111111111') returns void language sql as $t$
 insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason)
 values(('00000000-0000-4000-8000-000000000'||p_id)::uuid,p_org,('00000000-0000-4000-8000-000000000'||p_class)::uuid,
  ('00000000-0000-4000-8000-000000000'||p_teacher)::uuid,p_starts,p_starts+interval '1 hour',p_status,case when p_status='cancelled' then 'Test reason' end) $t$;
create function pg_temp.log(p_session text, p_status text, p_submitted timestamptz default null, p_updated timestamptz default now(),
 p_author text default 'b01', p_org uuid default '11111111-1111-4111-8111-111111111111') returns void language sql as $t$
 insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at,updated_at)
 values(p_org,('00000000-0000-4000-8000-000000000'||p_session)::uuid,('00000000-0000-4000-8000-000000000'||p_author)::uuid,
  p_status,p_submitted,p_updated) $t$;
create function pg_temp.person(p_id text, p_org uuid, p_name text, p_status text, p_role text) returns void language plpgsql as $t$
begin
 insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at)
 values('00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-000000000'||p_id)::uuid,'authenticated','authenticated',
  'test.'||p_id||'@example.test','$2a$10$synthetic.hash.'||p_id,now(),now(),now());
 insert into public.profiles(id,org_id,display_name,status) values(('00000000-0000-4000-8000-000000000'||p_id)::uuid,p_org,p_name,p_status);
 insert into public.user_roles(user_id,org_id,role) values(('00000000-0000-4000-8000-000000000'||p_id)::uuid,p_org,p_role);
end $t$;
create function pg_temp.weekly(p_id text, p_status text, p_starts integer, p_ends integer, p_org uuid default '11111111-1111-4111-8111-111111111111',
 p_teacher text default 'b01') returns void language sql as $t$
 insert into public.classes(id,org_id,name,teacher_id,status,learning_platform,code,branch,weekly_pattern,starts_on,ends_on)
 values(('00000000-0000-4000-8000-000000000'||p_id)::uuid,p_org,'Test Class '||upper(p_id),('00000000-0000-4000-8000-000000000'||p_teacher)::uuid,
  p_status,'algonova','zz9'||p_id,'Test Branch','[{"day":1,"start":"10:00","minutes":90}]'::jsonb,public.bangkok_date(now())+p_starts,
  public.bangkok_date(now())+p_ends) $t$;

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

-- 3. A synthetic teacher who never signed in, an active parent (not a teacher), and weekly classes (days from today):
-- B11 active since -20; B12 paused; B13 starts +10; B14 active, its only coming meeting cancelled; B15 ends +3;
-- B16 starts +40; B17 ends +16 with its last meeting at +13 (its final week); B18 starts +3.
select pg_temp.person('b01','11111111-1111-4111-8111-111111111111','Test Teacher B01','active','teacher');
select pg_temp.person('b02','11111111-1111-4111-8111-111111111111','Test Parent B02','active','parent');
select pg_temp.weekly(id,status,starts,ends) from (values ('b11','active',-20,null::integer),('b12','paused',-20,null),('b13','active',10,null),
 ('b14','active',-20,null),('b15','active',-20,3),('b16','active',40,null),('b17','active',-20,16),('b18','active',3,null)) t(id,status,starts,ends);

-- 4. Meetings of B11 and their reports (1 hour each; now is the transaction start).
select pg_temp.session('c01','b11',now()-interval '3 days 2 hours');                       -- ended 3 days ago, no report
select pg_temp.session('c02','b11',now()-interval '3 days 4 hours');                       -- submitted 3 days ago
select pg_temp.log('c02','submitted',now()-interval '3 days');
select pg_temp.session('c03','b11',now()-interval '1 day 2 hours');                        -- ended a day ago, a fresh draft
select pg_temp.log('c03','draft');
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
select pg_temp.session('c12','b11',now()-interval '4 days 3 hours','cancelled');           -- returned, then cancelled
select pg_temp.log('c12','rejected',now()-interval '4 days');
select pg_temp.session('c13','b11',now()-interval '5 days 3 hours','cancelled');           -- an old draft, then cancelled
select pg_temp.log('c13','draft',null,now()-interval '3 days');
select pg_temp.session('c15','b11',(select cutover_at from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111')); -- at T exactly
select pg_temp.session('c16','b14',now()+interval '1 day 2 hours','cancelled');            -- B14's only coming meeting
select pg_temp.session('c17','b17',now()+interval '13 days');                              -- B17's last meeting, in its final week
select pg_temp.take('now');
select is(array[pg_temp.delta('now','reports_waiting'),pg_temp.delta('now','reports_waiting_over_48h'),
  pg_temp.delta('now','reports_returned'),pg_temp.delta('now','reports_draft_over_48h')],array[2,1,1,1],
 'reports: two waiting (one over 48 hours), one returned, one old draft; a fresh draft and the reports of cancelled meetings do not count');
select is(pg_temp.delta('now','sessions_unreported_over_48h'),4,
 'unreported after 48 hours: no report, a draft, a returned report and a meeting exactly at the cutover line count; submitted, approved, recent, cancelled and earlier meetings do not');
select is(array[pg_temp.delta('now','teachers_active'),pg_temp.delta('now','teachers_never_signed_in')],array[1,1],
 'the new teacher is active and has never signed in; an active parent is not a teacher');
select is(pg_temp.delta('now','classes_without_session_next_7d'),3,
 'no meeting in the next 7 days: B11, B14 (a cancelled meeting is none) and B17; paused B12, B13, B16 and B18 that start later, and B15 that ends within the window do not count');
select is(pg_temp.delta('now','classes_sessions_end_within_14d'),4,
 'running out within 14 days: B11, B13, B14 and B18; not B16 (starts in 40 days), B15 (ends first) or B17 (its last meeting is in its final week)');

-- 5. Scheduling closes the gaps.
select pg_temp.session('c10','b11',now()+interval '1 day');
select pg_temp.take('next');
select is(array[pg_temp.delta('next','classes_without_session_next_7d'),pg_temp.delta('next','classes_sessions_end_within_14d')],array[2,4],
 'a meeting tomorrow clears B11 from the 7-day count, but B11 still runs out within 14 days');
select pg_temp.session('c11','b11',now()+interval '20 days');
select pg_temp.take('later');
select is(pg_temp.delta('later','classes_sessions_end_within_14d'),3,'a meeting in 20 days leaves B13, B14 and B18 running out');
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

-- 7. Another school (Claude 30 Sep 03:13 R16 P3 #3): its teacher, classes, meetings, reports, roster pupil, open run
-- and switches change nothing in this school's counts.
insert into public.orgs(id,name) values('00000000-0000-4000-8000-000000000b90','Test Other School');
select pg_temp.person('b91','00000000-0000-4000-8000-000000000b90','Test Teacher B91','active','teacher');
select pg_temp.weekly('b92','active',-20,null,'00000000-0000-4000-8000-000000000b90','b91');
select pg_temp.session('c91','b92',now()-interval '3 days','scheduled','b91','00000000-0000-4000-8000-000000000b90');
select pg_temp.session('c92','b92',now()-interval '4 days','scheduled','b91','00000000-0000-4000-8000-000000000b90');
select pg_temp.log('c92','rejected',now()-interval '4 days',now()-interval '4 days','b91','00000000-0000-4000-8000-000000000b90');
select pg_temp.session('c93','b92',now()-interval '5 days','scheduled','b91','00000000-0000-4000-8000-000000000b90');
select pg_temp.log('c93','draft',null,now()-interval '3 days','b91','00000000-0000-4000-8000-000000000b90');
select pg_temp.session('c94','b92',now()-interval '6 days','scheduled','b91','00000000-0000-4000-8000-000000000b90');
select pg_temp.log('c94','submitted',now()-interval '6 days',now()-interval '6 days','b91','00000000-0000-4000-8000-000000000b90');
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000b95','authenticated','authenticated',
 'b0000000-0000-4000-8000-000000000b95@nologin.algorithmics.invalid','$2a$10$synthetic.hash.b95',null,null,null,now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000b95','00000000-0000-4000-8000-000000000b90','Test Pupil B95','roster_only');
insert into import_private.migration_runs(org_id,created_by,plan_sha256,ref_key_fingerprint,files,go_live,run_window)
values('00000000-0000-4000-8000-000000000b90','00000000-0000-4000-8000-000000000b91',repeat('e',64),'00000000000000f9',
 jsonb_build_array(jsonb_build_object('role','classdb','sha256',repeat('b',64))),'2026-10-06','RD1');
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled) values('00000000-0000-4000-8000-000000000b90',null,true,true);
select pg_temp.take('otherschool');
select is(current_setting('test.otherschool')::jsonb,current_setting('test.orphans')::jsonb,'nothing of another school counts here');

-- 8. An open migration run, then the switches by their effect.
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
  pg_temp.val('nosettings','sessions_unreported_over_48h')-pg_temp.val('bare','sessions_unreported_over_48h')],array[1,1,5],
 'with no ops_settings row both switches count as on, and without a cutover line the older meeting counts too');
select ok((select bool_and(jsonb_typeof(value)='number') from jsonb_each(current_setting('test.nosettings')::jsonb)),
 'after every fixture, the health check still returns numbers only');
select ok(pg_temp.val('nosettings','teachers_active')=pg_temp.val('base','teachers_active')+1,
 'the other school''s teacher never counts here');

-- 9. The edges (Claude 30 Sep 05:07 P3: boundary mutants survived). A fresh baseline with the cutover line 10 days ago.
-- A role in another school needs no case: user_roles' key (org_id, user_id) on profiles makes the role's school the
-- person's own.
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111',now()-interval '10 days',false,false);
select pg_temp.take('edge0');
-- Weekly classes of B01 (days from today): E01 ends +6, E02 ends +5, E03 meets at +6 days 12 hours, E04 starts +14,
-- E05 starts +15, E06 last meets at +13 days 23 hours, E07 at +14 days 1 hour, E08 ended yesterday (last met 20 days
-- ago), E09 meets at +3 days and its later meeting (+20 days 12 hours) is cancelled, E10 has no weekly slot.
select pg_temp.weekly(id,'active',starts,ends) from (values ('e01',-20,6),('e02',-20,5),('e03',-20,null::integer),('e04',14,null),('e05',15,null),
 ('e06',-20,null),('e07',-20,null),('e08',-40,-1),('e09',-20,null)) t(id,starts,ends);
insert into public.classes(id,org_id,name,teacher_id,status,learning_platform,code,branch,weekly_pattern,starts_on)
values('00000000-0000-4000-8000-000000000e10','11111111-1111-4111-8111-111111111111','Test Class E10','00000000-0000-4000-8000-000000000b01',
 'active','algonova','zz9e10','Test Branch','[]'::jsonb,public.bangkok_date(now())-20);
select pg_temp.session('e33','e03',now()+interval '6 days 12 hours');
select pg_temp.session('e36','e06',now()+interval '13 days 23 hours');
select pg_temp.session('e37','e07',now()+interval '14 days 1 hour');
select pg_temp.session('e38','e08',now()-interval '20 days');
select pg_temp.session('e39','e09',now()+interval '3 days');
select pg_temp.session('e3a','e09',now()+interval '20 days 12 hours','cancelled');
-- Meetings of B11 an hour long: E21 ended 59 hours ago with a draft saved 30 hours ago; E22 ended 69 hours ago with a
-- draft saved 50 hours ago; E23 ended 50 hours ago; E24 ended 30 hours ago.
select pg_temp.session('e21','b11',now()-interval '60 hours');
select pg_temp.log('e21','draft',null,now()-interval '30 hours');
select pg_temp.session('e22','b11',now()-interval '70 hours');
select pg_temp.log('e22','draft',null,now()-interval '50 hours');
select pg_temp.session('e23','b11',now()-interval '51 hours');
select pg_temp.session('e24','b11',now()-interval '31 hours');
-- A paused teacher (E41), and a paused author (E42) with a returned report and an old draft in a paused class.
select pg_temp.person('e41','11111111-1111-4111-8111-111111111111','Test Teacher E41','frozen','teacher');
select pg_temp.person('e42','11111111-1111-4111-8111-111111111111','Test Teacher E42','frozen','teacher');
select pg_temp.weekly('e11','paused',-20,null,'11111111-1111-4111-8111-111111111111','e42');
select pg_temp.session('e31','e11',now()-interval '4 days','scheduled','e42');
select pg_temp.log('e31','rejected',now()-interval '4 days',now()-interval '4 days','e42');
select pg_temp.session('e32','e11',now()-interval '5 days','scheduled','e42');
select pg_temp.log('e32','draft',null,now()-interval '3 days','e42');
select pg_temp.take('edge');
select is(pg_temp.delta2('edge','edge0','classes_without_session_next_7d'),3,
 '7-day edges: E01 (ends at +6) counts, E02 (ends at +5) does not, a meeting at +6 days 12 hours clears E03; E06 and E07 have none in 7 days');
select is(pg_temp.delta2('edge','edge0','classes_sessions_end_within_14d'),3,
 '14-day edges: E03, E04 (starts at +14) and E06 (last meeting under 14 days away) count; E05 (+15), E07 (over 14 days), E08 (ended) and E09 (a later cancelled meeting) do not');
select is(array[pg_temp.delta2('edge','edge0','reports_draft_over_48h'),pg_temp.delta2('edge','edge0','reports_returned')],array[1,0],
 'a draft saved 50 hours ago counts and one saved 30 hours ago does not; a paused author''s returned report and old draft do not');
select is(pg_temp.delta2('edge','edge0','sessions_unreported_over_48h'),5,
 'meetings that ended 59, 69 and 50 hours ago count, 30 hours ago does not; a paused author''s two meetings still count');
select is(array[pg_temp.delta2('edge','edge0','teachers_active'),pg_temp.delta2('edge','edge0','teachers_never_signed_in')],array[0,0],
 'paused teachers are neither active nor waiting to sign in');
select ok((select count(*) from public.classes where id='00000000-0000-4000-8000-000000000e10')=1,
 'the class without a weekly slot exists, and counted in neither class key above');

-- 10. More edges (Claude 30 Sep 07:10 P3: six boundary mutants survived). A fresh baseline; the classes belong to a new
-- synthetic teacher F09, so no meeting here can overlap one above. Days from today: F01 starts today, F02 tomorrow;
-- F03 meets only at +7 days 12 hours; F04 last meets at +4 days and ends at +11 (last + 7), F05 at +2 days and ends
-- at +8 (last + 6); F06 last met 8 days ago and ends today; F07 is an archived weekly class with no meeting.
select pg_temp.take('edge1');
select pg_temp.person('f09','11111111-1111-4111-8111-111111111111','Test Teacher F09','active','teacher');
select pg_temp.weekly(id,status,starts,ends,'11111111-1111-4111-8111-111111111111','f09') from (values ('f01','active',0,null::integer),
 ('f02','active',1,null),('f03','active',-20,null),('f04','active',-20,11),('f05','active',-20,8),('f06','active',-20,0),('f07','archived',-20,null))
 t(id,status,starts,ends);
select pg_temp.session('f33','f03',now()+interval '7 days 12 hours','scheduled','f09');
select pg_temp.session('f34','f04',now()+interval '4 days','scheduled','f09');
select pg_temp.session('f35','f05',now()+interval '2 days','scheduled','f09');
select pg_temp.session('f36','f06',now()-interval '8 days','scheduled','f09');
select pg_temp.take('edge2');
select is(pg_temp.delta2('edge2','edge1','classes_without_session_next_7d'),2,
 '7-day edges: F01 (starts today) and F03 (its only meeting at +7 days 12 hours) count; F02 (starts tomorrow), F04, F05, F06 (ends today) and the archived F07 do not');
select is(pg_temp.delta2('edge2','edge1','classes_sessions_end_within_14d'),5,
 '14-day edges: F01, F02, F03, F04 (ends at last + 7) and F06 (ends today) count; F05 (ends at last + 6) and the archived F07 do not');

select * from finish();
rollback;
