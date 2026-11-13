begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- P4·B "Create" (GPT, 20261114010000_create_class_with_meetings.sql): one server write makes the class and all its
-- meetings for Weekly, One day, Intensive and Flexible; retry-safe; teacher and room clashes re-checked at Create;
-- a plan with problems writes nothing; one audit row; admin only. Synthetic rows only (b4…); all of it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000000b400'||n)::uuid,'authenticated','authenticated','p4b-'||n||'@example.test','{}','{}',now(),now() from generate_series(1,3) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-0000000b400'||n)::uuid,'11111111-1111-4111-8111-111111111111','P4B teacher '||n,'active' from generate_series(1,3) n;
insert into public.user_roles(user_id,org_id,role)
select ('00000000-0000-4000-8000-0000000b400'||n)::uuid,'11111111-1111-4111-8111-111111111111','teacher' from generate_series(1,3) n;
-- Rooms: SY1 private, SY2 shared (demo catalog rows), plus a closed room.
update public.rooms set capacity=8,allow_shared=(name='SY2'),active=true
 where org_id='11111111-1111-4111-8111-111111111111' and name in ('SY1','SY2');
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared,active) values
 ('700b4000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','P4B closed room','Samyan',8,false,false);
create temporary table p4_room(k text primary key, id uuid not null);
insert into p4_room select case name when 'SY1' then '1' else '2' end,id from public.rooms
 where org_id='11111111-1111-4111-8111-111111111111' and name in ('SY1','SY2');
insert into p4_room values ('3','700b4000-0000-4000-8000-000000000003');
grant select on p4_room to authenticated;
select is((select count(*) from p4_room),3::bigint,'fixture rooms: SY1, SY2 and the closed room');
-- Teacher 2 already teaches 2027-09-06 10:00-11:30 Bangkok in SY1.
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('cb400000-0000-4000-8000-000000000099','11111111-1111-4111-8111-111111111111','P4B busy class','00000000-0000-4000-8000-0000000b4002','active');
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 ('5eb40000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','cb400000-0000-4000-8000-000000000099',(select id from p4_room where k='1'),
  '00000000-0000-4000-8000-0000000b4002','2027-09-06 03:00Z','2027-09-06 04:30Z','regular','{python-start}');

create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
create function pg_temp.t(n int) returns uuid language sql as $f$ select ('00000000-0000-4000-8000-0000000b400'||n)::uuid $f$;
create function pg_temp.room(k text) returns uuid language sql as $f$ select id from p4_room where p4_room.k=$1 $f$;
create function pg_temp.m(t text,minutes int,teacher uuid,room uuid) returns jsonb language sql as $f$
 select jsonb_build_object('starts_at',t,'minutes',minutes,'teacher_id',teacher,'room_id',room) $f$;
-- Course A (open to all teachers, pays regular {python-pro}) unless another course is named.
create function pg_temp.mk(req int,cls int,name text,code text,mode text,meetings jsonb,teacher uuid,room uuid,
 course uuid default 'c0b40000-0000-4000-8000-000000000001',platform text default 'ours') returns jsonb language sql as $f$
 select public.create_class_with_meetings(('eb400000-0000-4000-8000-0000000000'||lpad(req::text,2,'0'))::uuid,
  ('cb400000-0000-4000-8000-0000000000'||lpad(cls::text,2,'0'))::uuid,name,code,' Samyan ',platform,teacher,course,room,mode,null,'{}',meetings) $f$;
create function pg_temp.cls(n int) returns uuid language sql as $f$ select ('cb400000-0000-4000-8000-0000000000'||lpad(n::text,2,'0'))::uuid $f$;
create temporary table p4_res(label text primary key, res jsonb);
grant select,insert on p4_res to authenticated;

select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.save_operational_course('c0b40000-0000-4000-8000-000000000001',0,'P4B course','local','active',false,'{}')$$,'course A created');
select lives_ok($$select public.set_operational_course_pay('c0b40000-0000-4000-8000-000000000001',1,'regular','{python-pro}')$$,'course A pays regular {python-pro}');
select lives_ok($$select public.save_operational_course('c0b40000-0000-4000-8000-000000000002',0,'P4B restricted course','local','active',true,array['00000000-0000-4000-8000-0000000b4001']::uuid[])$$,'course B: teacher 1 only');

