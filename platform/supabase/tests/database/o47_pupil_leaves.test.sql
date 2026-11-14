-- A2b card 2, per-pupil leave and make-up (migration 20261110090000, addendum r1 section 2 with Relief's r2 notes and the
-- Owner's 07:00 answer 15c: "charge N now and track the make-up separately"). Entirely synthetic school, people, classes,
-- prices and dates; transaction rollback. Relief executes. Covers: grants and shape; record refusals (teacher, other
-- school, null, non-member, make-up, catch-up or cancelled lesson, marked present) and an absent pupil allowed; replay
-- and conflict (same admin, another admin, another action); duplicate; booking another class, the refusals (member of
-- that class, private, teacher-added, the lesson itself, catch-up, own-class weekly, linked, decided, same host) and a
-- rebooking; the sessions guard on the missed lesson and on the host; a hosting own-class make-up refused for link and
-- decision, the visitor's make-up charge refused while a classmate's stays on hold; a pending leave never holds the round
-- charge, priced at N; list_session_visitors (host teacher, class teacher, admin; another teacher, parent and another
-- school refused; ID and name only); a cancelled host makes the leave pending, close/reopen/withdraw/unbook and their
-- refusals; a cancelled missed lesson supersedes the leave; the calendar read's leaves; the K19 purge; IDs-only audit and
-- the ledger.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(106);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e047d00-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.day(n int,t text default '09:00') returns timestamptz language sql stable as $$ select ((public.bangkok_date(now())+n)::text||' '||t||'+07')::timestamptz $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create temporary table ids(name text primary key, id uuid not null);
grant all on ids to authenticated, service_role;
create function pg_temp.id(p text) returns uuid language sql stable as $$ select id from ids where name=p $$;
-- One leave as the admin calendar read lists it (call while signed in as an admin; every leave here is in class k30).
create function pg_temp.leave(p text) returns jsonb language sql as $$
 select x from jsonb_array_elements(public.list_class_replacements(pg_temp.k(30))->'leaves') x where x->>'id'=pg_temp.id(p)::text $$;

-- k(2) admin with a finance grant, k(12) second admin, k(3) teacher of class k30, k(4) teacher of class k31, k(13)
-- teacher of class k32, k(5) parent of k(6) and k(7), k(6) pupil of k30, k(7) pupil of k30 and k31, k(8) pupil of k31,
-- k(14) roster pupil (purge), k(10) another school's admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic leave school'),(pg_temp.k(9),'Synthetic foreign leave school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','o47l-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,10,12,13,14]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic leave admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher A','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic teacher B','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic parent','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic pupil A','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic pupil B','active'),
 (pg_temp.k(8),pg_temp.k(1),'Synthetic pupil C','active'),(pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active'),
 (pg_temp.k(12),pg_temp.k(1),'Synthetic second admin','active'),(pg_temp.k(13),pg_temp.k(1),'Synthetic teacher C','active'),
 (pg_temp.k(14),pg_temp.k(1),'Synthetic roster pupil','roster_only');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'parent'),(pg_temp.k(6),pg_temp.k(1),'student'),
 (pg_temp.k(7),pg_temp.k(1),'student'),(pg_temp.k(8),pg_temp.k(1),'student'),(pg_temp.k(10),pg_temp.k(9),'admin'),
 (pg_temp.k(12),pg_temp.k(1),'admin'),(pg_temp.k(13),pg_temp.k(1),'teacher');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(6),pg_temp.k(1),'synthetic.o47l.a'),
 (pg_temp.k(7),pg_temp.k(1),'synthetic.o47l.b'),(pg_temp.k(8),pg_temp.k(1),'synthetic.o47l.c');
-- The roster pupil, as roster_pupil_purge's C8: no role, no username, no membership.
insert into public.student_profiles(user_id,org_id) values(pg_temp.k(14),pg_temp.k(1));
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(5),pg_temp.k(6),now()),
 (pg_temp.k(1),pg_temp.k(5),pg_temp.k(7),now());
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(20),pg_temp.k(1),'Synthetic leave course','local');
insert into public.classes(id,org_id,name,teacher_id,status,branch) values
 (pg_temp.k(30),pg_temp.k(1),'Synthetic leave class 30',pg_temp.k(3),'active','Samyan'),
 (pg_temp.k(31),pg_temp.k(1),'Synthetic leave class 31',pg_temp.k(4),'active','Samyan'),
 (pg_temp.k(32),pg_temp.k(1),'Synthetic leave class 32',pg_temp.k(13),'active','Samyan');
