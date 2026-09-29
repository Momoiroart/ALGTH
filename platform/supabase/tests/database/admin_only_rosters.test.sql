begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- 072000 (Owner decision): adding students is admin only everywhere. Everything rolls back.
select is((select qual from pg_policies where tablename='class_members' and policyname='member_manage'),
 '((org_id = current_org()) AND has_role(''admin''::text))','member_manage allows admins only');

-- A teacher: reads their own roster, but cannot add, move or remove pupils in their own class.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select ok((select count(*) from public.class_members where class_id='c1000000-0000-4000-8000-000000000001')>=1,'teacher still reads own class roster');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,
 '42501',null,'teacher cannot add a pupil to own class');
create temp table affected(n bigint) on commit drop;
with d as (delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000001' returning 1) insert into affected select count(*) from d;
with u as (update public.class_members set joined_at=joined_at where class_id='c1000000-0000-4000-8000-000000000001' returning 1) insert into affected select count(*) from u;
reset role;
select is((select array_agg(n order by n) from affected),array[0,0]::bigint[],'teacher cannot remove or change own class members');
select throws_ok($$select public.provision_student_record('00000000-0000-4000-8000-000000000002','c1000000-0000-4000-8000-000000000001',gen_random_uuid(),'synthetic.teacher.made','Synthetic Kid')$$,
 '42501','Class access denied','teacher cannot create a student account, even in own class');

-- An admin of the same school may add and remove pupils and create accounts.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,'admin adds a pupil');
select lives_ok($$delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-000000000005'$$,'admin removes a pupil');
reset role;
insert into auth.users(instance_id,id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-0000000009a1','authenticated','authenticated','synthetic.admin.made@students.algorithmics.invalid',now(),'{"provider":"email","providers":["email"]}','{}',now(),now());
select lives_ok($$select public.provision_student_record('00000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000009a1','synthetic.admin.made','Synthetic Kid')$$,'admin creates a student account');
select ok(exists(select 1 from public.class_members where class_id='c1000000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-0000000009a1'),'the new account joins the class');

-- An admin of another school cannot touch this school's rosters.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,
 '42501',null,'another school''s admin cannot add pupils here');
reset role;
select throws_ok($$select public.provision_student_record('00000000-0000-4000-8000-000000000008','c1000000-0000-4000-8000-000000000001',gen_random_uuid(),'synthetic.other.school','Synthetic Kid')$$,
 '42501','Class access denied','another school''s admin cannot create accounts here');

select * from finish();
rollback;
