begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W3: class details (20261004120000_class_operations_details.sql) and the review fixes
-- (20261004153000_class_round_review.sql): set_class_operations_details, round labels at read time per the Owner's
-- 15:24 rule (scheduled class and make-up/catch-up meetings in date order; not cancelled, not teachers' extras),
-- teacher scoping after ranking, and import undo keeping a room that a surviving class uses as its default.
-- Synthetic rows only (f3…); all of it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select ('00000000-0000-4000-8000-0000000f300'||n)::uuid,'authenticated','authenticated','w3-'||n||'@example.test','{}','{}',now(),now() from generate_series(1,3) n;
insert into public.profiles(id,org_id,display_name,status)
select ('00000000-0000-4000-8000-0000000f300'||n)::uuid,'11111111-1111-4111-8111-111111111111','W3 person '||n,'active' from generate_series(1,3) n;
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000f3001','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000f3002','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000f3003','11111111-1111-4111-8111-111111111111','student');
-- Active rooms come from the school catalog (20261014231500): SY1 is the open room, Z8 stands in for the imported one;
-- only the closed legacy room is inserted (inactive, so outside the catalog check).
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared,active) values
 ('700f3000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','W3 closed room','Samyan',8,false,false);
create temporary table w3_rooms as select
 (select id from public.rooms where org_id='11111111-1111-4111-8111-111111111111' and name='SY1') open_room,
 (select id from public.rooms where org_id='11111111-1111-4111-8111-111111111111' and name='Z8') imported_room;
grant select on w3_rooms to authenticated;
select isnt((select open_room from w3_rooms),null,'the catalog room SY1 exists');
select isnt((select imported_room from w3_rooms),null,'the catalog room Z8 exists');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000f30-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','W3 class','00000000-0000-4000-8000-0000000f3001','active'),
 ('ca000f30-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','W3 imported class','00000000-0000-4000-8000-0000000f3001','active');
update public.classes set declined_at=now(),declined_by='00000000-0000-4000-8000-000000000001',decline_reason='w3 test' where id='ca000f30-0000-4000-8000-000000000002' and false;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
create temporary table w3_labels(label text, starts text, number bigint);
grant select,insert,delete on w3_labels to authenticated;