insert into public.class_operational_courses(org_id,class_id,course_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(20));
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 (pg_temp.k(1),pg_temp.k(30),pg_temp.k(6),'2026-01-01T00:00:00Z'),(pg_temp.k(1),pg_temp.k(30),pg_temp.k(7),'2026-01-01T00:00:00Z'),
 (pg_temp.k(1),pg_temp.k(31),pg_temp.k(7),'2026-01-01T00:00:00Z'),(pg_temp.k(1),pg_temp.k(31),pg_temp.k(8),'2026-01-01T00:00:00Z');
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);

-- Class k30 (teacher k3). Round 1: weekly k40-k43 (N=4). Round 2: weekly k45, weekly k46 and k57 cancelled, then the
-- make-ups k44, k47 and k48 and the catch-up k58 booked after the cancellations. Round 4: weekly k49. k39: a past weekly
-- lesson (round 3) whose saved log marks k6 present and k7 absent.
-- Class k31 (teacher k4): weekly k50 and k51, timetabled private k52, teacher-added weekly k53. Class k32 (teacher k13):
-- weekly k56.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,status) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(10),pg_temp.day(10,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(17),pg_temp.day(17,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(24),pg_temp.day(24,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(43),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(31),pg_temp.day(31,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(45),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(38),pg_temp.day(38,'10:30'),'weekly',2,'scheduled'),
 (pg_temp.k(46),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(45),pg_temp.day(45,'10:30'),'weekly',2,'scheduled'),
 (pg_temp.k(57),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(52),pg_temp.day(52,'10:30'),'weekly',2,'scheduled'),
 (pg_temp.k(49),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(60),pg_temp.day(60,'10:30'),'weekly',4,'scheduled'),
 (pg_temp.k(50),pg_temp.k(1),pg_temp.k(31),pg_temp.k(4),pg_temp.day(12),pg_temp.day(12,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(51),pg_temp.k(1),pg_temp.k(31),pg_temp.k(4),pg_temp.day(19),pg_temp.day(19,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(52),pg_temp.k(1),pg_temp.k(31),pg_temp.k(4),pg_temp.day(26),pg_temp.day(26,'10:30'),'private',1,'scheduled'),
 (pg_temp.k(56),pg_temp.k(1),pg_temp.k(32),pg_temp.k(13),pg_temp.day(14),pg_temp.day(14,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(39),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),now()-interval '3 hours',now()-interval '2 hours','weekly',3,'scheduled');
update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation' where id in (pg_temp.k(46),pg_temp.k(57));
-- Booked after the cancellations (the same transaction time qualifies, D1).
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,status) values
 (pg_temp.k(44),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(40),pg_temp.day(40,'10:30'),'makeup',2,'scheduled'),
 (pg_temp.k(47),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(41),pg_temp.day(41,'10:30'),'makeup',2,'scheduled'),
 (pg_temp.k(48),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(42),pg_temp.day(42,'10:30'),'makeup',2,'scheduled'),
 (pg_temp.k(58),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(43),pg_temp.day(43,'10:30'),'catchup',2,'scheduled');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,unscheduled,created_by) values
 (pg_temp.k(53),pg_temp.k(1),pg_temp.k(31),pg_temp.k(4),pg_temp.day(33),pg_temp.day(33,'10:30'),'weekly',1,true,pg_temp.k(4));
insert into public.teaching_logs(id,org_id,session_id,author_id,status) values(pg_temp.k(70),pg_temp.k(1),pg_temp.k(39),pg_temp.k(3),'draft');
insert into public.attendance(org_id,log_id,student_id,present) values(pg_temp.k(1),pg_temp.k(70),pg_temp.k(6),true),
 (pg_temp.k(1),pg_temp.k(70),pg_temp.k(7),false);

-- Fees on, made-up round lines for 4 and 3 meetings and a meeting line; k2 holds a correcting finance grant.
insert into fee_private.settings(org_id,enabled) values(pg_temp.k(1),true);
insert into fee_private.notice_versions(org_id,version) values(pg_temp.k(1),'v1');
insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
 (pg_temp.k(60),pg_temp.k(1),pg_temp.k(20),'round',4,4000.00,'2026-01-01'),(pg_temp.k(61),pg_temp.k(1),pg_temp.k(20),'round',3,3000.00,'2026-01-01'),
 (pg_temp.k(62),pg_temp.k(1),pg_temp.k(20),'meeting',null,500.00,'2026-01-01');
insert into fee_private.finance_admins(org_id,admin_id,can_correct,revoked_at) values(pg_temp.k(1),pg_temp.k(2),true,null);

-- Shape and grants.
select ok(not (has_table_privilege('authenticated','public.pupil_leaves','select') or has_table_privilege('service_role','public.pupil_leaves','select')
 or has_table_privilege('authenticated','public.pupil_leave_operations','select') or has_table_privilege('anon','public.pupil_leaves','select')),
 'no client reads the leaves or their ledger');
select is((select count(*)::int from pg_class where oid in ('public.pupil_leaves'::regclass,'public.pupil_leave_operations'::regclass) and relrowsecurity),
 2,'row security is on for both tables');
select is((select count(*)::int from pg_policies where schemaname='public' and tablename in ('pupil_leaves','pupil_leave_operations')),0,
 'and no client policy opens them');
select is((select confdeltype::text from pg_constraint where conrelid='public.pupil_leaves'::regclass and confrelid='public.student_profiles'::regclass),
 'r','a leave restricts the delete of the pupil''s student profile');
select ok(has_function_privilege('authenticated','public.record_pupil_leave(uuid,uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.withdraw_pupil_leave(uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.book_pupil_makeup(uuid,uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.unbook_pupil_makeup(uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.close_pupil_leave(uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.reopen_pupil_leave(uuid,uuid)','execute')
 and has_function_privilege('authenticated','public.list_session_visitors(uuid)','execute'),
 'signed-in users call the six commands and the visitors read (each checks the role)');
select ok(not (has_function_privilege('anon','public.record_pupil_leave(uuid,uuid,uuid)','execute')
 or has_function_privilege('anon','public.withdraw_pupil_leave(uuid,uuid)','execute')
 or has_function_privilege('anon','public.book_pupil_makeup(uuid,uuid,uuid)','execute')
 or has_function_privilege('anon','public.unbook_pupil_makeup(uuid,uuid)','execute')
 or has_function_privilege('anon','public.close_pupil_leave(uuid,uuid)','execute')
 or has_function_privilege('anon','public.reopen_pupil_leave(uuid,uuid)','execute')
 or has_function_privilege('anon','public.list_session_visitors(uuid)','execute')),'anon calls none of them');
select ok(not (has_function_privilege('authenticated','public.o47_pupil_leave_guard()','execute')
 or has_function_privilege('authenticated','public.o47_leave_replay(uuid,uuid,text,uuid,uuid)','execute')),
 'the guard and the replay helper are private');
select has_trigger('public','sessions','a2_o47_pupil_leave_guard','the pupil leave guard trigger is on sessions');

-- Record: refusals.
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(300))$$,'42501','Admin required','a teacher cannot record a leave');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(300))$$,'42501','Session unavailable','another school''s admin sees no lesson');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.record_pupil_leave(null,pg_temp.k(40),pg_temp.k(300))$$,'22023','Invalid leave','a missing pupil is refused');
select throws_ok($$select public.record_pupil_leave(pg_temp.k(8),pg_temp.k(40),pg_temp.k(300))$$,'22023','This pupil is not in this class',
 'a pupil outside the class is refused');
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(44),pg_temp.k(300))$$,'22023','Only a booked class lesson can take a pupil''s leave',
 'a make-up cannot be the missed lesson');
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(58),pg_temp.k(300))$$,'22023','Only a booked class lesson can take a pupil''s leave',
 'nor a catch-up');
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(46),pg_temp.k(300))$$,'22023','Only a booked class lesson can take a pupil''s leave',
 'nor a lesson cancelled for the whole class');
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(39),pg_temp.k(300))$$,'55000','Marked present in this lesson',
 'a pupil the saved log marks present is refused');
