-- P6 synthetic fixtures only. Relief executes; all changes roll back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(56);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e166000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.day(n int,t text default '09:00') returns timestamptz language sql stable as $$ select ((public.bangkok_date(now())+n)::text||' '||t||'+07')::timestamptz $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic schedule school'),(pg_temp.k(9),'Other synthetic school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','schedule-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,6) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),case when n=6 then pg_temp.k(9) else pg_temp.k(1) end,'Synthetic staff '||n,case when n=5 then 'frozen' else 'active' end from generate_series(2,6) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'teacher'),(pg_temp.k(6),pg_temp.k(9),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status,branch)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic schedule class '||n,pg_temp.k(3),'active','Samyan' from generate_series(10,19) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) values(pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',false),
 (pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false),(pg_temp.k(22),pg_temp.k(1),'EK1','Ekkamai',false);
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
 select pg_temp.k(100+n),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.day(10+n),pg_temp.day(10+n,'10:00') from generate_series(0,69) n;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,status,cancel_reason) values
 (pg_temp.k(200),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.day(80),pg_temp.day(80,'10:00'),'scheduled',null),
 (pg_temp.k(201),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),pg_temp.day(81),pg_temp.day(81,'10:00'),'cancelled','Synthetic cancelled'),
 (pg_temp.k(210),pg_temp.k(1),pg_temp.k(11),pg_temp.k(20),pg_temp.k(3),pg_temp.day(90),pg_temp.day(90,'10:00'),'scheduled',null),
 (pg_temp.k(211),pg_temp.k(1),pg_temp.k(12),pg_temp.k(20),pg_temp.k(3),pg_temp.day(100),pg_temp.day(100,'10:00'),'scheduled',null),
 (pg_temp.k(212),pg_temp.k(1),pg_temp.k(13),pg_temp.k(21),pg_temp.k(4),pg_temp.day(101,'13:00'),pg_temp.day(101,'14:00'),'scheduled',null),
 (pg_temp.k(213),pg_temp.k(1),pg_temp.k(14),pg_temp.k(20),pg_temp.k(3),pg_temp.day(110),pg_temp.day(110,'10:00'),'scheduled',null),
 (pg_temp.k(214),pg_temp.k(1),pg_temp.k(15),pg_temp.k(20),pg_temp.k(3),pg_temp.day(120),pg_temp.day(120,'10:00'),'scheduled',null),
 (pg_temp.k(215),pg_temp.k(1),pg_temp.k(16),pg_temp.k(21),pg_temp.k(3),pg_temp.day(120,'12:00'),pg_temp.day(120,'13:00'),'scheduled',null),
 (pg_temp.k(216),pg_temp.k(1),pg_temp.k(17),pg_temp.k(22),pg_temp.k(4),pg_temp.day(130,'11:00'),pg_temp.day(130,'12:00'),'scheduled',null);
insert into public.teaching_logs(id,org_id,session_id,author_id,status,note) values(pg_temp.k(300),pg_temp.k(1),pg_temp.k(200),pg_temp.k(3),'draft','Synthetic preserved report');
create temporary table plans(label text primary key,p jsonb);
grant all on plans to authenticated;
create function pg_temp.preview(c int,d int,n int default null,t text default '13:00',days integer[] default array[0,1,2,3,4,5,6]) returns jsonb language sql as $$
 select public.preview_class_schedule_swap(pg_temp.k(c),public.bangkok_date(now())+d,days,t,60,pg_temp.k(4),pg_temp.k(21),n,false,null,'Synthetic schedule change') $$;
create function pg_temp.save(req int,c int,d int,n int,expected jsonb,t text default '13:00',days integer[] default array[0,1,2,3,4,5,6],ack boolean default true) returns jsonb language sql as $$
 select public.save_class_schedule_swap(pg_temp.k(req),pg_temp.k(c),public.bangkok_date(now())+d,days,t,60,pg_temp.k(4),pg_temp.k(21),n,false,null,'Synthetic schedule change',expected,ack) $$;
