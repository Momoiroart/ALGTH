begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(9);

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

select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p where p.oid='public.set_session_type(uuid,text,text)'::regprocedure)
  and has_function_privilege('authenticated','public.set_session_type(uuid,text,text)','execute')
  and not has_function_privilege('anon','public.set_session_type(uuid,text,text)','execute'),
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
reset role;
select is((select array[kind,pay_kind] from public.sessions where id='00000000-0000-4000-8000-000000000e21'),array['intro','IL'],'the new type is stored');

select * from finish();
rollback;
