-- P5 entirely synthetic school, future dates relative to today, transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(69);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e165000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.at_day(n int,clock_time text default '09:00') returns timestamptz language sql stable as $$
 select ((public.bangkok_date(now())+n)::text||' '||clock_time||'+07')::timestamptz $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic teacher swap school'),(pg_temp.k(9),'Synthetic foreign school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','swap-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,6) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),case when n=6 then pg_temp.k(9) else pg_temp.k(1) end,'Synthetic staff '||n,case when n=5 then 'frozen' else 'active' end from generate_series(2,6) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'teacher'),(pg_temp.k(6),pg_temp.k(9),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status,branch)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic swap class '||n,pg_temp.k(3),'active','Samyan' from generate_series(10,18) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) values(pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',false),(pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false);
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
 select pg_temp.k(100+n),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(10+n),pg_temp.at_day(10+n,'10:00') from generate_series(0,69) n;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,status,cancel_reason) values
 (pg_temp.k(200),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(80),pg_temp.at_day(80,'10:00'),'scheduled',null),
 (pg_temp.k(201),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(81),pg_temp.at_day(81,'10:00'),'cancelled','Synthetic closure'),
 (pg_temp.k(202),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(120),pg_temp.at_day(120,'10:00'),'scheduled',null),
 (pg_temp.k(203),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(0,'00:00'),pg_temp.at_day(0,'00:01'),'scheduled',null),
 (pg_temp.k(210),pg_temp.k(1),pg_temp.k(11),pg_temp.k(20),pg_temp.k(4),pg_temp.at_day(150),pg_temp.at_day(150,'10:00'),'scheduled',null),
 (pg_temp.k(211),pg_temp.k(1),pg_temp.k(13),pg_temp.k(21),pg_temp.k(3),pg_temp.at_day(150),pg_temp.at_day(150,'10:00'),'scheduled',null),
 (pg_temp.k(220),pg_temp.k(1),pg_temp.k(15),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(210),pg_temp.at_day(210,'10:00'),'scheduled',null),
 (pg_temp.k(221),pg_temp.k(1),pg_temp.k(16),pg_temp.k(21),pg_temp.k(3),pg_temp.at_day(210,'12:00'),pg_temp.at_day(210,'13:00'),'scheduled',null),
 (pg_temp.k(230),pg_temp.k(1),pg_temp.k(17),pg_temp.k(20),pg_temp.k(3),pg_temp.at_day(220),pg_temp.at_day(220,'10:00'),'scheduled',null),
 (pg_temp.k(231),pg_temp.k(1),pg_temp.k(18),pg_temp.k(21),pg_temp.k(3),pg_temp.at_day(220,'12:00'),pg_temp.at_day(220,'13:00'),'scheduled',null);
insert into public.teaching_logs(id,org_id,session_id,author_id,status,note) values(pg_temp.k(300),pg_temp.k(1),pg_temp.k(200),pg_temp.k(3),'draft','Synthetic report preserved');
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at)
 select pg_temp.k(1),start_date,end_date,payday,pg_temp.k(2),now() from public.pay_period_for(public.bangkok_date(pg_temp.at_day(120)));
