-- Authored only. Relief runs on a verified synthetic backend, transaction rolls back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
select ok((select relrowsecurity from pg_class where oid='public.restricted_lesson_scopes'::regclass),'scope RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.restricted_lesson_resources'::regclass),'resource RLS enabled');
select is((select count(*) from public.restricted_lesson_scopes),0::bigint,'no automatic intended-class grant');
select ok(not has_table_privilege('authenticated','public.restricted_lesson_scopes','SELECT'),'scope hidden from clients');
select ok(not has_table_privilege('authenticated','public.restricted_lesson_resources','SELECT'),'resource paths hidden from clients');
select ok(not has_table_privilege('anon','public.restricted_lesson_scopes','SELECT') and not has_table_privilege('anon','public.restricted_lesson_resources','SELECT'),'anonymous cannot read resource metadata');
select ok(not has_function_privilege('authenticated','public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text)','EXECUTE'),'verified actor RPC unavailable to authenticated');
select ok(not has_function_privilege('anon','public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text)','EXECUTE'),'RPC unavailable to anonymous');
select ok(has_function_privilege('service_role','public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text)','EXECUTE'),'Edge service can authorize');
select ok((select not public from storage.buckets where id='restricted-lessons'),'private bucket');

-- Uses synthetic demo student/class only; no real class, paper content, or uploaded object.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids,completion_enabled)
values('f1890000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000007','e1700000-0000-4000-8000-000000000001','synthetic-restricted','{"en":"Synthetic","th":"ทดสอบ"}',1000,'trace',0,'restricted-test-v1','[]',false);
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000007','f1890000-0000-4000-8000-000000000003','open');
insert into public.restricted_lesson_scopes(id,org_id,class_id,course_id,course_version_id,lesson_id,content_version,enabled)
select 'a1890000-0000-4000-8000-000000000001',org_id,class_id,course_id,version_id,'f1890000-0000-4000-8000-000000000003','restricted-test-v1',true
from public.class_courses where class_id='c1000000-0000-4000-8000-000000000002' and course_id='d1000000-0000-4000-8000-000000000007';
insert into public.restricted_lesson_resources(scope_id,resource,media_id,object_path,content_type) values
('a1890000-0000-4000-8000-000000000001','lesson','','payload/'||repeat('a',64)||'.json','application/json'),
('a1890000-0000-4000-8000-000000000001','media','m-1','media/'||repeat('b',64)||'.webp','image/webp');
create function pg_temp.check_restricted(p_resource text default 'lesson',p_media text default null) returns jsonb language sql as $$
select public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005','c1000000-0000-4000-8000-000000000002',(select course_version_id from public.restricted_lesson_scopes where id='a1890000-0000-4000-8000-000000000001'),'f1890000-0000-4000-8000-000000000003',p_resource,p_media)
$$;
select is(pg_temp.check_restricted()->>'content_type','application/json','student exact assigned tuple gets JSON descriptor');
select is(pg_temp.check_restricted('media','m-1')->>'content_type','image/webp','each media maps exact private object');
select is(pg_temp.check_restricted('media','m-2'),null::jsonb,'unknown media denied');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005','c1000000-0000-4000-8000-000000000002',(select course_version_id from public.restricted_lesson_scopes limit 1),'f1890000-0000-4000-8000-000000000099','lesson',null),null::jsonb,'wrong lesson denied');
select ok(not exists(select 1 from (values ('00000000-0000-4000-8000-000000000001'::uuid),('00000000-0000-4000-8000-000000000003'::uuid),('00000000-0000-4000-8000-000000000006'::uuid),('00000000-0000-4000-8000-000000000009'::uuid)) actors(id) cross join (values ('lesson',null::text),('media','m-1')) resources(kind,media) where public.authorize_restricted_lesson(actors.id,'c1000000-0000-4000-8000-000000000002',(select course_version_id from public.restricted_lesson_scopes limit 1),'f1890000-0000-4000-8000-000000000003',resources.kind,resources.media) is not null),'adult and unrelated actors cannot read either resource');
select is(pg_temp.check_restricted('lesson','m-1'),null::jsonb,'media selector cannot substitute JSON');
select is(pg_temp.check_restricted('other'),null::jsonb,'unknown action denied');
select is(public.authorize_restricted_lesson(null,'c1000000-0000-4000-8000-000000000002',null,'f1890000-0000-4000-8000-000000000003','lesson',null),null::jsonb,'null actor/version denied');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005','c1000000-0000-4000-8000-000000000001',(select course_version_id from public.restricted_lesson_scopes limit 1),'f1890000-0000-4000-8000-000000000003','lesson',null),null::jsonb,'other eligible class cannot borrow scope');
select is(public.authorize_restricted_lesson('00000000-0000-4000-8000-000000000005','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000099','f1890000-0000-4000-8000-000000000003','lesson',null),null::jsonb,'wrong version denied');

