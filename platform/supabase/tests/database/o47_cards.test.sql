-- A2b cards 1, 3a and 4c (addendum r2, migration 20261110010000): entirely synthetic school, people, classes, prices and
-- dates; transaction rollback. Relief executes. Covers: close for any admin with fees off, its refusals (teacher, other
-- school, non-linkable rows, linked, closed, charged round open and void), replay and conflict, a round with two
-- cancelled lessons and one closed still pending, the closed round priced N-1 by price ID or "No price", reopen after
-- close; finance decisions (non-finance, revoked and fees-off refusals, the decision table by meeting type, replay and
-- conflict, already decided, raising after 'separate' including a teacher-added intro, 'included' refusing the charge,
-- withdraw and its charged refusal, link refused on a 'separate' make-up, the neutral guard), the fee-round read, the
-- admin calendar read list_class_replacements (links with owed flag, closures, teacher and other school), no
-- backfill, grants and IDs-only audit for close and the three decision actions. Card 2 (pupil leave) is covered in
-- o47_pupil_leaves.test.sql; here the calendar read only gains an empty 'leaves' list (migration 20261110090000).
-- r2.7 adds: the void chain is read as postgres before the admin voids it; link after reopen; a round-less make-up needs
-- no decision; a voided meeting charge still keeps its decision; a withdraw operation reused on another meeting conflicts.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(101);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e047c00-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.day(n int,t text default '09:00') returns timestamptz language sql stable as $$ select ((public.bangkok_date(now())+n)::text||' '||t||'+07')::timestamptz $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;

select is((select count(*)::int from fee_private.meeting_decisions),0,'no meeting has a finance decision after the migration (no backfill)');

-- k(2) admin with a correcting finance grant, k(12) second finance admin, k(8) admin without a grant, k(11) admin with a
-- revoked grant, k(3) teacher, k(5) parent of pupils k(6) and k(7), k(10) another school's admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic cards school'),(pg_temp.k(9),'Synthetic foreign cards school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','o47c-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,5,6,7,8,10,11,12]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic finance admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(5),pg_temp.k(1),'Synthetic parent','active'),(pg_temp.k(6),pg_temp.k(1),'Synthetic pupil','active'),
 (pg_temp.k(7),pg_temp.k(1),'Synthetic second pupil','active'),(pg_temp.k(8),pg_temp.k(1),'Synthetic plain admin','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active'),(pg_temp.k(11),pg_temp.k(1),'Synthetic revoked admin','active'),
 (pg_temp.k(12),pg_temp.k(1),'Synthetic second finance admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(5),pg_temp.k(1),'parent'),(pg_temp.k(6),pg_temp.k(1),'student'),(pg_temp.k(7),pg_temp.k(1),'student'),
 (pg_temp.k(8),pg_temp.k(1),'admin'),(pg_temp.k(10),pg_temp.k(9),'admin'),(pg_temp.k(11),pg_temp.k(1),'admin'),(pg_temp.k(12),pg_temp.k(1),'admin');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(6),pg_temp.k(1),'synthetic.o47c.pupil'),
 (pg_temp.k(7),pg_temp.k(1),'synthetic.o47c.pupil2');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(5),pg_temp.k(6),now()),
 (pg_temp.k(1),pg_temp.k(5),pg_temp.k(7),now());
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(20),pg_temp.k(1),'Synthetic cards course','local');
insert into public.classes(id,org_id,name,teacher_id,status,branch)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic cards class '||n,pg_temp.k(3),'active','Samyan' from generate_series(30,31) n;
insert into public.class_operational_courses(org_id,class_id,course_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(20));
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(6)),(pg_temp.k(1),pg_temp.k(30),pg_temp.k(7));
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);

