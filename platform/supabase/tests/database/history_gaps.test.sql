-- History gaps before Admin v2: roster archive and audit rows for class edits, lesson access and course assignment.
-- Entirely synthetic school, transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(34);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b6000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create function pg_temp.rows(a text) returns int language sql stable as $$
 select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action=a $$;
create function pg_temp.last(a text) returns jsonb language sql stable as $$
 select detail from public.audit_log where org_id=pg_temp.k(1) and action=a order by id desc limit 1 $$;

-- k(2) admin, k(3) teacher, k(4)/k(5) pupils.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic history school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','hist-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,6) n;
insert into public.profiles(id,org_id,display_name,status) values(pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),
 (pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),(pg_temp.k(4),pg_temp.k(1),'Synthetic pupil A','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic pupil B','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic parent','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'student'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(6),pg_temp.k(1),'parent');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(4),pg_temp.k(1),'synthetic.hist.a'),(pg_temp.k(5),pg_temp.k(1),'synthetic.hist.b');
insert into public.courses(id,org_id,slug,title) values(pg_temp.k(20),pg_temp.k(1),'synthetic-history','{"en":"Synthetic"}');
insert into public.course_versions(id,org_id,course_id,version) values(pg_temp.k(21),pg_temp.k(1),pg_temp.k(20),'v1'),(pg_temp.k(22),pg_temp.k(1),pg_temp.k(20),'v2');
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values(pg_temp.k(23),pg_temp.k(1),pg_temp.k(20),'m1','{"en":"M1"}',1);
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order) values(pg_temp.k(24),pg_temp.k(1),pg_temp.k(20),pg_temp.k(23),'l1','{"en":"L1"}',1);
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(25),pg_temp.k(1),'Synthetic course A','local'),(pg_temp.k(26),pg_temp.k(1),'Synthetic course B','local');

-- Grants.
select ok(not has_table_privilege('anon','public.class_member_history','select'),'anon cannot read the roster history');
select ok(not has_table_privilege('authenticated','public.class_member_history','insert'),'nobody writes the roster history directly');
select ok(not has_table_privilege('authenticated','public.class_member_history','delete'),'nobody deletes the roster history directly');

-- The admin works (the triggers take the actor from the session).
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.classes(id,org_id,name,teacher_id,status,branch) values(pg_temp.k(10),pg_temp.k(1),'Synthetic history class',pg_temp.k(3),'active','Samyan');
select is(pg_temp.rows('class.created'),1,'a new class is audited');
insert into public.class_members(org_id,class_id,student_id,joined_at) values(pg_temp.k(1),pg_temp.k(10),pg_temp.k(4),now()-interval '60 days'),(pg_temp.k(1),pg_temp.k(10),pg_temp.k(5),now()-interval '30 days');
select is(pg_temp.rows('class_member.added'),1,'two pupils added in one statement: one audit row');
select is((pg_temp.last('class_member.added')->>'count')::int,2,'the row counts both pupils');
delete from public.class_members where org_id=pg_temp.k(1) and class_id=pg_temp.k(10) and student_id=pg_temp.k(4);
select is((select count(*)::int from public.class_member_history where class_id=pg_temp.k(10) and student_id=pg_temp.k(4)),1,'the removed pupil is archived');
select ok((select joined_at < now()-interval '59 days' from public.class_member_history where student_id=pg_temp.k(4)),'the archive keeps when the pupil joined');
select is((select left_by from public.class_member_history where student_id=pg_temp.k(4)),pg_temp.k(2),'and who removed them');
select is(pg_temp.last('class_member.removed')->'student_ids'->>0,pg_temp.k(4)::text,'the removal is audited with the pupil id');

