-- A meeting that is already part of a mixed class can be rescheduled (20261008120000). Entirely synthetic,
-- isolated school, transaction rollback. Source for Relief's protected DB gate.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e080000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic mixed reschedule school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','mixed-move-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,4) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,4) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,13) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) values
 (pg_temp.k(20),pg_temp.k(1),'Room A','Samyan',false),(pg_temp.k(21),pg_temp.k(1),'Room B','Samyan',false),
 (pg_temp.k(22),pg_temp.k(1),'Room C','Pinklao',false),(pg_temp.k(23),pg_temp.k(1),'Room D','Samyan',false);
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',pg_temp.k(2),now());
-- Three meetings of one teacher, apart at first: 30 in the morning, 31 at noon, 32 in the afternoon.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-10 09:00+07','2026-09-10 10:30+07','regular','{python-start}'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(11),pg_temp.k(21),pg_temp.k(3),'2026-09-10 12:00+07','2026-09-10 13:30+07','regular','{coding-knight}'),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(12),pg_temp.k(23),pg_temp.k(3),'2026-09-10 15:00+07','2026-09-10 16:30+07','regular','{coding-knight}');
create temporary table plans(label text primary key,p jsonb);
grant select,insert,update on plans to authenticated;
create function pg_temp.pv(n int,clock_from text,clock_to text,room int,mode text default null,teacher int default 3) returns jsonb language sql as $$
 select public.preview_session_edit(pg_temp.k(n),('2026-09-10 '||clock_from||'+07')::timestamptz,('2026-09-10 '||clock_to||'+07')::timestamptz,pg_temp.k(room),pg_temp.k(teacher),false,mode) $$;
create function pg_temp.sv(n int,request int,label text,clock_from text,clock_to text,room int,mode text default null,teacher int default 3) returns public.sessions language sql as $$
 select public.save_session_edit(pg_temp.k(request),pg_temp.k(n),('2026-09-10 '||clock_from||'+07')::timestamptz,('2026-09-10 '||clock_to||'+07')::timestamptz,pg_temp.k(room),pg_temp.k(teacher),false,mode,(select p->'settings' from plans where plans.label=$3),true) $$;
create function pg_temp.grp(n int) returns uuid language sql as $$ select mixed_group_id from public.sessions where id=pg_temp.k(n) $$;
create function pg_temp.mode(n int) returns text language sql as $$ select mixed_pay_mode from public.sessions where id=pg_temp.k(n) $$;
select pg_temp.as_user(pg_temp.k(2));

-- Build a chain: 31 overlaps 30, then 32 overlaps 31 only. 31 is the bridge.
insert into plans values('a',pg_temp.pv(31,'10:00','11:30',21,'highest'));
select lives_ok($$select pg_temp.sv(31,100,'a','10:00','11:30',21,'highest')$$,'an ordinary meeting joins a mixed group by a checked edit');
insert into plans values('b',pg_temp.pv(32,'11:00','12:30',23,'highest'));
select is(jsonb_array_length((select p->'issues' from plans where label='b')),0,'a third meeting may join through the bridge');
select lives_ok($$select pg_temp.sv(32,101,'b','11:00','12:30',23,'highest')$$,'the chain of three is saved');
select ok(pg_temp.grp(30) is not null and pg_temp.grp(30)=pg_temp.grp(31) and pg_temp.grp(31)=pg_temp.grp(32),'three chained meetings share one group');

