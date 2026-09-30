begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(7);

-- R10 (Claude 30 Sep 07:10 P3): a pupil comment is read only by the report's author and the school's admins; a parent,
-- the pupil, another teacher and an admin of another school read none (attendance_read; Claude 09:04 P3 #9). Seed
-- people: 1 admin A (+teacher), 2 teacher A, 3 teacher A (another class), 4 a demo pupil, 6 parent A, 8 admin B.
-- A synthetic class, meeting, report and comment; rolls back.
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000f51','11111111-1111-4111-8111-111111111111','Test Class F51','00000000-0000-4000-8000-000000000002','active');
insert into public.class_members(org_id,class_id,student_id,joined_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f51','00000000-0000-4000-8000-000000000004','2026-01-01T00:00:00Z');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
values('00000000-0000-4000-8000-000000000f61','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f51',
 '00000000-0000-4000-8000-000000000002',now()-interval '2 hours',now()-interval '1 hour');
insert into public.teaching_logs(id,org_id,session_id,author_id,status)
values('00000000-0000-4000-8000-000000000f71','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f61',
 '00000000-0000-4000-8000-000000000002','draft');
insert into public.attendance(org_id,log_id,student_id,present,comment)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f71','00000000-0000-4000-8000-000000000004',true,'Synthetic comment');
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),1,'the fixture holds one comment row');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),1,'the author reads the comment');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),1,'an admin of the school reads it');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),0,'another teacher reads none');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),0,'a parent reads none');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),0,'the pupil reads none');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select count(*)::integer from public.attendance where log_id='00000000-0000-4000-8000-000000000f71'),0,'an admin of another school reads none');
reset role;

select * from finish();
rollback;
