-- Relief's 8 Oct 23:33 Q (and P3 2): one booking cannot put one class twice into a group; the row-level group rule;
-- a real chain is refused. Entirely synthetic, isolated school, transaction rollback.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e092000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic round two school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','round-two-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,3) n;
insert into public.profiles(id,org_id,display_name,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,3) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,15) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) select pg_temp.k(n),pg_temp.k(1),'Z'||(n-19),'Online',true from generate_series(20,25) n;
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now());
-- A (class 10) and B (class 11), both 09:00-12:00 on 14 Sep, one highest group; C (class 12) 09:00-10:00 and D (class 13)
-- 11:00-12:00 on 15 Sep, ordinary, apart.
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-14 09:00+07','2026-09-14 12:00+07','regular','{python-start}',pg_temp.k(30),'highest'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(11),pg_temp.k(21),pg_temp.k(3),'2026-09-14 09:00+07','2026-09-14 12:00+07','regular','{python-start}',pg_temp.k(30),'highest');
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(12),pg_temp.k(22),pg_temp.k(3),'2026-09-15 09:00+07','2026-09-15 10:00+07','regular','{python-start}'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(13),pg_temp.k(23),pg_temp.k(3),'2026-09-15 11:00+07','2026-09-15 12:00+07','regular','{python-start}');
create function pg_temp.m(t text,minutes int,room int,mode text) returns jsonb language sql as $$
 select jsonb_build_object('starts_at',t,'minutes',minutes,'teacher_id',pg_temp.k(3),'room_id',pg_temp.k(room),'mixed_pay',mode) $$;
create temporary table plans(label text primary key,meetings jsonb,p jsonb);
grant select,insert on plans to authenticated;
select pg_temp.as_user(pg_temp.k(2));

-- Q. Class 14 booked as two highest rows, 09:00-10:00 and 11:00-12:00: each alone fits inside the group; together
-- they would put class 14 into it twice. The later row is refused and the booking does not save.
insert into plans select 'q',m,public.preview_session_batch(pg_temp.k(14),null,m,'weekly','regular','{python-start}')
 from (select jsonb_build_array(pg_temp.m('2026-09-14T09:00:00+07:00',60,24,'highest'),pg_temp.m('2026-09-14T11:00:00+07:00',60,25,'highest')) m) x;
select ok((select p->'issues' @> '[{"row":2,"reason":"mix-same-class"}]' from plans where label='q'),'a later row joining the group an earlier row joins is refused');
select throws_ok($$select public.book_session_batch(pg_temp.k(500),pg_temp.k(14),null,(select meetings from plans where label='q'),'weekly','regular','{python-start}',(select p->'settings' from plans where label='q'))$$,
 '23P01','Batch has conflicts','the two-row booking does not save');
select is((select count(*)::int from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(14)),0,'nothing of class 14 was written');
-- One row alone still joins.
insert into plans select 'q1',m,public.preview_session_batch(pg_temp.k(14),null,m,'weekly','regular','{python-start}')
 from (select jsonb_build_array(pg_temp.m('2026-09-14T09:00:00+07:00',60,24,'highest')) m) x;
select is(jsonb_array_length((select p->'issues' from plans where label='q1')),0,'one nested row of class 14 may join');

-- Q, database level: a direct write cannot put a class twice into a group, nor a crossing or chained member.
reset role;
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
select throws_ok($$insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode)
 values(pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(22),pg_temp.k(3),'2026-09-14 10:00+07','2026-09-14 11:00+07','regular','{python-start}',pg_temp.k(30),'highest')$$,
 '23P01','Mixed group rule','the same class twice in a group is refused at the table');
select throws_ok($$insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode)
 values(pg_temp.k(33),pg_temp.k(1),pg_temp.k(15),pg_temp.k(22),pg_temp.k(3),'2026-09-14 11:30+07','2026-09-14 13:00+07','regular','{python-start}',pg_temp.k(30),'highest')$$,
 '23P01','Mixed group rule','a crossing member of a highest group is refused at the table');
