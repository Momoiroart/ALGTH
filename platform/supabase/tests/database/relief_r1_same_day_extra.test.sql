begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(62);

-- Relief R1: same-day extra meetings (20261002123000_same_day_extra_meetings.sql) with the active-class round in
-- 20261002153000_pay_course_recovery.sql, withdrawal of an extra (withdraw_unscheduled_session), and round 2's
-- refusal to move an extra with move_my_session (20261002170000_pay_recovery_scope_and_extra_moves.sql, section 8).
-- Dedicated synthetic teachers keep every case independent of the rolling demo schedule:
--   5de001 own/paused classes, 5de002 busy at the slot, 5de003 holds the private room at the slot,
--   5de004 room cases, 5de005 new class, 5de006 rolling cap, 5de007 late-night meeting,
--   5de008 moves a planned extra, 5de009 moves ordinary meetings, 5de010 moves recorded extras.
-- The planning RPCs compare with the actual clock, so the slot is computed from clock_timestamp(): halfway between
-- now and the next Bangkok midnight (always later today). Do not run this file in the last seconds before Bangkok
-- midnight. Everything, including the auth/profile/role rows, rolls back.
create temporary table extra_clock as
select checked, midnight, checked+(midnight-checked)/2 as slot,
 greatest(checked+(midnight-checked)/2, midnight-interval '1 minute') as late
from (select c as checked,(date_trunc('day',c at time zone 'Asia/Bangkok')+interval '1 day') at time zone 'Asia/Bangkok' as midnight
 from (select clock_timestamp() as c) x) y;
grant select on extra_clock to authenticated;
create temporary table extra_result as select ''::text as label, s.* from public.sessions s with no data;
grant select,insert on extra_result to authenticated;

insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000005de00'||n)::uuid,'authenticated','authenticated','same-day-extra-'||n||'@example.test','{}','{}',now(),now()
from generate_series(1,7) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-0000005de00'||n)::uuid,'11111111-1111-4111-8111-111111111111','Synthetic extra teacher '||n,'active'
from generate_series(1,7) n;
insert into public.user_roles(user_id,org_id,role)
select ('00000000-0000-4000-8000-0000005de00'||n)::uuid,'11111111-1111-4111-8111-111111111111','teacher'
from generate_series(1,7) n;
-- Active rooms come from the fixed school catalog (rooms_active_catalog): PK4 is the private room, SY3 the shared one.
-- Only the closed room is a synthetic legacy row, which the catalog allows while inactive.
update public.rooms set capacity=8,allow_shared=(name='SY3'),active=true
where org_id='11111111-1111-4111-8111-111111111111' and name in ('PK4','SY3');
create temporary table extra_room as
select case name when 'PK4' then 'private' else 'shared' end as label,id from public.rooms
where org_id='11111111-1111-4111-8111-111111111111' and name in ('PK4','SY3');
grant select on extra_room to authenticated;
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared,active) values
 ('705de000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Synthetic extra closed room','Samyan',8,false,false);
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca5de000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic extra own class','00000000-0000-4000-8000-0000005de001','active'),
 ('ca5de000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic extra paused class','00000000-0000-4000-8000-0000005de001','paused'),
 ('ca5de000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Synthetic extra busy class','00000000-0000-4000-8000-0000005de002','active'),
 ('ca5de000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','Synthetic extra room holder class','00000000-0000-4000-8000-0000005de003','active'),
 ('ca5de000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','Synthetic extra room class','00000000-0000-4000-8000-0000005de004','active'),
 ('ca5de000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','Synthetic extra capped class','00000000-0000-4000-8000-0000005de006','active'),
 ('ca5de000-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','Synthetic extra late class','00000000-0000-4000-8000-0000005de007','active');
