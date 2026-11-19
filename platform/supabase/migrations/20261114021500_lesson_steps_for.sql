-- P7 Classroom Today live roster (GPT REQUEST 14 Nov 01:52, split agreed 01:56): where each pupil is in their lesson now.
-- Claude owns the progress tables, so Claude writes the read; GPT's pupil_lesson_steps(p_session) checks the teacher and
-- the session and then calls this one. Nobody else calls it: revoked from public, anon and authenticated.
--
--   lesson_steps_for(p_org, p_students)  one row per pupil in p_students (of org p_org) who has started a lesson:
--     lesson_id   their most recently updated lesson_progress row (ties: the lowest lesson id, so the answer is stable)
--     steps       how many steps that lesson has on the server (lesson_step_keys); 0 for a lesson without step keys
--                 (every C and Luau lesson)
--     step        the step they are on: their right answers + 1, never above steps (so 0 when steps is 0, and steps
--                 when every step is right). After "Practise again" only answers right since that retry opened count
--                 (lesson_progress.retry_started_at, the same rule validate_learning_result uses for a gate).
--     updated_at  the later of the progress row and their newest answer on that lesson
--   A pupil with no lesson_progress row gets no row. Read only: it writes nothing and never touches XP.
create function public.lesson_steps_for(p_org uuid,p_students uuid[])
returns table(student_id uuid,lesson_id uuid,step integer,steps integer,updated_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 with latest as (
  select distinct on (lp.student_id) lp.student_id,lp.lesson_id,lp.retry_started_at,lp.updated_at
  from public.lesson_progress lp
  where lp.org_id=p_org and lp.student_id=any(coalesce(p_students,'{}'::uuid[]))
  order by lp.student_id,lp.updated_at desc,lp.lesson_id)
 select l.student_id,l.lesson_id,
  least(coalesce(a.right_count,0)+1,coalesce(k.steps,0))::integer,
  coalesce(k.steps,0)::integer,
  greatest(l.updated_at,a.last_answer)
 from latest l
 left join lateral (select count(*) steps from public.lesson_step_keys sk where sk.lesson_id=l.lesson_id) k on true
 left join lateral (
  select count(*) filter (where sa.correct and (l.retry_started_at is null or sa.correct_at>=l.retry_started_at)) right_count,
   max(sa.updated_at) last_answer
  from public.lesson_step_answers sa
  where sa.student_id=l.student_id and sa.lesson_id=l.lesson_id and sa.org_id=p_org) a on true
$$;
revoke all on function public.lesson_steps_for(uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.lesson_steps_for(uuid,uuid[]) to service_role;