select lives_ok($$insert into ids select 'L0',(public.record_pupil_leave(pg_temp.k(7),pg_temp.k(39),pg_temp.k(301))->>'id')::uuid$$,
 'a pupil the saved log marks absent can have leave (L0)');

-- Record, replay and conflict.
select lives_ok($$insert into ids select 'L1',(public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(302))->>'id')::uuid$$,
 'k6 has leave for k40 (L1)');
select is(public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(302))->>'repeat','true','the exact retry is a repeat');
select is((public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(302))->>'id')::uuid,pg_temp.id('L1'),'with the first leave ID');
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(41),pg_temp.k(302))$$,'40001','Operation ID already used',
 'the operation ID with another lesson is a conflict');
select pg_temp.as_user(pg_temp.k(12));
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(302))$$,'40001','Operation ID already used',
 'another admin reusing the operation ID is a conflict');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.record_pupil_leave(pg_temp.k(6),pg_temp.k(40),pg_temp.k(303))$$,'55000','This pupil already has leave for this lesson',
 'one leave per pupil and lesson');
select lives_ok($$insert into ids select 'L2',(public.record_pupil_leave(pg_temp.k(7),pg_temp.k(42),pg_temp.k(304))->>'id')::uuid$$,'k7 has leave for k42 (L2)');
select lives_ok($$insert into ids select 'L3',(public.record_pupil_leave(pg_temp.k(6),pg_temp.k(41),pg_temp.k(305))->>'id')::uuid$$,'k6 has leave for k41 (L3)');
select lives_ok($$insert into ids select 'L4',(public.record_pupil_leave(pg_temp.k(6),pg_temp.k(49),pg_temp.k(306))->>'id')::uuid$$,'k6 has leave for k49 (L4)');

