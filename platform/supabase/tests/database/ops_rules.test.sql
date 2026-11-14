-- T2 P11 rules (20261114110000_ops_rules.sql): move a meeting with database-enforced clash stops, free room suggestions,
-- travel warnings, and replay; batch attendance confirm; batch session lock and unlock; who-changed-what history and
-- the admin audit feed. Entirely synthetic school; transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(101);

create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('b1100000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid
$$;
create function pg_temp.day(n int,t text default '09:00') returns timestamptz language sql stable as $$
 select ((public.bangkok_date(now())+n)::text||' '||t||'+07')::timestamptz
$$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
 perform set_config('request.jwt.claim.sub',p::text,true);
 perform set_config('request.jwt.claim.role','authenticated',true);
 perform set_config('role','authenticated',true);
end $$;
create function pg_temp.hint_of(q text) returns text language plpgsql as $$
declare h text;
begin
 execute q;
 return 'none';
exception when others then
 get stacked diagnostics h=pg_exception_hint;
 return coalesce(nullif(h,''),'no hint: '||sqlerrm);
end $$;

-- Synthetic setup:
-- School k(1): admin k(2), teacher A k(3), teacher B k(4), pupils k(5) and k(6), parent k(7).
-- School k(9): other admin k(10).
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic P11 School'),(pg_temp.k(9),'Synthetic Other School');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','p11-'||n||'@example.test','{}','{}',now(),now()
 from unnest(array[2,3,4,5,6,7,10]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic Admin','active'),
 (pg_temp.k(3),pg_temp.k(1),'Synthetic Teacher A','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic Teacher B','active'),
 (pg_temp.k(5),pg_temp.k(1),'Synthetic Pupil A','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic Pupil B','active'),
 (pg_temp.k(7),pg_temp.k(1),'Synthetic Parent','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic Other Admin','active');
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),
 (pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'teacher'),
 (pg_temp.k(5),pg_temp.k(1),'student'),
 (pg_temp.k(6),pg_temp.k(1),'student'),
 (pg_temp.k(7),pg_temp.k(1),'parent'),
 (pg_temp.k(10),pg_temp.k(9),'admin');
insert into public.student_profiles(user_id,org_id,username) values
 (pg_temp.k(5),pg_temp.k(1),'p11.pupil.a'),(pg_temp.k(6),pg_temp.k(1),'p11.pupil.b');

-- Rooms: SY1, SY2, SY3 in Samyan; PK1 in Pinklao.
insert into public.rooms(id,org_id,name,branch,active,allow_shared) values
 (pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',true,false),
 (pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',true,false),
 (pg_temp.k(22),pg_temp.k(1),'SY3','Samyan',true,false),
 (pg_temp.k(23),pg_temp.k(1),'PK1','Pinklao',true,false),
 (pg_temp.k(24),pg_temp.k(1),'PK2','Pinklao',false,false);

-- Classes: Class A (teacher A, Samyan), Class B (teacher B, Pinklao).
insert into public.classes(id,org_id,name,teacher_id,status,branch) values
 (pg_temp.k(30),pg_temp.k(1),'P11 Class A',pg_temp.k(3),'active','Samyan'),
 (pg_temp.k(31),pg_temp.k(1),'P11 Class B',pg_temp.k(4),'active','Pinklao');
insert into public.operational_courses(id,org_id,name,kind) values
 (pg_temp.k(35),pg_temp.k(1),'P11 Course A','local');
insert into public.class_operational_courses(org_id,class_id,course_id) values
 (pg_temp.k(1),pg_temp.k(30),pg_temp.k(35)),
 (pg_temp.k(1),pg_temp.k(31),pg_temp.k(35));
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 (pg_temp.k(1),pg_temp.k(30),pg_temp.k(5),'2026-01-01T00:00:00Z'),
 (pg_temp.k(1),pg_temp.k(30),pg_temp.k(6),'2026-01-01T00:00:00Z');

-- Meetings:
-- k(40): past finished meeting, teacher A, SY1, 3 hours ago to 2 hours ago. Has approved log k(50).
-- k(41): past finished meeting, teacher A, SY1, 6 hours ago to 5 hours ago. Has draft log k(51).
-- k(42): future meeting, teacher A, SY1, day 10 09:00-10:00.
-- k(43): future meeting, teacher B, SY2, day 10 09:00-10:00 (same time, different room and teacher).
-- k(44): future meeting, teacher A, SY1, day 11 09:00-10:00.
-- k(45): cancelled meeting.
-- k(46): future meeting, teacher B, PK1, day 10 11:30-12:30 (Pinklao).
-- k(47): past finished meeting, teacher B, SY2, 30 hours ago. Has submitted log k(52) (report sent, not approved).
-- k(48): past finished meeting, teacher B, SY3, 10 hours ago. No report at all.
-- Rooms: PK2 k(24) is inactive.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,status) values
 (pg_temp.k(47),pg_temp.k(1),pg_temp.k(31),pg_temp.k(21),pg_temp.k(4),now()-interval '30 hours',now()-interval '29 hours','scheduled'),
 (pg_temp.k(48),pg_temp.k(1),pg_temp.k(31),pg_temp.k(22),pg_temp.k(4),now()-interval '10 hours',now()-interval '9 hours','scheduled'),
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(20),pg_temp.k(3),now()-interval '3 hours',now()-interval '2 hours','scheduled'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(30),pg_temp.k(20),pg_temp.k(3),now()-interval '6 hours',now()-interval '5 hours','scheduled'),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(30),pg_temp.k(20),pg_temp.k(3),pg_temp.day(10,'09:00'),pg_temp.day(10,'10:00'),'scheduled'),
 (pg_temp.k(43),pg_temp.k(1),pg_temp.k(31),pg_temp.k(21),pg_temp.k(4),pg_temp.day(10,'09:00'),pg_temp.day(10,'10:00'),'scheduled'),
 (pg_temp.k(44),pg_temp.k(1),pg_temp.k(30),pg_temp.k(20),pg_temp.k(3),pg_temp.day(11,'09:00'),pg_temp.day(11,'10:00'),'scheduled'),
 (pg_temp.k(45),pg_temp.k(1),pg_temp.k(30),pg_temp.k(20),pg_temp.k(3),pg_temp.day(12,'09:00'),pg_temp.day(12,'10:00'),'cancelled'),
 (pg_temp.k(46),pg_temp.k(1),pg_temp.k(31),pg_temp.k(23),pg_temp.k(4),pg_temp.day(10,'11:30'),pg_temp.day(10,'12:30'),'scheduled');

insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,payable) values
 (pg_temp.k(50),pg_temp.k(1),pg_temp.k(40),pg_temp.k(3),'approved',2,2,true),
 (pg_temp.k(51),pg_temp.k(1),pg_temp.k(41),pg_temp.k(3),'draft',1,2,false),
 (pg_temp.k(52),pg_temp.k(1),pg_temp.k(47),pg_temp.k(4),'submitted',0,0,false);
insert into public.attendance(org_id,log_id,student_id,present,status) values
 (pg_temp.k(1),pg_temp.k(50),pg_temp.k(5),true,'present'),
 (pg_temp.k(1),pg_temp.k(50),pg_temp.k(6),true,'present'),
 (pg_temp.k(1),pg_temp.k(51),pg_temp.k(5),true,'present');

-- Grants and helpers
select is((select count(*)::integer from unnest(array[
  'public.lock_sessions(uuid[])','public.unlock_session(uuid,text)','public.confirm_attendance_batch(uuid[])',
  'public.attendance_to_confirm()','public.check_session_move(uuid,timestamptz,uuid)',
  'public.move_session(uuid,uuid,timestamptz,uuid,boolean,text)','public.session_history(uuid)',
  'public.ops_audit_feed(integer,bigint)']) f
 where has_function_privilege('authenticated',f,'execute') and not has_function_privilege('anon',f,'execute')),8,
 'the eight ops rules calls are granted to authenticated and not to anon');
select is((select count(*)::integer from unnest(array[
  'public.guard_locked_session()','public.guard_locked_session_rows()','public.audit_attendance_locked()',
  'public.ops_row_locked(text,jsonb)','public.ops_pay_locked(uuid,timestamptz)',
  'public.session_move_findings(uuid,public.sessions,timestamptz,uuid)','public.ops_audit_side(jsonb)']) f
 where has_function_privilege('authenticated',f,'execute') or has_function_privilege('anon',f,'execute')),0,
 'internal helpers and triggers have no public/anon/authenticated execute grants');