select throws_ok($$insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(pg_temp.k(1),pg_temp.k(490),'{}','{}')$$,'23514',null,'missing operation cannot bypass the old nonempty receipt bound');
select throws_ok($$insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(pg_temp.k(1),pg_temp.k(491),'{"operation":"range-edit"}',array(select pg_temp.k(n) from generate_series(1,61) n))$$,'23514',null,'older range receipts retain the sixty-meeting bound');
create temporary table swap_plans(label text primary key,p jsonb);
grant select,insert,update on swap_plans to authenticated;
create temporary table baseline as select count(*) n from public.audit_log where org_id=pg_temp.k(1);
grant select on baseline to authenticated;
select pg_temp.as_user(pg_temp.k(2));
select ok(not has_function_privilege('anon','public.preview_class_teacher_swap(uuid,date,uuid)','execute'),'anonymous preview forbidden');
select throws_ok($$select public.preview_class_teacher_swap(pg_temp.k(10),public.bangkok_date(now())-1,pg_temp.k(4))$$,'22023','Invalid teacher swap','past from-date is refused');
select throws_ok($$select public.preview_class_teacher_swap(pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(5))$$,'22023','Teacher unavailable','frozen replacement refused');
select throws_ok($$select public.preview_class_teacher_swap(pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(6))$$,'22023','Teacher unavailable','foreign replacement refused');
insert into swap_plans values('bulk',public.preview_class_teacher_swap(pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(4)));
select is((select (p->>'count')::int from swap_plans where label='bulk'),70,'all seventy eligible meetings are previewed');
select is((select jsonb_array_length(p->'skipped') from swap_plans where label='bulk'),4,'draft, cancelled, locked and past meetings are listed as skipped');
select is((select count(*) from public.sessions where class_id=pg_temp.k(10) and teacher_id=pg_temp.k(4)),0::bigint,'preview changes no meeting');
select is((select teacher_id from public.classes where id=pg_temp.k(10)),pg_temp.k(3),'preview changes no default teacher');
select is((select count(*) from public.audit_log where org_id=pg_temp.k(1)),(select n from baseline),'preview leaves no audit rows');
select is((select count(*) from public.session_booking_batches where org_id=pg_temp.k(1)),0::bigint,'preview leaves no booking receipts');
select is(public.preview_class_teacher_swap(pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(4)),(select p from swap_plans where label='bulk'),'repeated previews have identical snapshots despite new simulation request IDs');
select lives_ok($$select public.save_class_teacher_swap(pg_temp.k(400),pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='bulk'),true)$$,'seventy meeting swap commits atomically');
select is((select teacher_id from public.classes where id=pg_temp.k(10)),pg_temp.k(4),'default teacher moves with meetings');
select is((select count(*) from public.sessions where class_id=pg_temp.k(10) and teacher_id=pg_temp.k(4)),70::bigint,'all seventy meetings changed');
select is((select teacher_id from public.sessions where id=pg_temp.k(200)),pg_temp.k(3),'reported meeting retains old teacher');
select is((select note from public.teaching_logs where id=pg_temp.k(300)),'Synthetic report preserved','draft report remains unchanged');
select is((select cardinality(session_ids) from public.session_booking_batches where org_id=pg_temp.k(1) and request_id=pg_temp.k(400)),70,'receipt supports more than sixty');
select lives_ok($$select public.save_class_teacher_swap(pg_temp.k(400),pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='bulk'),true)$$,'lost response retry replays receipt');
select is((select count(*) from public.audit_log where org_id=pg_temp.k(1) and action='class.teacher_swapped' and entity_id=pg_temp.k(10)::text),1::bigint,'retry does not duplicate class audit');
select pg_temp.as_user(pg_temp.k(4));
select ok(public.teaches_class(pg_temp.k(10)),'new teacher immediately has class access');
select pg_temp.as_user(pg_temp.k(3));
select is((select count(*) from public.teaching_logs where id=pg_temp.k(300)),1::bigint,'old teacher retains access to own draft report');
select throws_ok($$select public.preview_class_teacher_swap(pg_temp.k(10),public.bangkok_date(now()),pg_temp.k(4))$$,'42501','Admin required','teacher cannot run admin swap');
select pg_temp.as_user(pg_temp.k(2));
-- Conflicts remain blocking; they are not silently skipped.
insert into swap_plans values('conflict',public.preview_class_teacher_swap(pg_temp.k(13),public.bangkok_date(now()),pg_temp.k(4)));
select ok((select jsonb_array_length(p->'issues')>0 from swap_plans where label='conflict'),'overlapping replacement teacher is a blocking issue');
select throws_ok($$select public.save_class_teacher_swap(pg_temp.k(401),pg_temp.k(13),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='conflict'),true)$$,'23P01','Teacher swap has conflicts','conflict rejects the whole save');
select is((select teacher_id from public.classes where id=pg_temp.k(13)),pg_temp.k(3),'conflicting save leaves class unchanged');
-- Class-only swap and stale class snapshot.
insert into swap_plans values('empty',public.preview_class_teacher_swap(pg_temp.k(14),public.bangkok_date(now()),pg_temp.k(4)));
update public.classes set name='Synthetic renamed class' where id=pg_temp.k(14);
select throws_ok($$select public.save_class_teacher_swap(pg_temp.k(402),pg_temp.k(14),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='empty'),true)$$,'40001','Teacher swap changed','class snapshot changes require fresh preview');
update swap_plans set p=public.preview_class_teacher_swap(pg_temp.k(14),public.bangkok_date(now()),pg_temp.k(4)) where label='empty';
select is(public.save_class_teacher_swap(pg_temp.k(402),pg_temp.k(14),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='empty'),true)->>'count','0','class-only swap supports empty receipt');
-- Editable mixed groups are preserved by the established edit helper, not blanket-skipped.
insert into swap_plans values('make-mixed',public.preview_session_edit(pg_temp.k(221),pg_temp.at_day(210),pg_temp.at_day(210,'10:00'),pg_temp.k(21),pg_temp.k(3),false,'highest'));
select public.save_session_edit(pg_temp.k(410),pg_temp.k(221),pg_temp.at_day(210),pg_temp.at_day(210,'10:00'),pg_temp.k(21),pg_temp.k(3),false,'highest',(select p->'settings' from swap_plans where label='make-mixed'),true);
insert into swap_plans values('mixed-swap',public.preview_class_teacher_swap(pg_temp.k(15),public.bangkok_date(now()),pg_temp.k(4)));
select is((select (p->>'count')::int from swap_plans where label='mixed-swap'),1,'editable mixed meeting is included');
select is(public.preview_class_teacher_swap(pg_temp.k(15),public.bangkok_date(now()),pg_temp.k(4)),(select p from swap_plans where label='mixed-swap'),'mixed preview is stable across simulation request IDs');
select lives_ok($$select public.save_class_teacher_swap(pg_temp.k(411),pg_temp.k(15),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='mixed-swap'),true)$$,'mixed swap saves from its exact preview');
-- A draft on a peer protects that whole regroup operation.
insert into swap_plans values('make-protected',public.preview_session_edit(pg_temp.k(231),pg_temp.at_day(220),pg_temp.at_day(220,'10:00'),pg_temp.k(21),pg_temp.k(3),false,'highest'));
select public.save_session_edit(pg_temp.k(412),pg_temp.k(231),pg_temp.at_day(220),pg_temp.at_day(220,'10:00'),pg_temp.k(21),pg_temp.k(3),false,'highest',(select p->'settings' from swap_plans where label='make-protected'),true);
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status) values(pg_temp.k(301),pg_temp.k(1),pg_temp.k(231),pg_temp.k(3),'draft');
select pg_temp.as_user(pg_temp.k(2));
insert into swap_plans values('protected',public.preview_class_teacher_swap(pg_temp.k(17),public.bangkok_date(now()),pg_temp.k(4)));
select is((select p#>>'{skipped,0,reason}' from swap_plans where label='protected'),'group-protected','reported mixed peer is protected');
select lives_ok($$select public.save_class_teacher_swap(pg_temp.k(413),pg_temp.k(17),public.bangkok_date(now()),pg_temp.k(4),(select p from swap_plans where label='protected'),true)$$,'protected-only class still changes default teacher');
select is((select teacher_id from public.sessions where id=pg_temp.k(230)),pg_temp.k(3),'protected mixed meeting not reassigned');
reset role;
-- Future effective date: both teachers prepare/access now, defaults follow each meeting date.
insert into public.classes(id,org_id,name,teacher_id,status,branch) values(pg_temp.k(19),pg_temp.k(1),'Synthetic future handover',pg_temp.k(3),'active','Samyan');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 (pg_temp.k(240),pg_temp.k(1),pg_temp.k(19),pg_temp.k(3),pg_temp.at_day(2),pg_temp.at_day(2,'10:00')),
 (pg_temp.k(241),pg_temp.k(1),pg_temp.k(19),pg_temp.k(3),pg_temp.at_day(6),pg_temp.at_day(6,'10:00'));
select pg_temp.as_user(pg_temp.k(2));
insert into swap_plans values('future',public.preview_class_teacher_swap(pg_temp.k(19),public.bangkok_date(now())+5,pg_temp.k(4)));
select public.save_class_teacher_swap(pg_temp.k(420),pg_temp.k(19),public.bangkok_date(now())+5,pg_temp.k(4),(select p from swap_plans where label='future'),true);
select is((select previous_teacher_id from public.classes where id=pg_temp.k(19)),pg_temp.k(3),'future swap retains previous teacher');
select is((select teacher_effective_from from public.classes where id=pg_temp.k(19)),public.bangkok_date(now())+5,'effective Bangkok day is stored');
select is((select teacher_id from public.sessions where id=pg_temp.k(240)),pg_temp.k(3),'pre-date meeting stays with old teacher');
select is((select teacher_id from public.sessions where id=pg_temp.k(241)),pg_temp.k(4),'post-date meeting is prepared with new teacher');
select throws_ok($$select public.preview_class_teacher_swap(pg_temp.k(19),public.bangkok_date(now())+7,pg_temp.k(4))$$,'22023','Pending teacher swap has another date','second different future date cannot erase intermediate teacher');
select lives_ok($$select public.preview_class_teacher_swap(pg_temp.k(19),public.bangkok_date(now())+5,pg_temp.k(4))$$,'same-date pending plan can be checked again');
select pg_temp.as_user(pg_temp.k(3));
select ok(public.teaches_class(pg_temp.k(19)),'old teacher retains class access before date');
select ok(public.teacher_manages_roster(pg_temp.k(19)),'old teacher retains confirmed roster management before date');
select pg_temp.as_user(pg_temp.k(4));
select ok(public.teaches_class(pg_temp.k(19)),'new teacher gets preparation access immediately');
select ok(public.teacher_manages_roster(pg_temp.k(19)),'new teacher can prepare confirmed roster');
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select * from public.schedule_sessions(pg_temp.k(19),null,null,pg_temp.at_day(1,'14:00'),60,2,'weekly','regular','{}')$$,'default multiweek booking spans handover');
select is((select teacher_id from public.sessions where class_id=pg_temp.k(19) and starts_at=pg_temp.at_day(1,'14:00')),pg_temp.k(3),'default booking before date uses old teacher');
select is((select teacher_id from public.sessions where class_id=pg_temp.k(19) and starts_at=pg_temp.at_day(8,'14:00')),pg_temp.k(4),'default booking after date uses new teacher');
reset role;
select is(public.effective_class_teacher(pg_temp.k(19)),pg_temp.k(3),'current effective teacher is old before date');
select is(public.effective_class_teacher(pg_temp.k(19),public.bangkok_date(now())+5),pg_temp.k(4),'effective teacher changes on date without a job');
select ok(public.class_teacher_access(pg_temp.k(19),pg_temp.k(3)),'service access permits old teacher before date');
select ok(public.class_teacher_access(pg_temp.k(19),pg_temp.k(4)),'service access permits preparing teacher');
select ok(not public.class_teacher_access(pg_temp.k(19),pg_temp.k(6)),'service access rejects other-school teacher');
select ok(not public.class_teacher_access(pg_temp.k(19),pg_temp.k(5)),'service access rejects frozen teacher');
update public.classes set weekly_pattern=jsonb_build_array(jsonb_build_object('day',extract(isodow from public.bangkok_date(now())+1)::integer,'start','15:00','minutes',60)) where id=pg_temp.k(19);
select is(public.generate_class_sessions_record(pg_temp.k(2),pg_temp.k(19),public.bangkok_date(now())+1,public.bangkok_date(now())+8,'weekly','regular','{}','{}',false)->>'created','2','service generator spans handover');
select is((select teacher_id from public.sessions where class_id=pg_temp.k(19) and starts_at=pg_temp.at_day(1,'15:00')),pg_temp.k(3),'generator before date uses old teacher');
select is((select teacher_id from public.sessions where class_id=pg_temp.k(19) and starts_at=pg_temp.at_day(8,'15:00')),pg_temp.k(4),'generator after date uses new teacher');
-- Advance only the synthetic effective boundary to today, exercising read-time behavior without clock overrides.
update public.classes set teacher_effective_from=public.bangkok_date(now()) where id=pg_temp.k(19);
select is(public.effective_class_teacher(pg_temp.k(19)),pg_temp.k(4),'effective teacher switches at boundary');
select ok(not public.class_teacher_access(pg_temp.k(19),pg_temp.k(3)),'service access removes old teacher on date');
select pg_temp.as_user(pg_temp.k(3));
select ok(not public.teaches_class(pg_temp.k(19)),'old teacher loses class access on date even with remaining old protected meetings');
select throws_ok($$select public.create_unscheduled_session(pg_temp.k(19),now()-interval '1 hour',30,null)$$,'42501','Class access denied','old teacher cannot create retrospective meetings after handover');
select pg_temp.as_user(pg_temp.k(4));
select ok(public.teaches_class(pg_temp.k(19)),'new teacher retains access on date');
reset role;
-- Edge membership authority stays narrower than urgent-class teaching access.
update public.classes set needs_admin_review=true where id=pg_temp.k(19);
select ok(not public.class_teacher_access(pg_temp.k(19),pg_temp.k(4)),'service student management rejects pending-review classes');
update public.classes set needs_admin_review=false,status='archived' where id=pg_temp.k(19);
select ok(not public.class_teacher_access(pg_temp.k(19),pg_temp.k(4)),'service student management rejects archived classes');
update public.classes set needs_admin_review=true,declined_at=now(),declined_by=pg_temp.k(2),decline_reason='Synthetic declined fixture' where id=pg_temp.k(19);
select ok(not public.class_teacher_access(pg_temp.k(19),pg_temp.k(4)),'service student management rejects declined classes');
select ok(not has_function_privilege('authenticated','public.class_teacher_access(uuid,uuid)','EXECUTE'),'browser cannot impersonate actor through service helper');
select ok(has_function_privilege('service_role','public.class_teacher_access(uuid,uuid)','EXECUTE'),'verified Edge actor can use service helper');
-- Specific invalid-room cause survives preview instead of an unexplained generic conflict.
update public.rooms set active=false where id=pg_temp.k(20);
select pg_temp.as_user(pg_temp.k(2));
select ok(exists(select 1 from jsonb_array_elements(public.preview_class_teacher_swap(pg_temp.k(11),public.bangkok_date(now()),pg_temp.k(3))->'issues') i where i->>'reason'='room-unavailable'),'inactive room has actionable cause');
reset role;
-- Teacherless classes refuse even when their pattern contains no slots.
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(22),pg_temp.k(1),'Synthetic teacherless generator',null,'active');
select throws_ok($$select public.generate_class_sessions_record(pg_temp.k(2),pg_temp.k(22),public.bangkok_date(now())+1,public.bangkok_date(now())+8,'weekly','regular','{}','{}',false)$$,'22023','Teacher unavailable','teacherless empty-pattern class is refused before generation');
select * from finish();
rollback;