-- Class k(30). Round 1: weekly k40-k43 (N=4); k41 and k42 are cancelled below, then k44 is booked as a make-up.
-- Round 2: weekly k45, and k46 cancelled. Round 3: weekly k47 and k48. Round 4 (decisions): timetabled make-ups k52 and
-- k58, weekly k56, weekly k57 cancelled, make-up k51 cancelled; teacher-added private k53, intro k54, weekly k55 and
-- private k59. Round 5: teacher-added weekly k49, cancelled.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,status) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(10),pg_temp.day(10,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(17),pg_temp.day(17,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(24),pg_temp.day(24,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(43),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(31),pg_temp.day(31,'10:30'),'weekly',1,'scheduled'),
 (pg_temp.k(45),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(38),pg_temp.day(38,'10:30'),'weekly',2,'scheduled'),
 (pg_temp.k(46),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(45),pg_temp.day(45,'10:30'),'weekly',2,'cancelled'),
 (pg_temp.k(47),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(52),pg_temp.day(52,'10:30'),'weekly',3,'scheduled'),
 (pg_temp.k(48),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(59),pg_temp.day(59,'10:30'),'weekly',3,'scheduled'),
 (pg_temp.k(51),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(61),pg_temp.day(61,'10:30'),'makeup',4,'cancelled'),
 (pg_temp.k(52),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(62),pg_temp.day(62,'10:30'),'makeup',4,'scheduled'),
 (pg_temp.k(56),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(63),pg_temp.day(63,'10:30'),'weekly',4,'scheduled'),
 (pg_temp.k(57),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(64),pg_temp.day(64,'10:30'),'weekly',4,'cancelled');
update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation' where id in (pg_temp.k(41),pg_temp.k(42));
-- Booked after the cancellations (the same transaction time qualifies, D1).
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,status) values
 (pg_temp.k(44),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(26),pg_temp.day(26,'10:30'),'makeup',1,'scheduled'),
 (pg_temp.k(58),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(65),pg_temp.day(65,'10:30'),'makeup',4,'scheduled'),
 -- A timetabled make-up outside any round (the class has no current round, so it stays round-less).
 (pg_temp.k(50),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(70),pg_temp.day(70,'10:30'),'makeup',null,'scheduled');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,unscheduled,created_by) values
 (pg_temp.k(53),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(66),pg_temp.day(66,'10:30'),'private',4,true,pg_temp.k(3)),
 (pg_temp.k(54),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(67),pg_temp.day(67,'10:30'),'intro',4,true,pg_temp.k(3)),
 (pg_temp.k(55),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(68),pg_temp.day(68,'10:30'),'weekly',4,true,pg_temp.k(3)),
 (pg_temp.k(59),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(69),pg_temp.day(69,'10:30'),'private',4,true,pg_temp.k(3)),
 (pg_temp.k(49),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),pg_temp.day(75),pg_temp.day(75,'10:30'),'weekly',5,true,pg_temp.k(3));
update public.sessions set status='cancelled' where id=pg_temp.k(49);

-- Fees switched off at first (card 1 needs no fee switch). Made-up round lines for 4, 3 and 2 meetings (none for 1:
-- the "No price" case) and a meeting line.
insert into fee_private.settings(org_id,enabled) values(pg_temp.k(1),false);
insert into fee_private.notice_versions(org_id,version) values(pg_temp.k(1),'v1');
insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
 (pg_temp.k(60),pg_temp.k(1),pg_temp.k(20),'round',4,4000.00,'2026-01-01'),(pg_temp.k(61),pg_temp.k(1),pg_temp.k(20),'round',3,3000.00,'2026-01-01'),
 (pg_temp.k(63),pg_temp.k(1),pg_temp.k(20),'round',2,2000.00,'2026-01-01'),(pg_temp.k(62),pg_temp.k(1),pg_temp.k(20),'meeting',null,500.00,'2026-01-01');
insert into fee_private.finance_admins(org_id,admin_id,can_correct,revoked_at) values(pg_temp.k(1),pg_temp.k(2),true,null),
 (pg_temp.k(1),pg_temp.k(12),false,null),(pg_temp.k(1),pg_temp.k(11),false,now());

-- Shape and grants.
select ok(not has_table_privilege('authenticated','fee_private.meeting_decisions','select')
 and not has_table_privilege('service_role','fee_private.meeting_decisions','select'),'no client reads the finance decisions');
select ok(not has_table_privilege('authenticated','fee_private.meeting_decision_operations','select'),'nor their operation ledger');
select is((select count(*)::int from pg_class where oid in ('fee_private.meeting_decisions'::regclass,'fee_private.meeting_decision_operations'::regclass)
  and relrowsecurity),2,'row security is on for both tables');
select is((select count(*)::int from pg_policies where schemaname='fee_private' and tablename like 'meeting_decision%'),0,'and no client policy opens them');
select col_is_pk('fee_private','meeting_decisions',array['org_id','session_id'],'one decision per meeting (primary key)');
select ok(has_function_privilege('authenticated','public.decide_meeting_charge(uuid,text,uuid)','execute')
 and has_function_privilege('authenticated','public.withdraw_meeting_decision(uuid,uuid)','execute'),'signed-in users call decide and withdraw (each checks the finance grant)');