select ok(has_column_privilege('authenticated','public.sessions','locked_at','select'),'authenticated can read locked_at');
select ok(has_column_privilege('authenticated','public.sessions','locked_by','select'),'authenticated can read locked_by');

-- Batch session lock: permissions, validations, refusals
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.lock_sessions(array[pg_temp.k(40)])$$),'no-access','teacher cannot lock sessions');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.lock_sessions(null)$$),'bad-list','null session list is refused');
select is(pg_temp.hint_of($$select public.lock_sessions(array[]::uuid[])$$),'bad-list','empty session list is refused');
select is(pg_temp.hint_of($$select public.lock_sessions(array[pg_temp.k(40),null])$$),'bad-list','list with null element is refused');

-- Refusals per meeting: unknown -> not-found, cancelled -> cancelled, future -> not-ended, open draft log -> report-open
select is((public.lock_sessions(array[pg_temp.k(999),pg_temp.k(45),pg_temp.k(42),pg_temp.k(41)]))->>'refused','4',
 'all 4 ineligible meetings are counted as refused in one call');
select is((public.lock_sessions(array[pg_temp.k(999)]))#>>'{items,0,reason}','not-found','unknown meeting reason is not-found');
select is((public.lock_sessions(array[pg_temp.k(45)]))#>>'{items,0,reason}','cancelled','cancelled meeting reason is cancelled');
select is((public.lock_sessions(array[pg_temp.k(42)]))#>>'{items,0,reason}','not-ended','future meeting reason is not-ended');
select is((public.lock_sessions(array[pg_temp.k(41)]))#>>'{items,0,reason}','report-open','meeting with a draft report reason is report-open');
select is((public.lock_sessions(array[pg_temp.k(48)]))#>>'{items,0,reason}','no-report','finished meeting without any report reason is no-report');

-- Successful lock, already locked, audit row, unlock
select is((public.lock_sessions(array[pg_temp.k(40)]))->>'locked','1','eligible finished approved meeting locks');
select ok((select locked_at is not null and locked_by=pg_temp.k(2) from public.sessions where id=pg_temp.k(40)),
 'locked_at and locked_by are populated on the session');
select is((public.lock_sessions(array[pg_temp.k(40)]))->>'already','1','second lock call reports already-locked');
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action='session.locked' and entity_id=pg_temp.k(40)::text),
 'session.locked audit row is created');

-- Guard triggers on the locked meeting, checked as the table owner (no RLS or grant can hide the trigger):
-- meeting time/delete, marks, report fields and stars are refused with session-locked; pay columns stay writable.
reset role;
select is(pg_temp.hint_of($$delete from public.sessions where id=pg_temp.k(40)$$),'session-locked','deleting a locked meeting is refused');
select is(pg_temp.hint_of($$update public.sessions set starts_at=now() where id=pg_temp.k(40)$$),'session-locked','changing a locked meeting time is refused');
select is(pg_temp.hint_of($$insert into public.attendance(org_id,log_id,student_id,present,status) values(pg_temp.k(1),pg_temp.k(50),pg_temp.k(6),false,'absent')$$),
 'session-locked','adding a mark to a locked meeting is refused');
select is(pg_temp.hint_of($$update public.attendance set status='absent',present=false where log_id=pg_temp.k(50) and student_id=pg_temp.k(5)$$),
 'session-locked','changing a mark on a locked meeting is refused');
select is(pg_temp.hint_of($$insert into public.homework_scores(org_id,session_id,student_id,task_key,stars,scored_by) values(pg_temp.k(1),pg_temp.k(40),pg_temp.k(5),'t1',3,pg_temp.k(3))$$),
 'session-locked','adding stars to a locked meeting is refused');
select is(pg_temp.hint_of($$update public.teaching_logs set note='changed after lock' where id=pg_temp.k(50)$$),'session-locked',
 'changing a report field (not pay) on a locked meeting is refused');
select lives_ok($$update public.teaching_logs set pay_amount=500.00 where id=pg_temp.k(50)$$,'pay column update on teaching_logs is permitted on locked meeting');

-- Unlock: permissions, reason check, success, no-op on unlocked
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.unlock_session(pg_temp.k(40),'Valid reason')$$),'no-access','teacher cannot unlock session');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.unlock_session(pg_temp.k(40),'  ')$$),'reason-missing','whitespace reason is rejected');
select is(pg_temp.hint_of($$select public.unlock_session(pg_temp.k(999),'Valid reason')$$),'not-found','unknown session is rejected');
select is((public.unlock_session(pg_temp.k(40),'Teacher forgot visitor note'))->>'unlocked','true','session is successfully unlocked');
select ok((select locked_at is null and locked_by is null from public.sessions where id=pg_temp.k(40)),'lock columns are cleared');
select is((public.unlock_session(pg_temp.k(40),'Teacher forgot visitor note'))->>'unlocked','false','unlocking open session returns unlocked: false');
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action='session.unlocked' and entity_id=pg_temp.k(40)::text),
 'session.unlocked audit row is created with reason');