-- 1. Weekly: four Mondays from the start date, one teacher and room.
insert into p4_res select 'weekly',pg_temp.mk(1,1,' P4B weekly ',' P4-WK ','weekly',jsonb_build_array(
 pg_temp.m('2027-09-13T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1')),pg_temp.m('2027-09-20T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1')),
 pg_temp.m('2027-09-27T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1')),pg_temp.m('2027-10-04T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1'))),
 pg_temp.t(1),pg_temp.room('1'));
select is((select res->>'created' from p4_res where label='weekly'),'true','weekly: created');
select is((select (res->>'count')::int from p4_res where label='weekly'),4,'weekly: four meetings');
select is((select res->>'replayed' from p4_res where label='weekly'),'false','weekly: a first write, not a replay');
select is((select res->>'class_id' from p4_res where label='weekly'),pg_temp.cls(1)::text,'weekly: answers with the class id it was given');
reset role;
select results_eq($$select name,code,branch,learning_platform,teacher_id,status,starts_on,ends_on from public.classes where id=pg_temp.cls(1)$$,
 $$values ('P4B weekly'::text,'p4-wk'::text,'Samyan'::text,'ours'::text,pg_temp.t(1),'active'::text,'2027-09-13'::date,'2027-10-04'::date)$$,
 'weekly: class row trimmed, code lowercased, dates from first to last meeting');
select is((select course_id from public.class_operational_courses where class_id=pg_temp.cls(1)),'c0b40000-0000-4000-8000-000000000001'::uuid,'weekly: class linked to its course');
select results_eq($$select default_room_id,current_round from public.class_operations_details where class_id=pg_temp.cls(1)$$,
 $$values (pg_temp.room('1'),1)$$,'weekly: class details keep the room and start at round 1');
select results_eq($$select to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI'),(extract(epoch from ends_at-starts_at)/60)::int,kind,pay_kind,course_levels,round_number,round_meeting_number
 from public.sessions where class_id=pg_temp.cls(1) order by starts_at$$,
 $$values ('09-13 10:00',90,'weekly','regular','{python-pro}'::text[],1,1),('09-20 10:00',90,'weekly','regular','{python-pro}'::text[],1,2),
  ('09-27 10:00',90,'weekly','regular','{python-pro}'::text[],1,3),('10-04 10:00',90,'weekly','regular','{python-pro}'::text[],1,4)$$,
 'weekly: one meeting per Monday, course pay applied, numbered by date');
select is((select array_agg(id order by starts_at)::text from public.sessions where class_id=pg_temp.cls(1)),
 (select array(select jsonb_array_elements_text(res->'session_ids')) from p4_res where label='weekly')::text,'weekly: the answer lists the new meetings in time order');
select is((select count(*) from public.audit_log where action='class.created_with_meetings' and entity_id=pg_temp.cls(1)::text),1::bigint,'weekly: one create audit row');
select results_eq($$select detail->>'mode',detail->>'kind',(detail->>'count')::int,detail->>'request_id' from public.audit_log
 where action='class.created_with_meetings' and entity_id=pg_temp.cls(1)::text$$,
 $$values ('weekly','weekly',4,'eb400000-0000-4000-8000-000000000001')$$,'weekly: the audit row names the mode, kind, count and request');

-- 2. Retry-safe: the same request after a lost reply answers with the same class; nothing new is written.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into p4_res select 'replay',pg_temp.mk(1,1,' P4B weekly ',' P4-WK ','weekly',jsonb_build_array(
 pg_temp.m('2027-09-13T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1')),pg_temp.m('2027-09-20T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1')),
 pg_temp.m('2027-09-27T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1')),pg_temp.m('2027-10-04T10:00:00+07:00',90,pg_temp.t(1),pg_temp.room('1'))),
 pg_temp.t(1),pg_temp.room('1'));
select is((select res->>'replayed' from p4_res where label='replay'),'true','replay: marked as a replay');
select is((select res->'session_ids' from p4_res where label='replay'),(select res->'session_ids' from p4_res where label='weekly'),'replay: the same meeting ids');
select is((select (res->>'count')::int from p4_res where label='replay'),4,'replay: the same count');
select throws_ok($$select pg_temp.mk(1,1,'P4B weekly','P4-WK','weekly',jsonb_build_array(pg_temp.m('2027-09-13T10:00:00+07:00',60,pg_temp.t(1),pg_temp.room('1'))),pg_temp.t(1),pg_temp.room('1'))$$,
 '40001','Request already used','a used request id with another plan is refused');
select throws_ok($$select pg_temp.mk(2,1,'P4B weekly','P4-WK','weekly',jsonb_build_array(pg_temp.m('2027-11-01T10:00:00+07:00',60,pg_temp.t(1),pg_temp.room('1'))),pg_temp.t(1),pg_temp.room('1'))$$,
 '40001','Class id already used','a new request cannot reuse a class id');
