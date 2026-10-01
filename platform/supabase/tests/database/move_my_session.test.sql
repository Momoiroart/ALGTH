begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(46);

-- Retained demo history is append-only. Count only events written after this test began, including in the
-- per-meeting checks below: an earlier fixture run may have left audit rows after its meetings were removed.
select set_config('test.move_audit_from',(select coalesce(max(id),0)::text from public.audit_log),true);

-- R-M (MIGRATION_PLAN 7.4): a teacher moves their own meeting. Seed people: 1 admin A (+teacher), 2 teacher A. Synthetic
-- classes of teacher A (F11 active, F12 archived) and their meetings (..0f..); the cutover line T is Tue 6 Oct 00:00
-- Bangkok. Rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111','2026-10-06 00:00+07',false,false);
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('00000000-0000-4000-8000-000000000f11','11111111-1111-4111-8111-111111111111','Test Class F11','00000000-0000-4000-8000-000000000002','active'),
 ('00000000-0000-4000-8000-000000000f12','11111111-1111-4111-8111-111111111111','Test Class F12','00000000-0000-4000-8000-000000000002','archived'),
 ('00000000-0000-4000-8000-000000000f13','11111111-1111-4111-8111-111111111111','Test Class F13','00000000-0000-4000-8000-000000000002','paused');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason)
select ('00000000-0000-4000-8000-000000000'||id)::uuid,'11111111-1111-4111-8111-111111111111',('00000000-0000-4000-8000-000000000'||cls)::uuid,
 ('00000000-0000-4000-8000-00000000000'||who)::uuid,starts::timestamptz,starts::timestamptz+minutes*interval '1 minute',status,
 case when status='cancelled' then 'Test reason' end
from (values ('f21','f11','2','2026-10-08 10:00+07',90,'scheduled'),('f22','f11','2','2026-10-08 13:00+07',60,'scheduled'),
 ('f23','f11','2','2026-10-09 10:00+07',60,'scheduled'),('f24','f11','2','2026-10-10 10:00+07',60,'cancelled'),
 ('f25','f11','2','2026-10-20 10:00+07',60,'scheduled'),('f26','f11','2','2026-10-07 10:00+07',60,'scheduled'),
 ('f27','f11','2','2026-10-12 10:00+07',60,'scheduled'),('f28','f11','2','2026-10-07 18:00+07',60,'scheduled'),
 ('f29','f11','1','2026-10-13 10:00+07',60,'scheduled'),('f30','f11','2','2026-10-11 10:00+07',60,'scheduled'),
 ('f31','f11','2','2026-10-05 10:00+07',60,'scheduled'),('f32','f12','2','2026-10-11 15:00+07',60,'scheduled'),
 ('f40','f11','2','2026-10-06 16:00+07',60,'scheduled'),('f43','f13','2','2026-10-13 16:00+07',60,'scheduled'),
 ('f44','f11','2','2026-10-09 16:00+07',60,'scheduled'),('f45','f11','2','2026-10-10 12:00+07',60,'scheduled')) t(id,cls,who,starts,minutes,status);
-- f23: the teacher's submitted report; f30: an approved one; f29 (admin A's meeting of F11): class teacher A's TA report;
-- f44: a returned report; f45: a draft.
insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at,is_ta) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f23','00000000-0000-4000-8000-000000000002','submitted',now(),false),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f30','00000000-0000-4000-8000-000000000002','approved',now(),false),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f29','00000000-0000-4000-8000-000000000002','submitted',now(),true),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f44','00000000-0000-4000-8000-000000000002','rejected',now(),false),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f45','00000000-0000-4000-8000-000000000002','draft',null,false);
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_at)
values('11111111-1111-4111-8111-111111111111','2026-10-16','2026-10-31','2026-11-01',now());

-- 1. Surface: two arguments (no length), a fixed-path definer, signed-in callers only, the lock order.
select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p
  where p.oid='public.move_my_session(uuid,timestamptz)'::regprocedure),'a fixed-path security definer');
select is((select count(*)::integer from pg_proc where proname='move_my_session'),1,'one version only: the length is not an argument');
select ok(has_function_privilege('authenticated','public.move_my_session(uuid,timestamptz)','execute')
  and not has_function_privilege('anon','public.move_my_session(uuid,timestamptz)','execute')
  and not has_function_privilege('service_role','public.move_my_session(uuid,timestamptz)','execute'),
 'signed-in users may call it (it checks the teacher itself); anon and service_role may not');