-- Own class history: an older and the latest normal meeting, then a later (cancelled) urgent claim that must not be
-- used as the template.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,unscheduled,created_by,status,cancel_reason) values
 ('5e5de000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca5de000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000005de001','2026-01-05 03:00Z','2026-01-05 04:00Z','weekly','regular','{python-start}',false,null,'scheduled',null),
 ('5e5de000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca5de000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000005de001','2026-02-02 03:00Z','2026-02-02 04:30Z','intensive','regular','{python-pro,front-end}',false,null,'scheduled',null),
 ('5e5de000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca5de000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000005de001','2026-03-02 03:00Z','2026-03-02 04:00Z','private','CUD','{}',true,'00000000-0000-4000-8000-0000005de001','cancelled','Synthetic withdrawn claim');
-- At the slot: teacher 5de002 teaches in the shared room (slot-30m..slot+30m); teacher 5de003 holds the private room
-- (slot..slot+60m).
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
select '5e5de000-0000-4000-8000-000000000004'::uuid,'11111111-1111-4111-8111-111111111111'::uuid,'ca5de000-0000-4000-8000-000000000003'::uuid,
 (select id from extra_room where label='shared'),'00000000-0000-4000-8000-0000005de002'::uuid,slot-interval '30 minutes',slot+interval '30 minutes' from extra_clock
union all
select '5e5de000-0000-4000-8000-000000000005'::uuid,'11111111-1111-4111-8111-111111111111'::uuid,'ca5de000-0000-4000-8000-000000000004'::uuid,
 (select id from extra_room where label='private'),'00000000-0000-4000-8000-0000005de003'::uuid,slot,slot+interval '60 minutes' from extra_clock;
-- Teacher 5de006 already made twenty urgent claims within the rolling day (all withdrawn).
insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,unscheduled,created_by,status,cancel_reason)
select '11111111-1111-4111-8111-111111111111','ca5de000-0000-4000-8000-000000000006','00000000-0000-4000-8000-0000005de006',
 '2026-01-01 03:00Z'::timestamptz+w*interval '1 day','2026-01-01 04:00Z'::timestamptz+w*interval '1 day',true,
 '00000000-0000-4000-8000-0000005de006','cancelled','Synthetic cap fixture'
from generate_series(1,20) w;

-- 1. Surface: fixed-path definers, signed-in callers only (the round's CREATE OR REPLACE keeps the grant).
select ok((select count(*)=2 and bool_and(p.prosecdef and p.proconfig=array['search_path=pg_catalog']) from pg_proc p
  where p.oid in ('public.schedule_extra_session(uuid,timestamptz,integer,uuid)'::regprocedure,
   'public.schedule_extra_class_session(text,timestamptz,integer,uuid)'::regprocedure)),
 'both planning RPCs are fixed-path security definers');
select ok(has_function_privilege('authenticated','public.schedule_extra_session(uuid,timestamptz,integer,uuid)','execute')
  and has_function_privilege('authenticated','public.schedule_extra_class_session(text,timestamptz,integer,uuid)','execute')
  and not has_function_privilege('anon','public.schedule_extra_session(uuid,timestamptz,integer,uuid)','execute')
  and not has_function_privilege('anon','public.schedule_extra_class_session(text,timestamptz,integer,uuid)','execute')
  and not has_function_privilege('service_role','public.schedule_extra_session(uuid,timestamptz,integer,uuid)','execute')
  and not has_function_privilege('service_role','public.schedule_extra_class_session(text,timestamptz,integer,uuid)','execute'),
 'signed-in callers may plan extras; anon and service_role may not');

-- 2. Who may plan, and for which class.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000001',(select slot from extra_clock),60)$$,
 '42501','Teacher required','a student cannot plan an extra meeting');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.schedule_extra_class_session('Synthetic parent class',(select slot from extra_clock),60)$$,
 '42501','Teacher required','a parent cannot plan an extra meeting for a new class');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de001',true);
set local role authenticated;
select throws_ok($$select public.schedule_extra_session('c1000000-0000-4000-8000-000000000002',(select slot from extra_clock),60)$$,
 '42501','Class access denied','another teacher''s class is refused');
select throws_ok($$select public.schedule_extra_session('c2000000-0000-4000-8000-000000000001',(select slot from extra_clock),60)$$,
 '42501','Class access denied','another school''s class is refused');
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000002',(select slot from extra_clock),60)$$,
 '42501','Class access denied','the teacher''s own paused class is refused: planned extras need an active class');
