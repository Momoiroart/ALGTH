-- O47 replacements (A2b contract r2.4): entirely synthetic school, people, classes, prices and dates; transaction
-- rollback. Relief executes. Covers: the cancellation time (D1) and its column grant, linking and its refusals
-- (including cancelled catch-up and teacher-added originals), replay, the round price counting a linked replacement
-- once, the pending refusal, the make-up hold (card 3), the teacher-added hold (Amend 1), invariant 9 in the sessions
-- guard (cancel, type change, restore, re-round, the schedule swap and the urgent-class decline; D2), the owed
-- replacement after a charged round (card 5) with an open and a void chain, a later pupil's round price after it, the
-- make-up retype lock on a charged meeting, linking a swap's new meeting, unlink, close of a linked lesson (card 1 is in o47_cards.test.sql) and
-- reopen (D3) with an open and a void chain, keys, grants and IDs-only audit. Not covered here: the audit backfill of
-- old rows and two-connection races (Relief's separate harness).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(108);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e047000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.day(n int,t text default '09:00') returns timestamptz language sql stable as $$ select ((public.bangkok_date(now())+n)::text||' '||t||'+07')::timestamptz $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create temporary table ids(name text primary key, id uuid not null);
grant all on ids to authenticated;
create temporary table plans(label text primary key,p jsonb);
grant all on plans to authenticated;
create function pg_temp.id(p text) returns uuid language sql stable as $$ select id from ids where name=p $$;
create function pg_temp.preview(c int,d int) returns jsonb language sql as $$
 select public.preview_class_schedule_swap(pg_temp.k(c),public.bangkok_date(now())+d,array[0,1,2,3,4,5,6],'13:00',60,pg_temp.k(4),pg_temp.k(21),null,false,null,'Synthetic schedule change') $$;
create function pg_temp.save(req int,c int,d int,expected jsonb) returns jsonb language sql as $$
 select public.save_class_schedule_swap(pg_temp.k(req),pg_temp.k(c),public.bangkok_date(now())+d,array[0,1,2,3,4,5,6],'13:00',60,pg_temp.k(4),pg_temp.k(21),null,false,null,'Synthetic schedule change',expected,true) $$;

-- k(2) admin with a correcting finance grant, k(8) second admin, k(3) and k(4) teachers, k(5) parent of k(6) and of
-- k(7) (a second pupil of the fee class, r2.4 M5), k(10) another school's admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic replacement school'),(pg_temp.k(9),'Synthetic foreign replacement school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','o47-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,10]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher A','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic teacher B','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic parent','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic pupil','active'),(pg_temp.k(8),pg_temp.k(1),'Synthetic second admin','active'),
 (pg_temp.k(7),pg_temp.k(1),'Synthetic second pupil','active'),(pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'parent'),(pg_temp.k(6),pg_temp.k(1),'student'),
 (pg_temp.k(7),pg_temp.k(1),'student'),(pg_temp.k(8),pg_temp.k(1),'admin'),(pg_temp.k(10),pg_temp.k(9),'admin');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(6),pg_temp.k(1),'synthetic.o47.pupil'),
 (pg_temp.k(7),pg_temp.k(1),'synthetic.o47.pupil2');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(5),pg_temp.k(6),now()),
 (pg_temp.k(1),pg_temp.k(5),pg_temp.k(7),now());
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(20),pg_temp.k(1),'Synthetic replacement course','local');
-- k(30) fee class, k(31) another class, k(32) schedule-swap class, k(33) urgent class waiting for review.
insert into public.classes(id,org_id,name,teacher_id,status,branch,needs_admin_review)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic replacement class '||n,pg_temp.k(3),'active','Samyan',n=33 from generate_series(30,33) n;
insert into public.class_operational_courses(org_id,class_id,course_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(20));
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(6)),(pg_temp.k(1),pg_temp.k(30),pg_temp.k(7));
insert into public.rooms(id,org_id,name,branch,allow_shared) values(pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false);
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);

