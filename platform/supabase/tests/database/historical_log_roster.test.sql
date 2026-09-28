begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Dedicated synthetic class/two own historical sessions. Everything rolls back.
-- Both children remain current members; one joined between the two sessions.
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca890000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic dated reporting roster','00000000-0000-4000-8000-000000000002');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('5e890000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca890000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','1998-03-02 03:00Z','1998-03-02 04:00Z'),
 ('5e890000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca890000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','1998-03-04 03:00Z','1998-03-04 04:00Z');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca890000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','1998-03-01 00:00Z'),
 ('11111111-1111-4111-8111-111111111111','ca890000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','1998-03-03 00:00Z');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.save_teaching_log('5e890000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000005","present":true}]',0,'',false,false)$$,'22023','Attendance must list class members','earlier session rejects attendance for a child who joined later');
select lives_ok($$select public.save_teaching_log('5e890000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'',false,false)$$,'earlier session accepts its existing eligible child');
select is((select total from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000001'),1,'earlier report total excludes later enrollee');
select is((select present from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000001'),1,'earlier report attendance is counted correctly');
select lives_ok($$select public.save_teaching_log('5e890000-0000-4000-8000-000000000002','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true},{"student_id":"00000000-0000-4000-8000-000000000005","present":true}]',0,'',false,false)$$,'later session accepts both eligible children');
select is((select total from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000002'),2,'later report includes intermediate enrollee');
select is((select present from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000002'),2,'later report counts both present children');
select lives_ok($$select public.save_teaching_log('5e890000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":false}]',2,'',false,false)$$,'guest handling remains unchanged for eligible historical roster');
select is((select total from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000001'),3,'earlier total remains eligible roster plus guests');
select is((select present from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000001'),2,'guest attendance is still preserved');
reset role;

-- Boundary disproof: membership at session end is eligible, strictly later is not.
update public.class_members set joined_at='1998-03-02 04:00Z' where class_id='ca890000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-000000000005';
set local role authenticated;
select lives_ok($$select public.save_teaching_log('5e890000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000005","present":true}]',0,'',false,false)$$,'enrollment exactly at session end is eligible');
select is((select total from public.teaching_logs where session_id='5e890000-0000-4000-8000-000000000001'),2,'session-end boundary includes both eligible members');
reset role;

-- Assignment guard must survive replacement; another teacher cannot save this log.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select throws_ok($$select public.save_teaching_log('5e890000-0000-4000-8000-000000000001','{}','[]',0,'',false,false)$$,'42501','Session access denied','replacement retains assigned-teacher restriction');
reset role;
select * from finish();
rollback;
