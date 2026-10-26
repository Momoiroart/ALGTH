begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(102);

-- Relief R6 (docs/MIGRATION_PLAN.md 7.1-7.3; K18, K21): ops_settings, the cutover line, the pay-lock and imports switches,
-- the algonova evidence flag and K18 session generation. Seed people: 1 admin A (+teacher), 2 teacher A, 3 other teacher,
-- 4 pupil A, 7 frozen admin (+teacher), 8 admin B (+teacher). Synthetic fixtures use ...096x ids, 'Test ...' names and
-- zz96x codes. Everything rolls back.
create temp table marks(label text primary key, id bigint);
insert into marks select 'settings',coalesce(max(id),0) from public.audit_log;

-- 1. Surface. history_enabled: the history switch, owner SQL only, default false (H0a 18f40626 / import run metadata 045b9bb0, Relief 6 Oct).
select is((select jsonb_object_agg(column_name,data_type||'|'||is_nullable||'|'||coalesce(column_default,'')) from information_schema.columns
 where table_schema='public' and table_name='ops_settings'),
 '{"org_id":"uuid|NO|","cutover_at":"timestamp with time zone|YES|","imports_enabled":"boolean|NO|false","history_enabled":"boolean|NO|false","pay_locks_enabled":"boolean|NO|false","report_reminder_enabled":"boolean|NO|false","real_data_marker":"text|YES|","updated_by":"uuid|YES|","updated_at":"timestamp with time zone|NO|now()"}'::jsonb,
 'ops_settings has the agreed columns, types and defaults (the three switches off by default)');
select col_is_pk('public','ops_settings','org_id','one row per school: org_id is the primary key');
select fk_ok('public','ops_settings','org_id','public','orgs','id','org_id references orgs');
select ok((select relrowsecurity from pg_class where oid='public.ops_settings'::regclass),'ops_settings has RLS enabled');
select is((select coalesce(string_agg(r||':'||p,',' order by r,p),'') from unnest(array['anon','authenticated','service_role']) r
 cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p where has_table_privilege(r,'public.ops_settings',p)),
 'authenticated:SELECT','only signed-in users may read ops_settings (RLS: admins); no client role may write it');
select ok(not exists(select 1 from unnest(array['anon','authenticated','service_role']) r
 where has_function_privilege(r,'public.ops_cutover_at(uuid)','execute') or has_function_privilege(r,'public.require_after_cutover(uuid,timestamptz)','execute')),
 'the cutover helpers are private');
select ok(has_function_privilege('authenticated','public.set_ops_settings(timestamptz,boolean)','execute')
 and not has_function_privilege('anon','public.set_ops_settings(timestamptz,boolean)','execute')
 and not has_function_privilege('service_role','public.set_ops_settings(timestamptz,boolean)','execute'),
 'set_ops_settings is for signed-in users only (it checks for an admin)');
select ok(has_function_privilege('service_role','public.generate_class_sessions_record(uuid,uuid,date,date,text,text,text[],date[],boolean)','execute')
 and not has_function_privilege('authenticated','public.generate_class_sessions_record(uuid,uuid,date,date,text,text,text[],date[],boolean)','execute')
 and not has_function_privilege('anon','public.generate_class_sessions_record(uuid,uuid,date,date,text,text,text[],date[],boolean)','execute'),
 'the K18 record function is for service_role only');
select ok(has_function_privilege('authenticated','public.generate_class_sessions(uuid,date,date,text,text,text[],date[],boolean)','execute')
 and not has_function_privilege('anon','public.generate_class_sessions(uuid,date,date,text,text,text[],date[],boolean)','execute')
 and not has_function_privilege('service_role','public.generate_class_sessions(uuid,date,date,text,text,text[],date[],boolean)','execute'),
 'the admin wrapper is for signed-in users only');
select is((select count(*)::integer from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
 ('ops_cutover_at','require_after_cutover','set_ops_settings','generate_class_sessions_record','generate_class_sessions',
  'save_teaching_log','submit_teaching_log','create_unscheduled_session','lock_pay_period','begin_import_upload','teaching_log_evidence')),11,
 'the five new and six replaced functions exist once each');
