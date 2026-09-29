begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(5);

-- Relief (Claude 30 Sep 05:07 P3): an admin cannot add meetings that start before the cutover line T. Seed people:
-- 1 admin A (+teacher), 2 teacher A. A synthetic class of teacher A; everything rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111','2026-10-06 00:00+07',false,false);
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000e11','11111111-1111-4111-8111-111111111111','Test Class E11','00000000-0000-4000-8000-000000000002','active');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select * from public.schedule_sessions('00000000-0000-4000-8000-000000000e11',null,null,'2026-10-05 23:59+07',60,4)$$,
 '22023','Meeting before cutover','meetings that would start before T are refused');
select throws_ok($$select * from public.schedule_sessions('00000000-0000-4000-8000-000000000e11',null,null,'2026-09-29 10:00+07',60,4)$$,
 '22023','Meeting before cutover','a run whose later weeks pass T is refused as well: its first meeting is before T');
select lives_ok($$select * from public.schedule_sessions('00000000-0000-4000-8000-000000000e11',null,null,'2026-10-06 00:00+07',60,2)$$,
 'meetings may start at T exactly');
reset role;
select is((select count(*)::integer from public.sessions where class_id='00000000-0000-4000-8000-000000000e11'), 2,
 'only the two meetings from T were created');
-- Without a cutover line nothing changes.
update public.ops_settings set cutover_at=null where org_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select lives_ok($$select * from public.schedule_sessions('00000000-0000-4000-8000-000000000e11',null,null,'2026-09-29 10:00+07',60,1)$$,
 'with no cutover line, any start is allowed as before');
reset role;

select * from finish();
rollback;