select pg_temp.as_user(pg_temp.k(2));
select ok(not has_function_privilege('anon','public.preview_class_schedule_swap(uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text)','execute'),'anonymous schedule preview forbidden');
select throws_ok($$select pg_temp.preview(10,-1)$$,'22023','Invalid schedule swap','past selection date refused');
insert into plans values('bulk',pg_temp.preview(10,10,null,'16:00',array[extract(dow from public.bangkok_date(now())+10)::int]));
select is((select jsonb_array_length(p->'issues') from plans where label='bulk'),0,'bulk replacement has no issues');
select is((select (p->>'count')::int from plans where label='bulk'),70,'keep count includes all seventy eligible meetings');
select is((select jsonb_array_length(p->'skipped') from plans where label='bulk'),2,'draft and cancelled meetings explicitly skipped');
select is((select jsonb_array_length(p->'meetings') from plans where label='bulk'),70,'single weekday replacement has seventy meetings beyond sixty');
select is((select count(*) from public.sessions where class_id=pg_temp.k(10) and status='scheduled'),71::bigint,'preview leaves originals intact');
select is((select count(*) from public.session_booking_batches where org_id=pg_temp.k(1)),0::bigint,'preview leaves no receipt');
select is(pg_temp.preview(10,10,null,'16:00',array[extract(dow from public.bangkok_date(now())+10)::int]),(select p from plans where label='bulk'),'preview stable across simulation IDs');
select lives_ok($$select pg_temp.save(400,10,10,null,(select p from plans where label='bulk'),'16:00',array[extract(dow from public.bangkok_date(now())+10)::int])$$,'seventy replacements commit atomically');
select is((select count(*) from public.sessions where class_id=pg_temp.k(10) and status='scheduled'),71::bigint,'replacement count plus protected report preserved');
select is((select teacher_id from public.classes where id=pg_temp.k(10)),pg_temp.k(3),'schedule replacement does not change default teacher or roster access');
select is((select note from public.teaching_logs where id=pg_temp.k(300)),'Synthetic preserved report','draft report unchanged');
select lives_ok($$select pg_temp.save(400,10,10,null,(select p from plans where label='bulk'),'16:00',array[extract(dow from public.bangkok_date(now())+10)::int])$$,'lost save reply replays receipt');
select is((select count(*) from public.audit_log where action='class.schedule_replaced' and entity_id=pg_temp.k(10)::text),1::bigint,'retry no duplicate operation audit');
-- Cancelling and rebooking the exact old instant is allowed.
insert into plans values('same-time',pg_temp.preview(11,90,null,'09:00'));
select lives_ok($$select pg_temp.save(401,11,90,null,(select p from plans where label='same-time'),'09:00')$$,'cancelled instant can receive replacement');
select is((select count(*) from public.sessions where class_id=pg_temp.k(11) and starts_at=pg_temp.day(90)),2::bigint,'old cancellation retained alongside replacement');
-- Last new row fails: every earlier new row and old cancellation rolls back.
insert into plans values('last-conflict',pg_temp.preview(12,100,2));
select ok((select jsonb_array_length(p->'issues')>0 from plans where label='last-conflict'),'last replacement conflict appears');
select throws_ok($$select pg_temp.save(402,12,100,2,(select p from plans where label='last-conflict'))$$,'23P01','Schedule swap has conflicts','last conflict blocks whole operation');
select is((select status from public.sessions where id=pg_temp.k(211)),'scheduled','failed save restores old session');
select is((select count(*) from public.sessions where class_id=pg_temp.k(12)),1::bigint,'failed save creates no earlier row');
select is((select weekly_pattern from public.classes where id=pg_temp.k(12)),'[]'::jsonb,'failed save leaves weekly pattern unchanged');
-- New report between preview and save makes the whole snapshot stale.
insert into plans values('stale-report',pg_temp.preview(14,110));
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status) values(pg_temp.k(301),pg_temp.k(1),pg_temp.k(213),pg_temp.k(3),'draft');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select pg_temp.save(403,14,110,null,(select p from plans where label='stale-report'))$$,'40001','Schedule swap changed','new draft makes old preview stale');
select is((select status from public.sessions where id=pg_temp.k(213)),'scheduled','newly reported meeting stays scheduled');
insert into plans values('empty',pg_temp.preview(18,140));
select is((select p#>>'{issues,0,reason}' from plans where label='empty'),'no-eligible-meetings','empty keep-count does not silently book');
insert into plans values('explicit',pg_temp.preview(18,140,1));
select lives_ok($$select pg_temp.save(404,18,140,1,(select p from plans where label='explicit'))$$,'explicit count works with zero eligible old meetings');
-- Mixed cancellation cannot change protected peer pay.
insert into plans values('mix',public.preview_session_edit(pg_temp.k(215),pg_temp.day(120),pg_temp.day(120,'10:00'),pg_temp.k(21),pg_temp.k(3),false,'highest'));
select public.save_session_edit(pg_temp.k(405),pg_temp.k(215),pg_temp.day(120),pg_temp.day(120,'10:00'),pg_temp.k(21),pg_temp.k(3),false,'highest',(select p->'settings' from plans where label='mix'),true);
insert into plans values('editable-mixed',pg_temp.preview(15,120));
select is((select jsonb_array_length(p->'cancelled') from plans where label='editable-mixed'),1,'ordinary editable mixed cancellation stays eligible');
select is(pg_temp.preview(15,120),(select p from plans where label='editable-mixed'),'editable mixed preview remains stable');
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status) values(pg_temp.k(302),pg_temp.k(1),pg_temp.k(215),pg_temp.k(3),'draft');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.preview(15,120)#>>'{skipped,0,reason}','group-protected','draft peer protects highest group cancellation');
insert into plans values('travel',pg_temp.preview(19,130,1));
select ok((select jsonb_array_length(p->'warnings')>0 from plans where label='travel'),'two-hour branch gap warning retained');
select throws_ok($$select pg_temp.save(406,19,130,1,(select p from plans where label='travel'),'13:00',array[0,1,2,3,4,5,6],false)$$,'22023','Travel acknowledgment required','warnings require explicit acknowledgement');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select pg_temp.preview(10,10)$$,'42501','Admin required','teacher cannot perform schedule replacement');
reset role;
-- Ordinary generation still respects an administrator's cancellation, including moved original starts.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status,cancel_reason)
 values(pg_temp.k(220),pg_temp.k(1),pg_temp.k(19),pg_temp.k(3),pg_temp.day(1201),pg_temp.day(1201,'10:00'),'cancelled','Synthetic cancellation');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(pg_temp.k(1),pg_temp.k(2),'session.rescheduled','sessions',pg_temp.k(220)::text,jsonb_build_object('from',pg_temp.day(1200),'to',pg_temp.day(1201)));