-- Book: another class, replay, and the refusals.
select is(public.book_pupil_makeup(pg_temp.id('L1'),pg_temp.k(50),pg_temp.k(310))->>'host_id',pg_temp.k(50)::text,
 'k6 visits k50 of class k31, a class k6 is not in');
select is(public.book_pupil_makeup(pg_temp.id('L1'),pg_temp.k(50),pg_temp.k(310))->>'repeat','true','the exact retry is a repeat');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L1'),pg_temp.k(51),pg_temp.k(310))$$,'40001','Operation ID already used',
 'the operation ID with another host is a conflict');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L1'),pg_temp.k(50),pg_temp.k(311))$$,'55000','Already booked in this meeting',
 'the same host again is refused');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(50),pg_temp.k(311))$$,'22023','This pupil is already in that class',
 'a class the pupil belongs to cannot host their make-up');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(52),pg_temp.k(311))$$,'22023','This meeting cannot host a make-up',
 'a private meeting cannot host');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(53),pg_temp.k(311))$$,'22023','This meeting cannot host a make-up',
 'nor a teacher-added meeting');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(42),pg_temp.k(311))$$,'22023','This meeting cannot host a make-up',
 'nor the missed lesson itself');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(58),pg_temp.k(311))$$,'22023','This meeting cannot host a make-up',
 'nor a catch-up');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(45),pg_temp.k(311))$$,'22023','In the pupil''s own class, only a make-up meeting can host',
 'in the pupil''s own class a weekly lesson cannot host');
select is(public.link_replacement(pg_temp.k(46),pg_temp.k(47),pg_temp.k(320))->>'repeat','false','k47 replaces k46 for the whole class');
select is(public.decide_meeting_charge(pg_temp.k(48),'separate',pg_temp.k(321))->>'repeat','false','k48 is confirmed as a separate paid class');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(47),pg_temp.k(311))$$,'55000','This meeting already replaces another lesson. Unlink it first.',
 'a linked own-class make-up cannot host');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(48),pg_temp.k(311))$$,'55000','Confirmed as a separate paid class. Withdraw that first.',
 'a decided own-class make-up cannot host');