reset role;
select is((select count(*) from public.classes where id=pg_temp.cls(1)),1::bigint,'retry: still one class');
select is((select count(*) from public.sessions where class_id=pg_temp.cls(1)),4::bigint,'retry: still four meetings');
select is((select count(*) from public.audit_log where action='class.created_with_meetings' and entity_id=pg_temp.cls(1)::text),1::bigint,'retry: still one create audit row');

-- 3. One day: a single meeting, no room, the other platform.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into p4_res select 'oneDay',pg_temp.mk(3,3,'P4B one day',null,'oneDay',jsonb_build_array(pg_temp.m('2027-09-18T13:30:00+07:00',120,pg_temp.t(1),null)),pg_temp.t(1),null,
 'c0b40000-0000-4000-8000-000000000001','algonova');
select is((select (res->>'count')::int from p4_res where label='oneDay'),1,'one day: one meeting');
select throws_ok($$select pg_temp.mk(4,4,'P4B two days',null,'oneDay',jsonb_build_array(pg_temp.m('2027-09-25T13:30:00+07:00',60,pg_temp.t(1),null),pg_temp.m('2027-09-26T13:30:00+07:00',60,pg_temp.t(1),null)),pg_temp.t(1),null)$$,
 '22023',null,'one day: meetings on two dates are refused');
reset role;
select results_eq($$select c.code,c.learning_platform,c.starts_on,c.ends_on,s.kind,s.room_id,(extract(epoch from s.ends_at-s.starts_at)/60)::int
 from public.classes c join public.sessions s on s.class_id=c.id where c.id=pg_temp.cls(3)$$,
 $$values (null::text,'algonova'::text,'2027-09-18'::date,'2027-09-18'::date,'group'::text,null::uuid,120)$$,'one day: no code, algonova kept, a group meeting with no room');

-- 4. Intensive: two a day for five days (the Owner example).
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into p4_res select 'intensive',pg_temp.mk(5,5,'P4B intensive','p4-int','intensive',
 (select jsonb_agg(pg_temp.m(format('2027-10-%sT%s:00+07:00',d,t),90,pg_temp.t(1),pg_temp.room('2')) order by d,t) from generate_series(11,15) d cross join (values ('09:00'),('10:45')) v(t)),
 pg_temp.t(1),pg_temp.room('2'));
select is((select (res->>'count')::int from p4_res where label='intensive'),10,'intensive: ten meetings');
reset role;
select results_eq($$select count(*)::int,count(distinct (starts_at at time zone 'Asia/Bangkok')::date)::int,min(round_meeting_number),max(round_meeting_number),bool_and(kind='intensive')
 from public.sessions where class_id=pg_temp.cls(5)$$,$$values (10,5,1,10,true)$$,'intensive: two a day on five days, numbered 1 to 10');

-- 5. Flexible: each pupil's own weekly time and length.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into p4_res select 'flexible',pg_temp.mk(6,6,'P4B flexible',null,'flexible',jsonb_build_array(
 pg_temp.m('2027-10-18T10:00:00+07:00',90,pg_temp.t(1),null),pg_temp.m('2027-10-21T16:00:00+07:00',60,pg_temp.t(1),null),
 pg_temp.m('2027-10-25T10:00:00+07:00',90,pg_temp.t(1),null),pg_temp.m('2027-10-28T16:00:00+07:00',60,pg_temp.t(1),null)),pg_temp.t(1),null);
select is((select (res->>'count')::int from p4_res where label='flexible'),4,'flexible: four meetings');
reset role;
select results_eq($$select to_char(starts_at at time zone 'Asia/Bangkok','MM-DD HH24:MI'),(extract(epoch from ends_at-starts_at)/60)::int,kind,pay_kind
 from public.sessions where class_id=pg_temp.cls(6) order by starts_at$$,
 $$values ('10-18 10:00',90,'private','regular'),('10-21 16:00',60,'private','regular'),('10-25 10:00',90,'private','regular'),('10-28 16:00',60,'private','regular')$$,
 'flexible: each meeting keeps its own time and length; course pay applied');