-- A star for pupil A on k(40) while it is open, for the pupil purge check at the end.
reset role;
insert into public.homework_scores(org_id,session_id,student_id,task_key,stars,scored_by)
 values(pg_temp.k(1),pg_temp.k(40),pg_temp.k(5),'t1',3,pg_temp.k(3));
select pg_temp.as_user(pg_temp.k(2));

-- Re-lock k(40) to test row guards and unlock in later flows
select public.lock_sessions(array[pg_temp.k(40)]);

-- Batch attendance confirm & attendance_to_confirm
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.attendance_to_confirm()$$),'no-access','admin cannot call attendance_to_confirm');
select is(pg_temp.hint_of($$select public.confirm_attendance_batch(array[pg_temp.k(41)])$$),'no-access','admin cannot call confirm_attendance_batch');
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.confirm_attendance_batch(null)$$),'bad-list','null batch is refused');
select is(pg_temp.hint_of($$select public.confirm_attendance_batch(array[]::uuid[])$$),'bad-list','empty batch is refused');
select is(pg_temp.hint_of($$select public.confirm_attendance_batch(array(select pg_temp.k(n) from generate_series(1,21) n))$$),'bad-list',
 'a batch of 21 lists is refused (1 to 20)');

-- attendance_to_confirm lists k(41) which has 1 marked and 1 unmarked
select ok(exists(select 1 from jsonb_array_elements(public.attendance_to_confirm()) x where x->>'session_id'=pg_temp.k(41)::text and (x->>'ready')::boolean=false),
 'attendance_to_confirm lists draft meeting with ready=false when unmarked pupils exist');

-- Mark the second pupil to make it ready
select public.mark_attendance(pg_temp.k(41),pg_temp.k(6),'present');
select ok(exists(select 1 from jsonb_array_elements(public.attendance_to_confirm()) x where x->>'session_id'=pg_temp.k(41)::text and (x->>'ready')::boolean=true),
 'attendance_to_confirm marks ready=true when all pupils are marked');

-- Confirm batch: locks k(41), audits, and reports already-locked on second call
select is((public.confirm_attendance_batch(array[pg_temp.k(41)]))->>'locked','1','batch confirm locks ready attendance list');
select ok((select attendance_locked_at is not null from public.teaching_logs where id=pg_temp.k(51)),
 'attendance_locked_at is set on the teaching log');
-- Teachers cannot read audit_log (RLS), so the audit row is checked as the admin.
select pg_temp.as_user(pg_temp.k(2));
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action='attendance.locked' and entity_id=pg_temp.k(51)::text),
 'attendance.locked audit row is created by trigger');
select pg_temp.as_user(pg_temp.k(3));
select is((public.confirm_attendance_batch(array[pg_temp.k(41)]))->>'already','1','second confirm reports already-locked');
select is((select count(*)::integer from jsonb_array_elements(public.attendance_to_confirm()) x where x->>'session_id'=pg_temp.k(41)::text),0,
 'locked list no longer appears in attendance_to_confirm');