select is((select coalesce(string_agg(p.proname,',' order by p.proname),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
 ('ops_cutover_at','require_after_cutover','set_ops_settings','generate_class_sessions_record','generate_class_sessions',
  'save_teaching_log','submit_teaching_log','create_unscheduled_session','lock_pay_period','begin_import_upload','teaching_log_evidence')
 and (not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog'])),'',
 'every new or replaced function is a fixed-path security definer');
select is((select coalesce(string_agg(f||'/'||r,',' order by f,r),'') from (values ('save_teaching_log(uuid,text[],jsonb,integer,text,boolean,boolean)'),
  ('submit_teaching_log(uuid)'),('create_unscheduled_session(uuid,timestamptz,integer,uuid)'),('lock_pay_period(date)'),
  ('begin_import_upload(uuid,text,integer,text,text)'),('teaching_log_evidence(uuid)')) t(f)
 cross join unnest(array['anon','authenticated']) r where has_function_privilege(r,'public.'||f,'execute')<>(r='authenticated')),'',
 'the replaced functions keep their grants (signed-in users yes, anon no)');

-- 2. No row: behaviour exactly as before the migration.
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca960000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Test Class 961 cutover','00000000-0000-4000-8000-000000000002');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
 ('5e960000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2025-05-20 03:00Z','2025-05-20 04:00Z','{python-start}'),
 ('5e960000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2025-06-10 03:00Z','2025-06-10 04:00Z','{python-start}');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','2025-01-01 00:00Z');
select is((select count(*)::integer from public.ops_settings),0,'no school has a settings row by default (the demo DB)');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.begin_import_upload('e0960000-0000-4000-8000-000000000001','history.csv',10,'teaching_feedback_csv',repeat('0',64))$$,
 'without a row, an import upload still starts');
select lives_ok($$select public.lock_pay_period('1997-01-10')$$,'without a row, a pay period still locks');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('5e960000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'Synthetic note',false,false)$$,
 'without a row, a report for a past meeting still saves');
select lives_ok($$select public.create_unscheduled_session('ca960000-0000-4000-8000-000000000001','2025-05-21 03:00Z',60)$$,
 'without a row, a past unscheduled meeting is still recorded');
reset role;

-- 3. The settings row: admin read, no client writes, set_ops_settings.
select throws_ok($$insert into public.ops_settings(org_id,real_data_marker) values('22222222-2222-4222-8222-222222222222','staging')$$,'23514',null,
 'the marker accepts only real-data or production');
select lives_ok($$insert into public.ops_settings(org_id,imports_enabled,real_data_marker) values('11111111-1111-4111-8111-111111111111',true,'real-data')$$,
 'owner SQL switches imports on and sets the real-data marker');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
-- The reply is the whole row, so it now carries history_enabled, false (H0a 18f40626 / import run metadata 045b9bb0, Relief 6 Oct).
select is(public.set_ops_settings(null,true)-'updated_at',
 '{"org_id":"22222222-2222-4222-8222-222222222222","cutover_at":null,"imports_enabled":false,"history_enabled":false,"pay_locks_enabled":true,"report_reminder_enabled":false,"real_data_marker":null,"updated_by":"00000000-0000-4000-8000-000000000008"}'::jsonb,
 'set_ops_settings creates the first row of a school with imports off, history off and no marker');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select string_agg(org_id::text,',') from public.ops_settings),'11111111-1111-4111-8111-111111111111',
 'an admin reads only the settings of their own school');
select throws_ok(q,'42501',null,'an admin cannot '||label||' ops_settings directly') from (values
 ('insert',$q$insert into public.ops_settings(org_id) values('11111111-1111-4111-8111-111111111111')$q$),
 ('update',$q$update public.ops_settings set imports_enabled=false$q$),
 ('delete',$q$delete from public.ops_settings$q$)) t(label,q);
