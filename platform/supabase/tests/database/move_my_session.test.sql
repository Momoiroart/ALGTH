begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(18);

-- R-M (MIGRATION_PLAN 7.4): a teacher moves their own meeting. Seed people: 1 admin A (+teacher), 2 teacher A. A
-- synthetic class of teacher A and its meetings (..0f..); the cutover line T is Tue 6 Oct 00:00 Bangkok. Rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111','2026-10-06 00:00+07',false,false);
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000f11','11111111-1111-4111-8111-111111111111','Test Class F11','00000000-0000-4000-8000-000000000002','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason)
select ('00000000-0000-4000-8000-000000000'||id)::uuid,'11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f11',
 '00000000-0000-4000-8000-000000000002',starts::timestamptz,starts::timestamptz+minutes*interval '1 minute',status,
 case when status='cancelled' then 'Test reason' end
from (values ('f21','2026-10-08 10:00+07',90,'scheduled'),('f22','2026-10-08 13:00+07',60,'scheduled'),('f23','2026-10-09 10:00+07',60,'scheduled'),
 ('f24','2026-10-10 10:00+07',60,'cancelled'),('f25','2026-10-20 10:00+07',60,'scheduled'),('f26','2026-10-07 10:00+07',60,'scheduled'),
 ('f27','2026-10-12 10:00+07',60,'scheduled'),('f28','2026-10-07 18:00+07',60,'scheduled')) t(id,starts,minutes,status);
insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f23','00000000-0000-4000-8000-000000000002','submitted',now());
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_at)
values('11111111-1111-4111-8111-111111111111','2026-10-16','2026-10-31','2026-11-01',now());

-- 1. Surface.
select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p
  where p.oid='public.move_my_session(uuid,timestamptz,integer)'::regprocedure),'a fixed-path security definer');
select ok(has_function_privilege('authenticated','public.move_my_session(uuid,timestamptz,integer)','execute')
  and not has_function_privilege('anon','public.move_my_session(uuid,timestamptz,integer)','execute')
  and not has_function_privilege('service_role','public.move_my_session(uuid,timestamptz,integer)','execute'),
 'signed-in users may call it (it checks the teacher itself); anon and service_role may not');

-- 2. The teacher moves a meeting to the time it really took place.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f21','2026-10-09 17:00+07',60)$$,
 'the teacher moves their meeting to another day within the week, with a new length');
reset role;
select is((select array[starts_at,ends_at] from public.sessions where id='00000000-0000-4000-8000-000000000f21'),
 array['2026-10-09 17:00+07'::timestamptz,'2026-10-09 18:00+07'::timestamptz],'the meeting has the new start and length');
select ok(exists(select 1 from public.audit_log where entity='sessions' and entity_id='00000000-0000-4000-8000-000000000f21'
  and action='update' and actor_id='00000000-0000-4000-8000-000000000002'),'the move is audited with the teacher as the actor');
set local role authenticated;
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f27','2026-10-12 10:00+07',90)$$,
 'the length alone can change');
select lives_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f28','2026-10-14 18:00+07')$$,
 'a move of exactly 7 days is allowed');
reset role;
select is((select array_agg(ends_at-starts_at order by id) from public.sessions where id in ('00000000-0000-4000-8000-000000000f27','00000000-0000-4000-8000-000000000f28')),
 array[interval '90 minutes',interval '60 minutes'],'the new length is kept, and with no length given the meeting keeps its own');

-- 3. What is refused.
set local role authenticated;
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f21','2026-10-16 17:01+07',60)$$,
 '22023','Move too far','a move of more than 7 days is refused');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f21','2026-10-08 13:30+07',60)$$,
 '23P01',null,'a move onto another meeting of the teacher is a clash');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f23','2026-10-09 11:00+07',60)$$,
 '42501','Session has a submitted log','a meeting with a submitted report stays where it is');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f24','2026-10-10 11:00+07',60)$$,
 '42501','Session unavailable','a cancelled meeting cannot be moved');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f25','2026-10-15 10:00+07',60)$$,
 '42501','Pay period is locked','a meeting in a locked pay period cannot be moved, even to an open one');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f27','2026-10-19 10:00+07')$$,
 '42501','Pay period is locked','a meeting cannot be moved into a locked pay period');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-05 10:00+07',60)$$,
 '22023','Meeting before cutover','a meeting cannot be moved to before the cutover line');
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-07 11:00+07',10)$$,
 '22023','Invalid move','a length under 15 minutes is refused');
reset role;

-- 4. Only the meeting's own teacher: the admin (also a teacher) cannot move teacher A's meeting this way.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.move_my_session('00000000-0000-4000-8000-000000000f26','2026-10-07 11:00+07',60)$$,
 '42501','Session unavailable','another teacher''s meeting is refused, even for an admin');
reset role;
select is((select starts_at from public.sessions where id='00000000-0000-4000-8000-000000000f26'),'2026-10-07 10:00+07'::timestamptz,
 'the refused moves changed nothing');

select * from finish();
rollback;