select ok(not (has_function_privilege('anon','public.decide_meeting_charge(uuid,text,uuid)','execute')
 or has_function_privilege('anon','public.withdraw_meeting_decision(uuid,uuid)','execute')),'anon calls neither');
select ok(not has_function_privilege('authenticated','public.o47_decision_guard()','execute'),'the decision guard is private');
select has_trigger('public','sessions','a1_o47_decision_guard','the decision guard trigger is on sessions');

-- Card 1: close refusals.
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.close_replacement(pg_temp.k(41),pg_temp.k(100))$$,'42501','Admin required','a teacher cannot close');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.close_replacement(pg_temp.k(41),pg_temp.k(100))$$,'42501','Session unavailable','another school''s admin sees no meeting');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.close_replacement(pg_temp.k(41),null)$$,'22023','Invalid replacement','a missing argument is refused');
select throws_ok($$select public.close_replacement(pg_temp.k(40),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a booked lesson is not closed');
select throws_ok($$select public.close_replacement(pg_temp.k(51),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a cancelled make-up is not closed');
select throws_ok($$select public.close_replacement(pg_temp.k(49),pg_temp.k(100))$$,'22023','Only a cancelled lesson can be replaced','a cancelled teacher-added meeting is not closed');

-- Card 1: any admin closes, with fees off; replay and conflict.
select pg_temp.as_user(pg_temp.k(8));
select is(public.close_replacement(pg_temp.k(41),pg_temp.k(101))->>'repeat','false','an admin without a finance grant closes k41 with fees off');
select is(public.close_replacement(pg_temp.k(41),pg_temp.k(101))->>'repeat','true','the same close again is a repeat');
select throws_ok($$select public.close_replacement(pg_temp.k(46),pg_temp.k(101))$$,'40001','Operation ID already used','the operation ID with another lesson is a conflict');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.close_replacement(pg_temp.k(41),pg_temp.k(101))$$,'40001','Operation ID already used','another admin reusing the operation ID is a conflict');
select throws_ok($$select public.close_replacement(pg_temp.k(41),pg_temp.k(102))$$,'55000','This lesson is already closed','a closed lesson is not closed twice');
reset role;
select ok(public.o47_round_pending(pg_temp.k(1),pg_temp.k(30),1),'two cancelled lessons and one closed: the round is still pending');
select pg_temp.as_user(pg_temp.k(2));
select is(public.link_replacement(pg_temp.k(42),pg_temp.k(44),pg_temp.k(103))->>'repeat','false','k44 replaces k42');
select throws_ok($$select public.close_replacement(pg_temp.k(42),pg_temp.k(104))$$,'55000','This lesson already has a replacement. Unlink it first.','a linked lesson is not closed');
reset role;
select ok(not public.o47_round_pending(pg_temp.k(1),pg_temp.k(30),1),'with one closed and one linked, the round is no longer pending');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='session.replacement_closed' and a.entity_id=pg_temp.k(41)::text),array['operation_id','session_id'],
 'one close audit row for k41, with IDs only (the repeat wrote none)');

-- Card 1 prices: N-1 by price ID, or "No price"; reopen after close.
update fee_private.settings set enabled=true where org_id=pg_temp.k(1);
select pg_temp.as_user(pg_temp.k(2));
select is(public.record_fee_choice(pg_temp.k(6),pg_temp.k(5),true,'v1')->>'repeat','false','the guardian''s yes is recorded');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),1,null,null,pg_temp.k(200))$$,'the round with a closed lesson is charged');
reset role;
select is((select price_id from fee_private.charges where operation_id=pg_temp.k(200)),pg_temp.k(61),
 'the 3-meeting line (N-1): k40, k43 and the linked k44; the closed k41 counts 0');
select pg_temp.as_user(pg_temp.k(2));
select is(public.close_replacement(pg_temp.k(46),pg_temp.k(105))->>'repeat','false','k46 in round 2 is closed');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),2,null,null,pg_temp.k(201))$$,'22023','No price',
 'one meeting left and no 1-meeting line: refused, never guessed');