-- check_session_move: permissions, validations, blocked states
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.check_session_move(pg_temp.k(42),pg_temp.day(10,'14:00'))$$),'no-access','teacher cannot check session move');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.check_session_move(pg_temp.k(42),null)$$),'bad-time','check without new time raises bad-time');
select is(pg_temp.hint_of($$select public.check_session_move(pg_temp.k(999),pg_temp.day(10,'14:00'))$$),'not-found','unknown session raises not-found');
select is((public.check_session_move(pg_temp.k(45),pg_temp.day(10,'14:00')))#>>'{blocked,0}','cancelled','cancelled session is blocked from move');
select is((public.check_session_move(pg_temp.k(40),pg_temp.day(10,'14:00')))#>>'{blocked,0}','session-locked','locked session is blocked from move');
select is((public.check_session_move(pg_temp.k(42),pg_temp.day(10,'09:00')))#>>'{blocked,0}','no-change','moving to exact same time and room is blocked as no-change');
select is((public.check_session_move(pg_temp.k(47),pg_temp.day(10,'16:00')))#>>'{blocked,0}','report-sent','meeting with a sent report is blocked as report-sent');
select is((public.check_session_move(pg_temp.k(43),pg_temp.day(10,'15:00'),pg_temp.k(24)))#>>'{blocked,0}','room-unavailable',
 'moving into an inactive room is blocked as room-unavailable');

-- check_session_move: clashes & free room recommendations
-- Move k(44) (teacher A) to day 10 09:00 -> clashes with k(42) (teacher A, SY1): both teacher and room clash!
select is((public.check_session_move(pg_temp.k(44),pg_temp.day(10,'09:00')))->>'ok','false','clashing move returns ok=false');
select is((select count(*)::integer from jsonb_array_elements((public.check_session_move(pg_temp.k(44),pg_temp.day(10,'09:00')))->'clashes')),2,
 'two clashes found: room SY1 and teacher A');
-- Free rooms recommendation: SY2 is taken by k(43), SY1 is taken by k(42), so SY3 must be recommended!
select ok(exists(select 1 from jsonb_array_elements((public.check_session_move(pg_temp.k(44),pg_temp.day(10,'09:00')))->'free_rooms') r where r->>'name'='SY3'),
 'free_rooms recommends SY3 for the Samyan branch');

-- Move k(42) (teacher A, SY1) to day 10 14:00 (clear slot) -> ok=true, no clashes
select is((public.check_session_move(pg_temp.k(42),pg_temp.day(10,'14:00')))->>'ok','true','clear slot returns ok=true');
select is((public.check_session_move(pg_temp.k(42),pg_temp.day(10,'14:00')))->>'needs_ack','false','clear slot without travel warnings needs no ack');

-- Travel warning: move k(43) (teacher B, in PK1 at 11:30) to day 10 10:30 at SY2 (Samyan)
-- Distance between Samyan and Pinklao < 2 hours -> travel warning triggered
select is((public.check_session_move(pg_temp.k(43),pg_temp.day(10,'10:30'),pg_temp.k(21)))->>'needs_ack','true',
 'cross-branch schedule within 2 hours triggers needs_ack=true');

-- move_session: permissions, reason length, clash refusals, travel ack
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(101),pg_temp.k(42),pg_temp.day(10,'14:00'),null,false,'Reason')$$),'no-access',
 'teacher cannot move session');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.move_session(null,pg_temp.k(42),pg_temp.day(10,'14:00'),null,false,'Reason')$$),'request-missing',
 'null request id is refused');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(101),pg_temp.k(42),null,null,false,'Reason')$$),'bad-time',
 'null starts_at is refused');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(101),pg_temp.k(42),pg_temp.day(10,'14:00'),null,false,repeat('a',501))$$),'reason-too-long',
 'reason longer than 500 chars is refused');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(101),pg_temp.k(44),pg_temp.day(10,'09:00'),null,false,'Move')$$),'room-clash',
 'clashing move raises room-clash 23P01');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(101),pg_temp.k(43),pg_temp.day(10,'10:30'),pg_temp.k(21),false,'Move')$$),'travel-ack',
 'unacknowledged cross-branch travel raises travel-ack');

-- Successful move, replay idempotency, request conflict, audit row
select is((public.move_session(pg_temp.k(101),pg_temp.k(42),pg_temp.day(10,'14:00'),pg_temp.k(22),false,'Parent requested afternoon'))->>'replay','false',
 'first move call succeeds with replay=false');
select ok((select starts_at=pg_temp.day(10,'14:00') and room_id=pg_temp.k(22) from public.sessions where id=pg_temp.k(42)),
 'session starts_at and room_id are updated');
-- Replay with identical payload returns replay=true
select is((public.move_session(pg_temp.k(101),pg_temp.k(42),pg_temp.day(10,'14:00'),pg_temp.k(22),false,'Parent requested afternoon'))->>'replay','true',
 'replaying exact same request returns replay=true');