select throws_ok($$select public.set_ops_settings('2025-06-01 00:00+07',null)$$,'22023','Invalid settings','the pay-lock switch must be given');
-- history_enabled stays as the row has it (false) (H0a 18f40626 / import run metadata 045b9bb0, Relief 6 Oct).
select is(public.set_ops_settings('2025-06-01 00:00+07',false)-'updated_at',
 jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','cutover_at','2025-06-01 00:00+07'::timestamptz,'imports_enabled',true,
  'history_enabled',false,'pay_locks_enabled',false,'report_reminder_enabled',false,'real_data_marker','real-data','updated_by','00000000-0000-4000-8000-000000000001'),
 'set_ops_settings updates the cutover and the pay-lock switch and keeps imports_enabled and the marker');
reset role;
select is((select string_agg(concat_ws('|',actor_id,org_id,entity,entity_id,detail::text),',' order by id) from public.audit_log where action='ops.settings_changed' and id>(select id from marks where label='settings')),
 concat_ws('|','00000000-0000-4000-8000-000000000008','22222222-2222-4222-8222-222222222222','ops_settings','22222222-2222-4222-8222-222222222222',
  jsonb_build_object('cutover_at',null,'pay_locks_enabled',true)::text)||','||
 concat_ws('|','00000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ops_settings','11111111-1111-4111-8111-111111111111',
  jsonb_build_object('cutover_at','2025-06-01 00:00+07'::timestamptz,'pay_locks_enabled',false)::text),
 'each change writes one ops.settings_changed audit row with the actor and the two values only');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*)::integer from public.ops_settings),0,'a teacher reads no settings');
select throws_ok($$select public.set_ops_settings(null,true)$$,'42501','Admin required','a teacher cannot change the settings');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.set_ops_settings(null,true)$$,'42501','Admin required','a frozen admin cannot change the settings');
reset role;
set local role anon;
select throws_ok($$select * from public.ops_settings$$,'42501',null,'anonymous callers cannot read ops_settings');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role service_role;
select throws_ok(q,'42501',null,'the service role cannot '||label||' ops_settings') from (values
 ('read',$q$select * from public.ops_settings$q$),
 ('insert',$q$insert into public.ops_settings(org_id) values('22222222-2222-4222-8222-222222222222')$q$),
 ('update',$q$update public.ops_settings set pay_locks_enabled=true$q$),
 ('delete',$q$delete from public.ops_settings$q$)) t(label,q);
reset role;

-- 4. Cutover line (school A: 1 June 2025 00:00 Bangkok = 31 May 17:00Z). The 20 May meeting already has a draft (section 2).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.save_teaching_log('5e960000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'',false,false)$$,
 '22023','Meeting before cutover','a report for a meeting before the cutover is refused');
select throws_ok($$select public.submit_teaching_log((select id from public.teaching_logs where session_id='5e960000-0000-4000-8000-000000000001'))$$,
 '22023','Meeting before cutover','a draft for a meeting before the cutover cannot be submitted');
select lives_ok($$select public.save_teaching_log('5e960000-0000-4000-8000-000000000002','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'',false,false)$$,
 'a report for a meeting after the cutover saves');
select lives_ok($$select public.submit_teaching_log((select id from public.teaching_logs where session_id='5e960000-0000-4000-8000-000000000002'))$$,
 'and is submitted');
select throws_ok($$select public.create_unscheduled_session('ca960000-0000-4000-8000-000000000001','2025-05-25 03:00Z',60)$$,
 '22023','Meeting before cutover','an unscheduled meeting before the cutover is refused');
select lives_ok($$select public.create_unscheduled_session('ca960000-0000-4000-8000-000000000001','2025-05-31 17:00Z',60)$$,
 'an unscheduled meeting that starts exactly at the cutover is allowed');
select throws_ok($$select public.create_unscheduled_class_session('Test Class 961 urgent','2025-05-25 03:00Z',60)$$,
 '22023','Meeting before cutover','an urgent new class before the cutover is refused too');
reset role;
select is((select count(*)::integer from public.classes where name='Test Class 961 urgent'),0,'the refused urgent class was rolled back');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.set_ops_settings(null,false)$$,'an admin clears the cutover');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('5e960000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'',false,false)$$,
 'with the cutover cleared, the earlier meeting saves again');
