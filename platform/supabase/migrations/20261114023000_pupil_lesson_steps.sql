-- T2 P7 Classroom Today, part 4: the live roster step (split with Claude 14 Nov 01:54 / 01:56).
-- pupil_lesson_steps(p_session): where each pupil on today's list is in their lesson now, for the teacher or an admin.
-- Who may ask: the same as classroom_today (the class's teacher, a teacher of the class, or an admin of the school).
-- Who is on the list: the same as classroom_today (members by the end of the meeting, plus make-up visitors of the
-- report it shows), each once. The step itself comes from Claude's lesson_steps_for (service only), called here as
-- the owner. Read only: it writes nothing and never touches XP.
create function public.pupil_lesson_steps(p_session uuid)
returns table(student_id uuid,lesson_id uuid,step integer,steps integer,updated_at timestamptz)
language plpgsql stable security definer set search_path=pg_catalog as $$
#variable_conflict use_column
declare s public.sessions; can_teach boolean; v_log uuid; pupils uuid[];
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org();
 can_teach:=s.id is not null and public.has_role('teacher') and (s.teacher_id=auth.uid() or public.teaches_class(s.class_id));
 if s.id is null or not (can_teach or public.has_role('admin')) then
  raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 -- The report classroom_today shows: the caller's own, else the class teacher's.
 select t.id into v_log from public.teaching_logs t where t.session_id=s.id and t.author_id=auth.uid();
 if v_log is null then select t.id into v_log from public.teaching_logs t where t.session_id=s.id and t.author_id=s.teacher_id; end if;
 select coalesce(array_agg(distinct x.sid),'{}'::uuid[]) into pupils from (
  select m.student_id as sid from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at
  union
  select a.student_id from public.attendance a where v_log is not null and a.log_id=v_log and a.visitor) x;
 return query select r.student_id,r.lesson_id,r.step,r.steps,r.updated_at from public.lesson_steps_for(s.org_id,pupils) r;
end $$;
revoke all on function public.pupil_lesson_steps(uuid) from public,anon;
grant execute on function public.pupil_lesson_steps(uuid) to authenticated;