select lives_ok($$select public.create_unscheduled_session('ca5de000-0000-4000-8000-000000000002','2026-04-06 03:00Z',60)$$,
 'retrospective reporting keeps its paused-class access');

-- 3. Only a start later today (Bangkok), at or after the actual clock.
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000001',(select slot+interval '1 day' from extra_clock),60)$$,
 '22023','Extra session must start today at or after now','the same time tomorrow is refused');
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000001',(select midnight from extra_clock),60)$$,
 '22023','Extra session must start today at or after now','a start at the next Bangkok midnight is refused');
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000001',clock_timestamp()-interval '1 minute',60)$$,
 '22023','Extra session must start today at or after now','a start that has already passed is refused');
select throws_ok($$select public.create_unscheduled_session('ca5de000-0000-4000-8000-000000000001',(select slot from extra_clock),60)$$,
 '22023','Session has not started','the retrospective route is unchanged: it still refuses a start later today');
select lives_ok($$insert into extra_result select 'own',* from public.schedule_extra_session('ca5de000-0000-4000-8000-000000000001',(select slot from extra_clock),60)$$,
 'the teacher plans an extra meeting later today for their own active class');
reset role;
select is((select row(class_id,teacher_id,created_by,unscheduled,status,starts_at,ends_at,room_id,kind,pay_kind,course_levels)::text
  from public.sessions where id=(select id from extra_result where label='own')),
 (select row('ca5de000-0000-4000-8000-000000000001'::uuid,'00000000-0000-4000-8000-0000005de001'::uuid,'00000000-0000-4000-8000-0000005de001'::uuid,
  true,'scheduled',slot,slot+interval '60 minutes',null::uuid,'intensive','regular','{python-pro,front-end}'::text[])::text from extra_clock),
 'the extra is a scheduled, unscheduled-marked meeting that copies the latest normal meeting''s kind, pay kind and levels');
select is((select count(*)::integer from public.teaching_logs where session_id=(select id from extra_result where label='own')),0,
 'planning writes no teaching report, so no attendance or pay either');

-- 4. Conflicts keep the existing exclusions (23P01).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de002',true);
set local role authenticated;
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000003',(select slot from extra_clock),60)$$,
 '23P01','conflicting key value violates exclusion constraint "sessions_teacher_free"','an extra that overlaps the teacher''s other meeting is refused');
select throws_ok($$select public.withdraw_unscheduled_session((select id from extra_result where label='own'))$$,
 '42501','Session unavailable','another teacher cannot withdraw the extra');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de004',true);
set local role authenticated;
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000005',(select slot+interval '15 minutes' from extra_clock),30,(select id from extra_room where label='private'))$$,
 '23P01','conflicting key value violates exclusion constraint "sessions_room_free"','an extra in an exclusive room that is already booked is refused');
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000005',(select slot from extra_clock),30,'705de000-0000-4000-8000-000000000003')$$,
 '22023','Room unavailable','an inactive room is refused');
select lives_ok($$insert into extra_result select 'shared',* from public.schedule_extra_session('ca5de000-0000-4000-8000-000000000005',(select slot from extra_clock),30,(select id from extra_room where label='shared'))$$,
 'an admin-approved shared room may hold the extra alongside another meeting');
reset role;
select is((select room_shared from public.sessions where id=(select id from extra_result where label='shared')),true,
 'the existing trigger derives the shared flag from the room');

-- 5. The rolling cap shared with retrospective urgent meetings, and a late meeting that ends after midnight.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de006',true);
set local role authenticated;
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000006',(select slot from extra_clock),60)$$,
 '22023','Too many unscheduled sessions today','twenty urgent claims in the rolling day block an extra, even withdrawn ones');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de007',true);
set local role authenticated;
select lives_ok($$insert into extra_result select 'late',* from public.schedule_extra_session('ca5de000-0000-4000-8000-000000000007',(select late from extra_clock),60)$$,
 'a meeting that starts later today may run past midnight');