-- Class k(30), round 1: weekly k40, k42, k49 (k49 booked long ago); weekly k41 and k54 cancelled now; make-ups k43
-- (the replacement for k41), k53 (charged on its own), k51 (cancelled) and k52 (teacher-added); catch-up k44; weekly
-- k55 cancelled and closed. Round 2 has k45; round 3 has k50. Class k(31) round 1: k46, legacy cancelled k47 (no
-- cancellation time) and k48.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,status) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(10),pg_temp.day(10,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(17),pg_temp.day(17,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(24),pg_temp.day(24,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(43),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(19),pg_temp.day(19,'10:00'),'makeup',1,'scheduled'),
 (pg_temp.k(44),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(20),pg_temp.day(20,'10:00'),'catchup',1,'scheduled'),
 (pg_temp.k(51),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(21),pg_temp.day(21,'10:00'),'makeup',1,'cancelled'),
 (pg_temp.k(53),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(22),pg_temp.day(22,'10:00'),'makeup',1,'scheduled'),
 (pg_temp.k(54),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(31),pg_temp.day(31,'10:30'),'weekly',1,'cancelled'),
 (pg_temp.k(55),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(38),pg_temp.day(38,'10:30'),'weekly',1,'cancelled'),
 (pg_temp.k(45),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(45),pg_temp.day(45,'10:30'),'weekly',2,'scheduled'),
 (pg_temp.k(50),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(90),pg_temp.day(90,'10:30'),'weekly',3,'scheduled'),
 -- k74: a private meeting in round 2, charged on its own below for the make-up retype lock (r2.4 m1).
 (pg_temp.k(74),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(52),pg_temp.day(52,'10:00'),'private',2,'scheduled'),
 (pg_temp.k(46),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(17,'15:00'),pg_temp.day(17,'16:30'),'weekly',1,'scheduled'),
 (pg_temp.k(47),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(24,'15:00'),pg_temp.day(24,'16:30'),'weekly',1,'cancelled'),
 (pg_temp.k(48),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(31,'15:00'),pg_temp.day(31,'16:30'),'weekly',1,'scheduled');
update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation' where id=pg_temp.k(41);
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,created_at) values
 (pg_temp.k(49),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(27),pg_temp.day(27,'10:30'),'weekly',1,'2026-01-01 00:00Z');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,unscheduled,created_by) values
 (pg_temp.k(52),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(23),pg_temp.day(23,'10:00'),'makeup',1,true,pg_temp.k(3)),
 -- k59: a private meeting a teacher added (round 2), for the Amend 1 hold on a type other than make-up.
 (pg_temp.k(59),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(46),pg_temp.day(46,'10:00'),'private',2,true,pg_temp.k(3));
-- Class k(31), round 2: catch-up k56 and teacher-added weekly k57, both cancelled now; make-up k58 booked after them.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number) values
 (pg_temp.k(56),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(40,'15:00'),pg_temp.day(40,'16:30'),'catchup',2);
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,unscheduled,created_by) values
 (pg_temp.k(57),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(47,'15:00'),pg_temp.day(47,'16:30'),'weekly',2,true,pg_temp.k(3));
update public.sessions set status='cancelled' where id in (pg_temp.k(56),pg_temp.k(57));
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number) values
 (pg_temp.k(58),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),pg_temp.day(54,'15:00'),pg_temp.day(54,'16:30'),'makeup',2);
-- k47 stands for a meeting cancelled before O47 with no audit row: the backfill left it without a time.
alter table public.sessions disable trigger a0_o47_replacement_guard;
update public.sessions set cancelled_at=null where id=pg_temp.k(47);
alter table public.sessions enable trigger a0_o47_replacement_guard;
insert into public.session_replacement_closures(org_id,original_id,closed_by,operation_id) values(pg_temp.k(1),pg_temp.k(55),pg_temp.k(2),pg_temp.k(900));
-- Class k(32): weekly k70 cancelled now, k71 its replacement, k72 an ordinary meeting; k73 (round 2) cancelled and
-- closed. Class k(33): weekly k80 cancelled now, k81 its replacement.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,status) values
 (pg_temp.k(70),pg_temp.k(1),pg_temp.k(32),pg_temp.k(3),pg_temp.day(50),pg_temp.day(50,'10:00'),'weekly',1,'cancelled'),
 (pg_temp.k(71),pg_temp.k(1),pg_temp.k(32),pg_temp.k(3),pg_temp.day(57),pg_temp.day(57,'10:00'),'weekly',1,'scheduled'),
 (pg_temp.k(72),pg_temp.k(1),pg_temp.k(32),pg_temp.k(3),pg_temp.day(64),pg_temp.day(64,'10:00'),'weekly',1,'scheduled'),
 (pg_temp.k(73),pg_temp.k(1),pg_temp.k(32),pg_temp.k(3),pg_temp.day(70),pg_temp.day(70,'10:00'),'weekly',2,'cancelled'),
 (pg_temp.k(80),pg_temp.k(1),pg_temp.k(33),pg_temp.k(3),pg_temp.day(15,'17:00'),pg_temp.day(15,'18:00'),'weekly',1,'cancelled'),
 (pg_temp.k(81),pg_temp.k(1),pg_temp.k(33),pg_temp.k(3),pg_temp.day(22,'17:00'),pg_temp.day(22,'18:00'),'weekly',1,'scheduled');
