-- Relief-owned execution: isolated synthetic organization, rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e071130-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic range editing');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','range-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,4) n;
insert into public.profiles(id,org_id,display_name,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic range staff '||n,'active' from generate_series(2,4) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic range class '||n,pg_temp.k(3),'active' from generate_series(10,11) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) values(pg_temp.k(20),pg_temp.k(1),'Range room A','Samyan',false),(pg_temp.k(21),pg_temp.k(1),'Range room B','Samyan',false);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(21),pg_temp.k(4),'2026-10-14 13:00+07','2026-10-14 14:30+07','regular','{python-start}'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(21),pg_temp.k(4),'2026-10-28 13:00+07','2026-10-28 14:30+07','regular','{python-start}'),
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(11),pg_temp.k(20),pg_temp.k(3),'2026-10-14 13:00+07','2026-10-14 14:30+07','regular','{coding-knight}'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(11),pg_temp.k(20),pg_temp.k(3),'2026-10-28 13:00+07','2026-10-28 14:30+07','regular','{coding-knight}');
-- audit_sessions writes one row per fixture insert above; the assertions count rows written after this point.
create temporary table audit_base as select count(*)::int n from public.audit_log where org_id=pg_temp.k(1);
grant select on audit_base to authenticated;
create temporary table plans(p jsonb);
grant select,insert on plans to authenticated;
create function pg_temp.preview() returns jsonb language sql as $$ select public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(30),pg_temp.k(31)],jsonb_build_object('teacher',pg_temp.k(3),'room',pg_temp.k(20),'share',true,'mode','highest')) $$;
create function pg_temp.save(p jsonb) returns jsonb language sql as $$ select public.save_session_range_edit(pg_temp.k(100),pg_temp.k(10),array[pg_temp.k(30),pg_temp.k(31)],jsonb_build_object('teacher',pg_temp.k(3),'room',pg_temp.k(20),'share',true,'mode','highest'),p,true) $$;
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
set local role authenticated;
select throws_ok('select pg_temp.preview()','42501','Admin required','teacher cannot bulk edit');
reset role;
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
set local role authenticated;
insert into plans select pg_temp.preview();
select is((select (p->>'count')::int from plans),2,'preview covers exact selected meetings across pay periods');
select is((select jsonb_array_length(p->'issues') from plans),0,'independent same-branch occurrences can mix across date range');
select is((select count(*)::int from public.sessions where id in(pg_temp.k(30),pg_temp.k(31)) and teacher_id=pg_temp.k(4)),2,'preview leaves source teachers unchanged');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1))-(select n from audit_base),0,'preview leaves no audit');
select is((select count(*)::int from public.session_booking_batches where org_id=pg_temp.k(1)),0,'preview leaves no receipts');
select throws_ok($$select public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(30),pg_temp.k(30)],'{"share":true}')$$,'22023','Invalid range edit','duplicate selection rejected');
select throws_ok($$select public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(40)],'{"share":true}')$$,'42501','Meeting selection unavailable','different-class identity rejected');
select throws_ok($$select pg_temp.save(jsonb_set((select p from plans),'{plans,1,preview,settings}','{}'::jsonb))$$,'40001','Range edit changed','stale second meeting aborts whole save');
select is((select count(*)::int from public.sessions where id in(pg_temp.k(30),pg_temp.k(31)) and teacher_id=pg_temp.k(4)),2,'first edit rolls back when second fails');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1))-(select n from audit_base),0,'failed atomic save leaves no audit');
select lives_ok('select pg_temp.save((select p from plans))','entire range saves');
select is((select count(*)::int from public.sessions where id in(pg_temp.k(30),pg_temp.k(31)) and teacher_id=pg_temp.k(3) and room_id=pg_temp.k(20)),2,'teacher and room copied to each selected meeting');
select is((select count(*)::int from public.sessions where id in(pg_temp.k(30),pg_temp.k(31)) and ends_at-starts_at=interval '90 minutes'),2,'durations preserved');
select is((select count(distinct mixed_group_id)::int from public.sessions where org_id=pg_temp.k(1)),2,'each occurrence has its own pay group, not one cross-period meeting');
select lives_ok('select pg_temp.save((select p from plans))','same request retries safely');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='session.edited'),2,'retry does not duplicate edits');
select * from finish();
rollback;