reset role;

-- 5. Switches. School A: pay locks off (set above), imports on (owner SQL).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.lock_pay_period('1997-02-10')$$,'42501','Pay locks are off','pay locks off: an admin cannot lock a pay period');
select is((select count(*)::integer from public.pay_periods where org_id='11111111-1111-4111-8111-111111111111' and start_date='1997-02-01'),0,
 'the refused lock wrote no period');
select lives_ok($$select public.set_ops_settings(null,true)$$,'an admin switches pay locks on');
select lives_ok($$select public.lock_pay_period('1997-02-10')$$,'pay locks on: the period locks');
reset role;
update public.ops_settings set imports_enabled=false where org_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select throws_ok($$select public.begin_import_upload('e0960000-0000-4000-8000-000000000002','history.csv',10,'teaching_feedback_csv',repeat('1',64))$$,
 '42501','Imports are off','imports off: an upload cannot start');
reset role;
update public.ops_settings set imports_enabled=true where org_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select lives_ok($$select public.begin_import_upload('e0960000-0000-4000-8000-000000000003','history.csv',10,'teaching_feedback_csv',repeat('1',64))$$,
 'imports on: the upload starts');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select throws_ok($$select public.begin_import_upload('e0960000-0000-4000-8000-000000000004','history.csv',10,'teaching_feedback_csv',repeat('2',64))$$,
 '42501','Imports are off','a row made by set_ops_settings keeps imports off (switching them on is owner SQL only)');
reset role;

-- 6. Evidence: an algonova class leaves no activity on our platform.
insert into public.classes(id,org_id,name,teacher_id,learning_platform) values
 ('ca960000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Test Class 962 algonova','00000000-0000-4000-8000-000000000002','algonova'),
 ('ca960000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Test Class 963 ours','00000000-0000-4000-8000-000000000002','ours');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('5e960000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','2025-07-01 03:00Z','2025-07-01 04:00Z'),
 ('5e960000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','2025-07-02 03:00Z','2025-07-02 04:00Z');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004','2025-01-01 00:00Z'),
 ('11111111-1111-4111-8111-111111111111','ca960000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','2025-01-01 00:00Z');