reset role;
select ok((select public.bangkok_date(s.starts_at)=public.bangkok_date(c.checked) and s.ends_at>c.midnight
  from public.sessions s cross join extra_clock c where s.id=(select id from extra_result where label='late')),
 'the late extra starts today and ends after the next Bangkok midnight');

-- 6. An extra for a new class: one atomic class + meeting; refusals leave no class behind.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de005',true);
set local role authenticated;
select lives_ok($$insert into extra_result select 'new',* from public.schedule_extra_class_session('  Synthetic extra new class  ',(select slot from extra_clock),45)$$,
 'a teacher plans an extra meeting later today for a new class');
reset role;
select is((select row(name,teacher_id,status,needs_admin_review)::text from public.classes where id=(select class_id from extra_result where label='new')),
 row('Synthetic extra new class','00000000-0000-4000-8000-0000005de005'::uuid,'active',true)::text,
 'the new class is the teacher''s, active and waiting for admin review');
select is((select row(teacher_id,created_by,unscheduled,status,starts_at,ends_at,room_id,kind,pay_kind,course_levels)::text
  from public.sessions where id=(select id from extra_result where label='new')),
 (select row('00000000-0000-4000-8000-0000005de005'::uuid,'00000000-0000-4000-8000-0000005de005'::uuid,true,'scheduled',
  slot,slot+interval '45 minutes',null::uuid,'group','regular','{}'::text[])::text from extra_clock),
 'its meeting is a scheduled extra with the default kind, regular pay and no levels');
select is((select count(*)::integer from public.audit_log where action='class.urgent_created' and entity='classes'
  and entity_id=(select class_id::text from extra_result where label='new') and actor_id='00000000-0000-4000-8000-0000005de005'
  and detail @> jsonb_build_object('session_id',(select id from extra_result where label='new'))),1,
 'the class creation is audited once, with its meeting');
set local role authenticated;
select throws_ok($$select public.schedule_extra_class_session('Synthetic extra tomorrow class',(select slot+interval '1 day' from extra_clock),45)$$,
 '22023','Extra session must start today at or after now','a new class meeting tomorrow is refused');
select throws_ok($$select public.schedule_extra_class_session('Synthetic extra clash class',(select slot+interval '15 minutes' from extra_clock),45)$$,
 '23P01','conflicting key value violates exclusion constraint "sessions_teacher_free"','a new class meeting that overlaps the teacher''s extra is refused');
reset role;
select is((select count(*)::integer from public.classes where teacher_id='00000000-0000-4000-8000-0000005de005'),1,
 'the refused new-class requests leave no class behind');

-- 7. Withdrawal by the teacher who planned it: allowed before the meeting starts and with only a draft;
-- refused once a report is submitted. submit_teaching_log needs the meeting to have ended, which a future
-- extra cannot reach inside this transaction, so the submitted report is a fixture of that later state.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de001',true);
set local role authenticated;
select lives_ok($$select public.withdraw_unscheduled_session((select id from extra_result where label='own'))$$,
 'the teacher withdraws their extra before it starts');
reset role;
select is((select row(status,cancel_reason,starts_at>clock_timestamp())::text from public.sessions where id=(select id from extra_result where label='own')),
 row('cancelled','Withdrawn by teacher',true)::text,'the withdrawn extra stays as cancelled history, still before its start');
insert into public.teaching_logs(org_id,session_id,author_id,status)
select '11111111-1111-4111-8111-111111111111',id,'00000000-0000-4000-8000-0000005de004','draft' from extra_result where label='shared';
insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at)
select '11111111-1111-4111-8111-111111111111',id,'00000000-0000-4000-8000-0000005de005','submitted',now() from extra_result where label='new';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de004',true);
set local role authenticated;
select lives_ok($$select public.withdraw_unscheduled_session((select id from extra_result where label='shared'))$$,
 'a draft report does not block withdrawal');
reset role;
select is((select l.status||'/'||s.status from public.teaching_logs l join public.sessions s on s.id=l.session_id
  where s.id=(select id from extra_result where label='shared')),'draft/cancelled','the extra is cancelled and its draft is kept');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de005',true);