-- 6. Problems found at Create: nothing is written, and each problem says which meeting (or null for the class).
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into p4_res select 'teacher-clash',pg_temp.mk(7,7,'P4B teacher clash',null,'oneDay',jsonb_build_array(pg_temp.m('2027-09-06T10:30:00+07:00',60,pg_temp.t(2),null)),pg_temp.t(2),null);
select is((select res->>'created' from p4_res where label='teacher-clash'),'false','teacher clash: not created');
select ok((select res->'issues' @> '[{"row":1,"reason":"teacher-conflict"}]' from p4_res where label='teacher-clash'),'teacher clash: meeting 1 named');
insert into p4_res select 'room-clash',pg_temp.mk(8,8,'P4B room clash',null,'oneDay',jsonb_build_array(pg_temp.m('2027-09-06T10:00:00+07:00',60,pg_temp.t(3),pg_temp.room('1'))),pg_temp.t(3),pg_temp.room('1'));
select ok((select res->>'created'='false' and res->'issues' @> '[{"row":1,"reason":"room-conflict"}]' from p4_res where label='room-clash'),'room clash: not created, meeting 1 named');
insert into p4_res select 'code',pg_temp.mk(9,9,'P4B code taken',' P4-WK ','oneDay',jsonb_build_array(pg_temp.m('2027-11-03T10:00:00+07:00',60,pg_temp.t(3),null)),pg_temp.t(3),null);
select is((select res->'issues' from p4_res where label='code'),'[{"row":null,"reason":"code-taken"}]'::jsonb,'code taken (any case): refused for the class');
insert into p4_res select 'ineligible',pg_temp.mk(10,10,'P4B ineligible',null,'oneDay',jsonb_build_array(pg_temp.m('2027-11-04T10:00:00+07:00',60,pg_temp.t(3),null)),pg_temp.t(3),null,
 'c0b40000-0000-4000-8000-000000000002');
select is((select res->'issues' from p4_res where label='ineligible'),'[{"row":null,"reason":"teacher-ineligible"}]'::jsonb,'a teacher not allowed on the course is refused');
insert into p4_res select 'closed-room',pg_temp.mk(11,11,'P4B closed room',null,'oneDay',jsonb_build_array(pg_temp.m('2027-11-05T10:00:00+07:00',60,pg_temp.t(3),pg_temp.room('3'))),pg_temp.t(3),pg_temp.room('3'));
select is((select res->'issues' from p4_res where label='closed-room'),'[{"row":null,"reason":"room-unavailable"}]'::jsonb,'a closed room is refused');
insert into p4_res select 'no-course',pg_temp.mk(12,12,'P4B no course',null,'oneDay',jsonb_build_array(pg_temp.m('2027-11-06T10:00:00+07:00',60,pg_temp.t(3),null)),pg_temp.t(3),null,
 'c0b40000-0000-4000-8000-000000000009');
select is((select res->'issues' from p4_res where label='no-course'),'[{"row":null,"reason":"course-unavailable"}]'::jsonb,'an unknown course is refused');
insert into p4_res select 'no-teacher',pg_temp.mk(13,13,'P4B no teacher',null,'oneDay',jsonb_build_array(pg_temp.m('2027-11-07T10:00:00+07:00',60,'00000000-0000-4000-8000-0000000b4009',null)),
 '00000000-0000-4000-8000-0000000b4009',null);
select is((select res->'issues' from p4_res where label='no-teacher'),'[{"row":null,"reason":"teacher-unavailable"}]'::jsonb,'an unknown teacher is refused');
reset role;
select is((select count(*) from public.classes where id in (select pg_temp.cls(n) from generate_series(7,13) n)),0::bigint,'refused plans leave no class');
select is((select count(*) from public.sessions where class_id in (select pg_temp.cls(n) from generate_series(7,13) n)),0::bigint,'refused plans leave no meetings');
select is((select count(*) from public.class_operational_courses where class_id in (select pg_temp.cls(n) from generate_series(7,13) n)),0::bigint,'refused plans leave no course link');
select is((select count(*) from public.audit_log where entity_id in (select pg_temp.cls(n)::text from generate_series(7,13) n)),0::bigint,'refused plans leave no audit rows');
select is((select count(*) from public.session_booking_batches where request_id in (select ('eb400000-0000-4000-8000-0000000000'||lpad(n::text,2,'0'))::uuid from generate_series(7,13) n)),0::bigint,
 'refused plans leave no booking receipt, so the same request may be sent again');