-- Legacy imported rows are made as if they existed before 20261005174500 (H0 decision 13): the guard is off for this
-- one insert only (Relief, 5 Oct). A no-op where the guard does not exist yet; the test's rollback undoes it.
do $guard$ begin if exists(select 1 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log') then
 alter table public.teaching_logs disable trigger guard_retired_imported_log; end if; end $guard$;
insert into public.teaching_logs(id,org_id,author_id,status) values
 ('7e960000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported');
do $guard$ begin if exists(select 1 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log') then
 alter table public.teaching_logs enable always trigger guard_retired_imported_log; end if; end $guard$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('5e960000-0000-4000-8000-000000000003','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'',false,false)$$,
 'a teacher reports a meeting of an algonova class');
select lives_ok($$select public.save_teaching_log('5e960000-0000-4000-8000-000000000004','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'',false,false)$$,
 'and a meeting of a class on our platform');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(public.teaching_log_evidence((select id from public.teaching_logs where session_id='5e960000-0000-4000-8000-000000000003')),
 '{"matches":true,"flags":[],"marked_present":1,"active_present":0,"external_platform":true}'::jsonb,
 'an algonova class log gets neither activity flag and says external_platform true');
select is(public.teaching_log_evidence((select id from public.teaching_logs where session_id='5e960000-0000-4000-8000-000000000004')),
 '{"matches":false,"flags":["lessons-without-activity","present-without-activity"],"marked_present":1,"active_present":0,"external_platform":false}'::jsonb,
 'a class on our platform keeps both activity flags and says external_platform false');
select is(public.teaching_log_evidence('7e960000-0000-4000-8000-000000000001'),
 '{"matches":false,"flags":["no-session","no-attendance"],"marked_present":0,"active_present":0,"external_platform":false}'::jsonb,
 'a log without a meeting also carries external_platform false');
reset role;

-- 7. K18 generation. March 2099: Sun 1, Tue 3, Wed 4, Thu 5, Fri 6, Sat 7 ... Sun 22. Rooms: 961 active and private, 962 inactive.
-- Class 9611 (other teacher): Wed 09:00 90 min in room 961 and Sat 13:30 60 min, starts_on Mon 23 Feb, ends_on Sun 22 Mar.
-- Room 961 must be active, so it takes the catalog name Z8; the seeded Z8 steps aside (inactive) inside this rolled-back test.
update public.rooms set active=false,name='Test Seeded Z8' where org_id='11111111-1111-4111-8111-111111111111' and name='Z8';
insert into public.rooms(id,org_id,name,branch,capacity,active) values
 ('b0960000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Z8','Online',8,true),
 ('b0960000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Test Room 962','',8,false);
insert into public.classes(id,org_id,name,teacher_id,status,code,weekly_pattern,starts_on,ends_on) values
 ('ca960000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','Test Class 9611','00000000-0000-4000-8000-000000000003','active','zz961',
  '[{"day":3,"start":"09:00","minutes":90,"room_id":"b0960000-0000-4000-8000-000000000001"},{"day":6,"start":"13:30","minutes":60}]','2099-02-23','2099-03-22'),
 ('ca960000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','Test Class 9612','00000000-0000-4000-8000-000000000003','active','zz962',
  '[{"day":3,"start":"10:00","minutes":60},{"day":5,"start":"10:00","minutes":60}]',null,null),
 ('ca960000-0000-4000-8000-000000000013','11111111-1111-4111-8111-111111111111','Test Class 9613','00000000-0000-4000-8000-000000000002','active','zz963',
  '[{"day":3,"start":"09:30","minutes":60,"room_id":"b0960000-0000-4000-8000-000000000001"},{"day":4,"start":"09:00","minutes":60,"room_id":"b0960000-0000-4000-8000-000000000002"}]',null,null),
 ('ca960000-0000-4000-8000-000000000014','11111111-1111-4111-8111-111111111111','Test Class 9614','00000000-0000-4000-8000-000000000002','active','zz964',
  '[{"day":2,"start":"09:00","minutes":90},{"day":2,"start":"10:00","minutes":60}]',null,null),
 ('ca960000-0000-4000-8000-000000000015','11111111-1111-4111-8111-111111111111','Test Class 9615','00000000-0000-4000-8000-000000000002','paused','zz965',
  '[{"day":1,"start":"09:00","minutes":60}]',null,null),
 ('ca960000-0000-4000-8000-000000000016','11111111-1111-4111-8111-111111111111','Test Class 9616','00000000-0000-4000-8000-000000000007','active','zz966',
  '[{"day":1,"start":"09:00","minutes":60}]',null,null),
 ('ca960000-0000-4000-8000-000000000017','11111111-1111-4111-8111-111111111111','Test Class 9617','00000000-0000-4000-8000-000000000002','active','zz967',
  (select jsonb_agg(jsonb_build_object('day',d,'start','08:00','minutes',60,'room_id','b0960000-0000-4000-8000-000000000002') order by d) from generate_series(1,7) d),null,null);
update public.ops_settings set cutover_at='2099-03-01 00:00+07' where org_id='11111111-1111-4111-8111-111111111111';

-- Who may generate.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.generate_class_sessions_record('00000000-0000-4000-8000-000000000001','ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true)$$,
 '42501',null,'even an admin browser session cannot call the record function');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31')$$,'42501','Admin access denied','the wrapper refuses a teacher');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31')$$,'42501','Admin access denied','the wrapper refuses a frozen admin');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role service_role;
select throws_ok($$select public.generate_class_sessions_record('00000000-0000-4000-8000-000000000002','ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true)$$,
 '42501','Admin access denied','the record function re-checks the actor: a teacher is refused');
select throws_ok($$select public.generate_class_sessions_record('00000000-0000-4000-8000-000000000008','ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true)$$,
 '42501','Class access denied','an admin of another school cannot generate for this class');
select throws_ok($$select public.generate_class_sessions_record(null,'ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true)$$,
 '42501','Admin access denied','a missing actor is refused');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.generate_class_sessions('ca960000-0000-4000-8000-000000000015','2099-03-01','2099-03-31')$$,'42501','Class access denied','a paused class is refused');
select is((select count(*)::integer from public.sessions where class_id='ca960000-0000-4000-8000-000000000015'),0,'nothing is created for the paused class');
select throws_ok($$select public.generate_class_sessions('ca960000-0000-4000-8000-000000000016','2099-03-01','2099-03-31')$$,'22023','Teacher unavailable',
 'a class whose teacher is not active is refused');
select throws_ok(format($$select public.generate_class_sessions('ca960000-0000-4000-8000-000000000011',%s)$$,args),'22023','Invalid schedule','generation refuses '||label) from (values
 ('a missing start date',$a$null,'2099-03-31'$a$),
 ('an end before the start',$a$'2099-03-31','2099-03-01'$a$),
 ('a span over 366 days',$a$'2099-01-01','2100-01-03'$a$),
 ('an unknown session kind',$a$'2099-03-01','2099-03-31','lecture'$a$),
 ('an unknown pay kind',$a$'2099-03-01','2099-03-31','weekly','bonus'$a$),
 ('five course levels',$a$'2099-03-01','2099-03-31','weekly','regular','{a,b,c,d,e}'$a$),
 ('a course level in capitals',$a$'2099-03-01','2099-03-31','weekly','regular','{Python}'$a$),
 ('missing skip dates',$a$'2099-03-01','2099-03-31','weekly','regular','{}',null$a$),
 ('a missing dry-run flag',$a$'2099-03-01','2099-03-31','weekly','regular','{}','{}',null$a$)) t(label,args);
select lives_ok($$select public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-01-01','2100-01-02','weekly','regular','{}','{}',true)$$,
 'a span of exactly 366 days is accepted');

-- The window, through dry runs: p_from/p_to, then starts_on without a cutover, then a cutover in the middle of a day.
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-03-10','2099-03-19','weekly','regular','{}','{}',true),
 '{"created":3,"skipped":0,"closed_days":0,"clashes":[],"clash_count":0,"dry_run":true}'::jsonb,'p_from and p_to bound the window (Wed 11, Sat 14, Wed 18)');
reset role;
update public.ops_settings set cutover_at=null where org_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true),
 '{"created":8,"skipped":0,"closed_days":0,"clashes":[],"clash_count":0,"dry_run":true}'::jsonb,'without a cutover the window runs from starts_on to ends_on (Wed 25 Feb to Sat 21 Mar)');