select is(public.book_pupil_makeup(pg_temp.id('L1'),pg_temp.k(44),pg_temp.k(312))->>'host_id',pg_temp.k(44)::text,
 'rebooking moves k6 to the undecided, unlinked own-class make-up k44');
select is(public.book_pupil_makeup(pg_temp.id('L2'),pg_temp.k(56),pg_temp.k(313))->>'host_id',pg_temp.k(56)::text,'k7 visits k56 of class k32');
select is(pg_temp.leave('L1')->>'state','booked','L1 reads as booked');

-- The sessions guard (as the database owner, as a direct edit would run).
reset role;
select throws_ok($$update public.sessions set kind='makeup' where id=pg_temp.k(40)$$,'55000','A pupil has leave for this lesson. Withdraw it first.',
 'the missed lesson cannot become a make-up');
select throws_ok($$update public.sessions set class_id=pg_temp.k(31) where id=pg_temp.k(40)$$,'55000','A pupil has leave for this lesson. Withdraw it first.',
 'nor move to another class');
select throws_ok($$update public.sessions set round_number=2 where id=pg_temp.k(40)$$,'55000','A pupil has leave for this lesson. Withdraw it first.',
 'nor change round');
select lives_ok($$update public.sessions set starts_at=starts_at+interval '1 hour',ends_at=ends_at+interval '1 hour' where id=pg_temp.k(40)$$,
 'its time can move');
select throws_ok($$update public.sessions set kind='private' where id=pg_temp.k(44)$$,'55000','A pupil''s make-up is booked in this meeting. Unbook it first.',
 'a host cannot become a private meeting');
select throws_ok($$update public.sessions set unscheduled=true,created_by=pg_temp.k(3) where id=pg_temp.k(44)$$,'55000',
 'A pupil''s make-up is booked in this meeting. Unbook it first.','nor a teacher-added one');
select throws_ok($$update public.sessions set kind='weekly' where id=pg_temp.k(44)$$,'55000','A pupil''s make-up is booked in this meeting. Unbook it first.',
 'an own-class host stays a make-up');
select lives_ok($$update public.sessions set starts_at=starts_at+interval '1 hour',ends_at=ends_at+interval '1 hour' where id=pg_temp.k(44)$$,
 'a host''s time can move');

-- A hosting own-class make-up: never linked, decided or charged to the visitor; the round charge is not held.
select pg_temp.as_user(pg_temp.k(2));
select is(public.record_fee_choice(pg_temp.k(6),pg_temp.k(5),true,'v1')->>'repeat','false','the guardian''s yes for k6 is recorded');
select is(public.record_fee_choice(pg_temp.k(7),pg_temp.k(5),true,'v1')->>'repeat','false','and for k7');
select throws_ok($$select public.link_replacement(pg_temp.k(57),pg_temp.k(44),pg_temp.k(322))$$,'55000',
 'A pupil''s make-up is booked in this meeting. Unbook it first.','a hosting own-class make-up cannot replace a lesson for the whole class');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(44),'separate',pg_temp.k(323))$$,'55000',
 'A pupil''s make-up is booked in this meeting. Unbook it first.','nor be confirmed as a separate paid class');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(44),null,pg_temp.k(330))$$,'55000','Already included in the round',
 'the visitor is never charged for their make-up visit');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(7),pg_temp.k(30),null,pg_temp.k(44),null,pg_temp.k(331))$$,'55000','Separate make-up charge on hold',
 'a classmate''s charge for k44 stays on hold as before');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),1,null,null,pg_temp.k(332))$$,
 'k6''s pending leave L3 (k41) does not hold the round 1 charge');
reset role;
select is((select price_id from fee_private.charges where operation_id=pg_temp.k(332)),pg_temp.k(60),
 'priced at N: the 4-meeting line (k40-k43); a leave does not lower the count');

-- Visitors.
select pg_temp.as_user(pg_temp.k(4));
select is(public.list_session_visitors(pg_temp.k(50)),'[]'::jsonb,'after the rebooking, k50 has no visitor');
select pg_temp.as_user(pg_temp.k(2));
select is(public.book_pupil_makeup(pg_temp.id('L3'),pg_temp.k(51),pg_temp.k(314))->>'host_id',pg_temp.k(51)::text,'k6 visits k51 for L3');
select pg_temp.as_user(pg_temp.k(4));
select is(public.list_session_visitors(pg_temp.k(51)),jsonb_build_array(jsonb_build_object('student_id',pg_temp.k(6),'display_name','Synthetic pupil A')),
 'the host teacher sees the visitor: pupil ID and name only');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_session_visitors(pg_temp.k(51))$$,'42501','Session unavailable','a teacher of another class cannot read them');