insert into public.session_replacement_closures(org_id,original_id,closed_by,operation_id) values(pg_temp.k(1),pg_temp.k(73),pg_temp.k(2),pg_temp.k(901));

-- Fees: a 4-meeting and a 3-meeting round package and a meeting price; the guardian said yes.
insert into fee_private.settings(org_id,enabled) values(pg_temp.k(1),true);
insert into fee_private.notice_versions(org_id,version) values(pg_temp.k(1),'v1');
insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
 (pg_temp.k(60),pg_temp.k(1),pg_temp.k(20),'round',4,4000.00,'2026-01-01'),(pg_temp.k(61),pg_temp.k(1),pg_temp.k(20),'round',3,3000.00,'2026-01-01'),
 (pg_temp.k(62),pg_temp.k(1),pg_temp.k(20),'meeting',null,500.00,'2026-01-01');
insert into fee_private.finance_admins(org_id,admin_id,can_correct,revoked_at) values(pg_temp.k(1),pg_temp.k(2),true,null);

-- Shape and grants.
select ok(not has_table_privilege('authenticated','public.session_replacements','select'),'signed-in users cannot read the links');
select ok(not has_table_privilege('service_role','public.session_replacements','select'),'nor can the service role');
select ok(not has_table_privilege('authenticated','public.session_replacement_closures','select'),'signed-in users cannot read the closures');
select ok(not has_table_privilege('authenticated','public.session_replacement_operations','select'),'signed-in users cannot read the operation ledger');
select is((select count(*)::int from pg_class where oid in ('public.session_replacements'::regclass,'public.session_replacement_closures'::regclass,
  'public.session_replacement_operations'::regclass) and relrowsecurity),3,'row security is on for all three tables');
select is((select count(*)::int from pg_policies where schemaname='public' and tablename like 'session_replacement%'),0,'and no client policy opens them');
select ok(has_function_privilege('authenticated','public.link_replacement(uuid,uuid,uuid)','execute'),'signed-in users call link (it checks the admin)');
select ok(not has_function_privilege('anon','public.link_replacement(uuid,uuid,uuid)','execute'),'anon cannot');
select ok(not has_function_privilege('authenticated','public.o47_round_pending(uuid,uuid,integer)','execute'),'the pending check is private');
select has_trigger('public','sessions','a0_o47_replacement_guard','the guard trigger is on sessions');
select ok(has_column_privilege('authenticated','public.sessions','cancelled_at','select'),'signed-in users can read the cancellation time, like the status');
select col_is_pk('public','session_replacements',array['org_id','original_id'],'a cancelled lesson has one replacement (primary key)');
select col_is_unique('public','session_replacements',array['org_id','successor_id'],'a meeting replaces one lesson (unique)');
select ok(has_function_privilege('authenticated','public.unlink_replacement(uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.close_replacement(uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.reopen_replacement(uuid,uuid)','execute'),'signed-in users call unlink, close and reopen (each checks the admin)');
select ok(not (has_function_privilege('anon','public.unlink_replacement(uuid,uuid)','execute')
 or has_function_privilege('anon','public.close_replacement(uuid,uuid)','execute')
 or has_function_privilege('anon','public.reopen_replacement(uuid,uuid)','execute')),'anon calls none of them');

-- D1: the cancellation time.
select ok((select cancelled_at is not null from public.sessions where id=pg_temp.k(41)),'cancelling a meeting stamps the time');
select ok((select cancelled_at is null from public.sessions where id=pg_temp.k(40)),'a booked meeting has no cancellation time');
update public.sessions set cancelled_at='2020-01-01 00:00Z' where id=pg_temp.k(41);
select isnt((select cancelled_at from public.sessions where id=pg_temp.k(41)),'2020-01-01 00:00Z'::timestamptz,'the time cannot be rewritten without a status change');
update public.sessions set status='cancelled' where id=pg_temp.k(50);
select ok((select cancelled_at is not null from public.sessions where id=pg_temp.k(50)),'a later cancellation is stamped too');
update public.sessions set status='scheduled' where id=pg_temp.k(50);
select ok((select cancelled_at is null from public.sessions where id=pg_temp.k(50)),'restoring a meeting clears the time');