update public.classes set name='Synthetic history class renamed', ends_on=current_date+90 where id=pg_temp.k(10);
select is(pg_temp.rows('class.updated'),1,'a class edit is audited');
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.last('class.updated')->'changed') k),array['ends_on','name'],'with exactly the changed columns');
select is(pg_temp.last('class.updated')#>>'{changed,name,from}','Synthetic history class','and the value before');
update public.classes set needs_admin_review=true where id=pg_temp.k(10);
select is(pg_temp.rows('class.updated'),1,'a change to an untracked column adds no class.updated row');
update public.classes set teacher_id=null where id=pg_temp.k(10);
select is(pg_temp.last('class.updated')#>>'{changed,teacher_id,from}',pg_temp.k(3)::text,'a teacher change records the teacher before');

insert into public.class_operational_courses(org_id,class_id,course_id) values(pg_temp.k(1),pg_temp.k(10),pg_temp.k(25));
update public.class_operational_courses set course_id=pg_temp.k(26) where class_id=pg_temp.k(10);
delete from public.class_operational_courses where class_id=pg_temp.k(10);
select is(pg_temp.rows('class_operational_course.set')+pg_temp.rows('class_operational_course.changed')+pg_temp.rows('class_operational_course.removed'),3,'operational course set, changed and removed: three rows');

insert into public.class_courses(org_id,class_id,course_id,version_id) values(pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(21));
select is(pg_temp.last('class_course.added')->>'version_id',pg_temp.k(21)::text,'a learning course is audited with its version');
update public.class_courses set version_id=pg_temp.k(22) where class_id=pg_temp.k(10);
select is(pg_temp.last('class_course.changed')#>>'{version_id,to}',pg_temp.k(22)::text,'a version change is audited');

insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values(pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(24),'locked');
select is(pg_temp.last('lesson_access.added')#>>'{lessons,0,to}','locked','new lesson access is audited with its state');
update public.class_lesson_access set state='open' where class_id=pg_temp.k(10) and lesson_id=pg_temp.k(24);
select is(pg_temp.last('lesson_access.changed')#>>'{lessons,0,from}','locked','an opened lesson records the state before');
select is(pg_temp.last('lesson_access.changed')#>>'{lessons,0,to}','open','and after');
update public.class_lesson_access set state='open' where class_id=pg_temp.k(10) and lesson_id=pg_temp.k(24);
select is(pg_temp.rows('lesson_access.changed'),1,'an update that changes nothing adds no row');
delete from public.class_lesson_access where class_id=pg_temp.k(10);
select is(pg_temp.rows('lesson_access.removed'),1,'removed lesson access is audited');

-- Service paths (imports, class setup, the purge) write their own single audit row; the triggers add none (Relief 20:07).
select set_config('request.jwt.claim.sub','',true);
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(10),pg_temp.k(4));
select is(pg_temp.rows('class_member.added'),1,'a service-path roster add writes no trigger audit row');
delete from public.class_members where class_id=pg_temp.k(10) and student_id=pg_temp.k(4);
select is((select count(*)::int from public.class_member_history where student_id=pg_temp.k(4)),2,'a service-path removal is still archived');
select is(pg_temp.rows('class_member.removed'),1,'but writes no trigger audit row');
update public.classes set name='Synthetic history class by import' where id=pg_temp.k(10);
select is(pg_temp.rows('class.updated'),2,'a service-path class edit writes no trigger audit row');

-- Erasure wins (Owner, 19 Oct, rule 31): deleting a pupil's profile (the purge's cascade) archives nothing for them, and
-- removes their roster history and payment slips.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values(pg_temp.k(40),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2031-03-01 03:00Z','2031-03-01 04:00Z');
insert into public.class_member_history(org_id,class_id,student_id,joined_at,left_at) values(pg_temp.k(1),pg_temp.k(10),pg_temp.k(5),now()-interval '400 days',now()-interval '300 days');
insert into slip_private.slips(org_id,session_id,student_id,parent_id,object_path,mime,size_bytes,uploaded_at)
 values(pg_temp.k(1),pg_temp.k(40),pg_temp.k(5),pg_temp.k(6),'8e1b6000-0000-4000-8000-000000000001/8e1b6000-0000-4000-8000-000000000099.png','image/png',12,now());
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
delete from public.profiles where id=pg_temp.k(5);
select is((select count(*)::int from public.class_member_history where student_id=pg_temp.k(5)),0,'the purged pupil''s roster history is gone, and nothing new was archived');
select is((select count(*)::int from slip_private.slips where student_id=pg_temp.k(5)),0,'the purged pupil''s slips are gone');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='class_member.removed' and detail::text ~ pg_temp.k(5)::text),0,'no audit row names the purged pupil');
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);

-- Reads.
select pg_temp.as_user(pg_temp.k(3));
select is((select count(*)::int from public.class_member_history),0,'a teacher sees no roster history');
select pg_temp.as_user(pg_temp.k(2));
select is((select count(*)::int from public.class_member_history where class_id=pg_temp.k(10)),2,'the admin reads it (pupil A twice; the purged pupil B none)');
reset role;

select ok(not exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action ~ '^(class_member|lesson_access|class_course|class_operational_course)\.'
 and detail::text ~ 'Synthetic'),'roster, access and course rows carry no names');
select is(public.audit_id_list('ids',array(select gen_random_uuid() from generate_series(1,201))),'{"count": 201}'::jsonb,'past 200 ids only the count is kept');
select * from finish();
rollback;
