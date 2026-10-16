-- P3 synthetic history fixture. Relief executes; all changes roll back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e163000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic history school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','history-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,4) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,4) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,11) n;
-- Room A allows nothing room-wide; meeting 30 asked to share it. Room B is private and holds class 11 at the same time.
insert into public.rooms(id,org_id,name,branch,allow_shared) values
 (pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',false),(pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false);
-- A meeting's sharing request is an admin's choice (derive_session_room_sharing), so the fixture inserts as the admin.
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,room_share_requested) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-10-14 13:00+07','2026-10-14 14:30+07','regular','{python-start}',true),
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(11),pg_temp.k(21),pg_temp.k(4),'2026-10-14 13:00+07','2026-10-14 14:30+07','regular','{python-start}',false);
select pg_temp.as_user(pg_temp.k(2));


create temporary table history_plan(p jsonb);
grant select,insert on history_plan to authenticated;
insert into history_plan select public.preview_session_edit(pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null);
select lives_ok($$select public.save_session_edit(pg_temp.k(500),pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null,(select p->'settings' from history_plan),true,'  Teacher requested another day  ')$$,'edit accepts an optional reason');
select is((select detail->>'reason' from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.edited'),'Teacher requested another day','edit history stores the trimmed reason');
select is((select (detail#>>'{from,starts_at}')::timestamptz from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.edited'),'2026-10-14 13:00+07'::timestamptz,'edit retains the original start');
select is((select (detail#>>'{to,starts_at}')::timestamptz from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.edited'),'2026-10-15 13:00+07'::timestamptz,'edit retains the resulting start');
select lives_ok($$select public.save_session_edit(pg_temp.k(500),pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null,(select p->'settings' from history_plan),true,'Teacher requested another day')$$,'retry with normalized reason reuses the receipt');
select is((select count(*) from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.edited'),1::bigint,'retry does not duplicate the history');
select throws_ok($$select public.save_session_edit(pg_temp.k(500),pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null,(select p->'settings' from history_plan),true,'Changed reason')$$,'40001','Request already used','reusing a receipt with another reason is rejected');
select throws_ok($$select public.save_session_edit(pg_temp.k(501),pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null,(select p->'settings' from history_plan),true,repeat('x',501))$$,'22023','Reason too long','reason length is enforced on the server');
-- Exercise the retained ten-argument signature and its retry through the new signature.
insert into history_plan select public.preview_session_edit(pg_temp.k(40),'2026-10-16 13:00+07','2026-10-16 14:30+07',pg_temp.k(21),pg_temp.k(4),false,null);
select lives_ok($$select public.save_session_edit(pg_temp.k(502),pg_temp.k(40),'2026-10-16 13:00+07','2026-10-16 14:30+07',pg_temp.k(21),pg_temp.k(4),false,null,(select p->'settings' from history_plan where p#>>'{settings,session,id}'=pg_temp.k(40)::text),true)$$,'old clients can save without a reason');
select lives_ok($$select public.save_session_edit(pg_temp.k(502),pg_temp.k(40),'2026-10-16 13:00+07','2026-10-16 14:30+07',pg_temp.k(21),pg_temp.k(4),false,null,(select p->'settings' from history_plan where p#>>'{settings,session,id}'=pg_temp.k(40)::text),true,' ')$$,'blank reason retry matches old receipt');
select lives_ok($$select public.cancel_session(pg_temp.k(30),'  School holiday  ')$$,'admin cancels the meeting');
select is((select detail->>'reason' from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.cancelled'),'School holiday','named cancellation history stores the reason');
select is((select detail#>>'{from,status}' from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.cancelled'),'scheduled','cancellation records the old status');
select is((select detail#>>'{to,status}' from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.cancelled'),'cancelled','cancellation records the resulting status');
select throws_ok($$select public.cancel_session(pg_temp.k(30),'Again')$$,'42501','Session unavailable','repeat cancellation cannot add misleading history');
select is((select count(*) from public.audit_log where entity_id=pg_temp.k(30)::text and action='session.cancelled'),1::bigint,'only one cancellation event exists');
select ok(not has_function_privilege('anon','public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean,text)','execute'),'anonymous callers cannot use reason overload');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.save_session_edit(pg_temp.k(503),pg_temp.k(40),'2026-10-16 13:00+07','2026-10-16 14:30+07',pg_temp.k(21),pg_temp.k(4),false,null,'{}',true,'Teacher edit')$$,'42501','Admin required','teachers cannot bypass admin checks through reason overload');
select throws_ok($$select public.cancel_session(pg_temp.k(40),'Teacher cancel')$$,'42501','Admin required','cancellation remains admin-only');
reset role;
select * from finish();
rollback;
