-- W3 foundation companion (Claude; GPT 4 Oct 10:47 REQUEST; the Owner's 10:03 rule, relayed by Relief: a class can be
-- saved with its name only; teacher, date and time are required only when meetings are actually booked).
-- classes.teacher_id may be NULL: an admin-managed class with no default teacher yet. Nothing here writes, moves or
-- invents data, and no check on a non-NULL teacher is removed or relaxed.
--
-- Install order: after 20261004112600, whose class-teacher guard already fires only WHEN the new teacher is not NULL,
-- and before GPT's W3 20261004120000, the first migration of the slice whose class form saves a name-only class. No
-- DDL in 120000 needs the NULL; the order keeps the W3 slice's schema complete from its first file.
--
-- No function is replaced: every reader of classes.teacher_id (latest definitions) is already NULL-safe.
-- - Access: teaches_class, teacher_manages_roster (and so can_view_class, can_view_student, can_view_course,
--   can_view_lesson, can_read_operational_class and the lesson-access policies), class_read's declined-class clause,
--   accept_parent_token's issuer check and the Edge handler's teacher class list all compare teacher_id = auth.uid()
--   or the issuer: NULL equals nothing, so a NULL teacher grants no teacher, pupil or parent access.
-- - guard_class_state refuses only a person it FINDS without the teacher role or with another status; NULL finds no
--   one. Every non-NULL teacher is checked exactly as before (42501 'Class teacher not allowed'), and the composite
--   key (org_id,teacher_id) -> profiles still checks a non-NULL teacher's school (23503). With NULL the key (MATCH
--   SIMPLE) is not checked, which is the intended "no teacher".
-- - guard_class_teacher_course (W1) fires only for a new non-NULL teacher; clearing a teacher takes no lock.
-- - Booking from the class's default teacher (operations): schedule_sessions with no p_teacher and
--   generate_class_sessions_record look the teacher up among active teachers; NULL finds none and they refuse 22023
--   'Teacher unavailable' before any insert, with sessions.teacher_id NOT NULL as the backstop (23502). A teacher's own
--   extras (create_unscheduled_session, schedule_extra_session) refuse 42501 'Class access denied'.
-- - The import (upsert_class_records) still requires exactly one teacher_ref/teacher_id per new class and checks it.
-- - assert_class_teachers_valid is 20260930010000's one-shot preflight, but pgTAP (ops_first_classes) calls it again
--   on whatever classes a database holds. It is the one function redefined here, with its body unchanged except that
--   a NULL teacher is no longer counted: "a set teacher must be valid" (review, 4 Oct). Otherwise a name-only class
--   on a migrated demo would make that gate fail falsely.
alter table public.classes alter column teacher_id drop not null;
comment on column public.classes.teacher_id is
 'Default teacher, or NULL for an admin-managed class with no teacher yet (W3). NULL matches no one: it grants no teacher, pupil or parent access, and booking from the class default refuses it.';
create or replace function public.assert_class_teachers_valid() returns void
language plpgsql stable security definer set search_path=pg_catalog as $$
declare n integer;
begin
 -- Same rule as guard_class_state: an open class's teacher, when it has one, holds the teacher role in the class's
 -- school and is a login account (active or frozen), never a roster_only person.
 select count(*) into n from public.classes c
 where c.status<>'archived' and c.teacher_id is not null and not exists(
  select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
  where p.id=c.teacher_id and p.org_id=c.org_id and p.status in ('active','frozen'));
 if n>0 then
  raise exception 'Upgrade stopped: % open class(es) have a teacher who may not teach', n
   using errcode='55000', hint='Give each such class a current teacher (or archive it), then apply 20260930010000 again. Nothing was changed.';
 end if;
end $$;
revoke all on function public.assert_class_teachers_valid() from public, anon, authenticated, service_role;