-- Every restriction is exercised for BOTH JSON and media via a common deny assertion.
create function pg_temp.denied_both() returns boolean language sql as $$ select pg_temp.check_restricted() is null and pg_temp.check_restricted('media','m-1') is null $$;
update public.restricted_lesson_scopes set enabled=false;
select ok(pg_temp.denied_both(),'disabled intended scope denies both');
update public.restricted_lesson_scopes set enabled=true;
update public.class_lesson_access set state='hidden' where lesson_id='f1890000-0000-4000-8000-000000000003';
select ok(pg_temp.denied_both(),'hidden denies both');
update public.class_lesson_access set state='locked' where lesson_id='f1890000-0000-4000-8000-000000000003';
select ok(pg_temp.denied_both(),'locked denies both');
update public.class_lesson_access set state='open',open_at=now()+interval '1 day' where lesson_id='f1890000-0000-4000-8000-000000000003';
select ok(pg_temp.denied_both(),'not yet due denies both');
update public.class_lesson_access set open_at=null where lesson_id='f1890000-0000-4000-8000-000000000003';
update public.classes set status='archived' where id='c1000000-0000-4000-8000-000000000002';
select ok(pg_temp.denied_both(),'archived denies both');
update public.classes set status='paused' where id='c1000000-0000-4000-8000-000000000002';
select ok(pg_temp.check_restricted() is not null,'paused class preserves existing practice rule');
update public.classes set status='active' where id='c1000000-0000-4000-8000-000000000002';
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000005';
select ok(pg_temp.denied_both(),'frozen account denies both');
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000005';
update public.student_profiles set must_change_password=true,onboarding_complete=false where user_id='00000000-0000-4000-8000-000000000005';
select ok(pg_temp.denied_both(),'password-unready denies both');
update public.student_profiles set must_change_password=false,onboarding_complete=true where user_id='00000000-0000-4000-8000-000000000005';
update public.class_members set joined_at=now()+interval '1 day' where class_id='c1000000-0000-4000-8000-000000000002' and student_id='00000000-0000-4000-8000-000000000005';
select ok(pg_temp.denied_both(),'future membership denies both');
update public.class_members set joined_at=now() where class_id='c1000000-0000-4000-8000-000000000002' and student_id='00000000-0000-4000-8000-000000000005';
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','parent');
select ok(pg_temp.denied_both(),'mixed adult/student role denies both');
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000005' and role='parent';
update public.lessons set content_version='changed' where id='f1890000-0000-4000-8000-000000000003';
select ok(pg_temp.denied_both(),'changed content invalidates both');
update public.lessons set content_version='restricted-test-v1' where id='f1890000-0000-4000-8000-000000000003';
-- A new class pin is not an implicit update to the private grant.
insert into public.course_versions(id,org_id,course_id,version) values('d1890000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000007','synthetic-repin-v1');
update public.class_courses set version_id='d1890000-0000-4000-8000-000000000001' where class_id='c1000000-0000-4000-8000-000000000002' and course_id='d1000000-0000-4000-8000-000000000007';
select ok(pg_temp.denied_both(),'class version repin invalidates both');
update public.class_courses set version_id=(select course_version_id from public.restricted_lesson_scopes limit 1) where class_id='c1000000-0000-4000-8000-000000000002' and course_id='d1000000-0000-4000-8000-000000000007';
delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000002' and student_id='00000000-0000-4000-8000-000000000005';
select ok(pg_temp.denied_both(),'removed membership denies both immediately');
select throws_ok($$insert into public.restricted_lesson_resources values('a1890000-0000-4000-8000-000000000001','media','bad','../public.webp','image/webp')$$,'23514',null,'arbitrary object path rejected');
select * from finish();
rollback;