reset role;
update public.ops_settings set cutover_at='2099-03-04 09:30+07' where org_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true),
 '{"created":5,"skipped":0,"closed_days":0,"clashes":[],"clash_count":0,"dry_run":true}'::jsonb,'a slot that starts before the cutover instant (Wed 4 at 09:00, cutover 09:30) is not generated');
reset role;
update public.ops_settings set cutover_at='2099-03-01 00:00+07' where org_id='11111111-1111-4111-8111-111111111111';

-- A dry run, then the real run with the same arguments: cutover 1 Mar, ends_on 22 Mar, 14 Mar closed (28 Feb is outside).
insert into marks select 'dry',coalesce(max(id),0) from public.audit_log;
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{python-start}','{2099-03-14,2099-02-28}',true),
 '{"created":5,"skipped":0,"closed_days":1,"clashes":[],"clash_count":0,"dry_run":true}'::jsonb,'a dry run reports what it would create and the closed slot');
reset role;
select is((select count(*)::integer from public.sessions where class_id='ca960000-0000-4000-8000-000000000011'),0,'the dry run created no meeting');
select is((select count(*)::integer from public.audit_log where id>(select id from marks where label='dry')),0,'the dry run left no audit row');
insert into marks select 'real',coalesce(max(id),0) from public.audit_log;
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{python-start}','{2099-03-14,2099-02-28}'),
 '{"created":5,"skipped":0,"closed_days":1,"clashes":[],"clash_count":0,"dry_run":false}'::jsonb,'the real run creates the same five meetings');