select ok((select position('lock_room_schedule' in prosrc)>0 and position('lock_room_schedule' in prosrc)<position('for update' in prosrc)
  from pg_proc where proname='move_my_session'),'the scheduling lock comes before the meeting''s row lock');

-- 2. The teacher moves a meeting; the length stays, and the move is recorded with both starts.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f21','2026-10-09 17:00+07')$$,
 'the teacher moves their meeting to another day within the week');
reset role;
select is((select array[starts_at,ends_at] from public.sessions where id='00000000-0000-4000-8000-000000000f21'),
 array['2026-10-09 17:00+07'::timestamptz,'2026-10-09 18:30+07'::timestamptz],'the meeting has the new start and keeps its 90 minutes');
select is((select array[(detail->>'from')::timestamptz,(detail->>'to')::timestamptz]::text||'|'||actor_id from public.audit_log
  where id>current_setting('test.move_audit_from')::bigint and org_id='11111111-1111-4111-8111-111111111111'
    and action='session.moved' and entity='sessions' and entity_id='00000000-0000-4000-8000-000000000f21'),
 array['2026-10-08 10:00+07'::timestamptz,'2026-10-09 17:00+07'::timestamptz]::text||'|00000000-0000-4000-8000-000000000002',
 'one session.moved row, with both starts and the teacher as the actor');
select ok(exists(select 1 from public.audit_log where id>current_setting('test.move_audit_from')::bigint
  and org_id='11111111-1111-4111-8111-111111111111' and entity='sessions' and entity_id='00000000-0000-4000-8000-000000000f21'
  and action='update' and actor_id='00000000-0000-4000-8000-000000000002'),'the sessions trigger audits it too');
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f22','2026-10-08 13:00+07')$$,
 'a move to the same start is allowed');
reset role;
select is((select count(*)::integer from public.audit_log where id>current_setting('test.move_audit_from')::bigint
  and org_id='11111111-1111-4111-8111-111111111111' and action='session.moved' and entity='sessions'
  and entity_id='00000000-0000-4000-8000-000000000f22'),0,
 'and changes and records nothing');

-- 3. Moves never add up: 7 days from the planned start (before the first move), not from the current one.
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f28','2026-10-14 18:00+07')$$,
 'a move of exactly 7 days is allowed');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f28','2026-10-15 18:00+07')$$,
 '22023','Move too far','a second move one more day on is 8 days from the planned start: refused');
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f28','2026-10-10 18:00+07')$$,
 'a correction within 7 days of the planned start is allowed');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f28','2026-10-15 10:00+07')$$,
 '22023','Move too far','after two moves the limit is still from the first planned start, not the last move''s');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f22','2026-10-01 12:59+07')$$,
 '22023','Move too far','7 days and 1 minute earlier is refused');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f21','2026-10-15 10:01+07')$$,
 '22023','Move too far','after a move, the limit still counts from the planned start');
reset role;
select is((select array_agg(ends_at-starts_at order by id) from public.sessions where id in ('00000000-0000-4000-8000-000000000f28','00000000-0000-4000-8000-000000000f22')),
 array[interval '60 minutes',interval '60 minutes'],'every move kept the length');

-- 4. What is refused.
set local role authenticated;
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f21','2026-10-08 13:30+07')$$,
 '23P01',null,'a move onto another meeting of the teacher is a clash');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f23','2026-10-09 11:00+07')$$,
 '42501','Session has a submitted log','a meeting with a submitted report stays where it is');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f30','2026-10-11 11:00+07')$$,
 '42501','Session has a submitted log','a meeting with an approved report stays where it is');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f24','2026-10-10 11:00+07')$$,
 '42501','Session unavailable','a cancelled meeting cannot be moved');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f32','2026-10-11 16:00+07')$$,
 '42501','Session unavailable','a meeting of an archived class cannot be moved');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f25','2026-10-15 10:00+07')$$,
 '42501','Pay period is locked','a meeting in a locked pay period cannot be moved, even to an open one');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f27','2026-10-19 10:00+07')$$,
 '42501','Pay period is locked','a meeting cannot be moved into a locked pay period');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-05 10:00+07')$$,
 '22023','Meeting before cutover','a meeting cannot be moved to before the cutover line');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f31','2026-10-07 10:00+07')$$,
 '22023','Meeting before cutover','a meeting before the cutover line (the old form''s) never moves into the platform');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f29','2026-10-13 11:00+07')$$,
 '42501','Session unavailable','the class teacher cannot move another teacher''s meeting of the class (a TA''s)');