select is(public.list_session_visitors(pg_temp.k(44)),jsonb_build_array(jsonb_build_object('student_id',pg_temp.k(6),'display_name','Synthetic pupil A')),
 'the class teacher sees an own-class visitor');
select pg_temp.as_user(pg_temp.k(5));
select throws_ok($$select public.list_session_visitors(pg_temp.k(51))$$,'42501','Session unavailable','a parent cannot read them');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.list_session_visitors(pg_temp.k(51))$$,'42501','Session unavailable','another school''s admin cannot read them');
select pg_temp.as_user(pg_temp.k(2));
select is(jsonb_array_length(public.list_session_visitors(pg_temp.k(56))),1,'an admin reads them');

-- Close, reopen, withdraw and unbook.
select throws_ok($$select public.close_pupil_leave(pg_temp.id('L3'),pg_temp.k(340))$$,'55000','Unbook the make-up first','a live host blocks the close');
reset role;
select lives_ok($$update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation' where id=pg_temp.k(51)$$,
 'the host k51 can be cancelled');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.leave('L3')->>'state','pending','a cancelled host makes the leave pending again');
select is(public.close_pupil_leave(pg_temp.id('L3'),pg_temp.k(340))->>'repeat','false','then L3 is closed');
select is(public.close_pupil_leave(pg_temp.id('L3'),pg_temp.k(340))->>'repeat','true','the exact retry is a repeat');
select is((pg_temp.leave('L3')->>'state')||'/'||coalesce(pg_temp.leave('L3')->>'host_id','none'),'closed/none','closed, with the cancelled host cleared');
select throws_ok($$select public.close_pupil_leave(pg_temp.id('L3'),pg_temp.k(341))$$,'55000','This leave is already closed','a closed leave is not closed twice');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L3'),pg_temp.k(50),pg_temp.k(342))$$,'55000','This leave is closed. Reopen it first.',
 'a closed leave cannot be booked');
select throws_ok($$select public.withdraw_pupil_leave(pg_temp.id('L3'),pg_temp.k(343))$$,'55000','This leave is closed. Reopen it first.',
 'nor withdrawn');
select is(public.reopen_pupil_leave(pg_temp.id('L3'),pg_temp.k(344))->>'repeat','false','L3 is reopened');
select throws_ok($$select public.reopen_pupil_leave(pg_temp.id('L3'),pg_temp.k(345))$$,'55000','This leave is not closed','an open leave is not reopened');
select throws_ok($$select public.unbook_pupil_makeup(pg_temp.id('L3'),pg_temp.k(346))$$,'55000','No make-up is booked','nothing to unbook');
select throws_ok($$select public.withdraw_pupil_leave(pg_temp.id('L3'),pg_temp.k(344))$$,'40001','Operation ID already used',
 'the reopen''s operation ID used for a withdraw is a conflict');
select is(public.withdraw_pupil_leave(pg_temp.id('L3'),pg_temp.k(347))->>'repeat','false','L3 is withdrawn');
select is(public.withdraw_pupil_leave(pg_temp.id('L3'),pg_temp.k(347))->>'repeat','true','the exact retry is a repeat, after the delete');
select ok(pg_temp.leave('L3') is null,'the withdrawn leave is gone');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.withdraw_pupil_leave(pg_temp.id('L1'),pg_temp.k(348))$$,'42501','Leave unavailable','another school''s admin sees no leave');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.unbook_pupil_makeup(pg_temp.id('L1'),pg_temp.k(348))$$,'42501','Admin required','a teacher cannot unbook');
select pg_temp.as_user(pg_temp.k(2));
select is(public.unbook_pupil_makeup(pg_temp.id('L1'),pg_temp.k(350))->>'repeat','false','L1 is unbooked from k44');
select is(pg_temp.leave('L1')->>'state','pending','and is pending');
select is(public.link_replacement(pg_temp.k(57),pg_temp.k(44),pg_temp.k(322))->>'repeat','false',
 'once no visitor is booked, k44 can replace k57 for the whole class');

