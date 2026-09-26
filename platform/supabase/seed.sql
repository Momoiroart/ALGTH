-- LOCAL DEVELOPMENT ONLY. Synthetic accounts; never run in hosted production.
-- All demo accounts use the deliberately public password LocalDemo!2026.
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
 (10,'demo.parent.b@example.test','Demo Parent B','parent')) v(n,email,display_name,role)
 loop
 uid:=('00000000-0000-4000-8000-'||lpad(r.n::text,12,'0'))::uuid;
 oid:=case when r.n<8 then '11111111-1111-4111-8111-111111111111'::uuid else '22222222-2222-4222-8222-222222222222'::uuid end;
 insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
 values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',r.email,extensions.crypt('LocalDemo!2026',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name',r.display_name),now(),now(),'','','','')
 on conflict(id) do nothing;
 insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
 values(uid,uid,jsonb_build_object('sub',uid::text,'email',r.email,'email_verified',true),'email',uid::text,now(),now(),now()) on conflict(provider_id,provider) do nothing;
 insert into public.profiles(id,org_id,display_name,status) values(uid,oid,r.display_name,case when r.n=7 then 'frozen' else 'active' end) on conflict do nothing;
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
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002',repeat('a',64),'demo.parent.a@example.test',now()+interval '7 days'),
 ('a2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000009','00000000-0000-4000-8000-000000000008',repeat('b',64),'demo.parent.b@example.test',now()+interval '7 days') on conflict do nothing;

-- Exact source-derived Luau metadata (18 lessons), no lesson bodies or student data.
insert into public.course_versions(id,org_id,course_id,version,published) values('d1000000-0000-4000-8000-000000000101','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','luau-2026-09-v1',true) on conflict do nothing;
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','luau-module-1','{"en":"Module 1","th":"Module 1"}',1) on conflict do nothing;
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','luau-module-2','{"en":"Module 2","th":"Module 2"}',2) on conflict do nothing;
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','luau-module-3','{"en":"Module 3","th":"Module 3"}',3) on conflict do nothing;
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1000000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','luau-module-4','{"en":"Module 4","th":"Module 4"}',4) on conflict do nothing;
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','luau-module-5','{"en":"Module 5","th":"Module 5"}',5) on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','find-the-platform','{"en":"Find the missing platform","th":"ค้นหาแพลตฟอร์มที่หายไป"}',1,'luau',50,'luau-2026-09-v1','["find-the-platform:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','use-a-variable','{"en":"Give your variable a job","th":"ให้ตัวแปรทำงาน"}',2,'luau',50,'luau-2026-09-v1','["use-a-variable:0","use-a-variable:1"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','make-it-solid','{"en":"A bridge you can stand on","th":"สะพานที่ยืนได้จริง"}',3,'luau',50,'luau-2026-09-v1','["make-it-solid:0","make-it-solid:1"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','call-a-function','{"en":"One function. Two platforms.","th":"หนึ่งฟังก์ชัน สองแพลตฟอร์ม"}',4,'luau',50,'luau-2026-09-v1','["call-a-function:0","call-a-function:1","call-a-function:2"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','build-the-route','{"en":"Build your own way across","th":"สร้างทางข้ามด้วยตัวเอง"}',5,'luau',50,'luau-2026-09-v1','["build-the-route:0","build-the-route:1","build-the-route:2"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002','if-solid','{"en":"Choose with if","th":"เลือกด้วย if"}',6,'luau',50,'luau-2026-09-v1','["if-solid:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002','loop-bridge','{"en":"Repair a whole folder","th":"ซ่อมทั้งโฟลเดอร์"}',7,'luau',50,'luau-2026-09-v1','["loop-bridge:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000008','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000002','color-table','{"en":"Keep settings in a table","th":"เก็บการตั้งค่าในตาราง"}',8,'luau',50,'luau-2026-09-v1','["color-table:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000009','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000003','touch-gate','{"en":"Listen for a touch","th":"รับเหตุการณ์สัมผัส"}',9,'luau',50,'luau-2026-09-v1','["touch-gate:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000010','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000003','kill-brick','{"en":"Build a kill brick","th":"สร้างบล็อกอันตราย"}',10,'luau',50,'luau-2026-09-v1','["kill-brick:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000003','teleport-pad','{"en":"Teleport to the island","th":"เทเลพอร์ตไปเกาะ"}',11,'luau',50,'luau-2026-09-v1','["teleport-pad:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000004','return-value','{"en":"Return a result","th":"คืนค่าจากฟังก์ชัน"}',12,'luau',50,'luau-2026-09-v1','["return-value:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000013','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000004','module-tools','{"en":"Create a tool module","th":"สร้างโมดูลเครื่องมือ"}',13,'luau',50,'luau-2026-09-v1','["module-tools:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000014','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000004','reward-module','{"en":"A reusable reward rule","th":"กฎรางวัลที่ใช้ซ้ำได้"}',14,'luau',50,'luau-2026-09-v1','["reward-module:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000015','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000005','leaderstats-coins','{"en":"Update a player score","th":"อัปเดตคะแนนผู้เล่น"}',15,'luau',50,'luau-2026-09-v1','["leaderstats-coins:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000016','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000005','load-score','{"en":"Load a saved score","th":"โหลดคะแนนที่บันทึกไว้"}',16,'luau',50,'luau-2026-09-v1','["load-score:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000017','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000005','save-score','{"en":"Safely update a score","th":"อัปเดตคะแนนที่เก็บไว้"}',17,'luau',50,'luau-2026-09-v1','["save-score:0"]') on conflict do nothing;
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1100000-0000-4000-8000-000000000018','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000005','independent-world','{"en":"Build your own finish","th":"สร้างเส้นชัยด้วยตัวเอง"}',18,'luau',50,'luau-2026-09-v1','["independent-world:0"]') on conflict do nothing;
update public.class_courses set version_id='d1000000-0000-4000-8000-000000000101' where class_id='c1000000-0000-4000-8000-000000000001' and course_id='d1000000-0000-4000-8000-000000000001';
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000001','open') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000002','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000003','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000004','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000005','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000006','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000007','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000008','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000009','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000010','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000011','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000012','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000013','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000014','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000015','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000016','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000017','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000018','locked') on conflict do nothing;
update public.class_courses set version_id='d1000000-0000-4000-8000-000000000101' where class_id='c1000000-0000-4000-8000-000000000002' and course_id='d1000000-0000-4000-8000-000000000001';
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000001','open') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000002','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000003','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000004','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000005','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000006','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000007','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000008','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000009','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000010','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000011','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000012','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000013','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000014','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000015','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000016','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000017','locked') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000001','f1100000-0000-4000-8000-000000000018','locked') on conflict do nothing;

