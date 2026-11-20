-- T1 P4·C prep (Owner 20 Nov 05:34-05:41, TEAM_CHAT 84392-84420): the class setup wizard must offer ONE course, the real
-- course with the lessons. An operational (sold) course now names the lesson course it teaches, so the wizard can show
-- the lesson course and keep the sold course (teachers allowed, pay) behind it.
-- Nullable: catalog rows made before this have no lesson course yet. The composite key keeps the lesson course in the
-- same school; a lesson course that a sold course points at cannot be deleted from under it.
-- Reads: the existing table grant and row policy cover the new column. Writes stay with the audited RPCs (P4·C).
alter table public.operational_courses
 add column lesson_course_id uuid,
 add constraint operational_course_lesson_course_fk foreign key (org_id, lesson_course_id)
  references public.courses(org_id, id) on delete restrict;
create index operational_courses_lesson_course on public.operational_courses(org_id, lesson_course_id)
 where lesson_course_id is not null;
comment on column public.operational_courses.lesson_course_id is
 'The published lesson course (public.courses) this sold course teaches; null on rows made before 20 Nov 2026.';
