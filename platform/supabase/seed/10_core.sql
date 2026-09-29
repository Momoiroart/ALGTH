-- LOCAL DEVELOPMENT ONLY. Synthetic accounts; never run in hosted production.
-- All demo accounts use the deliberately public password LocalDemo!2026.
-- Owner: Claude (TEAM_SETUP section 2). Orgs, demo people, demo courses, classes, lesson access, guardian links.
insert into public.orgs(id,name) values
 ('11111111-1111-4111-8111-111111111111','Demo School A'),
 ('22222222-2222-4222-8222-222222222222','Demo School B') on conflict do nothing;
do $seed$
declare r record; uid uuid; oid uuid;
begin
 for r in select * from (values
 (1,'demo.admin.a@example.test','Demo Admin A','admin'),
 (2,'demo.teacher.a@example.test','Demo Teacher A','teacher'),
 (3,'demo.teacher.other@example.test','Demo Teacher Other','teacher'),
 (4,'demo.student.a@students.algorithmics.invalid','Demo Student A','student'),
 (5,'demo.student.ready@students.algorithmics.invalid','Demo Student Ready','student'),
 (6,'demo.parent.a@example.test','Demo Parent A','parent'),
 (7,'demo.frozen@example.test','Demo Frozen Account','admin'),
 (8,'demo.admin.b@example.test','Demo Admin B','admin'),
 (9,'demo.student.b@students.algorithmics.invalid','Demo Student B','student'),
 (10,'demo.parent.b@example.test','Demo Parent B','parent'),
 (11,'demo.teacher.first@example.test','Demo Teacher First','teacher')) v(n,email,display_name,role)
 loop
 uid:=('00000000-0000-4000-8000-'||lpad(r.n::text,12,'0'))::uuid;
 oid:=case when r.n<8 or r.n=11 then '11111111-1111-4111-8111-111111111111'::uuid else '22222222-2222-4222-8222-222222222222'::uuid end;
 insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
 values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',r.email,extensions.crypt('LocalDemo!2026',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name',r.display_name),now(),now(),'','','','')
 on conflict(id) do nothing;
 insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
 values(uid,uid,jsonb_build_object('sub',uid::text,'email',r.email,'email_verified',true),'email',uid::text,now(),now(),now()) on conflict(provider_id,provider) do nothing;
 -- 011 is a teacher who has not replaced the card password yet (C4, K20): the forced first change shows at sign-in.
 insert into public.profiles(id,org_id,display_name,status,must_change_password) values(uid,oid,r.display_name,case when r.n=7 then 'frozen' else 'active' end,r.n=11) on conflict do nothing;
 insert into public.user_roles(user_id,org_id,role) values(uid,oid,r.role) on conflict do nothing;
 if r.n in (1,7,8) then insert into public.user_roles(user_id,org_id,role) values(uid,oid,'teacher') on conflict do nothing; end if;
 if r.role='student' then
 insert into public.student_profiles(user_id,org_id,username,must_change_password,onboarding_complete,world_name)
 values(uid,oid,split_part(r.email,'@',1),r.n=4,r.n<>4,case when r.n=4 then '' else 'Demo Discovery' end) on conflict do nothing;
 end if;
 end loop;
end $seed$;

insert into public.courses(id,org_id,slug,title,published) values
 ('d1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','luau','{"en":"Luau Lab","th":"Luau Lab"}',true),
 ('d1000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','robotics','{"en":"Robotics Lab","th":"Robotics Lab"}',true),
 ('d2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','luau','{"en":"Demo Luau B","th":"Demo Luau B"}',true) on conflict do nothing;
insert into public.course_versions(id,org_id,course_id,version,published)
select id,org_id,id,'demo-v1',true from public.courses where id in ('d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002','d2000000-0000-4000-8000-000000000001') on conflict do nothing;
insert into public.modules(id,org_id,course_id,slug,title,sort_order)
select id,org_id,id,'foundations','{"en":"Foundations preview","th":"Foundations preview"}',0 from public.courses where id in ('d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002','d2000000-0000-4000-8000-000000000001') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order)
select ('f1000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','demo-'||n,jsonb_build_object('en','Demo lesson '||n,'th','Demo lesson '||n),n-1 from generate_series(1,4) n on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order) values
 ('f1000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000002','robot-demo','{"en":"Robot preview","th":"Robot preview"}',0),
 ('f2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','d2000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','demo-b','{"en":"Demo B","th":"Demo B"}',0) on conflict do nothing;
insert into public.classes(id,org_id,name,teacher_id) values
 ('c1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Demo Class A','00000000-0000-4000-8000-000000000002'),
 ('c1000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Demo Other Class','00000000-0000-4000-8000-000000000003'),
 ('c2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','Demo Class B','00000000-0000-4000-8000-000000000008') on conflict do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000002'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001'),
 ('22222222-2222-4222-8222-222222222222','c2000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001') on conflict do nothing;
insert into public.class_members(org_id,class_id,student_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000005'),
 ('22222222-2222-4222-8222-222222222222','c2000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000009') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state,open_at)
select '11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001',l.course_id,l.id,case l.sort_order when 1 then 'locked' when 2 then 'hidden' else 'open' end,case when l.sort_order=3 then now()+interval '30 days' else null end
from public.lessons l where l.course_id='d1000000-0000-4000-8000-000000000001' on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','open'),
 ('22222222-2222-4222-8222-222222222222','c2000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','f2000000-0000-4000-8000-000000000001','open') on conflict do nothing;
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000004',now()),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000005',null),
 ('22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000009',now()) on conflict do nothing;