-- Initial cosmetic catalog: data-only simple shapes rendered by the platform.
insert into public.items(id,name,kind,rarity,price,asset)
select 'decoration-'||lpad(n::text,2,'0'),jsonb_build_object('en','World treasure '||n,'th','ของตกแต่งโลก '||n),'decoration',case when n%5=0 then 'rare' else 'common' end,0,jsonb_build_object('shape',(array['tree','star','crystal','flower','flag'])[1+((n-1)%5)],'color',(array['#7652C8','#2D9D8F','#EBAE3D','#DE6C94','#4C89D9'])[1+((n-1)%5)]) from generate_series(1,20)n on conflict do nothing;
insert into public.items(id,name,kind,rarity,price,asset)
select 'avatar-'||lpad(n::text,2,'0'),jsonb_build_object('en','Explorer accessory '||n,'th','เครื่องแต่งกายนักสำรวจ '||n),'avatar','common',0,jsonb_build_object('shape',(array['hat','badge','glasses','scarf','crown'])[1+((n-1)%5)],'color',(array['#7652C8','#2D9D8F','#EBAE3D','#DE6C94','#4C89D9'])[1+((n-1)%5)]) from generate_series(1,10)n on conflict do nothing;
insert into public.achievements(id,name,description) values
('first-lesson','{"en":"First discovery","th":"การค้นพบแรก"}','{"en":"Complete a lesson"}'),
('first-fix','{"en":"Bug detective","th":"นักสืบข้อผิดพลาด"}','{"en":"Pass after an earlier failed run"}'),
('module-1','{"en":"Foundations explorer"}','{"en":"Complete module 1"}'),
('module-2','{"en":"Object explorer"}','{"en":"Complete module 2"}'),
('module-3','{"en":"World builder"}','{"en":"Complete module 3"}'),
('module-4','{"en":"Logic explorer"}','{"en":"Complete module 4"}'),
('module-5','{"en":"Creative coder"}','{"en":"Complete module 5"}'),
('streak-3','{"en":"Three-day explorer"}','{"en":"Complete lessons on three consecutive Bangkok dates"}'),
('streak-7','{"en":"Week of discoveries"}','{"en":"Complete lessons on seven consecutive Bangkok dates"}'),
('ten-lessons','{"en":"Ten discoveries"}','{"en":"Complete ten lessons"}') on conflict do nothing;
insert into public.compliments(id,message) values
('keep-exploring','{"en":"Your next idea is worth trying.","th":"ลองไอเดียต่อไปของคุณกัน"}'),
('debugging','{"en":"Every fix teaches you something.","th":"ทุกการแก้ไขช่วยให้คุณเรียนรู้"}'),
('creative','{"en":"You are building something of your own.","th":"คุณกำลังสร้างสิ่งใหม่ในแบบของคุณ"}') on conflict do nothing;
