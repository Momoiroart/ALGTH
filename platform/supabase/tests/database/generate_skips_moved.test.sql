begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(7);

-- Relief (Claude 30 Sep 08:22, K18): generating a window a second time never recreates a meeting that was moved away
-- from its start, by its teacher (move_my_session) or by an admin (update_session); a new week still generates. Seed
-- people: 1 admin A (+teacher), 2 teacher A. A synthetic weekly class (Thursdays 10:00) of teacher A; rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111','2026-10-06 00:00+07',false,false);
insert into public.classes(id,org_id,name,teacher_id,status,learning_platform,code,branch,weekly_pattern,starts_on)
values('00000000-0000-4000-8000-000000000c11','11111111-1111-4111-8111-111111111111','Test Class C11','00000000-0000-4000-8000-000000000002',
 'active','algonova','zzc11','Test Branch','[{"day":4,"start":"10:00","minutes":60}]'::jsonb,'2026-10-01');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-10-18')->>'created','2',
 'the first generation makes Thursday 8 and 15 October');
reset role;
select set_config('test.first',(select id::text from public.sessions where class_id='00000000-0000-4000-8000-000000000c11' and starts_at='2026-10-08 10:00+07'),true);
select set_config('test.second',(select id::text from public.sessions where class_id='00000000-0000-4000-8000-000000000c11' and starts_at='2026-10-15 10:00+07'),true);

-- The teacher moves 8 October to Friday 9 October 19:00 (away from the seed's meetings); the window is generated again.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session(current_setting('test.first')::uuid,'2026-10-09 19:00+07')$$,'the teacher moves the first meeting');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-10-18')-'clashes'-'closed_days'-'dry_run',
 '{"created":0,"skipped":2,"clash_count":0}'::jsonb,'a second generation does not make 8 October again');
-- An admin moves 15 October to Friday 16 October 19:00; the window is generated a third time, one week longer.
select lives_ok($$select public.update_session(current_setting('test.second')::uuid,'2026-10-16 19:00+07','2026-10-16 20:00+07',null,null)$$,
 'an admin moves the second meeting');
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-10-25')-'clashes'-'closed_days'-'dry_run',
 '{"created":1,"skipped":2,"clash_count":0}'::jsonb,'a third generation makes only the new week (22 October), not 8 or 15 October');
reset role;
select is((select array_agg(to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI') order by starts_at) from public.sessions
  where class_id='00000000-0000-4000-8000-000000000c11'),array['10-09 19:00','10-16 19:00','10-22 10:00'],
 'three meetings, each once: the two moved ones and the new week');
select is((select count(*)::integer from public.audit_log where entity='sessions' and action in ('session.moved','session.rescheduled')
  and entity_id in (current_setting('test.first'),current_setting('test.second'))),2,'each move left its one row, which the generator reads');

select * from finish();
rollback;
