begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(2);

-- Relief (Claude 30 Sep 06:12 N1): save_teaching_log holds the roster rows its attendance names, FOR SHARE, until the
-- save commits. Seed people: 2 teacher A, 4 a demo pupil. A synthetic class, membership and meeting; rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000f31','11111111-1111-4111-8111-111111111111','Test Class F31','00000000-0000-4000-8000-000000000002','active');
insert into public.class_members(org_id,class_id,student_id,joined_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f31','00000000-0000-4000-8000-000000000004','2026-01-01T00:00:00Z');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
values('00000000-0000-4000-8000-000000000f41','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000f31',
 '00000000-0000-4000-8000-000000000002',now()-interval '2 hours',now()-interval '1 hour');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('00000000-0000-4000-8000-000000000f41','{}',
  '[{"student_id":"00000000-0000-4000-8000-000000000004","present":true,"comment":""}]'::jsonb,0,'',false,false)$$,
 'the teacher saves a report that names the pupil');
reset role;
select ok(exists(select 1 from pg_catalog.pg_locks where relation='public.class_members'::regclass and mode='RowShareLock'
  and pid=pg_catalog.pg_backend_pid() and granted),
 'the roster rows the report names are held FOR SHARE until the save commits');

select * from finish();
rollback;