select throws_ok($$select public.link_replacement(pg_temp.k(46),pg_temp.k(45),pg_temp.k(110))$$,'55000','This lesson was closed without a replacement. Reopen it first.',
 'a closed lesson cannot be linked');
select is(public.reopen_replacement(pg_temp.k(46),pg_temp.k(106))->>'repeat','false','the closed lesson is reopened');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),2,null,null,pg_temp.k(202))$$,'55000','Replacement pending',
 'after reopening, the round waits again');
select is(public.link_replacement(pg_temp.k(46),pg_temp.k(45),pg_temp.k(110))->>'repeat','false',
 'and the reopened lesson can be linked again (r2.7 #11: k45 replaces k46)');

-- E1: close is refused while the round has a current chain, open or void.
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),3,null,null,pg_temp.k(203))$$,'round 3 is charged');
select lives_ok($$select public.cancel_session(pg_temp.k(48),'Synthetic cancellation')$$,'a lesson of the charged round is cancelled');
select throws_ok($$select public.close_replacement(pg_temp.k(48),pg_temp.k(107))$$,'55000','Round already charged','close is refused with the open chain');
-- r2.7 #10: the chain is read as postgres (a signed-in user cannot read fee_private.charges), then voided as the admin.
reset role;
select set_config('o47c.chain3',(select chain_id::text from fee_private.charges where operation_id=pg_temp.k(203)),true);
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.revise_fee_charge(current_setting('o47c.chain3')::uuid,'void',null,pg_temp.k(204))$$,
 'the round 3 charge is voided');
select throws_ok($$select public.close_replacement(pg_temp.k(48),pg_temp.k(108))$$,'55000','Round already charged','and still refused with the void chain');
reset role;
select is((select count(*)::int from public.session_replacement_operations where org_id=pg_temp.k(1)),5,
 'the replacement ledger holds two closes, two links and one reopen (refused calls left none)');

-- Cards 3a and 4c: who may decide.
select pg_temp.as_user(pg_temp.k(8));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))$$,'42501','Finance access denied','an admin without a finance grant cannot decide');
select pg_temp.as_user(pg_temp.k(11));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))$$,'42501','Finance access denied','a revoked grant cannot decide');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))$$,'42501','Finance access denied','a teacher cannot decide');
select throws_ok($$select public.withdraw_meeting_decision(pg_temp.k(52),pg_temp.k(500))$$,'42501','Finance access denied','nor withdraw');
reset role;
update fee_private.settings set enabled=false where org_id=pg_temp.k(1);
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))$$,'55000','Fee records are off','no decision while fees are off');
reset role;
update fee_private.settings set enabled=true where org_id=pg_temp.k(1);

-- Which meeting takes which decision.
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'maybe',pg_temp.k(500))$$,'22023','Invalid decision','an unknown decision is refused');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(56),'separate',pg_temp.k(500))$$,'55000','No decision is needed for this meeting','an ordinary weekly meeting needs none');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(50),'separate',pg_temp.k(500))$$,'55000','No decision is needed for this meeting',
 'a make-up outside any round needs none (r2.7 #11)');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(50),'included',pg_temp.k(500))$$,'55000','No decision is needed for this meeting',
 'and is not told to link instead');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(44),'separate',pg_temp.k(500))$$,'55000','No decision is needed for this meeting','a linked replacement needs none');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(51),'separate',pg_temp.k(500))$$,'55000','No decision is needed for this meeting','a cancelled make-up needs none');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(58),'included',pg_temp.k(500))$$,'22023','Link it as a replacement in Calendar instead',
 'a timetabled make-up cannot be marked included (card 3a)');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(55),'separate',pg_temp.k(500))$$,'22023','Only a private, make-up or intro meeting can be charged separately',
 'a teacher-added weekly meeting cannot be charged separately');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(53),null,pg_temp.k(205))$$,'55000','Teacher-added meeting on hold',
 'before a decision, a teacher-added meeting stays on hold');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(52),null,pg_temp.k(205))$$,'55000','Separate make-up charge on hold',
 'before a decision, a make-up stays on hold');