-- A missed lesson cancelled for the whole class supersedes the leave.
select is(public.book_pupil_makeup(pg_temp.id('L4'),pg_temp.k(50),pg_temp.k(360))->>'host_id',pg_temp.k(50)::text,'k6 visits k50 for L4');
reset role;
select lives_ok($$update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation' where id=pg_temp.k(49)$$,
 'the missed lesson k49 can be cancelled for the whole class');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.leave('L4')->>'state','superseded','its leave reads as superseded');
select throws_ok($$select public.book_pupil_makeup(pg_temp.id('L4'),pg_temp.k(56),pg_temp.k(361))$$,'55000','This lesson was cancelled for the whole class',
 'and cannot be booked again');
select pg_temp.as_user(pg_temp.k(4));
select is(public.list_session_visitors(pg_temp.k(50)),'[]'::jsonb,'the host teacher no longer sees a superseded visitor');

-- The calendar read's leaves.
select pg_temp.as_user(pg_temp.k(2));
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.leave('L0')) k),
 array['display_name','host_id','id','marked_present','original_id','state','student_id'],'a leave lists IDs, name, state and the present mark only');
select is(pg_temp.leave('L0')->>'marked_present','false','L0: the saved log marks k7 absent');
select is(pg_temp.leave('L0')->>'display_name','Synthetic pupil B','with the pupil''s display name');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_class_replacements(pg_temp.k(30))$$,'42501','Admin required','a teacher cannot read the calendar list');

-- K19: the purge deletes the roster pupil's leaves (a row placed directly; a roster pupil holds no membership).
reset role;
insert into public.pupil_leaves(id,org_id,student_id,original_id,recorded_by) values(pg_temp.k(90),pg_temp.k(1),pg_temp.k(14),pg_temp.k(43),pg_temp.k(2));
set local role service_role;
select is(public.purge_roster_pupil(pg_temp.k(2),pg_temp.k(14),'request','DR-2026-902')->'deleted'->>'pupil_leaves','1','the purge deletes the pupil''s leave');
reset role;
select is((select count(*)::int from public.pupil_leaves where student_id=pg_temp.k(14)),0,'none is left');

-- IDs-only audit (one row per fresh command; repeats and refusals wrote none) and the ledger.
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.pupil_leave_recorded' and a.entity='sessions' and a.entity_id=pg_temp.k(40)::text),
 array['leave_id','operation_id','session_id','student_id'],'one record audit row for k40, IDs only');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.pupil_makeup_booked' and a.entity='sessions' and a.entity_id=pg_temp.k(40)::text and a.detail->>'host_id'=pg_temp.k(50)::text),
 array['host_id','leave_id','operation_id','session_id','student_id'],'one book audit row for L1 at k50, IDs only');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.pupil_makeup_unbooked' and a.entity='sessions' and a.entity_id=pg_temp.k(40)::text),
 array['host_id','leave_id','operation_id','session_id','student_id'],'one unbook audit row, IDs only');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.pupil_leave_closed' and a.entity='sessions' and a.entity_id=pg_temp.k(41)::text),
 array['leave_id','operation_id','session_id','student_id'],'one close audit row, IDs only');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.pupil_leave_reopened' and a.entity='sessions' and a.entity_id=pg_temp.k(41)::text),
 array['leave_id','operation_id','session_id','student_id'],'one reopen audit row, IDs only');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.pupil_leave_withdrawn' and a.entity='sessions' and a.entity_id=pg_temp.k(41)::text),
 array['leave_id','operation_id','session_id','student_id'],'one withdraw audit row, IDs only');
select is((select jsonb_object_agg(action,n) from (select action,count(*)::int n from public.pupil_leave_operations where org_id=pg_temp.k(1) group by action) x),
 '{"book":5,"close":1,"record":5,"reopen":1,"unbook":1,"withdraw":1}'::jsonb,'the ledger holds one row per fresh command');

select * from finish();
rollback;
