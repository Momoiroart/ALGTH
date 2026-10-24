-- GPT's admin queue RPCs (23 Oct): school-wide pending slips and the one-transaction enrol. Entirely synthetic school,
-- transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(29);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b5200-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create function pg_temp.kid(pos int, pupil uuid, cls uuid) returns jsonb language sql immutable as $$
 select jsonb_strip_nulls(jsonb_build_object('position',pos,'student_id',pupil,'class_id',cls)) $$;

-- k(2) admin, k(3) teacher, k(4) parent A of pupils k(5) and k(7), k(8) parent B of pupil k(11), k(10) another school's admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic queue school'),(pg_temp.k(9),'Synthetic foreign school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','queue-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,7,8,10,11]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic parent A','active'),(pg_temp.k(5),pg_temp.k(1),'Mali','active'),
 (pg_temp.k(7),pg_temp.k(1),'Somchai','active'),(pg_temp.k(8),pg_temp.k(1),'Synthetic parent B','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active'),(pg_temp.k(11),pg_temp.k(1),'Ploy','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(7),pg_temp.k(1),'student'),
 (pg_temp.k(8),pg_temp.k(1),'parent'),(pg_temp.k(10),pg_temp.k(9),'admin'),(pg_temp.k(11),pg_temp.k(1),'student');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.queue.mali'),
 (pg_temp.k(7),pg_temp.k(1),'synthetic.queue.somchai'),(pg_temp.k(11),pg_temp.k(1),'synthetic.queue.ploy');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(4),pg_temp.k(5),now()),
 (pg_temp.k(1),pg_temp.k(4),pg_temp.k(7),now()),(pg_temp.k(1),pg_temp.k(8),pg_temp.k(11),now());
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(30),pg_temp.k(1),'Synthetic active class',pg_temp.k(3),'active'),
 (pg_temp.k(31),pg_temp.k(1),'Synthetic paused class',pg_temp.k(3),'paused'),(pg_temp.k(32),pg_temp.k(1),'Synthetic archived class',pg_temp.k(3),'archived');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-07 03:00Z','2026-11-07 04:30Z'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),'2026-11-07 05:00Z','2026-11-07 06:30Z');
-- Waiting: k(50) oldest (class 30), k(51) (class 31), k(52) (class 30). Not waiting: k(53) accepted, k(54) never uploaded.
insert into slip_private.slips(org_id,id,session_id,student_id,parent_id,object_path,mime,size_bytes,status,uploaded_at,reviewed_by,reviewed_at) values
 (pg_temp.k(1),pg_temp.k(50),pg_temp.k(40),pg_temp.k(5),pg_temp.k(4),pg_temp.k(1)||'/'||pg_temp.k(50)||'.jpg','image/jpeg',1000,'submitted','2026-11-01 01:00Z',null,null),
 (pg_temp.k(1),pg_temp.k(51),pg_temp.k(41),pg_temp.k(7),pg_temp.k(4),pg_temp.k(1)||'/'||pg_temp.k(51)||'.jpg','image/jpeg',1000,'submitted','2026-11-01 02:00Z',null,null),
 (pg_temp.k(1),pg_temp.k(52),pg_temp.k(40),pg_temp.k(11),pg_temp.k(8),pg_temp.k(1)||'/'||pg_temp.k(52)||'.jpg','image/jpeg',1000,'submitted','2026-11-01 03:00Z',null,null),
 (pg_temp.k(1),pg_temp.k(53),pg_temp.k(40),pg_temp.k(5),pg_temp.k(4),pg_temp.k(1)||'/'||pg_temp.k(53)||'.jpg','image/jpeg',1000,'accepted','2026-10-30 01:00Z',pg_temp.k(2),now()),
 (pg_temp.k(1),pg_temp.k(54),pg_temp.k(40),pg_temp.k(5),pg_temp.k(4),pg_temp.k(1)||'/'||pg_temp.k(54)||'.jpg','image/jpeg',1000,'submitted',null,null,null);
-- Registrations: k(60) new (Mali, Somchai), k(61) new (Mali), k(62) already linked to parent B (Ploy).
insert into registration_private.requests(org_id,id,parent_email,consent_version) values
 (pg_temp.k(1),pg_temp.k(60),'queue-4@example.test','draft-2026-10-19'),(pg_temp.k(1),pg_temp.k(61),'queue-4@example.test','draft-2026-10-19');
insert into registration_private.requests(org_id,id,parent_email,consent_version,status,linked_parent_id,linked_at) values
 (pg_temp.k(1),pg_temp.k(62),'queue-8@example.test','draft-2026-10-19','linked',pg_temp.k(8),now());
insert into registration_private.children(request_id,position,nickname,birth_year,linked_student_id) values
 (pg_temp.k(60),1,'Mali',2016,null),(pg_temp.k(60),2,'Somchai',2017,null),(pg_temp.k(61),1,'Mali',2016,null),(pg_temp.k(62),1,'Ploy',2015,pg_temp.k(11));

-- Grants.
select ok(not has_function_privilege('anon','public.list_pending_payment_slips(uuid[])','execute'),'anon cannot list pending slips');
select ok(has_function_privilege('authenticated','public.list_pending_payment_slips(uuid[])','execute'),'signed-in users may call the pending list (admin checked inside)');
select ok(not has_function_privilege('anon','public.enrol_parent_registration(uuid,uuid,jsonb)','execute'),'anon cannot enrol');
select ok(has_function_privilege('authenticated','public.enrol_parent_registration(uuid,uuid,jsonb)','execute'),'signed-in users may call enrol (admin checked inside)');