-- 1. Class details through the RPC.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',0,(select open_room from w3_rooms),1,'#A1B2C3')).colour,'#a1b2c3','create details; the colour is stored lower-case');
select is((public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',0,(select open_room from w3_rooms),1,'#a1b2c3')).revision,1::bigint,'an identical retry returns the saved row');
select throws_ok($$select public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',0,null,2,null)$$,'40001',null,'a stale revision is refused');
select throws_ok($$select public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',1,null,1,'red')$$,'22023',null,'a colour that is not #rrggbb is refused');
select throws_ok($$select public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',1,null,0,null)$$,'22023',null,'round 0 is refused');
select throws_ok($$select public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',1,'700f3000-0000-4000-8000-000000000002',1,null)$$,'22023','Room unavailable','a closed room cannot become the default');
select is((select count(*) from public.audit_log where action='class.operations_details_changed' and entity_id='ca000f30-0000-4000-8000-000000000001'),1::bigint,'one audit row');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-0000000f3001');
select throws_ok($$select public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',1,null,2,null)$$,'42501',null,'a teacher cannot change class details');
select is((select count(*) from public.class_operations_details where class_id='ca000f30-0000-4000-8000-000000000001'),1::bigint,'the class teacher reads the details');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-0000000f3003');
select is((select count(*) from public.class_operations_details),0::bigint,'a student reads no details');
reset role;

-- 2. Round labels: meetings booked out of date order, an extra, a cancelled meeting, a make-up, another teacher.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind) values
 ('5e000f30-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca000f30-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000f3001','2027-10-20 03:00Z','2027-10-20 04:30Z','weekly'),
 ('5e000f30-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca000f30-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000f3001','2027-10-06 03:00Z','2027-10-06 04:30Z','weekly'),
 ('5e000f30-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca000f30-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000f3002','2027-10-13 03:00Z','2027-10-13 04:30Z','weekly'),
 ('5e000f30-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','ca000f30-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000f3001','2027-10-27 03:00Z','2027-10-27 04:30Z','makeup');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,unscheduled,created_by) values
 ('5e000f30-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','ca000f30-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000f3001','2027-10-07 03:00Z','2027-10-07 04:30Z','private',true,'00000000-0000-4000-8000-0000000f3001');
select is((select count(*) from public.sessions where class_id='ca000f30-0000-4000-8000-000000000001' and round_number=1),5::bigint,'every new meeting is in the class''s current round');
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into w3_labels select 'admin',to_char(starts_at,'MM-DD'),round_meeting_number from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',1);
reset role;
select results_eq($$select starts,number from w3_labels where label='admin' order by starts$$,
 $$select * from (values ('10-06',1::bigint),('10-07',null),('10-13',2),('10-20',3),('10-27',4)) v$$,
 'labels follow the dates; the make-up counts; the teacher''s extra gets none');
update public.sessions set status='cancelled',cancel_reason='w3 test' where id='5e000f30-0000-4000-8000-000000000002';
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind) values
 ('5e000f30-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','ca000f30-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000f3001','2027-09-29 03:00Z','2027-09-29 04:30Z','catchup');
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
insert into w3_labels select 'after',to_char(starts_at,'MM-DD'),round_meeting_number from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',1);
reset role;
select results_eq($$select starts,number from w3_labels where label='after' order by starts$$,
 $$select * from (values ('09-29',1::bigint),('10-06',2),('10-07',null),('10-13',null),('10-20',3),('10-27',4)) v$$,
 'after a cancellation and an earlier catch-up the labels renumber; the cancelled meeting has none');
select pg_temp.as_user('00000000-0000-4000-8000-0000000f3001');
insert into w3_labels select 'teacher',to_char(starts_at,'MM-DD'),round_meeting_number from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',1);
reset role;
select results_eq($$select starts,number from w3_labels where label='teacher' order by starts$$,
 $$select * from (values ('09-29',1::bigint),('10-06',2),('10-07',null),('10-20',3),('10-27',4)) v$$,
 'the class teacher sees only their own meetings, with the same numbers as the admin');
select pg_temp.as_user('00000000-0000-4000-8000-0000000f3002');
select is((select count(*) from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',1)),1::bigint,'a teacher with one (cancelled) meeting there sees only that meeting');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-0000000f3003');
select throws_ok($$select * from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',1)$$,'42501',null,'a student cannot read round meetings');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select throws_ok($$select * from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',1)$$,'42501',null,'another school''s admin cannot read them');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$select * from public.class_round_meetings('ca000f30-0000-4000-8000-000000000001',null)$$,'22023',null,'a round is required');
reset role;

-- 3. Import undo keeps a run's room that a class outside the run uses as its default.
insert into import_private.migration_runs(id,org_id,created_by,plan_sha256,ref_key_fingerprint,files,go_live,run_window,status)
values ('0e000f30-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',repeat('a',64),repeat('b',16),'["w3.xlsx"]','2027-01-01','W3 window','applied');
insert into import_private.migration_run_items(org_id,run_id,entity,entity_id) values
 ('11111111-1111-4111-8111-111111111111','0e000f30-0000-4000-8000-000000000001','room',(select imported_room from w3_rooms)),
 ('11111111-1111-4111-8111-111111111111','0e000f30-0000-4000-8000-000000000001','class','ca000f30-0000-4000-8000-000000000002');
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.set_class_operations_details('ca000f30-0000-4000-8000-000000000001',1,(select imported_room from w3_rooms),1,'#a1b2c3')$$,'the surviving class takes the imported room as its default');
select lives_ok($$select public.undo_migration_run('0e000f30-0000-4000-8000-000000000001')$$,'the undo succeeds');
reset role;
select is((select count(*) from public.rooms where id=(select imported_room from w3_rooms)),1::bigint,'the imported room is kept (still a default)');
select is((select count(*) from public.classes where id='ca000f30-0000-4000-8000-000000000002'),0::bigint,'the run''s own class is removed');
select is((select default_room_id from public.class_operations_details where class_id='ca000f30-0000-4000-8000-000000000001'),(select imported_room from w3_rooms),'the surviving default is untouched');

select * from finish();
rollback;
