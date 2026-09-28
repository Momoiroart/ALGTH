begin;
create extension if not exists pgtap with schema extensions;
select plan(14);
-- The named demo administrators also have the teacher role (seed10_core).
-- Use a dedicated admin-only account for the negative teacher-context check.
-- No password/identity is created, and every fixture rolls back below.
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000001301','authenticated','authenticated','demo.calendar.adminonly@example.test',now(),now());
insert into public.profiles(id,org_id,display_name,status)
values('00000000-0000-4000-8000-000000001301','11111111-1111-4111-8111-111111111111','Synthetic calendar admin only','active');
insert into public.user_roles(user_id,org_id,role)
values('00000000-0000-4000-8000-000000001301','11111111-1111-4111-8111-111111111111','admin');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
values
 ('cf130000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2099-01-31T16:00Z','2099-01-31T18:00Z'),
 ('cf130000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','2099-01-31T14:00Z','2099-01-31T17:00Z'),
 ('cf130000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2099-02-28T17:00Z','2099-02-28T18:00Z');
-- Current management changes, while the first teacher's historical session remains theirs.
update public.classes set teacher_id='00000000-0000-4000-8000-000000000003' where id='c1000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is((select count(*)::int from public.get_calendar_sessions('2099-01-31T17:00Z','2099-02-28T17:00Z')),1,'month includes prior-day overlap, excludes ending/start boundary');
select is((select count(*)::int from public.get_calendar_sessions('2099-01-31T17:00Z','2099-02-28T17:00Z') where teacher_id<>auth.uid()),0,'teacher sees only own assigned sessions');
select is(jsonb_array_length(public.get_teaching_calendar_context('2099-01-31T17:00Z','2099-02-28T17:00Z')->'classes'),1,'month context provides assigned class metadata');
select is((select count(*)::int from public.classes where id='c1000000-0000-4000-8000-000000000001'),0,'historical metadata does not restore current class management');
select ok(not(public.get_teaching_calendar_context('2099-01-31T17:00Z','2099-02-28T17:00Z') ? 'profiles'),'calendar context exposes no learner profiles');
select is(jsonb_array_length(public.get_teaching_calendar_context('2098-01-01T00:00Z','2098-02-01T00:00Z')->'classes'),0,'context is bounded to the requested month');
select throws_ok($$select public.get_calendar_sessions('2099-01-01','2099-03-01')$$,'22023',null,'oversized history request denied');
select throws_ok($$select public.get_teaching_calendar_context('2099-02-01','2099-01-01')$$,'22023',null,'reverse context range denied');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select public.get_calendar_sessions('2099-02-01','2099-03-01')$$,'42501',null,'parent cannot use staff calendar RPC');
select throws_ok($$select public.get_teaching_calendar_context('2099-02-01','2099-03-01')$$,'42501',null,'parent denied historical teacher metadata');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
select is((select count(*)::int from public.get_calendar_sessions('2099-01-31T17:00Z','2099-02-28T17:00Z')),0,'foreign administrator cannot see own-org boundary fixtures');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is((select count(*)::int from public.get_calendar_sessions('2099-01-31T17:00Z','2099-02-28T17:00Z')),1,'own administrator sees month fixtures');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000001301","role":"authenticated"}',true);
select throws_ok($$select public.get_teaching_calendar_context('2099-02-01','2099-03-01')$$,'42501',null,'administrator without teacher role denied teacher context');
reset role;
select ok(exists(select 1 from pg_indexes where schemaname='public' and indexname='sessions_calendar_range'),'calendar overlap index exists');
select * from finish();
rollback;
