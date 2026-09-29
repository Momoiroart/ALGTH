begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(8);

-- Rollback clean-up (Relief; Claude 30 Sep 06:21 R17 P2): the admin lists the school's roster pupils in no class.
-- Seed people: 1 admin A, 2 teacher A. Synthetic pupils D71 (roster_only, in no class), D72 (roster_only, in class
-- D11), D73 (active, in no class) and D91 (roster_only, another school, in no class). Everything rolls back.
insert into public.orgs(id,name) values('00000000-0000-4000-8000-000000000b90','Test Other School') on conflict do nothing;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-000000000'||id)::uuid,'authenticated','authenticated',
 'test.'||id||'@nologin.algorithmics.invalid','$2a$10$synthetic.hash.'||id,now(),now()
from (values ('d71'),('d72'),('d73'),('d91')) t(id);
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-000000000'||id)::uuid,org::uuid,'Test Pupil '||upper(id),status
from (values ('d71','11111111-1111-4111-8111-111111111111','roster_only'),('d72','11111111-1111-4111-8111-111111111111','roster_only'),
 ('d73','11111111-1111-4111-8111-111111111111','active'),('d91','00000000-0000-4000-8000-000000000b90','roster_only')) t(id,org,status);
insert into public.student_profiles(user_id,org_id,username)
select ('00000000-0000-4000-8000-000000000'||id)::uuid,org::uuid,username
from (values ('d71','11111111-1111-4111-8111-111111111111',null),('d72','11111111-1111-4111-8111-111111111111',null),
 ('d73','11111111-1111-4111-8111-111111111111','test.d73'),('d91','00000000-0000-4000-8000-000000000b90',null)) t(id,org,username);
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000d11','11111111-1111-4111-8111-111111111111','Test Class D11','00000000-0000-4000-8000-000000000002','active');
insert into public.class_members(org_id,class_id,student_id)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000d11','00000000-0000-4000-8000-000000000d72');

-- 1. Surface.
select ok((select p.prosecdef and p.proconfig=array['search_path=pg_catalog'] from pg_proc p
  where p.oid='public.roster_pupils_without_class(integer)'::regprocedure),'a fixed-path security definer');
select ok(has_function_privilege('authenticated','public.roster_pupils_without_class(integer)','execute')
  and not has_function_privilege('anon','public.roster_pupils_without_class(integer)','execute')
  and not has_function_privilege('service_role','public.roster_pupils_without_class(integer)','execute'),
 'signed-in users may call it (it checks for an admin itself); anon and service_role may not');

-- 2. A teacher is refused; the admin gets the school's roster pupils in no class, IDs only.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select * from public.roster_pupils_without_class(25)$$,'42501',null,'a teacher cannot list them');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select ok('00000000-0000-4000-8000-000000000d71'::uuid in (select * from public.roster_pupils_without_class(100)),
 'a roster pupil in no class is listed');
select ok('00000000-0000-4000-8000-000000000d72'::uuid not in (select * from public.roster_pupils_without_class(100))
  and '00000000-0000-4000-8000-000000000d73'::uuid not in (select * from public.roster_pupils_without_class(100))
  and '00000000-0000-4000-8000-000000000d91'::uuid not in (select * from public.roster_pupils_without_class(100)),
 'a pupil in a class, a pupil with a login and another school''s pupil are not');
select ok((select count(*) from public.roster_pupils_without_class(1))=1,'a page holds at most the given number');
select throws_ok($$select * from public.roster_pupils_without_class(0)$$,'22023','Invalid page','a page of 0 is refused');
select throws_ok($$select * from public.roster_pupils_without_class(101)$$,'22023','Invalid page','a page over 100 is refused');
reset role;

select * from finish();
rollback;
