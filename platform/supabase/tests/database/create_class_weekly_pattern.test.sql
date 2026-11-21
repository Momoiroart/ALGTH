begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- T1 P4·C review 3 (GPT, 20261121090000_create_class_weekly_pattern.sql): a Weekly or Flexible class made by the wizard
-- saves the weekly time it booked (classes.weekly_pattern, Bangkok ISO day), in the same one write. One day and
-- Intensive keep none. Synthetic rows only (b6…); all of it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
 ('00000000-0000-4000-8000-0000000b6001','authenticated','authenticated','p4c-wp-1@example.test','{}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-0000000b6001','11111111-1111-4111-8111-111111111111','P4C weekly teacher','active');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000b6001','11111111-1111-4111-8111-111111111111','teacher');
insert into public.operational_courses(id,org_id,name,kind,status,restrict_teachers) values
 ('0c600000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','P4C weekly course','local','active',false);

create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
-- One meeting row at a Bangkok wall-clock time.
create function pg_temp.at(day text,hm text,minutes int) returns jsonb language sql as $f$
 select jsonb_build_object('starts_at',(day||'T'||hm||':00+07:00'),'minutes',minutes,'teacher_id','00000000-0000-4000-8000-0000000b6001','room_id',null) $f$;
create function pg_temp.mk(n int,mode text,meetings jsonb) returns jsonb language sql as $f$
 select public.create_class_with_meetings(('eb600000-0000-4000-8000-0000000000'||lpad(n::text,2,'0'))::uuid,
  ('cb600000-0000-4000-8000-0000000000'||lpad(n::text,2,'0'))::uuid,'P4C weekly class '||n,null,'Samyan','ours',
  '00000000-0000-4000-8000-0000000b6001','0c600000-0000-4000-8000-000000000001',null,mode,null,'{}',meetings) $f$;
create temporary table p4c_wp(label text primary key, res jsonb);
grant select,insert on p4c_wp to authenticated;

select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
-- Weekly: three Mondays 10:00 for 90 minutes (2027-11-01, -08, -15 are Mondays).
insert into p4c_wp values ('weekly',pg_temp.mk(1,'weekly',jsonb_build_array(pg_temp.at('2027-11-01','10:00',90),pg_temp.at('2027-11-08','10:00',90),pg_temp.at('2027-11-15','10:00',90))));
-- Flexible: two pupils' own times, Monday 10:00 and Wednesday 16:30, in December (2027-12-06 Mon, 2027-12-08 Wed), so the
-- same teacher is not already booked by the weekly class above (Relief 15:0x: 11-01 10:00 gave teacher-conflict).
insert into p4c_wp values ('flexible',pg_temp.mk(2,'flexible',jsonb_build_array(pg_temp.at('2027-12-06','10:00',60),pg_temp.at('2027-12-08','16:30',60))));
insert into p4c_wp values ('oneDay',pg_temp.mk(3,'oneDay',jsonb_build_array(pg_temp.at('2027-11-22','10:00',90))));
reset role;

select is((select res->>'created' from p4c_wp where label='weekly'),'true','weekly: created');
select is((select weekly_pattern from public.classes where id='cb600000-0000-4000-8000-000000000001'),
 '[{"day":1,"start":"10:00","minutes":90}]'::jsonb,'weekly: one Monday 10:00 slot for 90 minutes, no room');
select is((select res->>'created' from p4c_wp where label='flexible'),'true','flexible: created');
select is((select weekly_pattern from public.classes where id='cb600000-0000-4000-8000-000000000002'),
 '[{"day":1,"start":"10:00","minutes":60},{"day":3,"start":"16:30","minutes":60}]'::jsonb,'flexible: each pupil time once, by day');
select is((select res->>'created' from p4c_wp where label='oneDay'),'true','one day: created');
select is((select weekly_pattern from public.classes where id='cb600000-0000-4000-8000-000000000003'),'[]'::jsonb,'one day: no weekly time');

select * from finish();
rollback;
