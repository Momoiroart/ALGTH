-- Source for Relief's protected DB gate. Entirely synthetic, isolated school,
-- transaction rollback. Writing this file does not apply migrations or run QA.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8d070000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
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
-- Own org: catalog names. Room E stays a non-catalog legacy row (inactive). Since the room catalog (20261014231500) an
-- active room always has a known branch, so the old unknown-branch case now reaches the checks as an inactive legacy room.
insert into public.rooms(id,org_id,name,branch,allow_shared,active) values
 (pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',false,true),(pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false,true),
 (pg_temp.k(22),pg_temp.k(1),'PK1','Pinklao',false,true),(pg_temp.k(23),pg_temp.k(1),'Z1','Online',false,true),
 (pg_temp.k(24),pg_temp.k(1),'Room E','',false,false);
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',pg_temp.k(2),now());
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-10 09:00+07','2026-09-10 10:30+07','regular','{python-start}'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-11 09:00+07','2026-09-11 10:30+07','regular','{python-start}'),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-12 09:00+07','2026-09-12 10:00+07','regular','{python-start}');
create function pg_temp.m(t text,room int,mode text default null,sharing boolean default false,teacher int default 3) returns jsonb language sql as $$
 select jsonb_build_object('starts_at',t,'minutes',90,'teacher_id',pg_temp.k(teacher),'room_id',pg_temp.k(room))
  ||case when mode is null then '{}'::jsonb else jsonb_build_object('mixed_pay',mode) end
  ||case when sharing then '{"share_room":true}'::jsonb else '{}'::jsonb end $$;
create temporary table plans(label text primary key, meetings jsonb, preview jsonb);
grant select,insert on plans to authenticated;