update public.classes set weekly_pattern=jsonb_build_array(jsonb_build_object('day',extract(isodow from public.bangkok_date(now())+1200)::int,'start','09:00','minutes',60)) where id=pg_temp.k(19);
select is(public.generate_class_sessions_record(pg_temp.k(2),pg_temp.k(19),public.bangkok_date(now())+1200,public.bangkok_date(now())+1200,'weekly',null,'{}','{}',false)->>'created','0','generator does not resurrect a moved then cancelled meeting');
-- Class date bounds produce an explicit issue instead of silently reducing the requested count.
update public.classes set ends_on=public.bangkok_date(now())+130 where id=pg_temp.k(19);
select pg_temp.as_user(pg_temp.k(2));
select ok(exists(select 1 from jsonb_array_elements(pg_temp.preview(19,130,2)->'issues') x where x->>'reason'='insufficient-dates'),'class end date blocks incomplete requested count');
select throws_ok($$select pg_temp.preview(19,130,501)$$,'22023','Invalid schedule swap','explicit count above cap rejected');
reset role;
-- Keep-count over cap is diagnosed without silently dropping old meetings.
insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at)
 select pg_temp.k(1),pg_temp.k(18),pg_temp.k(3),pg_temp.day(1500+n,'17:00'),pg_temp.day(1500+n,'18:00') from generate_series(0,500) n;
select pg_temp.as_user(pg_temp.k(2));
select ok(exists(select 1 from jsonb_array_elements(pg_temp.preview(18,1500)->'issues') x where x->>'reason'='too-many-meetings'),'keep count above five hundred is blocked without truncation');
select is((select count(*) from public.sessions where class_id=pg_temp.k(18) and starts_at>=pg_temp.day(1500) and status='scheduled'),501::bigint,'over-cap preview rolls back all cancellation attempts');
reset role;
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
 values(pg_temp.k(250),pg_temp.k(1),pg_temp.k(16),pg_temp.k(3),pg_temp.day(2400),pg_temp.day(2400,'10:00'));
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at)
 select pg_temp.k(1),start_date,end_date,payday,pg_temp.k(2),now() from public.pay_period_for(public.bangkok_date(pg_temp.day(2400)));
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.preview(16,2400)#>>'{skipped,0,reason}','locked','locked pay period meeting remains protected');
reset role;