set local role authenticated;
select throws_ok($$select public.withdraw_unscheduled_session((select id from extra_result where label='new'))$$,
 '42501','Session has a submitted log','once its report is submitted the extra cannot be withdrawn');
reset role;
select is((select status from public.sessions where id=(select id from extra_result where label='new')),'scheduled',
 'the reported extra stays scheduled');

-- 8. Round 2 (20261002170000_pay_recovery_scope_and_extra_moves.sql; Relief 16:43 item 6, GPT 17:11 DONE): an extra,
-- planned or recorded, can no longer be moved with move_my_session (the teacher's seven-day path), so it can neither
-- reach another day nor move while its class is paused. GPT took the review's 'refuse those moves' option: every move
-- of an extra is refused (42501 'Extra meetings cannot be moved'), even later the same day for an active class; the
-- teacher withdraws the extra and plans it again instead. Ordinary meetings keep the earlier move rules.
-- 'later' is three quarters of the way from the clock to the next Bangkok midnight, so it is also later today. Audit rows
-- are counted only from this point on.
select set_config('test.extra_move_audit_from',(select coalesce(max(id),0)::text from public.audit_log),true);
create temporary table move_clock as select slot,checked+(midnight-checked)*0.75 as later,midnight from extra_clock;
grant select on move_clock to authenticated;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000005de0'||n)::uuid,'authenticated','authenticated','same-day-extra-'||n||'@example.test','{}','{}',now(),now()
from unnest(array['08','09','10']) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-0000005de0'||n)::uuid,'11111111-1111-4111-8111-111111111111','Synthetic extra teacher '||n,'active'
from unnest(array['08','09','10']) n;
insert into public.user_roles(user_id,org_id,role)
select ('00000000-0000-4000-8000-0000005de0'||n)::uuid,'11111111-1111-4111-8111-111111111111','teacher'
from unnest(array['08','09','10']) n;
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca5de000-0000-4000-8000-000000000008','11111111-1111-4111-8111-111111111111','Synthetic move planned class','00000000-0000-4000-8000-0000005de008','active'),
 ('ca5de000-0000-4000-8000-000000000009','11111111-1111-4111-8111-111111111111','Synthetic move recorded class','00000000-0000-4000-8000-0000005de010','active'),
 ('ca5de000-0000-4000-8000-000000000010','11111111-1111-4111-8111-111111111111','Synthetic move recorded paused class','00000000-0000-4000-8000-0000005de010','paused'),
 ('ca5de000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','Synthetic move ordinary class','00000000-0000-4000-8000-0000005de009','active'),
 ('ca5de000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','Synthetic move ordinary paused class','00000000-0000-4000-8000-0000005de009','paused');
-- 5de009's ordinary meetings: ..11 at the slot, ..12 of the paused class an hour ago, ..13 with a submitted report,
-- ..14 in the private room a day before 5de003's booking of it at the slot.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
select v.id::uuid,'11111111-1111-4111-8111-111111111111'::uuid,v.class_id::uuid,v.room_id::uuid,
 '00000000-0000-4000-8000-0000005de009'::uuid,v.starts_at,v.starts_at+v.minutes*interval '1 minute'
from move_clock c cross join lateral (values
 ('5e5de000-0000-4000-8000-000000000011','ca5de000-0000-4000-8000-000000000011',null::text,c.slot,60),
 ('5e5de000-0000-4000-8000-000000000012','ca5de000-0000-4000-8000-000000000012',null::text,now()-interval '60 minutes',30),
 ('5e5de000-0000-4000-8000-000000000013','ca5de000-0000-4000-8000-000000000011',null::text,now()-interval '180 minutes',30),
 ('5e5de000-0000-4000-8000-000000000014','ca5de000-0000-4000-8000-000000000011',(select id from extra_room where label='private')::text,
  c.slot+interval '45 minutes'-interval '1 day',30)) v(id,class_id,room_id,starts_at,minutes);
insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at)
values('11111111-1111-4111-8111-111111111111','5e5de000-0000-4000-8000-000000000013','00000000-0000-4000-8000-0000005de009','submitted',now());