-- Link refusals.
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(43),pg_temp.k(100))$$,'42501','Admin required','a teacher cannot link');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(43),pg_temp.k(100))$$,'42501','Session unavailable','another school''s admin sees no meeting');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.link_replacement(pg_temp.k(41),null,pg_temp.k(100))$$,'22023','Invalid replacement','a missing argument is refused');
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(41),pg_temp.k(100))$$,'22023','A lesson cannot replace itself','a lesson cannot replace itself');
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(46),pg_temp.k(100))$$,'22023','The replacement must be in the same class and round','another class is refused');
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(45),pg_temp.k(100))$$,'22023','The replacement must be in the same class and round','another round is refused');
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(44),pg_temp.k(100))$$,'22023','The replacement must be a booked meeting of the same type, or a make-up','a catch-up cannot be the replacement');
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(52),pg_temp.k(100))$$,'22023','The replacement must be a booked meeting of the same type, or a make-up','a teacher-added meeting cannot be the replacement');
select throws_ok($$select public.link_replacement(pg_temp.k(40),pg_temp.k(43),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a booked lesson has nothing to replace');
select throws_ok($$select public.link_replacement(pg_temp.k(51),pg_temp.k(43),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a cancelled make-up is not replaced');
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(49),pg_temp.k(100))$$,'22023','The replacement must be booked after the lesson was cancelled','a meeting booked before the cancellation is refused');
select throws_ok($$select public.link_replacement(pg_temp.k(47),pg_temp.k(48),pg_temp.k(100))$$,'22023','The replacement must be booked after the lesson was cancelled','a legacy cancellation without a time is refused (fail closed)');
select throws_ok($$select public.link_replacement(pg_temp.k(56),pg_temp.k(58),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a cancelled catch-up is not replaced');
select throws_ok($$select public.link_replacement(pg_temp.k(57),pg_temp.k(58),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a cancelled teacher-added meeting is not replaced');

-- Pending round; card 3 holds an unlinked make-up; a make-up charged on its own earlier cannot become the replacement.
select is(public.record_fee_choice(pg_temp.k(6),pg_temp.k(5),true,'v1')->>'repeat','false','the guardian''s yes is recorded');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),1,null,null,pg_temp.k(200))$$,'55000','Replacement pending','a round with an unlinked cancelled lesson is refused');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(53),null,pg_temp.k(201))$$,'55000','Separate make-up charge on hold',
 'an unlinked make-up is not charged on its own (card 3)');
reset role;
-- k53 stands for a make-up charged on its own before card 3 was answered (a legacy row).
insert into fee_private.charges(id,org_id,chain_id,student_id,class_id,session_id,price_id,amount,status,revision,operation_id,recorded_by)
 values(pg_temp.k(205),pg_temp.k(1),pg_temp.k(205),pg_temp.k(6),pg_temp.k(30),pg_temp.k(53),pg_temp.k(62),500.00,'open',1,pg_temp.k(201),pg_temp.k(2));
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(53),pg_temp.k(100))$$,'55000','Already charged as a separate meeting','a make-up charged on its own earlier cannot be linked');
-- r2.4 m1: a retype cannot take a charge past card 3, in either direction.
select throws_ok($$select public.set_session_type(pg_temp.k(53),'private','regular')$$,'55000','Charged meeting cannot change to or from a make-up',
 'a charged make-up cannot become a private meeting');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(74),null,pg_temp.k(208))$$,'a private meeting is charged on its own');
select throws_ok($$select public.set_session_type(pg_temp.k(74),'makeup','regular')$$,'55000','Charged meeting cannot change to or from a make-up',
 'a charged private meeting cannot become a make-up');