reset role;
select is((select string_agg(to_char(starts_at at time zone 'Asia/Bangkok','YYYY-MM-DD Dy HH24:MI')||'-'||to_char(ends_at at time zone 'Asia/Bangkok','HH24:MI')
  ||' '||coalesce(room_id::text,'no room'),', ' order by starts_at) from public.sessions where class_id='ca960000-0000-4000-8000-000000000011'),
 '2099-03-04 Wed 09:00-10:30 b0960000-0000-4000-8000-000000000001, 2099-03-07 Sat 13:30-14:30 no room, 2099-03-11 Wed 09:00-10:30 b0960000-0000-4000-8000-000000000001, '||
 '2099-03-18 Wed 09:00-10:30 b0960000-0000-4000-8000-000000000001, 2099-03-21 Sat 13:30-14:30 no room',
 'exactly the slots from the cutover to ends_on without the closed day, in Bangkok time and in the slot rooms');
select is((select count(*)::integer from public.sessions where class_id='ca960000-0000-4000-8000-000000000011' and org_id='11111111-1111-4111-8111-111111111111'
  and teacher_id='00000000-0000-4000-8000-000000000003' and kind='weekly' and pay_kind='regular' and course_levels='{python-start}' and status='scheduled'
  and not unscheduled and created_by is null and not room_shared),5,
 'every meeting has the class teacher, kind, pay kind and course levels, and is a plain scheduled meeting');
select is((select string_agg(concat_ws('|',actor_id,org_id,entity,entity_id,detail::text),',') from public.audit_log
  where id>(select id from marks where label='real') and action='sessions.generated'),
 concat_ws('|','00000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','classes','ca960000-0000-4000-8000-000000000011',
  jsonb_build_object('created',5,'skipped',0,'clash_count',0,'from','2099-03-01','to','2099-03-22')::text),
 'one sessions.generated audit row: the admin, the class, counts and dates only');
select is((select count(*)::integer from public.audit_log where id>(select id from marks where label='real') and entity='sessions' and action='insert'),5,
 'the sessions trigger still audits each new meeting');

-- Re-run after cancelling one meeting: nothing new, a cancelled meeting is never recreated.
update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation'
 where class_id='ca960000-0000-4000-8000-000000000011' and starts_at='2099-03-11 02:00Z';
insert into marks select 'rerun',coalesce(max(id),0) from public.audit_log;
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{python-start}','{2099-03-14,2099-02-28}'),
 '{"created":0,"skipped":5,"closed_days":1,"clashes":[],"clash_count":0,"dry_run":false}'::jsonb,'a re-run creates nothing and skips all five, the cancelled one included');
reset role;
select is((select count(*)::integer from public.sessions where class_id='ca960000-0000-4000-8000-000000000011'),5,'the cancelled meeting was not recreated');
select is((select count(*)::integer from public.audit_log where id>(select id from marks where label='rerun')),0,'a run that creates nothing writes no audit row');

-- Clashes. Class 9612 (same teacher): Wed 10:00 overlaps 9611's Wed 4 meeting; Wed 11 is free (9611's is cancelled).
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000012','2099-03-01','2099-03-12','weekly','regular','{}','{}',true),
 '{"created":2,"skipped":0,"closed_days":0,"clashes":[{"date":"2099-03-04","start":"10:00","type":"teacher","other_code":"zz961"}],"clash_count":1,"dry_run":true}'::jsonb,
 'a dry run reports the teacher double-booking with the other class code');
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000012','2099-03-01','2099-03-12'),
 '{"created":2,"skipped":0,"closed_days":0,"clashes":[{"date":"2099-03-04","start":"10:00","type":"teacher","other_code":"zz961"}],"clash_count":1,"dry_run":false}'::jsonb,
 'the real run reports the same clash and creates the free meetings');
