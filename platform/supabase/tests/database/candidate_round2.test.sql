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
insert into public.rooms(id,org_id,name,branch,allow_shared) select pg_temp.k(n),pg_temp.k(1),'Room '||n,'Samyan',true from generate_series(20,25) n;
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
 from (select jsonb_build_array(pg_temp.m('2026-09-15T09:00:00+07:00',180,24,'separate')) m) x;
select ok((select p->'issues' @> '[{"reason":"mix-chain"}]' from plans where label='chain'),'a meeting overlapping two meetings that do not overlap each other is a chain');
select * from finish();
rollback;