select pg_temp.as_user(pg_temp.k(2));
insert into plans select 'ordinary',m,public.preview_session_batch(pg_temp.k(11),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-10T10:00:00+07:00',21)) m) x;
select ok((select preview->'issues' @> '[{"reason":"teacher-conflict"}]'::jsonb from plans where label='ordinary'),'ordinary partial teacher overlap stays blocked');
insert into plans select 'cross',m,public.preview_session_batch(pg_temp.k(11),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-10T10:00:00+07:00',22,'highest')) m) x;
select ok((select preview->'issues' @> '[{"reason":"mix-branch"}]'::jsonb from plans where label='cross'),'mixed classes cannot cross physical branches');
insert into plans select 'unknown',m,public.preview_session_batch(pg_temp.k(11),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-10T10:00:00+07:00',24,'highest')) m) x;
select ok((select preview->'issues' @> '[{"reason":"mix-branch"}]'::jsonb from plans where label='unknown'),'an inactive legacy room (no known branch) cannot authorize a mixed group');
insert into plans select 'occupied',m,public.preview_session_batch(pg_temp.k(11),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-10T10:00:00+07:00',20,'highest')) m) x;
select ok((select preview->'issues' @> '[{"reason":"room-conflict"}]'::jsonb from plans where label='occupied'),'mixed teacher choice alone does not approve room sharing');
insert into plans select 'highest',m,public.preview_session_batch(pg_temp.k(11),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-10T09:00:00+07:00',20,'highest',true)) m) x;
select is((select jsonb_array_length(preview->'issues') from plans where label='highest'),0,'same-time meetings can mix with explicit per-meeting sharing (fix P: only same-time meetings share highest pay)');
select is((select preview#>>'{rows,0,mixed,pay_mode}' from plans where label='highest'),'highest','preview names the selected pay choice');
select is((public.book_session_batch(pg_temp.k(100),pg_temp.k(11),null,(select meetings from plans where label='highest'),'weekly','regular','{coding-knight}',
 (select preview->'settings' from plans where label='highest'))->>'count')::int,1,'highest same-time mixed class books');
reset role;
select is((select count(distinct mixed_group_id) from public.sessions where org_id=pg_temp.k(1) and starts_at::date='2026-09-10'),1::bigint,'both class records share one group');
select is((select count(*) from public.sessions where org_id=pg_temp.k(1) and room_share_requested),1::bigint,'only the selected new meeting opted into sharing');
select ok(not (select allow_shared from public.rooms where id=pg_temp.k(20)),'room-wide sharing is unchanged');
select ok(not (select room_shared from public.sessions where id=pg_temp.k(30)),'the existing meeting permission is unchanged');
select throws_ok($$update public.sessions set starts_at=starts_at+interval '5 minutes' where id=pg_temp.k(30)$$,'55000','Mixed meetings must be cancelled and rebooked together','mixed members cannot silently change their schedule');
select throws_ok($$update public.rooms set branch='Pinklao' where id=pg_temp.k(20)$$,'55000','A room with mixed bookings cannot change branch','branch edits cannot turn a group into cross-branch teaching');

select pg_temp.as_user(pg_temp.k(2));
insert into plans select 'separate',m,public.preview_session_batch(pg_temp.k(12),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-11T10:00:00+07:00',21,'separate')) m) x;
select is((public.book_session_batch(pg_temp.k(101),pg_temp.k(12),null,(select meetings from plans where label='separate'),'weekly','regular','{coding-knight}',
 (select preview->'settings' from plans where label='separate'))->>'count')::int,1,'same-branch separate-pay mixed booking books');
select ok((select teacher_overlap_ok and mixed_group_id is null and mixed_pay_mode is null from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(12)), 'separate approval belongs only to the new meeting');
select ok((select not teacher_overlap_ok and mixed_group_id is null from public.sessions where id=pg_temp.k(31)), 'the existing peer remains ordinary');
select ok(public.preview_session_batch(pg_temp.k(13),null,jsonb_build_array(pg_temp.m('2026-09-11T10:45:00+07:00',20,'highest',true)),
 'weekly','regular','{coding-knight}')->'issues' @> '[{"reason":"mix-approved-separate"}]'::jsonb,'highest booking explains the existing separate approval');

-- Inclusive two-hour warning, independently of currently displayed month/filter.
select is((public.preview_session_batch(pg_temp.k(13),null,jsonb_build_array(pg_temp.m('2026-09-12T12:00:00+07:00',22)),
 'weekly','regular','{coding-knight}')#>>'{warnings,0,gap_minutes}')::numeric,120::numeric,'120 minute cross-branch gap warns');
select is(jsonb_array_length(public.preview_session_batch(pg_temp.k(13),null,jsonb_build_array(pg_temp.m('2026-09-12T12:01:00+07:00',22)),
 'weekly','regular','{coding-knight}')->'warnings'),0,'121 minute gap does not warn');
select is(jsonb_array_length(public.preview_session_batch(pg_temp.k(13),null,jsonb_build_array(pg_temp.m('2026-09-12T10:00:00+07:00',23)),
 'weekly','regular','{coding-knight}')->'warnings'),0,'Online does not require a physical travel warning');
select ok(public.preview_session_batch(pg_temp.k(13),null,jsonb_build_array(pg_temp.m('2026-09-12T10:00:00+07:00',24)),
 'weekly','regular','{coding-knight}')->'warnings' @> '[{"reason":"branch-unknown"}]'::jsonb,'missing branch prompts a manual check');

-- A new neighbour after preview must invalidate the warning acknowledgement.
insert into plans select 'stale',m,public.preview_session_batch(pg_temp.k(13),null,m,'weekly','regular','{coding-knight}')
 from (select jsonb_build_array(pg_temp.m('2026-09-13T12:00:00+07:00',22)) m) x;
reset role;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(33),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-13 09:00+07','2026-09-13 10:00+07','regular','{python-start}');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.book_session_batch(pg_temp.k(102),pg_temp.k(13),null,(select meetings from plans where label='stale'),'weekly','regular','{coding-knight}',
 (select preview->'settings' from plans where label='stale'))$$,'40001','Booking defaults changed','new travel neighbour requires rechecking before booking');

-- Synthetic submitted reports exercise real approval calculations, not injected amounts.
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 select pg_temp.k(200+row_number() over(order by s.starts_at,s.class_id,s.id)::int),s.org_id,s.id,s.teacher_id,'submitted',1,1,now()
 from public.sessions s where s.org_id=pg_temp.k(1) and (s.mixed_group_id is not null or s.starts_at::date='2026-09-11');
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.review_teaching_log(pg_temp.k(201),true,null)$$,'approve first highest group report');
select ok((select pay_detail->'reasons' ? 'mixed-pending' from public.teaching_logs where id=pg_temp.k(201)),'one approved report waits for the other class');
select throws_ok($$select public.lock_pay_period('2026-09-10')$$,'55000','Review all mixed class reports before locking pay period','unreviewed mixed class cannot silently fall out of payroll');
select lives_ok($$select public.review_teaching_log(pg_temp.k(202),true,null)$$,'approve second highest report and allocate the group');
select is((select sum(pay_amount) from public.teaching_logs where org_id=pg_temp.k(1) and id in (pg_temp.k(201),pg_temp.k(202))),600::numeric,'same-time highest group pays 600 total');
select is((select (pay_detail#>>'{mixed_original,amount}')::numeric from public.teaching_logs where id=pg_temp.k(202)),500::numeric,'covered class preserves its original 500 calculation');
select ok((select pay_detail->'reasons' ? 'mixed-covered' from public.teaching_logs where id=pg_temp.k(202)),'covered report explains zero allocation');
select lives_ok($$select public.review_teaching_log(pg_temp.k(203),true,null)$$,'approve first separate report');
select lives_ok($$select public.review_teaching_log(pg_temp.k(204),true,null)$$,'approve second separate report');
select is((select sum(pay_amount) from public.teaching_logs where org_id=pg_temp.k(1) and id in (pg_temp.k(203),pg_temp.k(204))),1100::numeric,'separate pays both calculated amounts: 600 plus 500');
select ok(public.preview_session_batch(pg_temp.k(14),null,jsonb_build_array(pg_temp.m('2026-09-10T09:00:00+07:00',21,'highest')),
 'weekly','regular','{coding-knight}')->'issues' @> '[{"reason":"mix-reported"}]'::jsonb,'reported groups cannot be enlarged or regrouped');
select is((public.book_session_batch(pg_temp.k(100),pg_temp.k(11),null,(select meetings from plans where label='highest'),'weekly','regular','{coding-knight}',
 (select preview->'settings' from plans where label='highest'))->>'count')::int,1,'identical retry still returns original receipt after reports exist');

reset role;
select ok(not has_function_privilege('authenticated','public.prepare_mixed_meeting(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text)','execute'),'private grouping helper is not an RPC');
select ok(not has_function_privilege('authenticated','public.review_teaching_log_before_mixed(uuid,boolean,text)','execute'),'old approval implementation cannot bypass group allocation');
select ok(not has_function_privilege('anon','public.refresh_mixed_pay(uuid)','execute'),'anonymous caller cannot allocate pay');
select pg_temp.as_user(pg_temp.k(3));
select is((public.my_pay_summary('2026-09-10')->>'confirmed')::numeric,1700::numeric,'teacher summary counts highest once and both separately paid meetings');
select is((public.my_pay_summary('2026-09-10')->>'estimated')::numeric,0::numeric,'resolved approved groups are not counted again as estimates');
select throws_ok($$select public.preview_session_batch(pg_temp.k(11),null,jsonb_build_array(pg_temp.m('2026-09-10T10:00:00+07:00',20,'highest',true)),'weekly','regular','{coding-knight}')$$,'42501',null,'teacher cannot grant mixed booking or sharing');
reset role;
-- Equal amounts are deterministic; rollback each edge to the original approvals.
savepoint equal_amount;
update public.pay_rates set amount=600 where org_id=pg_temp.k(1) and course_level='coding-knight';
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.recalculate_teaching_pay(pg_temp.k(202),'Synthetic tie',public.preview_teaching_pay(pg_temp.k(202)))$$,'equal-rate correction succeeds');
select is((select sum(pay_amount) from public.teaching_logs where id in(pg_temp.k(201),pg_temp.k(202))),600::numeric,'equal amounts pay exactly once');
select is((select pay_amount from public.teaching_logs where id=pg_temp.k(201)),600::numeric,'equal amounts choose the stable lower report ID');
rollback to equal_amount;
savepoint absent_rate;
delete from public.pay_rates where org_id=pg_temp.k(1) and course_level='coding-knight';
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.recalculate_teaching_pay(pg_temp.k(202),'Synthetic missing rate',public.preview_teaching_pay(pg_temp.k(202)))$$,'missing-rate correction stays explicit');
select is((select sum(pay_amount) from public.teaching_logs where id in(pg_temp.k(201),pg_temp.k(202))),0::numeric,'missing member rate holds the whole highest group');
select throws_ok($$select public.lock_pay_period('2026-09-10')$$,'55000',null,'unpriced highest member prevents payroll lock');
rollback to absent_rate;
savepoint assistant_pay;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,is_ta,submitted_at)
 select pg_temp.k(204+row_number() over(order by id)::int),org_id,session_id,pg_temp.k(4),'submitted',1,1,true,now()
 from public.teaching_logs where id in(pg_temp.k(201),pg_temp.k(202));
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.review_teaching_log(pg_temp.k(205),true)$$,'first optional TA report approves');
select lives_ok($$select public.review_teaching_log(pg_temp.k(206),true)$$,'second optional TA report approves');
select is((select sum(pay_amount) from public.teaching_logs where id in(pg_temp.k(205),pg_temp.k(206))),300::numeric,'TA gets one highest half-rate amount in its own author group');
select is((select sum(pay_amount) from public.teaching_logs where id in(pg_temp.k(201),pg_temp.k(202))),600::numeric,'TA report does not displace the main teacher');
rollback to assistant_pay;
savepoint no_attendance;
update public.teaching_logs set present=0 where id=pg_temp.k(201);
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.recalculate_teaching_pay(pg_temp.k(201),'Synthetic zero attendance',public.preview_teaching_pay(pg_temp.k(201)))$$,'zero-attendance correction succeeds');
select ok(not (select payable from public.teaching_logs where id=pg_temp.k(201)),'zero-attendance original amount is explicitly ineligible');
select is((select sum(pay_amount) from public.teaching_logs where id in(pg_temp.k(201),pg_temp.k(202)) and payable),500::numeric,'payable lower rate wins when higher-rate class has no attendance');
rollback to no_attendance;
-- Rate correction may change the winning meeting, but cannot pay both.
update public.pay_rates set amount=900 where org_id=pg_temp.k(1) and course_level='coding-knight';
select pg_temp.as_user(pg_temp.k(2));
insert into plans(label,preview) select 'correction',public.preview_teaching_pay(pg_temp.k(202));
select is((select (preview#>>'{after,amount}')::numeric from plans where label='correction'),900::numeric,'correction preview uses highest allocation, not a second payment');
select lives_ok($$select public.recalculate_teaching_pay(pg_temp.k(202),'Synthetic rate correction',(select preview from plans where label='correction'))$$,'confirmed correction reallocates the group atomically');
select is((select sum(pay_amount) from public.teaching_logs where id in (pg_temp.k(201),pg_temp.k(202))),900::numeric,'group winner changes without doubling pay');
select is((select pay_amount from public.teaching_logs where id=pg_temp.k(201)),0::numeric,'former winner becomes covered');
insert into plans(label,preview) select 'stale-pay',public.preview_teaching_pay(pg_temp.k(202));
reset role;
update public.teaching_logs set updated_at=updated_at+interval '1 second' where id=pg_temp.k(201);
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.recalculate_teaching_pay(pg_temp.k(202),'Synthetic stale correction',(select preview from plans where label='stale-pay'))$$,'40001','Pay preview changed; preview again','a changed group report invalidates the entire pay preview');
reset role;
update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation' where org_id=pg_temp.k(1) and class_id=pg_temp.k(11);
select is((select sum(pay_amount) from public.teaching_logs where id in (pg_temp.k(201),pg_temp.k(202))),600::numeric,'cancelling the winner restores the eligible remaining meeting');
select is((select pay_amount from public.teaching_logs where id=pg_temp.k(202)),0::numeric,'cancelled winner is no longer payable');
-- Fix P (Owner, 8 Oct): no chains. Two same-time groups book; a meeting that would bridge them is refused.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(500),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-09 09:00+07','2026-09-09 10:30+07','regular','{python-start}'),
 (pg_temp.k(501),pg_temp.k(1),pg_temp.k(12),pg_temp.k(20),pg_temp.k(3),'2026-09-09 12:00+07','2026-09-09 13:30+07','regular','{python-start}');
select pg_temp.as_user(pg_temp.k(2));
insert into plans select 'chain-a',m,public.preview_session_batch(pg_temp.k(11),null,m,'weekly','regular','{coding-knight}') from(select jsonb_build_array(pg_temp.m('2026-09-09T09:00:00+07:00',20,'highest',true))m)x;
select lives_ok($$select public.book_session_batch(pg_temp.k(510),pg_temp.k(11),null,(select meetings from plans where label='chain-a'),'weekly','regular','{coding-knight}',(select preview->'settings' from plans where label='chain-a'))$$,'first same-time group books');
insert into plans select 'chain-b',m,public.preview_session_batch(pg_temp.k(13),null,m,'weekly','regular','{coding-knight}') from(select jsonb_build_array(pg_temp.m('2026-09-09T12:00:00+07:00',20,'highest',true))m)x;
select lives_ok($$select public.book_session_batch(pg_temp.k(511),pg_temp.k(13),null,(select meetings from plans where label='chain-b'),'weekly','regular','{coding-knight}',(select preview->'settings' from plans where label='chain-b'))$$,'second independent same-time group books');
insert into plans select 'bridge',m,public.preview_session_batch(pg_temp.k(14),null,m,'weekly','regular','{coding-knight}') from(select jsonb_build_array(pg_temp.m('2026-09-09T11:00:00+07:00',20,'highest',true))m)x;
select ok((select preview->'issues' @> '[{"reason":"mix-chain"}]'::jsonb or preview->'issues' @> '[{"reason":"mix-not-same-time"}]'::jsonb or preview->'issues' @> '[{"reason":"mix-cross-highest"}]'::jsonb from plans where label='bridge'),'a meeting overlapping both groups cannot bridge them');
select throws_ok($$select public.book_session_batch(pg_temp.k(512),pg_temp.k(14),null,(select meetings from plans where label='bridge'),'weekly','regular','{coding-knight}',(select preview->'settings' from plans where label='bridge'))$$,'23P01','Batch has conflicts','the bridging meeting does not book');
select is((select count(distinct mixed_group_id) from public.sessions where org_id=pg_temp.k(1) and starts_at::date='2026-09-09'),2::bigint,'the two groups stay apart');
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 select pg_temp.k(600+row_number() over(order by starts_at,class_id,id)::int),org_id,id,teacher_id,'submitted',1,1,now() from public.sessions where org_id=pg_temp.k(1) and starts_at::date='2026-09-09';
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.review_teaching_log(id,true) from public.teaching_logs where org_id=pg_temp.k(1) and id between pg_temp.k(601) and pg_temp.k(605) order by id desc$$,'four reports can approve in reverse order');
select is((select sum(pay_amount) from public.teaching_logs where id between pg_temp.k(601) and pg_temp.k(605) and payable),1800::numeric,'each group pays its corrected highest amount once: 900 + 900');
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select throws_ok($$select public.preview_session_batch(pg_temp.k(11),null,jsonb_build_array(pg_temp.m('2026-09-10T10:00:00+07:00',20,'highest',true)),'weekly','regular','{coding-knight}')$$,'42501',null,'another school admin cannot inspect or mix these meetings');
reset role;
select * from finish();
rollback;