-- Link, replay and duplicates.
select is(public.link_replacement(pg_temp.k(41),pg_temp.k(43),pg_temp.k(101))->>'repeat','false','the make-up is linked as the replacement');
select is(public.link_replacement(pg_temp.k(41),pg_temp.k(43),pg_temp.k(101))->>'repeat','true','the same operation again is a repeat');
select throws_ok($$select public.link_replacement(pg_temp.k(54),pg_temp.k(42),pg_temp.k(101))$$,'40001','Operation ID already used','the operation ID with other meetings is a conflict');
select pg_temp.as_user(pg_temp.k(8));
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(43),pg_temp.k(101))$$,'40001','Operation ID already used','another admin reusing the operation ID is a conflict');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.link_replacement(pg_temp.k(41),pg_temp.k(42),pg_temp.k(102))$$,'55000','This lesson already has a replacement. Unlink it first.','a lesson has one replacement');
select throws_ok($$select public.link_replacement(pg_temp.k(54),pg_temp.k(43),pg_temp.k(102))$$,'55000','This meeting already replaces another lesson. Unlink it first.','a meeting replaces one lesson');
select is(public.link_replacement(pg_temp.k(54),pg_temp.k(42),pg_temp.k(103))->>'repeat','false','a weekly meeting of the same type can be the replacement');
reset role;
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.replacement_linked' and a.entity_id=pg_temp.k(41)::text),array['operation_id','session_id','successor_id'],
 'one link audit row for k41, with IDs only (the repeat wrote none)');

-- Fees after linking.
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(43),null,pg_temp.k(202))$$,'55000','Already included in the round','a linked replacement takes no meeting charge');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(52),null,pg_temp.k(202))$$,'55000','Teacher-added meeting on hold','a teacher-added meeting stays on hold');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(59),null,pg_temp.k(202))$$,'55000','Teacher-added meeting on hold','a teacher-added private meeting is on hold too (Amend 1)');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(51),null,pg_temp.k(202))$$,'P0002','Not found','a cancelled meeting takes no meeting charge');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),1,null,null,pg_temp.k(203))$$,'with every cancelled lesson linked or closed the round is charged');
reset role;
insert into ids select 'R1',chain_id from fee_private.charges where operation_id=pg_temp.k(203);
select is((select price_id from fee_private.charges where operation_id=pg_temp.k(203)),pg_temp.k(60),
 'the 4-meeting package: k40, k42, k49 and the linked make-up k43; cancelled, unlinked make-up, catch-up and teacher-added do not count');
-- r2.5 N5: with round 1 charged, a timetabled meeting cannot cross the make-up/catch-up line (it would change the
-- count for pupils charged later); a retype that stays on one side still works. The linked k43 is exempt (below).
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.set_session_type(pg_temp.k(40),'makeup','regular')$$,'55000',
 'Charged round: meeting cannot change to or from a make-up or catch-up','a weekly meeting in a charged round cannot become a make-up');
select throws_ok($$select public.set_session_type(pg_temp.k(44),'weekly','regular')$$,'55000',
 'Charged round: meeting cannot change to or from a make-up or catch-up','a catch-up in a charged round cannot become a weekly meeting');
select lives_ok($$select public.set_session_type(pg_temp.k(49),'private','regular')$$,'a weekly meeting in a charged round can still become a private one');
reset role;

-- Invariant 9 and the other guard rules.
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.set_session_type(pg_temp.k(43),'catchup','CUD')$$,'55000',
 'A replacement keeps the type of the lesson it replaces, or is a make-up. Unlink it before changing its type.','a replacement cannot become a catch-up');
select lives_ok($$select public.set_session_type(pg_temp.k(43),'weekly','regular')$$,'it may take the type of the lesson it replaces');
reset role;
select ok((select status='scheduled' and kind='weekly' from public.sessions where id=pg_temp.k(43))
 and exists(select 1 from public.session_replacements where successor_id=pg_temp.k(43) and original_id=pg_temp.k(41)),'the replacement and its link are kept');
select throws_ok($$update public.sessions set status='scheduled' where id=pg_temp.k(41)$$,'55000',
 'This lesson has a replacement. Unlink the replacement before restoring the lesson.','a replaced lesson cannot be restored');
select throws_ok($$update public.sessions set round_number=2 where id=pg_temp.k(43)$$,'55000',
 'This meeting is linked as a replacement. Unlink it before moving it to another class or round.','a replacement cannot move to another round');

-- D2/D3: unlink and reopen are refused while a current round charge exists, open or void.
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.unlink_replacement(pg_temp.k(43),pg_temp.k(300))$$,'55000','Round already charged','unlink is refused while the round charge is open');
select throws_ok($$select public.reopen_replacement(pg_temp.k(55),pg_temp.k(401))$$,'55000','Round already charged','reopen is refused while the round charge is open');

