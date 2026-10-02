begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(37);

-- Relief R1: same-day extra meetings (20261002123000_same_day_extra_meetings.sql) with the active-class round in
-- 20261002153000_pay_course_recovery.sql, and withdrawal of an extra (withdraw_unscheduled_session).
-- Dedicated synthetic teachers keep every case independent of the rolling demo schedule:
--   5de001 own/paused classes, 5de002 busy at the slot, 5de003 holds the private room at the slot,
--   5de004 room cases, 5de005 new class, 5de006 rolling cap, 5de007 late-night meeting.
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
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared,active) values
 ('705de000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic extra private room','Pinklao',8,false,true),
 ('705de000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic extra shared room','Samyan',8,true,true),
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
 '705de000-0000-4000-8000-000000000002'::uuid,'00000000-0000-4000-8000-0000005de002'::uuid,slot-interval '30 minutes',slot+interval '30 minutes' from extra_clock
union all
select '5e5de000-0000-4000-8000-000000000005'::uuid,'11111111-1111-4111-8111-111111111111'::uuid,'ca5de000-0000-4000-8000-000000000004'::uuid,
 '705de000-0000-4000-8000-000000000001'::uuid,'00000000-0000-4000-8000-0000005de003'::uuid,slot,slot+interval '60 minutes' from extra_clock;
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
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000005',(select slot+interval '15 minutes' from extra_clock),30,'705de000-0000-4000-8000-000000000001')$$,
 '23P01','conflicting key value violates exclusion constraint "sessions_room_free"','an extra in an exclusive room that is already booked is refused');
select throws_ok($$select public.schedule_extra_session('ca5de000-0000-4000-8000-000000000005',(select slot from extra_clock),30,'705de000-0000-4000-8000-000000000003')$$,
 '22023','Room unavailable','an inactive room is refused');
select lives_ok($$insert into extra_result select 'shared',* from public.schedule_extra_session('ca5de000-0000-4000-8000-000000000005',(select slot from extra_clock),30,'705de000-0000-4000-8000-000000000002')$$,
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

select * from finish();
rollback;
