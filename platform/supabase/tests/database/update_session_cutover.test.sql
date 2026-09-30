begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(11);

-- Relief (Claude 30 Sep 03:13, e92ae0a P3 #5): an admin cannot move a meeting to before the cutover line T. Seed
-- people: 1 admin A (+teacher), 2 teacher A. A synthetic class and meetings of teacher A; everything rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111','2026-10-06 00:00+07',false,false);
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000d11','11111111-1111-4111-8111-111111111111','Test Class D11','00000000-0000-4000-8000-000000000002','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('00000000-0000-4000-8000-000000000d21','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000d11','00000000-0000-4000-8000-000000000002','2026-10-08 10:00+07','2026-10-08 11:30+07'),
 ('00000000-0000-4000-8000-000000000d22','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000d11','00000000-0000-4000-8000-000000000002','2026-10-01 10:00+07','2026-10-01 11:30+07');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.update_session('00000000-0000-4000-8000-000000000d21','2026-10-05 10:00+07','2026-10-05 11:30+07',null,null)$$,
 '22023','Meeting before cutover','a meeting after T cannot be moved to before T');
select lives_ok($$select public.update_session('00000000-0000-4000-8000-000000000d21','2026-10-06 00:00+07','2026-10-06 01:30+07',null,null)$$,
 'a meeting can be moved to T exactly');
select lives_ok($$select public.update_session('00000000-0000-4000-8000-000000000d21','2026-10-09 17:00+07','2026-10-09 18:30+07',null,null)$$,
 'a meeting can be moved within the platform''s time');
select lives_ok($$select public.update_session('00000000-0000-4000-8000-000000000d22','2026-10-01 10:00+07','2026-10-01 11:30+07',null,null)$$,
 'a meeting before T can still be corrected when its start stays the same');
select throws_ok($$select public.update_session('00000000-0000-4000-8000-000000000d22','2026-09-30 10:00+07','2026-09-30 11:30+07',null,null)$$,
 '22023','Meeting before cutover','a meeting before T cannot be moved to another time before T');
-- The start is what is checked, not the end, and a later move before T is refused too (Claude 05:07 P3).
select throws_ok($$select public.update_session('00000000-0000-4000-8000-000000000d21','2026-10-05 23:30+07','2026-10-06 01:00+07',null,null)$$,
 '22023','Meeting before cutover','a new start before T is refused even when the end is after T');
select throws_ok($$select public.update_session('00000000-0000-4000-8000-000000000d22','2026-10-02 10:00+07','2026-10-02 11:30+07',null,null)$$,
 '22023','Meeting before cutover','a meeting before T cannot be moved later to another time still before T');
-- A call with a null start (the room or the teacher only) keeps the start and records nothing (Claude 30 Sep 09:59 P3 #2).
select lives_ok($$select public.update_session('00000000-0000-4000-8000-000000000d21',null,null,null,null)$$,
 'a call with a null start is accepted');
reset role;
select is((select starts_at from public.sessions where id='00000000-0000-4000-8000-000000000d21'),'2026-10-09 17:00+07'::timestamptz,
 'a null start keeps the start');
-- Every changed start is recorded, from and to (Claude 30 Sep 08:22): the generator and a teacher's 7 days read it.
select is((select array_agg(array[(detail->>'from')::timestamptz,(detail->>'to')::timestamptz]::text order by id) from public.audit_log
  where action='session.rescheduled' and entity='sessions' and entity_id='00000000-0000-4000-8000-000000000d21'),
 array[array['2026-10-08 10:00+07'::timestamptz,'2026-10-06 00:00+07']::text,array['2026-10-06 00:00+07'::timestamptz,'2026-10-09 17:00+07']::text],
 'each changed start is recorded as session.rescheduled, from and to; refused moves and a null start record nothing');
select is((select count(*)::integer from public.audit_log where action='session.rescheduled' and entity_id='00000000-0000-4000-8000-000000000d22'),0,
 'a correction that keeps the start records none');

select * from finish();
rollback;