-- Replacement preserves pay inputs and original round rather than class defaults.
insert into public.classes(id,org_id,name,teacher_id,status,branch)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic pay-preservation '||n,pg_temp.k(3),'active','Samyan' from generate_series(30,33) n;
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,round_number) values
 (pg_temp.k(500),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(2600),pg_temp.day(2600,'10:00'),'intensive','IL','{}',3),
 (pg_temp.k(501),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(2610),pg_temp.day(2610,'10:00'),'private','regular',array['python'],3),
 (pg_temp.k(502),pg_temp.k(1),pg_temp.k(32),pg_temp.k(3),pg_temp.day(2620),pg_temp.day(2620,'10:00'),'weekly','regular',array['python'],null),
 (pg_temp.k(503),pg_temp.k(1),pg_temp.k(33),pg_temp.k(3),pg_temp.day(2630),pg_temp.day(2630,'10:00'),'weekly','regular',array['python'],3),
 (pg_temp.k(504),pg_temp.k(1),pg_temp.k(33),pg_temp.k(3),pg_temp.day(2631),pg_temp.day(2631,'10:00'),'intensive','IL','{}',3);
insert into public.class_operations_details(org_id,class_id,current_round)
 select pg_temp.k(1),pg_temp.k(n),4 from generate_series(30,33) n;
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'IL','',600,60,public.bangkok_date(now()),pg_temp.k(2),now()),
 (pg_temp.k(1),'regular','python',450,60,public.bangkok_date(now()),pg_temp.k(2),now());
select pg_temp.as_user(pg_temp.k(2));
insert into plans values('il-preserved',pg_temp.preview(30,2600)),('regular-preserved',pg_temp.preview(31,2610)),('null-round',pg_temp.preview(32,2620)),('heterogeneous',pg_temp.preview(33,2630));
select is((select p#>>'{metadata_source}' from plans where label='il-preserved'),'preserved','existing meeting inputs take priority');
select is((select p#>>'{meetings,0,pay_kind}' from plans where label='il-preserved'),'IL','IL is explicit in replacement preview');
select is((select p#>>'{meetings,0,kind}' from plans where label='il-preserved'),'intensive','custom meeting kind preserved');
select is((select p#>>'{meetings,0,round_number}' from plans where label='il-preserved'),'3','original round three shown despite current round four');
select is((select (p#>>'{meetings,0,base_pay,amount}')::numeric from plans where label='il-preserved'),600::numeric,'replacement base estimate uses preserved IL rate');
select is((select p#>'{cancelled,0,base_pay}'=p#>'{meetings,0,base_pay}' from plans where label='il-preserved'),true,'same duration/date tariff preserves base estimate');
select lives_ok($$select pg_temp.save(430,30,2600,null,(select p from plans where label='il-preserved'))$$,'IL replacement saves');
select is((select kind||':'||pay_kind||':'||round_number from public.sessions where class_id=pg_temp.k(30) and status='scheduled'),'intensive:IL:3','stored IL kind and round preserved');
select lives_ok($$select pg_temp.save(431,31,2610,null,(select p from plans where label='regular-preserved'))$$,'regular replacement without catalog saves');
select is((select course_levels from public.sessions where class_id=pg_temp.k(31) and status='scheduled'),array['python'],'regular levels survive without catalog');
select is((select (p#>>'{meetings,0,base_pay,amount}')::numeric from plans where label='regular-preserved'),450::numeric,'regular rate does not become no-rate');
select lives_ok($$select pg_temp.save(432,32,2620,null,(select p from plans where label='null-round'))$$,'unnumbered original replacement saves');
select ok((select round_number is null and round_meeting_number is null from public.sessions where class_id=pg_temp.k(32) and status='scheduled'),'legacy unnumbered meeting remains unnumbered despite current round four');
select ok(exists(select 1 from plans,jsonb_array_elements(p->'issues') x where label='heterogeneous' and x->>'reason'='heterogeneous-meeting-metadata'),'mixed pay/kind inputs require separate requests');
select is((select jsonb_array_length(p->'meetings') from plans where label='heterogeneous'),0,'heterogeneous request creates no proposed replacements');
select throws_ok($$select pg_temp.save(433,33,2630,null,(select p from plans where label='heterogeneous'))$$,'23P01','Schedule swap has conflicts','heterogeneous save cannot silently normalize pay');
select is((select count(*) from public.sessions where class_id=pg_temp.k(33) and status='scheduled'),2::bigint,'heterogeneous failure rolls back both cancellations');
reset role;
update public.sessions set kind='weekly',pay_kind='regular',course_levels=array['python'],round_number=4 where id=pg_temp.k(504);
select pg_temp.as_user(pg_temp.k(2));
select ok(exists(select 1 from jsonb_array_elements(pg_temp.preview(33,2630)->'issues') x where x->>'reason'='heterogeneous-meeting-metadata'),'same pay inputs but different rounds are also blocked');
reset role;
select * from finish();
rollback;