-- Card 3a: confirm a make-up as separate; replay, conflict, already decided; then it is charged and the decision stays.
select is(public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))->>'repeat','false','the make-up is confirmed as a separate paid class');
select is(public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))->>'repeat','true','the same decision again is a repeat');
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'included',pg_temp.k(500))$$,'40001','Operation ID already used','the operation ID with another decision is a conflict');
select pg_temp.as_user(pg_temp.k(12));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(500))$$,'40001','Operation ID already used','another finance admin reusing the operation ID is a conflict');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.decide_meeting_charge(pg_temp.k(52),'separate',pg_temp.k(501))$$,'55000','Already decided. Withdraw it first.','a decided meeting is not decided twice');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(52),null,pg_temp.k(205))$$,'the confirmed make-up is charged');
reset role;
select is((select price_id from fee_private.charges where operation_id=pg_temp.k(205)),pg_temp.k(62),'at the meeting line');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.withdraw_meeting_decision(pg_temp.k(52),pg_temp.k(502))$$,'55000','Meeting already charged','a charged meeting keeps its decision');
reset role;
select set_config('o47c.chain52',(select chain_id::text from fee_private.charges where operation_id=pg_temp.k(205)),true);
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.revise_fee_charge(current_setting('o47c.chain52')::uuid,'void',null,pg_temp.k(210))$$,'the k52 charge is voided');
select throws_ok($$select public.withdraw_meeting_decision(pg_temp.k(52),pg_temp.k(502))$$,'55000','Meeting already charged',
 'a voided charge still keeps the decision (r2.7 #11)');
select is(public.decide_meeting_charge(pg_temp.k(58),'separate',pg_temp.k(503))->>'repeat','false','k58 is confirmed as separate too');
select throws_ok($$select public.link_replacement(pg_temp.k(57),pg_temp.k(58),pg_temp.k(109))$$,'55000','Confirmed as a separate paid class. Withdraw that first.',
 'a separate make-up cannot also be linked as a replacement');
select throws_ok($$select public.set_session_type(pg_temp.k(58),'private','regular')$$,'55000','Locked by a fee record. Ask a finance admin.',
 'a decided meeting keeps its type');

-- Card 4c: teacher-added meetings.
select is(public.decide_meeting_charge(pg_temp.k(53),'separate',pg_temp.k(504))->>'repeat','false','a teacher-added private meeting is confirmed as separate');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(53),null,pg_temp.k(206))$$,'and is charged');
select is(public.decide_meeting_charge(pg_temp.k(54),'separate',pg_temp.k(505))->>'repeat','false','a teacher-added intro is confirmed as separate');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(54),null,pg_temp.k(207))$$,'and is charged');
reset role;
select is((select array_agg(price_id::text order by operation_id) from fee_private.charges where operation_id in (pg_temp.k(206),pg_temp.k(207))),
 array[pg_temp.k(62)::text,pg_temp.k(62)::text],'both at the meeting line');
select pg_temp.as_user(pg_temp.k(2));
select is(public.decide_meeting_charge(pg_temp.k(59),'included',pg_temp.k(506))->>'repeat','false','a teacher-added private meeting is marked included');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(59),null,pg_temp.k(208))$$,'55000','Included in the round at no extra charge',
 'an included meeting takes no charge');
select is(public.withdraw_meeting_decision(pg_temp.k(59),pg_temp.k(507))->>'repeat','false','the decision is withdrawn');
select is(public.withdraw_meeting_decision(pg_temp.k(59),pg_temp.k(507))->>'repeat','true','the same withdraw again is a repeat');
select throws_ok($$select public.withdraw_meeting_decision(pg_temp.k(52),pg_temp.k(507))$$,'40001','Operation ID already used',
 'the withdraw operation ID with another meeting is a conflict (r2.7 #11)');
select throws_ok($$select public.withdraw_meeting_decision(pg_temp.k(59),pg_temp.k(508))$$,'55000','No decision is recorded for this meeting','nothing left to withdraw');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(6),pg_temp.k(30),null,pg_temp.k(59),null,pg_temp.k(209))$$,'55000','Teacher-added meeting on hold',
 'after the withdraw, the meeting is on hold again');
select is(public.decide_meeting_charge(pg_temp.k(55),'included',pg_temp.k(509))->>'repeat','false','a teacher-added weekly meeting can be marked included');