-- 8a. Surface: the round re-creates the function and its grant.
select ok((select count(*)=1 and bool_and(p.prosecdef and p.proconfig=array['search_path=pg_catalog']) from pg_proc p
  where p.proname='move_my_session' and p.pronamespace='public'::regnamespace)
  and has_function_privilege('authenticated','public.move_my_session(uuid,timestamptz)','execute')
  and not has_function_privilege('anon','public.move_my_session(uuid,timestamptz)','execute')
  and not has_function_privilege('service_role','public.move_my_session(uuid,timestamptz)','execute'),
 'move_my_session is still one fixed-path security definer that only signed-in callers may run');

-- 8b. A planned extra of an active class: refused for another day, at the next midnight and even later the same day.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de008',true);
set local role authenticated;
select lives_ok($$insert into extra_result select 'move',* from public.schedule_extra_session('ca5de000-0000-4000-8000-000000000008',(select slot from move_clock),60)$$,
 'the teacher plans an extra later today for an active class');
select throws_ok($$select public.move_my_session((select id from extra_result where label='move'),(select slot+interval '1 day' from move_clock))$$,
 '42501','Extra meetings cannot be moved','the extra cannot be moved to the same time tomorrow');
select throws_ok($$select public.move_my_session((select id from extra_result where label='move'),(select midnight from move_clock))$$,
 '42501','Extra meetings cannot be moved','nor to the next Bangkok midnight, the first instant of tomorrow');
select throws_ok($$select public.move_my_session((select id from extra_result where label='move'),(select later from move_clock))$$,
 '42501','Extra meetings cannot be moved','nor later the same day: the round refuses every move of an extra, even for an active class');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de009',true);
set local role authenticated;
select throws_ok($$select public.move_my_session((select id from extra_result where label='move'),(select later from move_clock))$$,
 '42501','Session unavailable','another teacher gets the usual refusal, which does not tell them the meeting is an extra');
reset role;
-- The same-day change that remains: withdraw the extra, then plan it again.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de008',true);
set local role authenticated;
select lives_ok($$select public.withdraw_unscheduled_session((select id from extra_result where label='move'))$$,
 'to change its time the teacher withdraws the extra');
select lives_ok($$insert into extra_result select 'moved',* from public.schedule_extra_session('ca5de000-0000-4000-8000-000000000008',(select later from move_clock),60)$$,
 'and plans it again later the same day');
reset role;
select is((select array_agg(row(s.status,s.cancel_reason,s.unscheduled,s.starts_at,s.ends_at)::text order by r.label)
  from extra_result r join public.sessions s on s.id=r.id where r.label in ('move','moved')),
 (select array[row('cancelled','Withdrawn by teacher',true,slot,slot+interval '60 minutes')::text,
  row('scheduled',null::text,true,later,later+interval '60 minutes')::text] from move_clock),
 'the first extra stays as withdrawn history at its own time; the new one holds the later time');

-- 8c. Paused classes, and the record-then-move route of item 6: the admin pauses the class after its extra was planned;
-- a recorded (retrospective) meeting of a paused class moved to later today, or a recorded meeting moved to tomorrow,
-- would be an extra the planner refuses.
update public.classes set status='paused' where id='ca5de000-0000-4000-8000-000000000008';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de008',true);
set local role authenticated;
select throws_ok($$select public.move_my_session((select id from extra_result where label='moved'),(select slot from move_clock))$$,
 '42501','Extra meetings cannot be moved','once its class is paused the extra cannot be moved, even within the day');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de010',true);
set local role authenticated;
select lives_ok($$insert into extra_result select 'rec-paused',* from public.create_unscheduled_session('ca5de000-0000-4000-8000-000000000010',now()-interval '60 minutes',30)$$,
 'a teacher records a meeting of a paused class that took place an hour ago');
