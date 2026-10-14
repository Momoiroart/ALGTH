-- Source for Relief's protected DB gate. Entirely synthetic, isolated school,
-- transaction rollback. Writing this file does not apply migrations or run QA.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e070000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('request.jwt.claim.role','authenticated',true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic mixed booking school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','mixed-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,4) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,4) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,14) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) values
 (pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',false),(pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false),
 (pg_temp.k(22),pg_temp.k(1),'PK1','Pinklao',false),(pg_temp.k(23),pg_temp.k(1),'Z1','Online',false);
-- Catalog rule: an unknown branch can only exist as an inactive legacy room.
insert into public.rooms(id,org_id,name,branch,allow_shared,active) values
 (pg_temp.k(24),pg_temp.k(1),'Room E','',false,false);
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',pg_temp.k(2),now());
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-10 09:00+07','2026-09-10 10:30+07','regular','{python-start}'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-11 09:00+07','2026-09-11 10:30+07','regular','{python-start}'),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-12 09:00+07','2026-09-12 10:00+07','regular','{python-start}');
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(11),pg_temp.k(21),pg_temp.k(3),'2026-09-10 12:00+07','2026-09-10 13:30+07','regular','{coding-knight}'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(12),pg_temp.k(21),pg_temp.k(3),'2026-09-11 12:00+07','2026-09-11 13:30+07','regular','{coding-knight}'),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(13),pg_temp.k(21),pg_temp.k(4),'2026-09-12 14:00+07','2026-09-12 15:30+07','regular','{coding-knight}');
create temporary table plans(label text primary key,p jsonb);
grant select,insert,update on plans to authenticated;
create function pg_temp.preview(n int,mode text default null,share boolean default false,room int default 20,day text default '2026-09-10',teacher int default 3) returns jsonb language sql as $$
 select public.preview_session_edit(pg_temp.k(n),(day||' 09:00+07')::timestamptz,(day||' 10:30+07')::timestamptz,pg_temp.k(room),pg_temp.k(teacher),share,mode) $$;
create function pg_temp.save(n int,request int,label text,mode text default null,share boolean default false,room int default 20,day text default '2026-09-10',ack boolean default true) returns public.sessions language sql as $$
 select public.save_session_edit(pg_temp.k(request),pg_temp.k(n),(day||' 09:00+07')::timestamptz,(day||' 10:30+07')::timestamptz,pg_temp.k(room),pg_temp.k(3),share,mode,(select p->'settings' from plans where plans.label=$3),ack) $$;