-- 1. A plain reschedule of a grouped meeting: no pay choice given, the group and its choice are kept.
insert into plans values('c',pg_temp.pv(32,'11:15','12:45',23));
select is(jsonb_array_length((select p->'issues' from plans where label='c')),0,'a grouped meeting can be previewed for a reschedule without choosing pay again');
select is((select p#>>'{settings,mode}' from plans where label='c'),'highest','the existing pay choice is carried into the plan');
select lives_ok($$select pg_temp.sv(32,102,'c','11:15','12:45',23)$$,'the grouped meeting is rescheduled');
select is((select starts_at from public.sessions where id=pg_temp.k(32)),'2026-09-10 11:15+07'::timestamptz,'its new time is saved');
select ok(pg_temp.grp(32)=pg_temp.grp(31) and pg_temp.grp(31)=pg_temp.grp(30),'it is still grouped with the meetings it overlaps');
select is(pg_temp.mode(32),'highest','its pay choice is unchanged');
select lives_ok($$select pg_temp.sv(32,102,'c','11:15','12:45',23)$$,'a lost reply replays the same request');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='session.edited' and entity_id=pg_temp.k(32)::text),2,'the replay adds no second audit entry');

-- 2. Changing only the room keeps the group.
insert into plans values('d',pg_temp.pv(32,'11:15','12:45',20));
select lives_ok($$select pg_temp.sv(32,103,'d','11:15','12:45',20)$$,'a grouped meeting can change room');
select ok(pg_temp.grp(32)=pg_temp.grp(31),'a room change in the same branch keeps the group');
select ok(pg_temp.pv(32,'11:15','12:45',22)->'issues' @> '[{"reason":"mix-branch"}]','a room in another branch cannot stay mixed');

