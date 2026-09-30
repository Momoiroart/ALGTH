begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(19);

-- R-T (MIGRATION_PLAN 7.3): an admin changes a meeting's kind and pay kind until its report is approved. Seed people:
-- 1 admin A (+teacher), 2 teacher A. A synthetic class and meetings of teacher A; everything rolls back.
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000e11','11111111-1111-4111-8111-111111111111','Test Class E11','00000000-0000-4000-8000-000000000002','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('00000000-0000-4000-8000-000000000e21','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e11','00000000-0000-4000-8000-000000000002','2026-10-10 06:07+07','2026-10-10 07:07+07'),
 ('00000000-0000-4000-8000-000000000e22','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e11','00000000-0000-4000-8000-000000000002','2026-10-11 06:07+07','2026-10-11 07:37+07'),
 ('00000000-0000-4000-8000-000000000e23','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e11','00000000-0000-4000-8000-000000000002','2026-10-12 06:07+07','2026-10-12 07:37+07');
insert into public.teaching_logs(org_id,session_id,author_id,status,submitted_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e22','00000000-0000-4000-8000-000000000002','submitted',now()),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e23','00000000-0000-4000-8000-000000000002','approved',now());
-- Claude 06:21 R-T P3 #6: a cancelled meeting (E24), one in a locked pay period (E26), and one of another school (E25,
-- with its own teacher D81).
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason) values
 ('00000000-0000-4000-8000-000000000e24','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e11','00000000-0000-4000-8000-000000000002','2026-10-13 06:07+07','2026-10-13 07:07+07','cancelled','Test reason'),
 ('00000000-0000-4000-8000-000000000e26','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e11','00000000-0000-4000-8000-000000000002','2026-11-20 06:07+07','2026-11-20 07:07+07','scheduled',null);
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_at) values('11111111-1111-4111-8111-111111111111','2026-11-16','2026-11-30','2026-12-01',now());
insert into public.orgs(id,name) values('00000000-0000-4000-8000-000000000b90','Test Other School') on conflict do nothing;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000d81','authenticated','authenticated','test.d81@example.test','$2a$10$synthetic.hash.d81',now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000d81','00000000-0000-4000-8000-000000000b90','Test Teacher D81','active');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000d81','00000000-0000-4000-8000-000000000b90','teacher');
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000e91','00000000-0000-4000-8000-000000000b90','Test Class E91','00000000-0000-4000-8000-000000000d81','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('00000000-0000-4000-8000-000000000e25','00000000-0000-4000-8000-000000000b90','00000000-0000-4000-8000-000000000e91','00000000-0000-4000-8000-000000000d81','2026-10-10 06:07+07','2026-10-10 07:07+07');

select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p where p.oid='public.set_session_type(uuid,text,text)'::regprocedure)
  and has_function_privilege('authenticated','public.set_session_type(uuid,text,text)','execute')
  and not has_function_privilege('anon','public.set_session_type(uuid,text,text)','execute')
  and not has_function_privilege('service_role','public.set_session_type(uuid,text,text)','execute'),
 'set_session_type is a fixed-path security definer for signed-in users only');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21','intro','IL')$$,'42501','Admin required','a teacher cannot change a type');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21','intro','IL')$$,'an admin makes a meeting an IL intro lesson');
select lives_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e22','catchup','CUD')$$,'a meeting with a submitted report can still change (the amount is set at approval)');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e23','makeup','regular')$$,'42501','Session has an approved log','an approved report freezes the type');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21','lesson','IL')$$,'22023','Invalid session type','an unknown kind is refused');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21','intro','il')$$,'22023','Invalid session type','an unknown pay kind is refused');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-0000000000ff','intro','IL')$$,'42501','Session unavailable','a meeting of no school is unavailable');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e25','intro','regular')$$,'42501','Session unavailable','another school''s meeting is unavailable');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e24','intro','regular')$$,'42501','Session unavailable','a cancelled meeting keeps its type');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e26','intro','regular')$$,'42501','Pay period is locked','a meeting in a locked pay period keeps its type');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e22','intro','IL')$$,'22023','IL needs 60 minutes','IL on a 90-minute meeting is refused');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21',null,'IL')$$,'22023','Invalid session type','a missing kind is refused');
select throws_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21','intro',null)$$,'22023','Invalid session type','a missing pay kind is refused');
select lives_ok($$select public.set_session_type('00000000-0000-4000-8000-000000000e21','intro','IL')$$,'setting the same type again is allowed');
reset role;
select is((select array[kind,pay_kind] from public.sessions where id='00000000-0000-4000-8000-000000000e21'),array['intro','IL'],'the new type is stored');
select is((select detail from public.audit_log where action='session.type_changed' and entity_id='00000000-0000-4000-8000-000000000e21'),
 '{"before":{"kind":"weekly","pay_kind":"regular"},"after":{"kind":"intro","pay_kind":"IL"}}'::jsonb,
 'the change is audited once, with what it was and what it became (the same type again adds no row)');
select is((select count(*)::integer from public.audit_log where action='session.type_changed' and entity_id='00000000-0000-4000-8000-000000000e22'),1,
 'the change of a meeting with a submitted report is audited too');
select is((select array[kind,pay_kind] from public.sessions where id='00000000-0000-4000-8000-000000000e25'),array['weekly','regular'],
 'another school''s meeting is unchanged');

select * from finish();
rollback;
