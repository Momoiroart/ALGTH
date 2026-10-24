begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W4: irregular multi-date booking (20261004123000_irregular_session_batches.sql with 20261004133100). Preview
-- and atomic, idempotent booking; per-date teacher/room/time; conflicts refuse the whole batch; settings CAS; pay
-- default vs explicit choice; admin only. Synthetic rows only (d4…); all of it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000000d400'||n)::uuid,'authenticated','authenticated','w4-'||n||'@example.test','{}','{}',now(),now() from generate_series(1,3) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-0000000d400'||n)::uuid,'11111111-1111-4111-8111-111111111111','W4 teacher '||n,'active' from generate_series(1,3) n;
insert into public.user_roles(user_id,org_id,role)
select ('00000000-0000-4000-8000-0000000d400'||n)::uuid,'11111111-1111-4111-8111-111111111111','teacher' from generate_series(1,3) n;
-- Catalog rooms already exist in the demo org: reuse SY1 (private) and SY2 (shared); the closed room is an inactive legacy row.
update public.rooms set capacity=8,allow_shared=(name='SY2'),active=true
 where org_id='11111111-1111-4111-8111-111111111111' and name in ('SY1','SY2');
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared,active) values
 ('700d4000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','W4 closed room','Samyan',8,false,false);
create temporary table w4_room(k text primary key, id uuid not null);
insert into w4_room select case name when 'SY1' then '1' else '2' end,id from public.rooms
 where org_id='11111111-1111-4111-8111-111111111111' and name in ('SY1','SY2');
insert into w4_room values ('3','700d4000-0000-4000-8000-000000000003');
grant select on w4_room to authenticated;
select is((select count(*) from w4_room),3::bigint,'fixture rooms: SY1, SY2 and the closed legacy room');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000d40-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','W4 class','00000000-0000-4000-8000-0000000d4001','active'),
 ('ca000d40-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','W4 busy class','00000000-0000-4000-8000-0000000d4002','active');
-- Teacher 2 already teaches 2027-07-14 10:00-11:30 Bangkok in the private room.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 ('5e000d40-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca000d40-0000-4000-8000-000000000002',(select id from w4_room where k='1'),'00000000-0000-4000-8000-0000000d4002','2027-07-14 03:00Z','2027-07-14 04:30Z','regular','{python-start}');
create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
create temporary table w4_plan(label text, plan jsonb);
grant select,insert on w4_plan to authenticated;
create function pg_temp.m(t text,minutes int,teacher int,room text) returns jsonb language sql as $f$
 select jsonb_build_object('starts_at',t,'minutes',minutes,'teacher_id','00000000-0000-4000-8000-0000000d400'||teacher,'room_id',(select id from w4_room where k=room)) $f$;

select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.save_operational_course('c0000d40-0000-4000-8000-000000000001',0,'W4 course','local','active',false,'{}')$$,'course created');
select lives_ok($$select public.set_operational_course_pay('c0000d40-0000-4000-8000-000000000001',1,'regular','{python-pro}')$$,'course mapped regular {python-pro}');
select lives_ok($$select public.set_class_operational_course('ca000d40-0000-4000-8000-000000000001','c0000d40-0000-4000-8000-000000000001',null)$$,'class gets the course');

-- 1. Preview across months, with a per-date override of teacher, room and time; out-of-order dates.
insert into w4_plan select 'ok',public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',2,
 jsonb_build_array(pg_temp.m('2027-08-02T10:00:00+07:00',90,1,'1'),pg_temp.m('2027-07-28T12:30:00+07:00',90,3,'2'),pg_temp.m('2027-07-30T10:00:00+07:00',60,1,null)),
 'weekly',null,'{}');
select is((select jsonb_array_length(plan->'issues') from w4_plan where label='ok'),0,'a clean three-date plan has no issues');
select is((select jsonb_array_length(plan->'rows') from w4_plan where label='ok'),3,'three rows planned');
select is((select (plan->>'round')::int from w4_plan where label='ok'),2,'the explicit round is kept');
-- 2. Book it; settings from the preview.
select is((public.book_session_batch('e0000d40-0000-4000-8000-000000000001','ca000d40-0000-4000-8000-000000000001',2,
 jsonb_build_array(pg_temp.m('2027-08-02T10:00:00+07:00',90,1,'1'),pg_temp.m('2027-07-28T12:30:00+07:00',90,3,'2'),pg_temp.m('2027-07-30T10:00:00+07:00',60,1,null)),
 'weekly',null,'{}',(select plan->'settings' from w4_plan where label='ok'))->>'count')::int,3,'book the three meetings');