-- 3. The bridge leaves: the two meetings left behind no longer overlap anything and become ordinary again.
insert into plans values('e',pg_temp.pv(31,'15:00','16:30',21));
select is(jsonb_array_length((select p->'issues' from plans where label='e')),0,'the bridge may move to a free time');
select is(jsonb_array_length((select p#>'{rows,0,mixed,regroup}' from plans where label='e')),2,'the plan names both meetings left behind');
select lives_ok($$select pg_temp.sv(31,104,'e','15:00','16:30',21)$$,'the bridge is moved away');
select ok(pg_temp.grp(30) is null and pg_temp.grp(31) is null and pg_temp.grp(32) is null,'no meeting stays grouped when nothing overlaps');
select ok(pg_temp.mode(30) is null and pg_temp.mode(31) is null and pg_temp.mode(32) is null,'their pay choice is cleared with the group');

-- 4. Now ordinary again, the meetings can be mixed with a different pay choice.
insert into plans values('f',pg_temp.pv(31,'09:30','11:30',21,'separate'));
select lives_ok($$select pg_temp.sv(31,105,'f','09:30','11:30',21,'separate')$$,'a meeting that left a group can be mixed again');
select ok(pg_temp.grp(30)=pg_temp.grp(31) and pg_temp.grp(31)=pg_temp.grp(32),'31 from 09:30 to 11:30 overlaps both others: one group of three');
select is(pg_temp.mode(30),'separate','the new pay choice applies to the new group');
select ok(pg_temp.pv(31,'09:45','11:30',21,'highest')->'issues' @> '[{"reason":"mix-pay-choice"}]','a different pay choice than the group it stays in is refused');

-- 5. One member leaves, the other two still overlap each other: they stay one group, the mover is ordinary.
insert into plans values('g0',pg_temp.pv(32,'10:00','11:00',20));
select ok((select p->'issues' from plans where label='g0') @> '[{"reason":"room-conflict"}]','a private room conflict is still reported for a grouped meeting');
insert into plans values('g1',pg_temp.pv(32,'10:00','11:00',23));
select lives_ok($$select pg_temp.sv(32,106,'g1','10:00','11:00',23)$$,'a member moves inside the group');
insert into plans values('g2',pg_temp.pv(32,'16:00','17:00',23));
select lives_ok($$select pg_temp.sv(32,107,'g2','16:00','17:00',23)$$,'a member leaves the group for a free time');
select ok(pg_temp.grp(32) is null,'the meeting that left is ordinary');
select ok(pg_temp.grp(30) is not null and pg_temp.grp(30)=pg_temp.grp(31),'the two it left still overlap and stay grouped');
select is(pg_temp.mode(30),'separate','the remaining group keeps its pay choice');

-- 6. Another teacher takes a grouped meeting: it leaves the group; the one left alone becomes ordinary.
insert into plans values('h',pg_temp.pv(31,'09:30','11:30',21,null,4));
select is(jsonb_array_length((select p->'issues' from plans where label='h')),0,'a grouped meeting may be given to a free teacher');
select lives_ok($$select pg_temp.sv(31,108,'h','09:30','11:30',21,null,4)$$,'the teacher change is saved');
select ok(pg_temp.grp(31) is null and pg_temp.grp(30) is null,'with different teachers the two meetings are ordinary');
insert into plans values('i',pg_temp.pv(31,'09:30','11:30',21,'highest'));
select lives_ok($$select pg_temp.sv(31,109,'i','09:30','11:30',21,'highest')$$,'back with the first teacher it is mixed again');
select ok(pg_temp.grp(31) is not null and pg_temp.grp(31)=pg_temp.grp(30),'30 and 31 are one group for the pay checks below');

-- 7. Every other writer is still refused, and the marker alone opens nothing.
reset role;
select throws_ok($$update public.sessions set starts_at=starts_at+interval '5 minutes',ends_at=ends_at+interval '5 minutes' where id=pg_temp.k(31)$$,
 '55000','Mixed meetings must be cancelled and rebooked together','a direct write cannot move a grouped meeting');
select throws_ok($$update public.sessions set mixed_group_id=null,mixed_pay_mode=null where id=pg_temp.k(31)$$,
 '55000','Mixed meetings must be cancelled and rebooked together','a direct write cannot detach a grouped meeting');
select set_config('algth.mixed_regroup','checked-edit',true);
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
select throws_ok($$update public.sessions set mixed_group_id=null,mixed_pay_mode=null where id=pg_temp.k(31)$$,
 '42501','Admin required','the marker without an admin does not open the guard');
select set_config('algth.mixed_regroup','',true);

-- 8. Pay protection: once a meeting of the group has a report, nothing in the group regroups.
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 values(pg_temp.k(200),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'submitted',1,1,now());
select pg_temp.as_user(pg_temp.k(2));
insert into plans values('j',pg_temp.pv(31,'15:00','16:30',21));
select ok((select p->'issues' from plans where label='j') @> '[{"reason":"mix-reported"}]','a partner with a report blocks the reschedule');
select throws_ok($$select pg_temp.sv(31,110,'j','15:00','16:30',21)$$,'23P01','Batch has conflicts','the blocked reschedule does not save');
select is((select starts_at from public.sessions where id=pg_temp.k(31)),'2026-09-10 09:30+07'::timestamptz,'the blocked meeting keeps its time');
select ok(pg_temp.grp(31)=pg_temp.grp(30),'and its group');
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 values(pg_temp.k(201),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),'submitted',1,1,now());
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select pg_temp.pv(31,'15:00','16:30',21)$$,'42501','Session has a submitted log','a reported meeting itself stays locked');
select lives_ok($$select public.review_teaching_log(id,true,null) from public.teaching_logs where org_id=pg_temp.k(1) order by id desc$$,'reports of the regrouped pair approve');
select ok((select sum(l.pay_amount) between 600 and 700 from public.teaching_logs l where l.org_id=pg_temp.k(1)),'highest once after the regroups: one meeting is paid (600 for 90 minutes or about 667 for 120), not both (about 1267)');

select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select pg_temp.pv(32,'16:00','17:00',23)$$,'42501','Admin required','a teacher cannot use the checked edit');
reset role;
select ok(not has_function_privilege('authenticated','public.plan_mixed_regroup(uuid,uuid,uuid,uuid,uuid,uuid,timestamptz,timestamptz,text)','execute'),'the regroup planner is private');
select ok(not has_function_privilege('anon','public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean)','execute'),'anonymous callers cannot save an edit');
select * from finish();
rollback;