select pg_temp.as_user(pg_temp.k(2));
insert into plans values('ordinary',pg_temp.preview(40));
select ok((select p->'issues' @> '[{"reason":"teacher-conflict"}]' from plans where label='ordinary'),'edit keeps teacher conflict without explicit mixing');
select ok((select p->'issues' @> '[{"reason":"room-conflict"}]' from plans where label='ordinary'),'edit keeps private room conflict without sharing');
select throws_ok($$select pg_temp.save(40,100,'ordinary')$$,'23P01','Batch has conflicts','unapproved conflict edit does not save');
select is((select starts_at from public.sessions where id=pg_temp.k(40)),'2026-09-10 12:00+07'::timestamptz,'failed edit keeps original meeting');
insert into plans values('share-only',pg_temp.preview(40,null,true));
select ok((select p->'issues' @> '[{"reason":"teacher-conflict"}]' from plans where label='share-only'),'sharing alone never approves teacher conflict');
select is(jsonb_array_length(pg_temp.preview(40,'highest',true,22)->'issues'),1,'different physical branches cannot mix');
-- Since the room catalog (20261014231500) an active room always has a known branch; a legacy room with no branch is
-- inactive and cannot take a meeting at all, so the old "unknown branch cannot mix" case is refused even earlier.
select throws_ok($$select pg_temp.preview(40,'highest',true,24)$$,null,'Room unavailable','a legacy room with no branch cannot take a mixed meeting');
select ok(pg_temp.preview(31,'highest',true,20)->'issues' @> '[{"reason":"mix-same-class"}]','same class cannot mix with itself');
insert into plans values('highest',pg_temp.preview(40,'highest',true));
select is(jsonb_array_length((select p->'issues' from plans where label='highest')),0,'same-time same-branch edit with sharing passes preview (fix P: highest needs the same time)');
select is(jsonb_array_length((select p#>'{rows,0,mixed,members}' from plans where label='highest')),1,'preview excludes the edited meeting itself');
select lives_ok($$select pg_temp.save(40,101,'highest','highest',true)$$,'checked edit joins highest group in occupied room');
select is((select room_id from public.sessions where id=pg_temp.k(40)),pg_temp.k(20),'edited identity is preserved with new room');
select ok((select room_share_requested and room_shared from public.sessions where id=pg_temp.k(40)),'final selected meeting is explicitly shared after its move');
select ok((select not room_share_requested from public.sessions where id=pg_temp.k(30)),'existing peer sharing is not rewritten');
select ok((select not allow_shared from public.rooms where id=pg_temp.k(20)),'room-wide sharing stays private');
select is((select count(distinct mixed_group_id)::int from public.sessions where id in(pg_temp.k(30),pg_temp.k(40))),1,'edited meeting and peer share one teacher group');
select lives_ok($$select pg_temp.save(40,101,'highest','highest',true)$$,'lost save reply replays same request without re-editing grouped meeting');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='session.edited'),1,'idempotent replay produces one edit audit');
select throws_ok($$select pg_temp.save(40,101,'highest','separate',true)$$,'40001','Request already used','changed payload cannot reuse save receipt');
select is(jsonb_array_length(pg_temp.preview(40,'highest',true)->'issues'),0,'an existing mixed meeting can be previewed for a checked reschedule (20261008120000)');
insert into plans values('separate',pg_temp.preview(41,'separate',false,21,'2026-09-11'));
select lives_ok($$select pg_temp.save(41,102,'separate','separate',false,21,'2026-09-11')$$,'edit approves separate pay in another room');
select ok((select teacher_overlap_ok and mixed_group_id is null and mixed_pay_mode is null from public.sessions where id=pg_temp.k(41)),'edited meeting is separately approved without a group');
select ok((select not teacher_overlap_ok and mixed_group_id is null from public.sessions where id=pg_temp.k(31)),'the existing peer is not rewritten');
select ok((select not room_shared from public.sessions where id=pg_temp.k(41)),'mixed choice alone does not share an unoccupied room');
-- A room policy change invalidates the compare-and-swap, with no partial write.
insert into plans values('stale',pg_temp.preview(42,null,true,21,'2026-09-14'));
reset role;
update public.rooms set allow_shared=true where id=pg_temp.k(21);
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select pg_temp.save(42,103,'stale',null,true,21,'2026-09-14')$$,'40001','Session edit changed','changed room evidence invalidates preview');
select is((select starts_at from public.sessions where id=pg_temp.k(42)),'2026-09-12 14:00+07'::timestamptz,'stale edit preserves original time');
-- Inclusive two hours, no self warning after moving the original meeting.
insert into plans values('travel',public.preview_session_edit(pg_temp.k(42),'2026-09-12 12:00+07','2026-09-12 13:30+07',pg_temp.k(22),pg_temp.k(3),false,null));
select is(((select p#>>'{warnings,0,gap_minutes}' from plans where label='travel'))::numeric,120::numeric,'edit checks 120 minute physical travel');
select throws_ok($$select public.save_session_edit(pg_temp.k(104),pg_temp.k(42),'2026-09-12 12:00+07','2026-09-12 13:30+07',pg_temp.k(22),pg_temp.k(3),false,null,(select p->'settings' from plans where label='travel'),false)$$,'22023','Travel acknowledgment required','edit requires travel acknowledgment');
select lives_ok($$select public.save_session_edit(pg_temp.k(104),pg_temp.k(42),'2026-09-12 12:00+07','2026-09-12 13:30+07',pg_temp.k(22),pg_temp.k(3),false,null,(select p->'settings' from plans where label='travel'),true)$$,'acknowledged travel edit saves normally');
-- Real report calculations for the highest group and separately approved edit.
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 select pg_temp.k(200+row_number() over(order by s.starts_at,s.id)::int),s.org_id,s.id,s.teacher_id,'submitted',1,1,now()
 from public.sessions s where s.org_id=pg_temp.k(1) and (s.mixed_group_id is not null or s.id in(pg_temp.k(31),pg_temp.k(41)));
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.review_teaching_log(id,true,null) from public.teaching_logs where org_id=pg_temp.k(1) order by id desc$$,'reports from edited groups approve in reverse order');
select is((select sum(l.pay_amount) from public.teaching_logs l join public.sessions s on s.id=l.session_id where l.org_id=pg_temp.k(1) and s.mixed_pay_mode='highest'),600::numeric,'highest edited group pays 600 once');
select is((select sum(l.pay_amount) from public.teaching_logs l where l.org_id=pg_temp.k(1) and l.session_id in(pg_temp.k(31),pg_temp.k(41))),1100::numeric,'separately approved edit and ordinary peer pay 600 plus 500');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select pg_temp.preview(42)$$,'42501','Admin required','teacher cannot preview another editable meeting or schedule');
select throws_ok($$select pg_temp.save(42,105,'stale')$$,'42501','Admin required','teacher cannot save explicit mixed edit');
reset role;
select ok(not has_function_privilege('authenticated','public.prepare_session_edit(uuid,timestamptz,timestamptz,uuid,uuid,boolean,text)','execute'),'edit helper is private');
select ok(not has_function_privilege('authenticated','public.prepare_mixed_meeting(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text,uuid)','execute'),'exclude-self mixed helper is private');

-- The new edit entry points recheck reports, pay locks and tenant ownership.
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 values(pg_temp.k(501),pg_temp.k(1),pg_temp.k(42),pg_temp.k(3),'submitted',1,1,now());
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select pg_temp.preview(42)$$,'42501','Session has a submitted log','submitted original meeting cannot be edited into a mix');
reset role;
delete from public.teaching_logs where id=pg_temp.k(501);
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_at,locked_by)
 select pg_temp.k(1),start_date,end_date,payday,now(),pg_temp.k(2) from public.pay_period_for('2026-09-12');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select pg_temp.preview(42)$$,'42501','Pay period is locked','checked edit cannot bypass locked original pay period');
reset role;
insert into public.orgs(id,name) values(pg_temp.k(1000),'Synthetic foreign edit school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values(pg_temp.k(1002),'authenticated','authenticated','foreign-edit@example.test','{}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status) values(pg_temp.k(1002),pg_temp.k(1000),'Synthetic foreign admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(1002),pg_temp.k(1000),'admin');
select pg_temp.as_user(pg_temp.k(1002));
select throws_ok($$select pg_temp.preview(42)$$,'42501','Session unavailable','foreign admin cannot preview an existing meeting');
select throws_ok($$select pg_temp.save(42,999,'travel')$$,'42501','Session unavailable','foreign admin cannot save an existing meeting');
reset role;
select * from finish();
rollback;