-- Same request id with different payload raises request-used
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(101),pg_temp.k(42),pg_temp.day(10,'15:00'),pg_temp.k(22),false,'Different')$$),'request-used',
 'same request id with different payload raises request-used');
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action='session.rescheduled' and entity_id=pg_temp.k(42)::text),
 'session.rescheduled audit row is created with request_id');

-- Room change only at same time
select is((public.move_session(pg_temp.k(102),pg_temp.k(42),pg_temp.day(10,'14:00'),pg_temp.k(20),false,'Room swap'))->>'replay','false',
 'changing room at same time succeeds');
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action='session.room_changed' and entity_id=pg_temp.k(42)::text),
 'session.room_changed audit row is created');

-- Teacher clash only: k(42) now sits in SY1 at day 10 14:00. Moving k(44) (teacher A) there in free room SY3 clashes on the teacher.
select is((public.check_session_move(pg_temp.k(44),pg_temp.day(10,'14:00'),pg_temp.k(22)))#>>'{clashes,0,kind}','teacher',
 'same teacher at the same time is a teacher clash');
select is(jsonb_array_length((public.check_session_move(pg_temp.k(44),pg_temp.day(10,'14:00'),pg_temp.k(22)))->'free_rooms'),0,
 'no free room list when only the teacher clashes');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(105),pg_temp.k(44),pg_temp.day(10,'14:00'),pg_temp.k(22),false,'Move')$$),'teacher-clash',
 'a teacher clash is refused with teacher-clash');

-- session_history: access control, content, profile joins
select pg_temp.as_user(pg_temp.k(4)); -- teacher B (not assigned to Class A)
select is(pg_temp.hint_of($$select public.session_history(pg_temp.k(42))$$),'no-access','unassigned teacher cannot read session history');
select pg_temp.as_user(pg_temp.k(3)); -- teacher A (assigned teacher)
select ok(jsonb_array_length(public.session_history(pg_temp.k(42)))>0,'assigned teacher can read session history');
select pg_temp.as_user(pg_temp.k(2)); -- admin
select ok(exists(select 1 from jsonb_array_elements(public.session_history(pg_temp.k(42))) h where h->>'action'='session.rescheduled' and h->>'actor_name'='Synthetic Admin'),
 'session history contains rescheduled action with actor display name');
select ok(exists(select 1 from jsonb_array_elements(public.session_history(pg_temp.k(41))) h where h->>'action'='attendance.locked'),
 'session history contains attendance actions linked through teaching logs');
select is((select count(*)::integer from jsonb_array_elements(public.session_history(pg_temp.k(42))) h where h->>'entity'='sessions' and h->>'action'='update'),0,
 'session history leaves out the plain row-change line written with each named move');

-- A teacher sees only the report and mark lines of their own reports, and a reason on a report line only shows to an admin.
-- Teacher A writes a helper (TA) report k(53) on teacher B's meeting k(47); the admin leaves a pay note on B's report k(52).
reset role;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,is_ta,present,total,payable) values
 (pg_temp.k(53),pg_temp.k(1),pg_temp.k(47),pg_temp.k(3),'draft',true,0,0,false);
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values
 (pg_temp.k(1),pg_temp.k(3),'update','teaching_logs',pg_temp.k(53)::text,'{"before":{"note":null},"after":{"note":"Synthetic helper note"}}'),
 (pg_temp.k(1),pg_temp.k(2),'teaching_log.pay_recalculated','teaching_logs',pg_temp.k(52)::text,'{"reason":"Synthetic admin pay note"}');
select pg_temp.as_user(pg_temp.k(4)); -- teacher B, the meeting's teacher
select is((select count(*)::integer from jsonb_array_elements(public.session_history(pg_temp.k(47))) h where h->>'actor_name'='Synthetic Teacher A'),0,
 'the meeting teacher does not see another teacher''s report lines');
select ok(exists(select 1 from jsonb_array_elements(public.session_history(pg_temp.k(47))) h
  where h->>'action'='teaching_log.pay_recalculated' and h->>'reason' is null),
 'the meeting teacher sees the pay line on their own report, without the admin''s reason');
select pg_temp.as_user(pg_temp.k(2)); -- admin
select ok(exists(select 1 from jsonb_array_elements(public.session_history(pg_temp.k(47))) h where h->>'actor_name'='Synthetic Teacher A'),
 'an admin sees every report line of the meeting');
select is((select h->>'reason' from jsonb_array_elements(public.session_history(pg_temp.k(47))) h where h->>'action'='teaching_log.pay_recalculated'),
 'Synthetic admin pay note','an admin sees the reason on a report line');

