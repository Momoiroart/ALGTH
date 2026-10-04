-- W1 foundation companion (Claude; GPT 4 Oct 11:05, 11:14 and 12:29; Relief 12:21). Two foundation rules for the
-- operational course catalog of 20261004101500 and 20261004112500. Nothing here writes, moves or invents data.
--
-- 1. Pupil purge (K19 check 5): purge_roster_pupil is deliberately NOT replaced. Its staff-reference refusal reads
-- every foreign key to profiles that does not cascade from pg_constraint at call time, before the first DELETE.
-- operational_course_teachers(org_id,teacher_id) -> profiles(org_id,id) is NO ACTION (20261004101500), so a profile
-- on any eligibility list already stops the purge with 55000 'Purge blocked', nothing deleted and nothing audited,
-- exactly as classes.teacher_id does. Rewriting the hardened body (R15b #1, lens N1-N3, recheck P3-1) to name one
-- table would change no behaviour and only add risk. What changes is the pgTAP side (Relief): pin 2's list of known
-- staff columns, and a base row in operational_course_teachers so the per-column refusal case has a row to point at
-- the pupil.
--
-- 2. Class-teacher change guard. A class assigned to a catalog course that restricts teachers keeps a default
-- teacher from that course's list. GPT's RPCs check the course side (assignment and restriction both refuse 55000
-- 'Course teachers conflict with assigned classes' under the org schedule lock, with plain reads of classes); this
-- trigger checks the class side, under the same lock, so the two sides serialize and neither reads a stale teacher
-- or a stale list. A NULL teacher stays allowed (the name-only class of W3).
--
-- Lock order. A BEFORE UPDATE row trigger runs with the class row already locked: PostgreSQL locks the old row
-- before calling it, FOR UPDATE strength when the SET list names a key column (the admin class form sends
-- learning_platform, part of classes_org_id_platform_key), FOR NO KEY UPDATE otherwise. Every scheduling RPC takes
-- the org lock first and then needs that row: FOR SHARE (schedule_sessions, generate_class_sessions_record,
-- create_unscheduled_session, schedule_extra_session), FOR UPDATE (decline_urgent_class), DELETE
-- (undo_migration_run), or the KEY SHARE of a foreign-key check when it inserts a meeting or a course link for the
-- class (which a FOR UPDATE row lock blocks). A trigger that WAITED for the org lock while holding the row would
-- deadlock with each of them. So the trigger only TRIES the lock: it succeeds at once when no one holds it, or when
-- this transaction already does (an RPC that took lock_room_schedule first; advisory locks are reentrant), and
-- otherwise refuses with 55P03, which every caller already treats as "busy, try again". It never waits for the org
-- lock and needs no lock_timeout, so no caller has to change its order for this guard.
-- Not on INSERT: class_operational_courses references classes(org_id,id), so a class being inserted has no course
-- link yet and there is nothing to check; locking every class insert would only add contention.
-- The lookups run after the lock, each in its own READ COMMITTED snapshot, so they see any assignment or
-- eligibility change that committed before the lock was granted. Under REPEATABLE READ or SERIALIZABLE they would
-- read the transaction's older snapshot, so a teacher change there is refused (55000), as the purge's undo rule and
-- G7 do. Every server path (PostgREST, Edge, the import functions) runs READ COMMITTED.

-- The key of lock_room_schedule (20260928012000), taken without waiting. Every name is written pg_catalog.<name>, as
-- in the purge; in a normal session the key is the same value lock_room_schedule computes.
create function public.try_lock_room_schedule(p_org uuid) returns boolean
language plpgsql volatile security definer set search_path=pg_catalog as $$
begin
 if p_org is null then raise exception 'Organization required' using errcode='42501'; end if;
 return pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('algorithmics:room-schedule:'||p_org::pg_catalog.text,0));
end $$;
revoke all on function public.try_lock_room_schedule(uuid) from public,anon,authenticated,service_role;

-- Same refusal as guard_session_course_teacher (22023 'Teacher not eligible for course'): the same rule seen from
-- the class, and the message the operations UI already explains (useOps friendlyError). An archived course still
-- restricts its existing classes, as for meetings. The trigger is named to fire after guard_class_decline and
-- guard_class_state, so their refusals (a declined class, a person who is not a teacher) keep their precedence.
create function public.guard_class_teacher_course() returns trigger
language plpgsql volatile security definer set search_path=pg_catalog as $$
declare v_course pg_catalog.uuid;
begin
 if pg_catalog.current_setting('transaction_isolation') collate pg_catalog."C" is distinct from 'read committed' then
  raise exception 'Class teacher change blocked' using errcode='55000'; end if;
 if not public.try_lock_room_schedule(new.org_id) then
  raise exception 'Schedule busy' using errcode='55P03'; end if;
 select cc.course_id into v_course from public.class_operational_courses cc join public.operational_courses c
  on c.org_id=cc.org_id and c.id=cc.course_id where cc.org_id=new.org_id and cc.class_id=new.id and c.restrict_teachers;
 if v_course is not null and not exists(select 1 from public.operational_course_teachers t
  where t.org_id=new.org_id and t.course_id=v_course and t.teacher_id=new.teacher_id) then
  raise exception 'Teacher not eligible for course' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function public.guard_class_teacher_course() from public,anon,authenticated,service_role;
-- Only a change to a non-NULL teacher is checked: clearing the teacher, or saving the class form with the same
-- teacher, takes no lock and cannot be refused here.
create trigger guard_class_teacher_course before update of teacher_id on public.classes
 for each row when (new.teacher_id is not null and new.teacher_id is distinct from old.teacher_id)
 execute function public.guard_class_teacher_course();
