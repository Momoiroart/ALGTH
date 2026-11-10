-- 14a "Show to the class" (the Owner 10 Nov 07:00: 27a the class view shows the lesson and how many finished each step;
-- 28a hide the counts under 4 pupils). Plan: docs/proposals/2026-11-10-gpt-q14-teacher-admin-amend.md G-14a-2/3/4.
--
-- class_step_counts(p_session_id) is the one read behind the projector view. It returns
--   { lesson_id, class_size, hidden, steps: [{ step_id, finished }] }
-- and nothing else: no pupil id, no name, no answer, no time.
--   who        only the class's own teacher (teaches_class: the teacher role, this class, the date-effective teacher).
--              An admin role alone is refused: this is a teaching view. Every refusal, an unknown meeting included,
--              is the same 42501, so a caller learns nothing about meetings that are not theirs.
--   lesson     the meeting's lesson is the class's latest open lesson at the meeting's start: class_lesson_access
--              state 'open' with open_at null or at/before starts_at, the latest open_at first, then the furthest
--              module and lesson. null when the class has no open lesson (the Today button is hidden then).
--   class_size every pupil on the class roster (class_members), roster-only pupils included.
--   hidden     class_size < 4. Then steps is [] from here: no count leaves the database (28a). lesson_id and
--              class_size still come back, so the view can show the lesson's steps and say why there are no counts.
--   steps      one row per step of the lesson that the server checks (lesson_step_keys), keyed by the step id
--              without its ':case-n' / ':how' part. Reading steps with no key have no row. finished counts the
--              pupils on the roster who finished the step, with no split between done, solved and shown:
--              a plain step's answer is right (a shown answer is marked right, 20261026230000), or a code step
--              has every case right or its ':how' row right (all cases at once, or shown). A right answer stays
--              finished after "Practise again".
create function public.class_step_counts(p_session_id uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare s public.sessions; v_lesson uuid; v_size integer; v_steps jsonb;
begin
 select * into s from public.sessions where id=p_session_id and org_id=public.current_org();
 if not found or not public.teaches_class(s.class_id) then raise exception 'Not allowed' using errcode='42501'; end if;
 select count(*)::integer into v_size from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id;
 select a.lesson_id into v_lesson from public.class_lesson_access a
  join public.lessons l on l.org_id=a.org_id and l.id=a.lesson_id
  join public.modules d on d.org_id=l.org_id and d.course_id=l.course_id and d.id=l.module_id
  where a.org_id=s.org_id and a.class_id=s.class_id and a.state='open' and (a.open_at is null or a.open_at<=s.starts_at)
  order by coalesce(a.open_at,'-infinity'::timestamptz) desc, d.sort_order desc, l.sort_order desc, a.lesson_id
  limit 1;
 if v_lesson is null or v_size<4 then
  return jsonb_build_object('lesson_id',v_lesson,'class_size',v_size,'hidden',v_size<4,'steps','[]'::jsonb);
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('step_id',b.step_id,'finished',b.finished) order by b.step_id),'[]'::jsonb) into v_steps
 from (
  select t.step_id,(select count(*)::integer from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and (
    exists(select 1 from public.lesson_step_answers x where x.student_id=m.student_id and x.lesson_id=v_lesson and x.step=t.step_id||':how' and x.correct)
    or not exists(select 1 from public.lesson_step_keys k where k.lesson_id=v_lesson and k.step !~ ':how$' and split_part(k.step,':',1)=t.step_id
     and not exists(select 1 from public.lesson_step_answers x where x.student_id=m.student_id and x.lesson_id=v_lesson and x.step=k.step and x.correct))
   )) as finished
  from (select distinct split_part(k.step,':',1) as step_id from public.lesson_step_keys k where k.lesson_id=v_lesson and k.step !~ ':how$') t
 ) b;
 return jsonb_build_object('lesson_id',v_lesson,'class_size',v_size,'hidden',false,'steps',v_steps);
end $$;
revoke all on function public.class_step_counts(uuid) from public,anon;
grant execute on function public.class_step_counts(uuid) to authenticated;