select throws_ok($$select public.move_my_session(null,'2026-10-07 11:00+07')$$,'22023','Invalid move','a missing meeting is refused');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26',null)$$,'22023','Invalid move','a missing start is refused');
reset role;

-- 4b. Claude 30 Sep 08:22: a paused class's meeting moves; the admin's reschedule is the new plan for the 7 days; a
-- returned or draft report moves with its meeting and keeps its status.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f43','2026-10-14 16:00+07')$$,'a meeting of a paused class moves');
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f40','2026-10-07 16:00+07')$$,'the teacher moves F40 a day on');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.update_session('00000000-0000-4000-8000-000000000f40','2026-10-08 16:00+07','2026-10-08 17:00+07',null,null)$$,
 'an admin reschedules F40 to 8 October');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f40','2026-10-15 16:00+07')$$,
 'after the reschedule the 7 days count from the admin''s 8 October (9 days from the first planned start)');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f40','2026-10-15 16:01+07')$$,
 '22023','Move too far','and 7 days and 1 minute past the admin''s start is too far');
reset role;
-- A second reschedule: the newest one is the plan, so 15 October 16:01 (7 days and 1 minute from the first) now moves.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.update_session('00000000-0000-4000-8000-000000000f40','2026-10-13 16:00+07','2026-10-13 17:00+07',null,null)$$,
 'an admin reschedules F40 again, to 13 October');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f40','2026-10-15 16:01+07')$$,
 'the 7 days now count from the newest reschedule (13 October)');
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f44','2026-10-10 16:00+07')$$,'a meeting with a returned report moves');
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f45','2026-10-11 12:00+07')$$,'a meeting with a draft moves');
reset role;
select is((select array_agg(l.status order by l.session_id) from public.teaching_logs l
  where l.session_id in ('00000000-0000-4000-8000-000000000f44','00000000-0000-4000-8000-000000000f45')),array['rejected','draft'],
 'the returned report and the draft stay with their meetings, unchanged');
select is((select array_agg(to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI') order by id) from public.sessions
  where id in ('00000000-0000-4000-8000-000000000f40','00000000-0000-4000-8000-000000000f43','00000000-0000-4000-8000-000000000f44',
   '00000000-0000-4000-8000-000000000f45')),array['10-15 16:01','10-14 16:00','10-10 16:00','10-11 12:00'],'each moved meeting has its new start');

-- 5. Only an active teacher, and only the meeting's own: the admin (also a teacher) cannot move teacher A's meeting,
-- and admin A cannot move their own meeting once class teacher A has sent a TA report for it.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-07 11:00+07')$$,
 '42501','Session unavailable','another teacher''s meeting is refused, even for an admin');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f29','2026-10-13 11:00+07')$$,
 '42501','Session has a submitted log','a TA''s submitted report keeps the meeting where it is');
reset role;
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-07 11:00+07')$$,
 '42501','Teacher required','a paused teacher cannot move');
reset role;
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000002';
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000002' and role='teacher';
set local role authenticated;
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-07 11:00+07')$$,
 '42501','Teacher required','without the teacher role, no move');
reset role;
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','teacher');
select is((select array_agg(starts_at order by id) from public.sessions where id in ('00000000-0000-4000-8000-000000000f26',
  '00000000-0000-4000-8000-000000000f29','00000000-0000-4000-8000-000000000f31','00000000-0000-4000-8000-000000000f32')),
 array['2026-10-07 10:00+07','2026-10-13 10:00+07','2026-10-05 10:00+07','2026-10-11 15:00+07']::timestamptz[],
 'the refused moves changed nothing');
-- Include every meeting this test attempts to move, including the refused/no-op cases, so an extra audit row
-- still fails the expected nine. Unrelated meetings and history from before this transaction do not contribute.
select is((select count(*)::integer from public.audit_log where id>current_setting('test.move_audit_from')::bigint
  and org_id='11111111-1111-4111-8111-111111111111' and action='session.moved' and entity='sessions'
  and entity_id in (select '00000000-0000-4000-8000-000000000'||fixture.id
    from (values ('f21'),('f22'),('f23'),('f24'),('f25'),('f26'),('f27'),('f28'),('f29'),('f30'),('f31'),('f32'),
      ('f40'),('f43'),('f44'),('f45')) fixture(id))),9,'and recorded none: 9 rows, one per real move');

select * from finish();
rollback;
