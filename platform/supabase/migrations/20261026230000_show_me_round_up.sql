-- Q-O14-1 (the Owner 26 Oct 21:57, "b"): "Show me how" pays half a step's practice points rounded UP, so a 1-point step
-- (the Blockly order and swap steps) pays 1, not 0. 20261016110000's reveal_lesson_step otherwise unchanged.
create or replace function public.reveal_lesson_step(p_lesson_id uuid,p_step text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;k public.lesson_step_keys;a public.lesson_step_answers;r public.lesson_progress;paid boolean;begin l:=public.require_learning_lesson(p_lesson_id);
 select * into k from public.lesson_step_keys where lesson_id=l.id and step=p_step;
 if not found or k.gate then raise exception 'Unknown step' using errcode='22023';end if;
 -- The learner's lesson_progress row first, under lock (use_lesson_hint's order), then the step's answer row.
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 select * into a from public.lesson_step_answers where student_id=auth.uid() and lesson_id=l.id and step=k.step for update;
 if not found or a.tries<3 then raise exception 'Not available yet' using errcode='22023';end if;
 paid:=a.correct;
 update public.lesson_step_answers set revealed=true,correct=true,points=case when correct then points else (k.points+1)/2 end,
  first_correct_at=coalesce(first_correct_at,now()),correct_at=coalesce(correct_at,now()),updated_at=now()
  where student_id=auth.uid() and lesson_id=l.id and step=k.step returning * into a;
 if r.completed_at is not null and r.retry_started_at is not null then update public.lesson_progress set retry_revealed=true,updated_at=now() where student_id=auth.uid() and lesson_id=l.id;end if;
 return jsonb_build_object('awarded',case when paid then 0 else a.points end,
  'answer',case when cardinality(k.right_ids)>0 then to_jsonb(k.right_ids) else to_jsonb(k.right_lines) end);end $$;
revoke all on function public.reveal_lesson_step(uuid,text) from public,anon;
grant execute on function public.reveal_lesson_step(uuid,text) to authenticated;