-- Pending slips.
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_pending_payment_slips()$$,'42501',null,'a teacher cannot list pending slips');
select pg_temp.as_user(pg_temp.k(10));
select is((public.list_pending_payment_slips()->>'total')::int,0,'another school''s admin sees none');
select pg_temp.as_user(pg_temp.k(2));
select is((public.list_pending_payment_slips()->>'total')::int,3,'only uploaded, submitted slips wait');
select is(public.list_pending_payment_slips()#>>'{rows,0,id}',pg_temp.k(50)::text,'the oldest upload comes first');
select is(public.list_pending_payment_slips()#>>'{rows,1,class_id}',pg_temp.k(31)::text,'each row carries its class');
select is((public.list_pending_payment_slips(array[pg_temp.k(31)])->>'total')::int,1,'p_classes narrows the list');
select ok(not (public.list_pending_payment_slips()::text ~ 'qr_hash|object_path'),'no hash or storage path leaves the database');
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and actor_id=pg_temp.k(2) and action='payment_slip.listed'
 and detail->>'pending'='true' and (detail->>'total')::int=1),'each read is audited with its count');
reset role;
insert into slip_private.slips(org_id,session_id,student_id,parent_id,object_path,mime,size_bytes,uploaded_at)
 select pg_temp.k(1),pg_temp.k(40),pg_temp.k(5),pg_temp.k(4),gen_random_uuid()||'/'||gen_random_uuid()||'.png','image/png',1000,'2026-11-02 00:00Z'::timestamptz+n*interval '1 minute'
 from generate_series(1,200) n;
select pg_temp.as_user(pg_temp.k(2));
select is(jsonb_array_length(public.list_pending_payment_slips()->'rows'),200,'at most 200 rows');
select is((public.list_pending_payment_slips()->>'total')::int,203,'total counts every waiting slip');

-- Enrol.
select throws_ok($$select public.enrol_parent_registration(pg_temp.k(60),pg_temp.k(4),jsonb_build_array(pg_temp.kid(1,pg_temp.k(5),pg_temp.k(32))))$$,'22023',null,'an archived class is refused');
reset role;
select is((select status from registration_private.requests where id=pg_temp.k(60)),'new','a refused enrol leaves the entry unlinked');
select pg_temp.as_user(pg_temp.k(2));
select is(jsonb_array_length(public.enrol_parent_registration(pg_temp.k(60),pg_temp.k(4),
 jsonb_build_array(pg_temp.kid(1,pg_temp.k(5),pg_temp.k(30)),pg_temp.kid(2,pg_temp.k(7),pg_temp.k(31))))->'added'),2,'links and adds both pupils, to an active and a paused class');
reset role;
select is((select linked_parent_id from registration_private.requests where id=pg_temp.k(60) and status='linked'),pg_temp.k(4),'the entry is linked to the parent');
select ok(exists(select 1 from public.class_members where org_id=pg_temp.k(1) and class_id=pg_temp.k(30) and student_id=pg_temp.k(5)),'the pupil is in the class');
select pg_temp.as_user(pg_temp.k(2));
select is(public.enrol_parent_registration(pg_temp.k(60),pg_temp.k(4),jsonb_build_array(pg_temp.kid(1,pg_temp.k(5),pg_temp.k(30)))),
 jsonb_build_object('added','[]'::jsonb,'skipped',jsonb_build_array(jsonb_build_object('student_id',pg_temp.k(5),'class_id',pg_temp.k(30)))),'a pupil already in the class is skipped');
select is(jsonb_array_length(public.enrol_parent_registration(pg_temp.k(60),pg_temp.k(4),jsonb_build_array(pg_temp.kid(1,pg_temp.k(5),pg_temp.k(31))))->'added'),1,'linked to the same parent: only adds the class member');
select throws_ok($$select public.enrol_parent_registration(pg_temp.k(60),pg_temp.k(8),jsonb_build_array(pg_temp.kid(1,pg_temp.k(5),pg_temp.k(30))))$$,'40001',null,'an entry linked to another parent is refused');
select throws_ok($$select public.enrol_parent_registration(pg_temp.k(60),pg_temp.k(4),jsonb_build_array(pg_temp.kid(1,pg_temp.k(11),pg_temp.k(30))))$$,'22023',null,'a pupil the entry did not link is refused');
select throws_ok($$select public.enrol_parent_registration(pg_temp.k(62),pg_temp.k(8),'{}'::jsonb)$$,'22023',null,'children must be an array');
select is(jsonb_array_length(public.enrol_parent_registration(pg_temp.k(62),pg_temp.k(8),jsonb_build_array(pg_temp.kid(1,pg_temp.k(11),pg_temp.k(30))))->'added'),1,'an entry linked earlier gets its pupil into a class');
select is(jsonb_array_length(public.enrol_parent_registration(pg_temp.k(61),pg_temp.k(4),jsonb_build_array(pg_temp.kid(1,pg_temp.k(5),null)))->'added'),0,'a child without a class is only linked');
reset role;
select is((select status from registration_private.requests where id=pg_temp.k(61)),'linked','the class-less enrol still links the entry');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.enrol_parent_registration(pg_temp.k(61),pg_temp.k(4),'[]'::jsonb)$$,'42501',null,'a teacher cannot enrol');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.enrol_parent_registration(pg_temp.k(61),pg_temp.k(4),'[]'::jsonb)$$,'P0002',null,'another school''s admin cannot find the entry');
select * from finish();
rollback;
