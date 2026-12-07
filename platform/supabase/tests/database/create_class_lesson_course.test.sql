begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- T1 P4·C (GPT, 20261120130000_create_class_lesson_course.sql): Create gives the class the lesson course its course
-- teaches (class_courses, newest published version) inside the same one write. A course with no lesson course linked
-- still creates the class, with no lessons. Synthetic rows only (b5…); all of it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
 ('00000000-0000-4000-8000-0000000b5001','authenticated','authenticated','p4c-1@example.test','{}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-0000000b5001','11111111-1111-4111-8111-111111111111','P4C teacher 1','active');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000b5001','11111111-1111-4111-8111-111111111111','teacher');

create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
create function pg_temp.mk(req int,cls int,course uuid,day text) returns jsonb language sql as $f$
 select public.create_class_with_meetings(('eb500000-0000-4000-8000-0000000000'||lpad(req::text,2,'0'))::uuid,
  ('cb500000-0000-4000-8000-0000000000'||lpad(cls::text,2,'0'))::uuid,'P4C class '||cls,null,'Samyan','ours',
  '00000000-0000-4000-8000-0000000b5001',course,null,'oneDay',null,'{}',
  jsonb_build_array(jsonb_build_object('starts_at',day,'minutes',90,'teacher_id','00000000-0000-4000-8000-0000000b5001','room_id',null))) $f$;
create temporary table p4c_res(label text primary key, res jsonb);
grant select,insert on p4c_res to authenticated;

select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.save_operational_course('c0b50000-0000-4000-8000-000000000001',0,'P4C linked course','local','active',false,'{}')$$,'course L created');
select lives_ok($$select public.set_operational_course_lesson('c0b50000-0000-4000-8000-000000000001',1,'d1000000-0000-4000-8000-000000000005')$$,'course L teaches hkico-python');
select lives_ok($$select public.save_operational_course('c0b50000-0000-4000-8000-000000000002',0,'P4C unlinked course','local','active',false,'{}')$$,'course U created, no lesson course');

-- 1. Linked: the class gets hkico-python, newest published version, in the same write.
insert into p4c_res select 'linked',pg_temp.mk(1,1,'c0b50000-0000-4000-8000-000000000001','2027-11-01T10:00:00+07:00');
select is((select res->>'created' from p4c_res where label='linked'),'true','linked: created');
select results_eq($$select course_id,version_id from public.class_courses where class_id='cb500000-0000-4000-8000-000000000001'$$,
 $$values ('d1000000-0000-4000-8000-000000000005'::uuid, 'd1000000-0000-4000-8000-000000000105'::uuid)$$,'linked: the class learns hkico-python (published version)');
select is((select detail->>'lesson_course' from public.audit_log where action='class.created_with_meetings'
 and entity_id='cb500000-0000-4000-8000-000000000001'),'d1000000-0000-4000-8000-000000000005','linked: the audit row names the lesson course');

-- 2. The same request again (lost reply): no second class and no second lesson link.
insert into p4c_res select 'replay',pg_temp.mk(1,1,'c0b50000-0000-4000-8000-000000000001','2027-11-01T10:00:00+07:00');
select is((select res->>'replayed' from p4c_res where label='replay'),'true','replay: answered from the first write');
select is((select count(*) from public.class_courses where class_id='cb500000-0000-4000-8000-000000000001'),1::bigint,'replay: still one lesson link');

-- 3. Unlinked course: the class is still made, with no lessons (the class page asks for them).
insert into p4c_res select 'unlinked',pg_temp.mk(2,2,'c0b50000-0000-4000-8000-000000000002','2027-11-02T10:00:00+07:00');
select is((select res->>'created' from p4c_res where label='unlinked'),'true','unlinked: created');
select is((select count(*) from public.class_courses where class_id='cb500000-0000-4000-8000-000000000002'),0::bigint,'unlinked: no lesson course');
select ok((select detail ? 'lesson_course' and detail->'lesson_course'='null'::jsonb from public.audit_log where action='class.created_with_meetings'
 and entity_id='cb500000-0000-4000-8000-000000000002'),'unlinked: the audit row says no lesson course');

-- 4. A plan with problems still writes nothing, lesson link included (teacher busy at the same time).
insert into p4c_res select 'clash',pg_temp.mk(3,3,'c0b50000-0000-4000-8000-000000000001','2027-11-01T10:00:00+07:00');
select is((select res->>'created' from p4c_res where label='clash'),'false','clash: not created');
select is((select count(*) from public.class_courses where class_id='cb500000-0000-4000-8000-000000000003'),0::bigint,'clash: no lesson link left behind');
select is((select count(*) from public.classes where id='cb500000-0000-4000-8000-000000000003'),0::bigint,'clash: no class left behind');

select * from finish();
rollback;