reset role;
select results_eq($$select to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI'),teacher_id::text,coalesce(room_id::text,'-'),pay_kind,course_levels,round_number,round_meeting_number
 from public.sessions where class_id='ca000d40-0000-4000-8000-000000000001' order by starts_at$$,
 $$select * from (values ('07-28 12:30','00000000-0000-4000-8000-0000000d4003',(select id::text from w4_room where k='2'),'regular','{python-pro}'::text[],2,1),
  ('07-30 10:00','00000000-0000-4000-8000-0000000d4001','-','regular','{python-pro}'::text[],2,2),
  ('08-02 10:00','00000000-0000-4000-8000-0000000d4001',(select id::text from w4_room where k='1'),'regular','{python-pro}'::text[],2,3)) v$$,
 'each date keeps its own teacher, room and time; course pay applied; round numbers follow the dates');
select is((select count(*) from public.audit_log where action='sessions.batch_booked' and entity_id='ca000d40-0000-4000-8000-000000000001'),1::bigint,'one audit row for the batch');

-- 3. Retry and reuse.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.book_session_batch('e0000d40-0000-4000-8000-000000000001','ca000d40-0000-4000-8000-000000000001',2,
 jsonb_build_array(pg_temp.m('2027-08-02T10:00:00+07:00',90,1,'1'),pg_temp.m('2027-07-28T12:30:00+07:00',90,3,'2'),pg_temp.m('2027-07-30T10:00:00+07:00',60,1,null)),
 'weekly',null,'{}',(select plan->'settings' from w4_plan where label='ok'))->>'count')::int,3,'an identical retry returns the same batch');
select throws_ok($$select public.book_session_batch('e0000d40-0000-4000-8000-000000000001','ca000d40-0000-4000-8000-000000000001',2,
 jsonb_build_array(pg_temp.m('2027-08-09T10:00:00+07:00',90,1,'1')),'weekly',null,'{}',(select plan->'settings' from w4_plan where label='ok'))$$,'40001','Request already used','a reused request id with another payload is refused');
reset role;
select is((select count(*) from public.sessions where class_id='ca000d40-0000-4000-8000-000000000001'),3::bigint,'still three meetings after the retries');

-- 4. Conflicts refuse the whole batch.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into w4_plan select 'busy',public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-07-14T10:30:00+07:00',60,2,null),pg_temp.m('2027-07-14T10:00:00+07:00',90,3,'1'),pg_temp.m('2027-07-21T10:00:00+07:00',90,3,'2'),pg_temp.m('2027-07-21T10:30:00+07:00',60,3,'2'),pg_temp.m('2027-07-22T10:00:00+07:00',60,1,'3')),
 'makeup','CUD','{}');
select is((select array_agg(x->>'reason' order by x->>'reason') from w4_plan, jsonb_array_elements(plan->'issues') x where label='busy'),
 array['batch-teacher','room-conflict','room-unavailable','teacher-conflict'],'teacher busy elsewhere, private room taken, same teacher twice, closed room; shared room overlap is not a conflict');
select throws_ok($$select public.book_session_batch('e0000d40-0000-4000-8000-000000000002','ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-07-14T10:30:00+07:00',60,2,null),pg_temp.m('2027-07-25T10:00:00+07:00',90,1,null)),'makeup','CUD','{}',
 public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-07-14T10:30:00+07:00',60,2,null),pg_temp.m('2027-07-25T10:00:00+07:00',90,1,null)),'makeup','CUD','{}')->'settings')$$,'23P01',null,'a batch with one conflicting date is refused');
reset role;
select is((select count(*) from public.sessions where class_id='ca000d40-0000-4000-8000-000000000001'),3::bigint,'nothing from the refused batch was booked');