reset role;
select is((select string_agg(to_char(starts_at at time zone 'Asia/Bangkok','YYYY-MM-DD HH24:MI'),', ' order by starts_at) from public.sessions
  where class_id='ca960000-0000-4000-8000-000000000012'),'2099-03-06 10:00, 2099-03-11 10:00',
 'the clashing slot was not created; the free one and the one beside a cancelled meeting were');
-- Class 9613 (teacher A): Wed 09:30 in room 961 (taken by 9611 on Wed 4) and Thu 09:00 in inactive room 962.
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000013','2099-03-01','2099-03-07'),
 '{"created":0,"skipped":0,"closed_days":0,"clashes":[{"date":"2099-03-04","start":"09:30","type":"room","other_code":"zz961"},{"date":"2099-03-05","start":"09:00","type":"room_unavailable","other_code":null}],"clash_count":2,"dry_run":false}'::jsonb,
 'a room double-booking and an inactive room are reported as clashes, in date order');
reset role;
select is((select count(*)::integer from public.sessions where class_id='ca960000-0000-4000-8000-000000000013'),0,'nothing was created for those slots');
-- Class 9614: two overlapping Tuesday slots. The dry run sees its own first slot, exactly as the real run does.
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000014','2099-03-01','2099-03-07','weekly','regular','{}','{}',true),
 '{"created":1,"skipped":0,"closed_days":0,"clashes":[{"date":"2099-03-03","start":"10:00","type":"teacher","other_code":"zz964"}],"clash_count":1,"dry_run":true}'::jsonb,
 'a dry run reports a clash between two slots of the same run');
reset role;
select is((select count(*)::integer from public.sessions where class_id='ca960000-0000-4000-8000-000000000014'),0,'and writes nothing');
set local role authenticated;
select is(public.generate_class_sessions('ca960000-0000-4000-8000-000000000014','2099-03-01','2099-03-07'),
 '{"created":1,"skipped":0,"closed_days":0,"clashes":[{"date":"2099-03-03","start":"10:00","type":"teacher","other_code":"zz964"}],"clash_count":1,"dry_run":false}'::jsonb,
 'the real run matches the dry run');
reset role;
-- Class 9617: every day at 08:00 in the inactive room, 1 Mar to 31 Oct = 245 clashes.
create temp table capped as select public.generate_class_sessions('ca960000-0000-4000-8000-000000000017','2099-03-01','2099-10-31') r;
select is((select jsonb_build_array(r->'created',r->'clash_count',jsonb_array_length(r->'clashes')) from capped),'[0,245,200]'::jsonb,
 'clash_count counts every clash; the list stops at 200');
select is((select jsonb_build_array(r->'clashes'->0->>'date',r->'clashes'->199->>'date',r->'clashes'->0->>'type') from capped),
 '["2099-03-01","2099-09-16","room_unavailable"]'::jsonb,'the list keeps the earliest 200');
select ok((select bool_and(a collate "C"<=b collate "C") from (select (x->>'date')||(x->>'start') a,lead((x->>'date')||(x->>'start')) over (order by n) b
  from capped,jsonb_array_elements(r->'clashes') with ordinality e(x,n)) t where b is not null),'the clashes are ordered by date and start');
-- The service role runs the record function for an admin actor (the Edge path).
select set_config('request.jwt.claim.sub','',true);
set local role service_role;
select is(public.generate_class_sessions_record('00000000-0000-4000-8000-000000000001','ca960000-0000-4000-8000-000000000011','2099-02-01','2099-12-31','weekly','regular','{}','{}',true),
 '{"created":1,"skipped":5,"closed_days":0,"clashes":[],"clash_count":0,"dry_run":true}'::jsonb,
 'the service role path works for an admin actor (without closed days, Sat 14 would be created)');
reset role;

select * from finish();
rollback;