-- Card 5 (Owner 22:38): a replacement cancelled after its round was charged is owed; the link and the charge stay.
select lives_ok($$select public.cancel_session(pg_temp.k(43),'Synthetic cancellation')$$,'a linked replacement in a charged round can be cancelled');
reset role;
select ok((select status='cancelled' from public.sessions where id=pg_temp.k(43))
 and (select owed_at is not null from public.session_replacements where successor_id=pg_temp.k(43) and original_id=pg_temp.k(41)),
 'the replacement is cancelled, still linked and marked owed');
select ok(not public.o47_round_pending(pg_temp.k(1),pg_temp.k(30),1)
 and (select array_agg(amount::text||'/'||status) from fee_private.charges where chain_id=pg_temp.id('R1'))=array['4000.00/open'],
 'the round is not pending again and its charge is unchanged');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.replacement_owed' and a.entity_id=pg_temp.k(41)::text),array['session_id','successor_id'],
 'one owed audit row, with IDs only');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.link_replacement(pg_temp.k(43),pg_temp.k(42),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','an owed replacement is not itself replaced');
-- r2.4 M5: a pupil charged after the owed cancel gets the same package as the pupil charged before it.
select is(public.record_fee_choice(pg_temp.k(7),pg_temp.k(5),true,'v1')->>'repeat','false','the second pupil''s guardian says yes');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(7),pg_temp.k(30),1,null,null,pg_temp.k(206))$$,'the second pupil''s round is charged after the owed cancel');
reset role;
insert into ids select 'R2',chain_id from fee_private.charges where operation_id=pg_temp.k(206);
select is((select price_id::text||'/'||amount::text from fee_private.charges where operation_id=pg_temp.k(206)),pg_temp.k(60)::text||'/4000.00',
 'the owed replacement still counts: the 4-meeting package, as for the first pupil');
update public.sessions set status='scheduled',cancel_reason=null where id=pg_temp.k(43);
select ok((select owed_at is null from public.session_replacements where successor_id=pg_temp.k(43)),'restoring the replacement clears the owed mark');
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.revise_fee_charge(pg_temp.id('R1'),'void',null,pg_temp.k(204))$$,'the round charge is voided');
select throws_ok($$select public.unlink_replacement(pg_temp.k(43),pg_temp.k(300))$$,'55000','Round already charged','and still refused with the void chain');
-- r2.4 m2: with only void round chains left, a cancelled replacement is still owed (card 5), not refused.
select lives_ok($$select public.revise_fee_charge(pg_temp.id('R2'),'void',null,pg_temp.k(207))$$,'the second pupil''s round charge is voided too');
select lives_ok($$select public.cancel_session(pg_temp.k(43),'Synthetic cancellation')$$,'with only void round chains, a linked replacement can be cancelled');
reset role;
select ok((select status='cancelled' from public.sessions where id=pg_temp.k(43))
 and (select owed_at is not null from public.session_replacements where successor_id=pg_temp.k(43) and original_id=pg_temp.k(41)),
 'it is cancelled, still linked and marked owed with the void chains');
select pg_temp.as_user(pg_temp.k(2));

-- D2: the schedule swap keeps a linked replacement.
select is(public.link_replacement(pg_temp.k(70),pg_temp.k(71),pg_temp.k(104))->>'repeat','false','k71 replaces k70');
select throws_ok($$select public.cancel_session(pg_temp.k(71),'Synthetic cancellation')$$,'55000','This meeting replaces a cancelled lesson. Unlink it before cancelling.',
 'before its round is charged, a linked replacement is unlinked first, not cancelled');
insert into plans values('swap',pg_temp.preview(32,45));
select is((select x->>'reason' from plans, jsonb_array_elements(p->'skipped') x where label='swap' and x->>'id'=pg_temp.k(71)::text),'linked-replacement',
 'the preview skips the linked replacement and says why');
insert into plans select 'saved',pg_temp.save(400,32,45,(select p from plans where label='swap'));
select is((select jsonb_array_length(p->'session_ids') from plans where label='saved'),1,'the swap is saved and books one new meeting');
reset role;
select ok((select status='scheduled' from public.sessions where id=pg_temp.k(71))
 and exists(select 1 from public.session_replacements where successor_id=pg_temp.k(71)),'after the swap the replacement is booked and still linked');