-- The neutral guard: type, timetable state and class are kept; a time move is not blocked.
reset role;
select throws_ok($$update public.sessions set kind='private' where id=pg_temp.k(55)$$,'55000','Locked by a fee record. Ask a finance admin.','a decided meeting cannot be retyped');
select throws_ok($$update public.sessions set unscheduled=false where id=pg_temp.k(53)$$,'55000','Locked by a fee record. Ask a finance admin.','nor timetabled');
select throws_ok($$update public.sessions set class_id=pg_temp.k(31) where id=pg_temp.k(55)$$,'55000','Locked by a fee record. Ask a finance admin.','nor moved to another class');
select lives_ok($$update public.sessions set starts_at=starts_at+interval '1 hour',ends_at=ends_at+interval '1 hour' where id=pg_temp.k(55)$$,'its time can still move');
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.set_session_type(pg_temp.k(59),'intro','regular')$$,'a meeting without a decision is retyped as before');

-- The fee-round read gives the decisions and linked meetings of the round (IDs only).
select is((select jsonb_agg(x order by x->>'session_id') from jsonb_array_elements(public.list_fee_round(pg_temp.k(30),4)->'decisions') x),
 (select jsonb_agg(x order by x->>'session_id') from (values
   (jsonb_build_object('session_id',pg_temp.k(52),'decision','separate')),(jsonb_build_object('session_id',pg_temp.k(53),'decision','separate')),
   (jsonb_build_object('session_id',pg_temp.k(54),'decision','separate')),(jsonb_build_object('session_id',pg_temp.k(55),'decision','included')),
   (jsonb_build_object('session_id',pg_temp.k(58),'decision','separate'))) v(x)),
 'the round read lists each decision of round 4');
select is(public.list_fee_round(pg_temp.k(30),1)->'linked',jsonb_build_array(pg_temp.k(44)),'and the linked replacement of round 1');
select is(public.list_fee_round(pg_temp.k(30),2)->'decisions','[]'::jsonb,'a round without decisions lists none');
select pg_temp.as_user(pg_temp.k(8));
select throws_ok($$select public.list_fee_round(pg_temp.k(30),4)$$,'42501','Finance access denied','an admin without a grant reads no decisions');

-- The calendar read of card 1: links (with the owed flag) and closures of one class, for any admin, IDs only.
select is(public.list_class_replacements(pg_temp.k(30)),
 jsonb_build_object('links',jsonb_build_array(jsonb_build_object('original_id',pg_temp.k(42),'successor_id',pg_temp.k(44),'owed',false),
   jsonb_build_object('original_id',pg_temp.k(46),'successor_id',pg_temp.k(45),'owed',false)),
  'closures',jsonb_build_array(pg_temp.k(41)),'leaves','[]'::jsonb),
 'an admin without a finance grant reads the class''s links and closure (the reopened k46 is linked, not closed); no pupil leaves (card 2)');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_class_replacements(pg_temp.k(30))$$,'42501','Admin required','a teacher cannot read replacements');
select pg_temp.as_user(pg_temp.k(10));
select is(public.list_class_replacements(pg_temp.k(30)),jsonb_build_object('links','[]'::jsonb,'closures','[]'::jsonb,'leaves','[]'::jsonb),
 'another school''s admin reads nothing');
reset role;
select ok(has_function_privilege('authenticated','public.list_class_replacements(uuid)','execute')
 and not has_function_privilege('anon','public.list_class_replacements(uuid)','execute'),'signed-in users call the read (it checks admin); anon does not');
select is((select provolatile::text from pg_proc where oid='public.list_class_replacements(uuid)'::regprocedure),'s',
 'the read is stable, so it cannot write (no audit, no fee data)');

-- IDs-only audit, one row per first call.
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='fee.meeting_confirmed_separate' and a.entity_id=pg_temp.k(52)::text),array['operation_id','session_id'],
 'one confirm audit row for k52, with IDs only (the repeat wrote none)');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='fee.meeting_marked_included' and a.entity_id=pg_temp.k(59)::text),array['operation_id','session_id'],
 'one included audit row for k59, with IDs only');
select is((select array_agg(k order by k) from public.audit_log a, jsonb_object_keys(a.detail) k
  where a.action='fee.meeting_decision_withdrawn' and a.entity_id=pg_temp.k(59)::text),array['operation_id','session_id'],
 'one withdraw audit row for k59, with IDs only (the repeat wrote none)');
select is((select count(*)::int from fee_private.meeting_decision_operations where org_id=pg_temp.k(1)),7,
 'the decision ledger holds six decides and one withdraw (refused calls left none)');
select is((select count(*)::int from fee_private.meeting_decisions where org_id<>pg_temp.k(1)),0,'no other school''s meeting gained a decision');

select * from finish();
rollback;