select lives_ok($$insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode)
 values(pg_temp.k(34),pg_temp.k(1),pg_temp.k(15),pg_temp.k(22),pg_temp.k(3),'2026-09-14 10:00+07','2026-09-14 11:00+07','regular','{python-start}',pg_temp.k(30),'highest')$$,
 'a nested member of another class is accepted at the table');

-- P3 2. A real chain: N (class 15) 09:00-12:00 on 15 Sep overlaps C and D, which do not overlap each other.
select pg_temp.as_user(pg_temp.k(2));
insert into plans select 'chain',m,public.preview_session_batch(pg_temp.k(15),null,m,'weekly','regular','{python-start}')
 from (select jsonb_build_array(pg_temp.m('2026-09-15T09:00:00+07:00',180,24,'highest')) m) x;
select ok((select p->'issues' @> '[{"reason":"mix-chain"}]' from plans where label='chain'),'a meeting overlapping two meetings that do not overlap each other is a chain');
-- Separately paid overlaps do not form a highest-pay chain (Owner 9 October rule).
insert into plans select 'separate-chain',m,public.preview_session_batch(pg_temp.k(15),null,m,'weekly','regular','{python-start}')
 from (select jsonb_build_array(pg_temp.m('2026-09-15T09:00:00+07:00',180,24,'separate')) m) x;
select ok((select not (p->'issues' @> '[{"reason":"mix-chain"}]') from plans where label='separate-chain'),'separately paid crossing overlaps are not refused as a highest-pay chain');
-- T. Nobody signed in reads cancel_reason from the table; staff get reasons only for meetings they may see.
reset role;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','round-two-'||n||'@example.test','{}','{}',now(),now() from generate_series(4,5) n;
insert into public.profiles(id,org_id,display_name,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic person '||n,'active' from generate_series(4,5) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'teacher');
update public.sessions set status='cancelled',cancel_reason='Synthetic staff reason' where id=pg_temp.k(40);
select is((select array_agg(attname::text order by attname) from pg_attribute where attrelid='public.sessions'::regclass and attnum>0
 and not attisdropped and not has_column_privilege('authenticated','public.sessions',attname,'select')),array['cancel_reason'],
 'signed-in users may read every meeting column except the cancel reason');
select ok(not has_table_privilege('anon','public.sessions','select'),'anonymous users read no meetings');
select pg_temp.as_user(pg_temp.k(4));
select throws_ok($$select cancel_reason from public.sessions$$,'42501',null,'a parent cannot read the cancel reason column');
select throws_ok($$select * from public.sessions$$,'42501',null,'nor through select *');
select is((select count(*)::int from public.session_cancel_reasons(array[pg_temp.k(40)])),0,'a parent gets no reason from the function');
select pg_temp.as_user(pg_temp.k(5));
select is((select count(*)::int from public.session_cancel_reasons(array[pg_temp.k(40)])),0,'a teacher of other classes gets no reason');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select cancel_reason from public.sessions$$,'42501',null,'staff do not read the column directly either');
select is((select cancel_reason from public.session_cancel_reasons(array[pg_temp.k(40),pg_temp.k(41)])),'Synthetic staff reason','the meeting''s teacher gets the reason');
select is((select cancel_reason from public.get_calendar_sessions('2026-09-14T17:00Z','2026-09-15T17:00Z') where id=pg_temp.k(40)),'Synthetic staff reason','the staff calendar still carries it');
select pg_temp.as_user(pg_temp.k(2));
select is((select count(*)::int from public.session_cancel_reasons(array[pg_temp.k(40),pg_temp.k(41)])),1,'an admin gets the reason, and none for a meeting without one');
select throws_ok($$select * from public.session_cancel_reasons(array_fill(gen_random_uuid(),array[501]))$$,'22023',null,'a list longer than 500 is refused');
-- P3 6. The single-edit receipt keeps a hash of the settings, and a retry with the same request still returns the meeting.
insert into plans values('edit',null,public.preview_session_edit(pg_temp.k(41),'2026-09-16 11:00+07','2026-09-16 12:00+07',pg_temp.k(23),pg_temp.k(3),false,null));
select lives_ok($$select public.save_session_edit(pg_temp.k(600),pg_temp.k(41),'2026-09-16 11:00+07','2026-09-16 12:00+07',pg_temp.k(23),pg_temp.k(3),false,null,(select p->'settings' from plans where label='edit'),true)$$,'the edit saves');
reset role;
select ok((select not payload ? 'settings' and payload->>'settings_md5'=md5((select p->'settings' from plans where label='edit')::text)
 from public.session_booking_batches where request_id=pg_temp.k(600)),'the receipt holds the settings hash, not the snapshot');
