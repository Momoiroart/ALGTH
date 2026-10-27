-- Courses page demo (step 2, synthetic only). Not in config.toml sql_paths: a reset never loads it.
-- Load after a normal seed: psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f platform/supabase/demo/course-catalog-demo.sql
-- Idempotent (fixed ids, on conflict do nothing). It adds no meetings and changes no booked pay.
--  A: regular Game Design, two teachers, on Demo Class A  -> "Pay differs" on its Python Start meetings
--  B: no pay type, on Demo Other Class                  -> "No pay rate · Used by 1 class"
--  C: IL, on the new empty Demo Class C                 -> "No lessons yet"
--  Demo Luau Class: Luau Lab lessons, no catalog course -> "Not in the catalog"
begin;
insert into public.classes(id,org_id,name,teacher_id) values
 ('c1000000-0000-4000-8000-0000000000c3','11111111-1111-4111-8111-111111111111','Demo Class C','00000000-0000-4000-8000-000000000003'),
 ('c1000000-0000-4000-8000-0000000000c4','11111111-1111-4111-8111-111111111111','Demo Luau Class','00000000-0000-4000-8000-000000000002')
 on conflict do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-0000000000c4','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001')
 on conflict do nothing;
insert into public.operational_courses(id,org_id,name,kind,status,restrict_teachers,default_pay_kind,default_course_levels) values
 ('0c000000-0000-4000-8000-00000000000a','11111111-1111-4111-8111-111111111111','Seed course A','local','active',true,'regular','{game-design}'),
 ('0c000000-0000-4000-8000-00000000000b','11111111-1111-4111-8111-111111111111','Seed course B','custom','active',false,null,'{}'),
 ('0c000000-0000-4000-8000-00000000000c','11111111-1111-4111-8111-111111111111','Seed course C','local','active',false,'IL','{}')
 on conflict do nothing;
insert into public.operational_course_teachers(org_id,course_id,teacher_id) values
 ('11111111-1111-4111-8111-111111111111','0c000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-000000000002'),
 ('11111111-1111-4111-8111-111111111111','0c000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-000000000003')
 on conflict do nothing;
insert into public.class_operational_courses(org_id,class_id,course_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','0c000000-0000-4000-8000-00000000000a'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','0c000000-0000-4000-8000-00000000000b'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-0000000000c3','0c000000-0000-4000-8000-00000000000c')
 on conflict do nothing;
commit;