-- 5. Settings CAS, explicit pay, IL time.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.set_operational_course_pay('c0000d40-0000-4000-8000-000000000001',2,'regular','{front-end}')$$,'the course mapping changes after the preview');
select throws_ok($$select public.book_session_batch('e0000d40-0000-4000-8000-000000000003','ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-09-06T10:00:00+07:00',90,1,null)),'weekly',null,'{}',(select plan->'settings' from w4_plan where label='ok'))$$,'40001','Booking defaults changed','a stale preview cannot book with the new defaults');
insert into w4_plan select 'fresh',public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-06T10:00:00+07:00',90,1,null)),'catchup','CUD','{}');
select is((public.book_session_batch('e0000d40-0000-4000-8000-000000000004','ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-09-06T10:00:00+07:00',90,1,null)),'catchup','CUD','{}',(select plan->'settings' from w4_plan where label='fresh'))->>'count')::int,1,'an explicit CUD catch-up books');
insert into w4_plan select 'il',public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-07T10:00:00+07:00',90,1,null)),'private','IL','{}');
select is((select jsonb_array_length(plan->'issues') from w4_plan where label='il'),0,'a 90-minute IL date is not a batch issue (reviewed later as il-duration)');
reset role;
select is((select pay_kind from public.sessions where class_id='ca000d40-0000-4000-8000-000000000001' and starts_at='2027-09-06T03:00:00Z'),'CUD','the explicit CUD survives on a mapped class');

-- 6. Validation and authority.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$select public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-08T10:00:00+07:00',10,1,null)),'weekly',null,'{}')$$,'22023',null,'10 minutes is refused');
select throws_ok($$select public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-08T10:00:00+07:00',60,1,null)||'{"extra":1}'),'weekly',null,'{}')$$,'22023',null,'an unknown key is refused');
select throws_ok($$select public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,(select jsonb_agg(pg_temp.m('2027-10-01T10:00:00+07:00',60,1,null)) from generate_series(1,61)),'weekly',null,'{}')$$,'22023',null,'61 dates are refused');
select throws_ok($$select public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,'[]','weekly',null,'{}')$$,'22023',null,'an empty batch is refused');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-0000000d4001');
select throws_ok($$select public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-08T10:00:00+07:00',60,1,null)),'weekly',null,'{}')$$,'42501',null,'a teacher cannot preview a batch');
select throws_ok($$select public.book_session_batch('e0000d40-0000-4000-8000-000000000005','ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-08T10:00:00+07:00',60,1,null)),'weekly',null,'{}','{}')$$,'42501',null,'a teacher cannot book a batch');
select is((select count(*) from public.session_booking_batches),0::bigint,'a teacher reads no batch receipts');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select throws_ok($$select public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,jsonb_build_array(pg_temp.m('2027-09-08T10:00:00+07:00',60,1,null)),'weekly',null,'{}')$$,'42501',null,'another school''s admin cannot plan for this class');
reset role;

-- 7. Locked pay periods (W4 fix 1, 20261004160000): flagged in preview, refused at book, retries stay safe.
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values
 ('11111111-1111-4111-8111-111111111111','2027-11-01','2027-11-15','2027-11-25','00000000-0000-4000-8000-000000000001',now());
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into w4_plan select 'locked',public.preview_session_batch('ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-11-15T22:00:00+07:00',60,1,null),pg_temp.m('2027-11-16T10:00:00+07:00',60,1,null)),'weekly','CUD','{}');
select is((select array_agg((x->>'row')||':'||(x->>'reason')) from w4_plan, jsonb_array_elements(plan->'issues') x where label='locked'),array['1:pay-locked'],'15 Nov 22:00 Bangkok is in the locked half-month; 16 Nov is open');
select throws_ok($$select public.book_session_batch('e0000d40-0000-4000-8000-000000000006','ca000d40-0000-4000-8000-000000000001',null,
 jsonb_build_array(pg_temp.m('2027-11-15T22:00:00+07:00',60,1,null),pg_temp.m('2027-11-16T10:00:00+07:00',60,1,null)),'weekly','CUD','{}',(select plan->'settings' from w4_plan where label='locked'))$$,
 null,null,'a batch with a locked date is refused');
reset role;
select is((select count(*) from public.sessions where class_id='ca000d40-0000-4000-8000-000000000001' and starts_at>='2027-11-01'),0::bigint,'nothing from the mixed batch was booked');
-- A batch booked before its period locked can still be retried identically.
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values
 ('11111111-1111-4111-8111-111111111111','2027-07-16','2027-07-31','2027-08-10','00000000-0000-4000-8000-000000000001',now());
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.book_session_batch('e0000d40-0000-4000-8000-000000000001','ca000d40-0000-4000-8000-000000000001',2,
 jsonb_build_array(pg_temp.m('2027-08-02T10:00:00+07:00',90,1,'1'),pg_temp.m('2027-07-28T12:30:00+07:00',90,3,'2'),pg_temp.m('2027-07-30T10:00:00+07:00',60,1,null)),
 'weekly',null,'{}',(select plan->'settings' from w4_plan where label='ok'))->>'count')::int,3,'an identical retry of a booked batch still returns its receipt after its period locks');
reset role;

select * from finish();
rollback;