select is((select count(*)::int from public.session_booking_batches where (payload->>'operation'='edit' and payload ? 'settings')
 or (payload->>'operation'='range-edit' and payload ? 'expected')),0,'no stored edit or range-edit receipt keeps a snapshot');
select pg_temp.as_user(pg_temp.k(2));
select is((select starts_at from public.save_session_edit(pg_temp.k(600),pg_temp.k(41),'2026-09-16 11:00+07','2026-09-16 12:00+07',pg_temp.k(23),pg_temp.k(3),false,null,(select p->'settings' from plans where label='edit'),true)),
 '2026-09-16 11:00+07'::timestamptz,'a retry of the same request returns the saved meeting');
-- Relief 9 Oct 00:24 P3 2: anyone who is not staff gets no rows before any input check.
select pg_temp.as_user(pg_temp.k(4));
select is((select count(*)::int from public.session_cancel_reasons(array_fill(gen_random_uuid(),array[501]))),0,'a parent gets no rows, not an input error');
-- P3 1: a teacher who is also a guardian (legacy data; the role guards forbid it today) sees the child's class in the
-- staff calendar, but without the staff's cancel reason.
reset role;
set local session_replication_role=replica;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','round-two-'||n||'@example.test','{}','{}',now(),now() from generate_series(6,7) n;
insert into public.profiles(id,org_id,display_name,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic person '||n,'active' from generate_series(6,7) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(6),pg_temp.k(1),'teacher'),(pg_temp.k(6),pg_temp.k(1),'parent'),(pg_temp.k(7),pg_temp.k(1),'student');
insert into public.student_profiles(user_id,org_id) values(pg_temp.k(7),pg_temp.k(1));
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(12),pg_temp.k(7));
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(6),pg_temp.k(7),now());
set local session_replication_role=origin;
select pg_temp.as_user(pg_temp.k(6));
select ok(exists(select 1 from public.get_calendar_sessions('2026-09-14T17:00Z','2026-09-15T17:00Z') where id=pg_temp.k(40) and cancel_reason is null),
 'a teacher-guardian sees the child''s cancelled meeting with no reason');
select is((select count(*)::int from public.session_cancel_reasons(array[pg_temp.k(40)])),0,'and gets no reason from the function either');
select pg_temp.as_user(pg_temp.k(3));
select is((select cancel_reason from public.get_calendar_sessions('2026-09-14T17:00Z','2026-09-15T17:00Z') where id=pg_temp.k(40)),'Synthetic staff reason','the meeting''s teacher still does');
-- P3 3: a cancelled member that crosses a highest group cannot come back as scheduled.
reset role;
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode,status) values
 (pg_temp.k(35),pg_temp.k(1),pg_temp.k(12),pg_temp.k(25),pg_temp.k(3),'2026-09-14 11:30+07','2026-09-14 13:00+07','regular','{python-start}',pg_temp.k(30),'highest','cancelled');
select throws_ok($$update public.sessions set status='scheduled' where id=pg_temp.k(35)$$,'23P01','Mixed group rule','scheduling a cancelled crossing member again is refused');
-- Relief 9 Oct 01:02 P3 b: a cancelled member with another teacher (legacy data: a booking refuses it today) cannot come
-- back into the group either.
set local session_replication_role=replica;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode,status) values
 (pg_temp.k(36),pg_temp.k(1),pg_temp.k(13),pg_temp.k(23),pg_temp.k(5),'2026-09-14 10:00+07','2026-09-14 11:00+07','regular','{python-start}',pg_temp.k(30),'highest','cancelled');
set local session_replication_role=origin;
select throws_ok($$update public.sessions set status='scheduled' where id=pg_temp.k(36)$$,'40001','Mixed group changed','scheduling a cancelled member of another teacher again is refused');
select * from finish();
rollback;