-- 7. Bad input is refused before anything is written.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$select pg_temp.mk(20,20,'P4B bad',null,'weekly',jsonb_build_array(pg_temp.m('2027-11-08T10:00:00+07:00',60,pg_temp.t(2),null)),pg_temp.t(1),null)$$,'22023',null,'a meeting with another teacher is refused');
select throws_ok($$select pg_temp.mk(21,21,'P4B bad',null,'weekly',jsonb_build_array(pg_temp.m('2027-11-08T10:00:00+07:00',60,pg_temp.t(1),pg_temp.room('1'))),pg_temp.t(1),null)$$,'22023',null,'a meeting with another room is refused');
select throws_ok($$select pg_temp.mk(22,22,'P4B bad',null,'weekly',jsonb_build_array(pg_temp.m('2027-11-08T10:00:00+07:00',60,pg_temp.t(1),null)||'{"share_room":true}'),pg_temp.t(1),null)$$,'22023',null,'an extra meeting key is refused');
select throws_ok($$select pg_temp.mk(23,23,'P4B bad',null,'monthly',jsonb_build_array(pg_temp.m('2027-11-08T10:00:00+07:00',60,pg_temp.t(1),null)),pg_temp.t(1),null)$$,'22023',null,'an unknown mode is refused');
select throws_ok($$select pg_temp.mk(24,24,'  ',null,'weekly',jsonb_build_array(pg_temp.m('2027-11-08T10:00:00+07:00',60,pg_temp.t(1),null)),pg_temp.t(1),null)$$,'22023',null,'an empty name is refused');
select throws_ok($$select pg_temp.mk(25,25,'P4B bad',null,'weekly','[]'::jsonb,pg_temp.t(1),null)$$,'22023',null,'a plan with no meetings is refused');
select throws_ok($$select pg_temp.mk(26,26,'P4B bad',null,'weekly',(select jsonb_agg(pg_temp.m(format('2027-12-%sT10:00:00+07:00',lpad(((n-1)%28+1)::text,2,'0')),30,pg_temp.t(1),null)) from generate_series(1,61) n),pg_temp.t(1),null)$$,
 '22023',null,'more than 60 meetings are refused');
select throws_ok($$select pg_temp.mk(27,27,'P4B bad',null,'weekly',jsonb_build_array(pg_temp.m('not a date',60,pg_temp.t(1),null)),pg_temp.t(1),null)$$,'22023',null,'a meeting time that is not a time is refused');
reset role;
select is((select count(*) from public.classes where id in (select pg_temp.cls(n) from generate_series(20,27) n)),0::bigint,'bad input leaves no class');

-- 8. Admin of this school only.
select pg_temp.as_user('00000000-0000-4000-8000-0000000b4001');
select throws_ok($$select pg_temp.mk(30,30,'P4B teacher try',null,'oneDay',jsonb_build_array(pg_temp.m('2027-11-09T10:00:00+07:00',60,pg_temp.t(1),null)),pg_temp.t(1),null)$$,'42501',null,'a teacher cannot create a class');
reset role;
-- Another school's admin gets the same answer as "not found" (it never learns which ids exist here) and nothing is written.
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
insert into p4_res select 'other-school',pg_temp.mk(31,31,'P4B other school',null,'oneDay',jsonb_build_array(pg_temp.m('2027-11-09T10:00:00+07:00',60,pg_temp.t(1),null)),pg_temp.t(1),null);
reset role;
select is((select res from p4_res where label='other-school'),
 '{"created":false,"issues":[{"row":null,"reason":"teacher-unavailable"},{"row":null,"reason":"course-unavailable"}],"warnings":[]}'::jsonb,
 'another school''s admin: this school''s teacher and course are unavailable to it');
select is((select count(*) from public.classes where id in (pg_temp.cls(30),pg_temp.cls(31))),0::bigint,'refused callers leave no class');

-- 9. One create audit row per class made, and the function's grants.
select is((select count(*) from public.audit_log where action='class.created_with_meetings' and entity_id in (select pg_temp.cls(n)::text from generate_series(1,6) n)),4::bigint,
 'one create audit row for each of the four classes made');
select ok(not has_function_privilege('anon','public.create_class_with_meetings(uuid,uuid,text,text,text,text,uuid,uuid,uuid,text,text,text[],jsonb)','execute'),'anon cannot call it');
select ok(has_function_privilege('authenticated','public.create_class_with_meetings(uuid,uuid,text,text,text,text,uuid,uuid,uuid,text,text,text[],jsonb)','execute'),'signed-in users may call it (it checks admin itself)');
select ok((select prosecdef from pg_proc where oid='public.create_class_with_meetings(uuid,uuid,text,text,text,text,uuid,uuid,uuid,text,text,text[],jsonb)'::regprocedure),'it runs as security definer');

select * from finish();
rollback;
