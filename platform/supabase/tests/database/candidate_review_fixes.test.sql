-- Relief's 8 Oct 22:46 items M and O (20261009090000). Entirely synthetic, isolated school, transaction rollback.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e090000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic review fixes school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','review-fix-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,4) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,4) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,11) n;
-- Room A allows nothing room-wide; meeting 30 asked to share it. Room B is private and holds class 11 at the same time.
insert into public.rooms(id,org_id,name,branch,allow_shared) values
 (pg_temp.k(20),pg_temp.k(1),'Room A','Samyan',false),(pg_temp.k(21),pg_temp.k(1),'Room B','Samyan',false);
-- A meeting's sharing request is an admin's choice (derive_session_room_sharing), so the fixture inserts as the admin.
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,room_share_requested) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-10-14 13:00+07','2026-10-14 14:30+07','regular','{python-start}',true),
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(11),pg_temp.k(21),pg_temp.k(4),'2026-10-14 13:00+07','2026-10-14 14:30+07','regular','{python-start}',false);
select pg_temp.as_user(pg_temp.k(2));

-- M. Changing only the room of a shared meeting does not carry its sharing into a private room that is in use.
select ok(public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(30)],jsonb_build_object('room',pg_temp.k(21)))->'issues' @> '[{"reason":"room-conflict"}]',
 'a range room change into a private room in use is a room conflict, whatever the old room allowed');
select is(public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(30)],jsonb_build_object('room',pg_temp.k(21)))#>>'{plans,0,preview,settings,share}','false',
 'the plan for the moved meeting is not shared');
select is(jsonb_array_length(public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(30)],jsonb_build_object('room',pg_temp.k(21),'share',true))->'issues'),0,
 'choosing sharing again is still allowed');
select is(public.preview_session_range_edit(pg_temp.k(10),array[pg_temp.k(30)],jsonb_build_object('teacher',pg_temp.k(3)))#>>'{plans,0,preview,settings,share}','true',
 'a range edit that keeps the room keeps its sharing');

-- O. Booking receipts and plans hold no report text.
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,note,review_reason)
 values(pg_temp.k(200),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'rejected','Synthetic private note text','Synthetic review reason text');
select pg_temp.as_user(pg_temp.k(2));
create temporary table plan_o(p jsonb);
grant select,insert on plan_o to authenticated;
insert into plan_o select public.preview_session_edit(pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null);
select is((select jsonb_array_length(p#>'{settings,reports}') from plan_o),1,'the plan still records the meeting''s report');
select is((select jsonb_object_keys_sorted from (select array(select jsonb_object_keys(p#>'{settings,reports,0}') order by 1) as jsonb_object_keys_sorted from plan_o) x),
 array['id','status','updated_at'],'the plan records only id, status and update time of a report');
select ok((select position('Synthetic private note text' in p::text)=0 and position('Synthetic review reason text' in p::text)=0 from plan_o),'no report text in the plan');
select lives_ok($$select public.save_session_edit(pg_temp.k(500),pg_temp.k(30),'2026-10-15 13:00+07','2026-10-15 14:30+07',pg_temp.k(20),pg_temp.k(3),false,null,(select p->'settings' from plan_o),true)$$,
 'the edit saves');
reset role;
select ok((select position('Synthetic private note text' in payload::text)=0 and position('Synthetic review reason text' in payload::text)=0
 from public.session_booking_batches where org_id=pg_temp.k(1) and request_id=pg_temp.k(500)),'no report text in the edit receipt');
-- Range receipt: a hash of the previewed plan, not the plan.
select pg_temp.as_user(pg_temp.k(2));
create temporary table plan_r(p jsonb);
grant select,insert on plan_r to authenticated;
insert into plan_r select public.preview_session_range_edit(pg_temp.k(11),array[pg_temp.k(40)],jsonb_build_object('teacher',pg_temp.k(4)));
select lives_ok($$select public.save_session_range_edit(pg_temp.k(501),pg_temp.k(11),array[pg_temp.k(40)],jsonb_build_object('teacher',pg_temp.k(4)),(select p from plan_r),false)$$,'the range edit saves');
reset role;
select ok((select payload ? 'expected_md5' and not payload ? 'expected' and length(payload->>'expected_md5')=32
 from public.session_booking_batches where org_id=pg_temp.k(1) and request_id=pg_temp.k(501)),'the range receipt keeps an md5 of the plan, not the plan');
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.save_session_range_edit(pg_temp.k(501),pg_temp.k(11),array[pg_temp.k(40)],jsonb_build_object('teacher',pg_temp.k(4)),(select p from plan_r),false)$$,
 'a lost reply still replays the same request');
select throws_ok($$select public.save_session_range_edit(pg_temp.k(501),pg_temp.k(11),array[pg_temp.k(40)],jsonb_build_object('teacher',pg_temp.k(4)),'{"count":1}'::jsonb,false)$$,
 '40001','Request already used','a different plan under the same request is refused');
select * from finish();
rollback;