select ok((select status='cancelled' and cancelled_at is not null from public.sessions where id=pg_temp.k(72)),'the swap cancelled the ordinary meeting and stamped the time');
insert into ids select 'swap-new',(p->'session_ids'->>0)::uuid from plans where label='saved';
select pg_temp.as_user(pg_temp.k(2));
select is(public.link_replacement(pg_temp.k(72),pg_temp.id('swap-new'),pg_temp.k(106))->>'repeat','false',
 'the meeting the swap booked can replace the meeting it cancelled (same transaction time)');

-- Unlink.
select pg_temp.as_user(pg_temp.k(2));
select is(public.unlink_replacement(pg_temp.k(71),pg_temp.k(301))->>'repeat','false','the replacement is unlinked');
select is(public.unlink_replacement(pg_temp.k(71),pg_temp.k(301))->>'repeat','true','the same unlink again is a repeat');
select throws_ok($$select public.unlink_replacement(pg_temp.k(71),pg_temp.k(302))$$,'P0002','Not found','a meeting with no link has nothing to unlink');
select pg_temp.as_user(pg_temp.k(8));
select throws_ok($$select public.unlink_replacement(pg_temp.k(71),pg_temp.k(301))$$,'40001','Operation ID already used','another admin reusing the operation ID is a conflict');
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.cancel_session(pg_temp.k(71),'Synthetic cancellation')$$,'once unlinked the meeting can be cancelled');
reset role;
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.replacement_unlinked' and a.entity_id=pg_temp.k(70)::text),array['operation_id','session_id','successor_id'],
 'one unlink audit row, with IDs only');

-- D2: the urgent-class decline cannot cancel a linked replacement; nothing changes.
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.link_replacement(pg_temp.k(80),pg_temp.k(81),pg_temp.k(105))$$,'k81 replaces k80');
select throws_ok($$select public.decline_urgent_class(pg_temp.k(33),'Synthetic decline')$$,'55000','This meeting replaces a cancelled lesson. Unlink it before cancelling.',
 'the decline is refused');
reset role;
select ok((select needs_admin_review and declined_at is null from public.classes where id=pg_temp.k(33))
 and (select status='scheduled' from public.sessions where id=pg_temp.k(81)),'the class still waits for review and the replacement is booked');

-- Close (card 1) and reopen.
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.close_replacement(pg_temp.k(54),pg_temp.k(400))$$,'42501','Admin required','a teacher cannot close');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.close_replacement(pg_temp.k(54),pg_temp.k(400))$$,'55000','This lesson already has a replacement. Unlink it first.','a linked lesson cannot be closed (card 1: o47_cards.test.sql)');
select throws_ok($$select public.reopen_replacement(pg_temp.k(55),pg_temp.k(405))$$,'55000','Round already charged','reopen is refused while a round chain exists (void here)');
select throws_ok($$select public.link_replacement(pg_temp.k(55),pg_temp.k(40),pg_temp.k(402))$$,'55000','This lesson was closed without a replacement. Reopen it first.','a closed lesson cannot be linked');
reset role;
select throws_ok($$update public.sessions set status='scheduled' where id=pg_temp.k(55)$$,'55000',
 'This lesson was closed without a replacement. Reopen it before restoring the lesson.','a closed lesson cannot be restored');
select ok(not public.o47_round_pending(pg_temp.k(1),pg_temp.k(32),2),'a closed lesson does not hold its round');
select ok(not public.o47_round_pending(pg_temp.k(1),pg_temp.k(31),2),'a cancelled catch-up or teacher-added meeting does not hold its round');
select pg_temp.as_user(pg_temp.k(2));
select is(public.reopen_replacement(pg_temp.k(73),pg_temp.k(403))->>'repeat','false','a closed lesson in an uncharged round is reopened');
select is(public.reopen_replacement(pg_temp.k(73),pg_temp.k(403))->>'repeat','true','the same reopen again is a repeat');
select throws_ok($$select public.reopen_replacement(pg_temp.k(73),pg_temp.k(404))$$,'55000','This lesson is not closed','an open lesson cannot be reopened');
reset role;
select ok(public.o47_round_pending(pg_temp.k(1),pg_temp.k(32),2),'after reopening, the round waits for a replacement again');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.replacement_reopened' and a.entity_id=pg_temp.k(73)::text),array['operation_id','session_id'],
 'one reopen audit row, with IDs only');
select is((select count(*)::int from public.session_replacement_operations where org_id=pg_temp.k(1)),7,
 'the ledger holds each first operation once: five links, one unlink, one reopen (refused calls left none)');

select * from finish();
rollback;
