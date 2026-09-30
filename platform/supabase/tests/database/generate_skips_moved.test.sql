begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(24);

-- Relief (Claude 30 Sep 08:22, K18): generating a window a second time never recreates a meeting that was moved away
-- from its start, by its teacher (move_my_session) or by an admin (update_session); a new week still generates. Seed
-- people: 1 admin A (+teacher), 2 teacher A, 3 teacher Other. Two synthetic weekly classes with the same slot
-- (Thursdays 10:00): C11 of teacher A, C12 of teacher Other (generated only at the end); rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';
insert into public.ops_settings(org_id,cutover_at,imports_enabled,pay_locks_enabled)
values('11111111-1111-4111-8111-111111111111','2026-10-06 00:00+07',false,false);
insert into public.classes(id,org_id,name,teacher_id,status,learning_platform,code,branch,weekly_pattern,starts_on) values
 ('00000000-0000-4000-8000-000000000c11','11111111-1111-4111-8111-111111111111','Test Class C11','00000000-0000-4000-8000-000000000002',
  'active','algonova','zzc11','Test Branch','[{"day":4,"start":"10:00","minutes":60}]'::jsonb,'2026-10-01'),
 ('00000000-0000-4000-8000-000000000c12','11111111-1111-4111-8111-111111111111','Test Class C12','00000000-0000-4000-8000-000000000003',
  'active','algonova','zzc12','Test Branch','[{"day":4,"start":"10:00","minutes":60}]'::jsonb,'2026-10-01');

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

-- Only a meeting's first planned start is skipped (Claude 30 Sep 09:59 P3 #1). The teacher moves 22 October a week on,
-- to 29 October (not generated yet), and an admin moves it back. 29 October is a start the meeting only passed
-- through, so generating to 1 November still makes it.
select set_config('test.third',(select id::text from public.sessions where class_id='00000000-0000-4000-8000-000000000c11' and starts_at='2026-10-22 10:00+07'),true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session(current_setting('test.third')::uuid,'2026-10-29 10:00+07')$$,'the teacher moves 22 October a week on');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.update_session(current_setting('test.third')::uuid,'2026-10-22 10:00+07','2026-10-22 11:00+07',null,null)$$,
 'an admin moves it back to 22 October');
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-11-01')-'clashes'-'closed_days'-'dry_run',
 '{"created":1,"skipped":3,"clash_count":0}'::jsonb,'generating to 1 November makes 29 October, a start 22 October only passed through');
reset role;
select is((select array_agg(to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI') order by starts_at) from public.sessions
  where class_id='00000000-0000-4000-8000-000000000c11'),array['10-09 19:00','10-16 19:00','10-22 10:00','10-29 10:00'],
 'four meetings, each once: 22 October back at its start, and 29 October');

-- Guards (Claude 30 Sep 09:59 P3 #2). A moved meeting that is then cancelled still holds its first planned start.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.cancel_session(current_setting('test.first')::uuid,'Synthetic cancellation')$$,
 'an admin cancels the moved first meeting');
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-11-01')-'clashes'-'closed_days'-'dry_run',
 '{"created":0,"skipped":4,"clash_count":0}'::jsonb,'a regeneration does not make 8 October for the cancelled moved meeting');
-- The skip is per class: C12, with the same slot and generated after all the moves, gets every week.
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c12','2026-10-05','2026-11-01')-'clashes'-'closed_days'-'dry_run',
 '{"created":4,"skipped":0,"clash_count":0}'::jsonb,'a second class with the same slot gets 8, 15, 22 and 29 October');
reset role;

-- An admin's wrong week corrected (Claude 30 Sep 12:03 P3 #1): an admin moves 29 October a week on, to 5 November
-- (not generated yet), and back, so both of the meeting's rows are 'session.rescheduled'. 5 November is a start the
-- meeting only passed through, so generating to 8 November still makes it.
select set_config('test.fourth',(select id::text from public.sessions where class_id='00000000-0000-4000-8000-000000000c11' and starts_at='2026-10-29 10:00+07'),true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.update_session(current_setting('test.fourth')::uuid,'2026-11-05 10:00+07','2026-11-05 11:00+07',null,null)$$,
 'an admin moves 29 October a week on, to 5 November');
select lives_ok($$select public.update_session(current_setting('test.fourth')::uuid,'2026-10-29 10:00+07','2026-10-29 11:00+07',null,null)$$,
 'the admin moves it back to 29 October');
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-11-08')-'clashes'-'closed_days'-'dry_run',
 '{"created":1,"skipped":4,"clash_count":0}'::jsonb,'generating to 8 November makes 5 November, a start 29 October only passed through');
reset role;
select is((select array_agg(action order by id) from public.audit_log where entity='sessions' and entity_id=current_setting('test.fourth')
  and action in ('session.moved','session.rescheduled')),array['session.rescheduled','session.rescheduled'],
 'both moves were the admin''s: two session.rescheduled rows, no teacher move');
select is((select array_agg(to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI') order by starts_at) from public.sessions
  where class_id='00000000-0000-4000-8000-000000000c11'),array['10-09 19:00','10-16 19:00','10-22 10:00','10-29 10:00','11-05 10:00'],
 'five meetings, each once: 29 October back at its start, and 5 November');

-- A meeting moved twice without coming back (Claude 30 Sep 19:04 P3 #1): the teacher moves 5 November to Friday
-- 6 November 19:00, and an admin moves it on to Saturday 7 November 19:00. 5 November is its first planned start (the
-- 'from' of its first move), so generating to 8 November does not make it again: no second meeting that week, paid twice.
select set_config('test.fifth',(select id::text from public.sessions where class_id='00000000-0000-4000-8000-000000000c11' and starts_at='2026-11-05 10:00+07'),true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.move_my_session(current_setting('test.fifth')::uuid,'2026-11-06 19:00+07')$$,
 'the teacher moves 5 November to 6 November 19:00');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.update_session(current_setting('test.fifth')::uuid,'2026-11-07 19:00+07','2026-11-07 20:00+07',null,null)$$,
 'an admin moves it on to 7 November 19:00');
select is(public.generate_class_sessions('00000000-0000-4000-8000-000000000c11','2026-10-05','2026-11-08')-'clashes'-'closed_days'-'dry_run',
 '{"created":0,"skipped":5,"clash_count":0}'::jsonb,'generating to 8 November does not make 5 November, the first planned start of a meeting moved twice');
reset role;
select is((select array_agg(to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI') order by starts_at) from public.sessions
  where class_id='00000000-0000-4000-8000-000000000c11'),array['10-09 19:00','10-16 19:00','10-22 10:00','10-29 10:00','11-07 19:00'],
 'five meetings, each once: the twice-moved meeting only at 7 November 19:00, and no 11-05');

-- The one index entry per move or reschedule that the generator and move_my_session read (Claude 09:59: 20.4 s -> 1.2 s).
select is((select indexdef from pg_indexes where schemaname='public' and tablename='audit_log' and indexname='audit_log_session_moves'),
 'CREATE INDEX audit_log_session_moves ON public.audit_log USING btree (org_id, entity_id, id) WHERE (action = ANY (ARRAY[''session.moved''::text, ''session.rescheduled''::text]))',
 'the moves index holds both actions, by school, meeting and order');

select * from finish();
rollback;