-- ops_audit_feed: access control, limit validation, pagination
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.ops_audit_feed(50,null)$$),'no-access','teacher cannot read admin audit feed');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.ops_audit_feed(0,null)$$),'bad-limit','limit 0 raises bad-limit');
select is(pg_temp.hint_of($$select public.ops_audit_feed(101,null)$$),'bad-limit','limit 101 raises bad-limit');
select ok(jsonb_array_length((public.ops_audit_feed(10,null))->'items')>0,'admin audit feed returns recent audit items with class names');
select ok((select (f->>'next_before') is not null from (select public.ops_audit_feed(1,null) f) x),'a full one-item page gives next_before');
select ok((select (public.ops_audit_feed(1,(f->>'next_before')::bigint)#>>'{items,0,id}')::bigint<(f#>>'{items,0,id}')::bigint
 from (select public.ops_audit_feed(1,null) f) x),'the next page starts with an older item');
select is((select count(*)::integer from jsonb_array_elements(public.ops_audit_feed(100,null)->'items') i where i->>'entity'='sessions' and i->>'action'='update'),0,
 'the feed leaves out plain meeting row-change lines');
select pg_temp.as_user(pg_temp.k(10));
select is((select count(*)::integer from jsonb_array_elements(public.ops_audit_feed(100,null)->'items') i where i->>'session_id'=pg_temp.k(42)::text),0,
 'another school admin does not see this school''s changes');

-- Pay-locked: the pay period of day 200 is closed, so nothing moves into it.
reset role;
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at)
 select pg_temp.k(1),f.start_date,f.end_date,f.payday,pg_temp.k(2),now() from public.pay_period_for(public.bangkok_date(pg_temp.day(200,'09:00'))) f;
select pg_temp.as_user(pg_temp.k(2));
select ok((public.check_session_move(pg_temp.k(44),pg_temp.day(200,'09:00')))->'blocked' ? 'pay-locked','moving into a closed pay period is blocked as pay-locked');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(103),pg_temp.k(44),pg_temp.day(200,'09:00'),null,false,'Move')$$),'pay-locked',
 'a move into a closed pay period is refused with pay-locked');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(106),pg_temp.k(45),pg_temp.day(200,'09:00'),null,false,'Move')$$),'cancelled',
 'a cancelled meeting moved into a closed pay period names cancelled first, the same as the check');

-- Cutover: the school's history before day 20 stays in the old system, so a meeting cannot move to day 15.
reset role;
insert into public.ops_settings(org_id,cutover_at) values(pg_temp.k(1),pg_temp.day(20,'00:00'));
select pg_temp.as_user(pg_temp.k(2));
select ok((public.check_session_move(pg_temp.k(44),pg_temp.day(15,'09:00')))->'blocked' ? 'cutover','moving to before the cutover is blocked as cutover');
select is(pg_temp.hint_of($$select public.move_session(pg_temp.k(104),pg_temp.k(44),pg_temp.day(15,'09:00'),null,false,'Move')$$),'cutover',
 'a move to before the cutover is refused with cutover');

-- Pupil purge: deleting pupil A's student profile cascades their mark and star off locked meeting k(40).
-- (The test deletes the student_profiles row, the same cascade step as the full auth.users purge.) A direct delete stays refused.
reset role;
select is(pg_temp.hint_of($$delete from public.attendance where log_id=pg_temp.k(50) and student_id=pg_temp.k(6)$$),'session-locked',
 'a direct delete of a mark on a locked meeting is refused');
select is(pg_temp.hint_of($$delete from public.homework_scores where session_id=pg_temp.k(40) and student_id=pg_temp.k(5)$$),'session-locked',
 'a direct delete of a star on a locked meeting is refused');
select lives_ok($$delete from public.student_profiles where user_id=pg_temp.k(5)$$,
 'deleting a pupil also removes their marks and stars on a locked meeting');
select is((select count(*)::integer from public.attendance where student_id=pg_temp.k(5))
  +(select count(*)::integer from public.homework_scores where student_id=pg_temp.k(5)),0,
 'no mark or star of the deleted pupil is left');
select ok((select locked_at is not null from public.sessions where id=pg_temp.k(40)),'the meeting stays locked after the pupil purge');

select * from finish();
rollback;