select throws_ok($$select public.move_my_session((select id from extra_result where label='rec-paused'),(select slot from move_clock))$$,
 '42501','Extra meetings cannot be moved','the recorded meeting of the paused class cannot be moved to later today');
select lives_ok($$insert into extra_result select 'rec-active',* from public.create_unscheduled_session('ca5de000-0000-4000-8000-000000000009',now()-interval '120 minutes',30)$$,
 'and records a meeting of an active class');
select throws_ok($$select public.move_my_session((select id from extra_result where label='rec-active'),(select slot+interval '1 day' from move_clock))$$,
 '42501','Extra meetings cannot be moved','the recorded meeting cannot be moved to tomorrow');
reset role;
select is((select array_agg(s.starts_at order by r.label) from extra_result r join public.sessions s on s.id=r.id
  where r.label in ('move','moved','rec-active','rec-paused')),
 (select array[slot,later,now()-interval '120 minutes',now()-interval '60 minutes'] from move_clock),
 'every refused move left its extra where it was');
select is((select count(*)::integer from public.audit_log where id>current_setting('test.extra_move_audit_from')::bigint
  and action='session.moved' and entity='sessions'
  and entity_id in (select id::text from extra_result where label in ('move','moved','rec-active','rec-paused'))),0,
 'and no move of an extra was recorded');

-- 8d. No regression: ordinary meetings keep the earlier rules, including the moves refused to extras above.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de009',true);
set local role authenticated;
select lives_ok($$select public.move_my_session('5e5de000-0000-4000-8000-000000000011',(select slot+interval '1 day' from move_clock))$$,
 'an ordinary meeting still moves to the same time tomorrow');
reset role;
select is((select array[starts_at,ends_at] from public.sessions where id='5e5de000-0000-4000-8000-000000000011'),
 (select array[slot+interval '1 day',slot+interval '1 day'+interval '60 minutes'] from move_clock),
 'it has the new start and keeps its 60 minutes');
select is((select array_agg(row((detail->>'from')::timestamptz,(detail->>'to')::timestamptz,actor_id)::text) from public.audit_log
  where id>current_setting('test.extra_move_audit_from')::bigint and action='session.moved' and entity='sessions'
   and entity_id='5e5de000-0000-4000-8000-000000000011'),
 (select array[row(slot,slot+interval '1 day','00000000-0000-4000-8000-0000005de009'::uuid)::text] from move_clock),
 'one session.moved row records both starts and the teacher');
set local role authenticated;
select throws_ok($$select public.move_my_session('5e5de000-0000-4000-8000-000000000011',(select slot+interval '8 days' from move_clock))$$,
 '22023','Move too far','the seven days still count from the planned start');
select lives_ok($$select public.move_my_session('5e5de000-0000-4000-8000-000000000012',(select slot from move_clock))$$,
 'an ordinary meeting of a paused class still moves, here to later today');
select throws_ok($$select public.move_my_session('5e5de000-0000-4000-8000-000000000013',(select slot+interval '2 days' from move_clock))$$,
 '42501','Session has a submitted log','a meeting with a submitted report still stays where it is');
select throws_ok($$select public.move_my_session('5e5de000-0000-4000-8000-000000000014',(select slot+interval '45 minutes' from move_clock))$$,
 '23P01','conflicting key value violates exclusion constraint "sessions_room_free"','a move into the private room while it is booked is still a clash');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000005de008',true);
set local role authenticated;
select throws_ok($$select public.move_my_session('5e5de000-0000-4000-8000-000000000011',(select slot from move_clock))$$,
 '42501','Session unavailable','another teacher still cannot move it');
reset role;
select is((select array_agg(starts_at order by id) from public.sessions where id in ('5e5de000-0000-4000-8000-000000000011',
  '5e5de000-0000-4000-8000-000000000012','5e5de000-0000-4000-8000-000000000013','5e5de000-0000-4000-8000-000000000014')),
 (select array[slot+interval '1 day',slot,now()-interval '180 minutes',slot+interval '45 minutes'-interval '1 day'] from move_clock),
 'only the two allowed moves changed a start');

select * from finish();
rollback;
