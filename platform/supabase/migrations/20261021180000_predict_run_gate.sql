-- HKICO disclosure gate (the Owner 21 Oct 17:45, "Replay only after right/Hint 2"; Relief 17:40 P1): a predict step's
-- run (runs '*': the step's own program, whose output IS the answer) went back on every check, so a wrong pick showed
-- the right output and the learner could re-pick it. check_lesson_step now returns '*' only when this answer is right
-- or the learner has opened Hint 2 (lesson_progress.hints_used>=2). A choice's own run (runs-><pick>, the child's
-- program, not the answer) is unchanged. Everything else is 20261016130000's body byte for byte.

create or replace function public.check_lesson_step(p_lesson_id uuid,p_step text,p_answer text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;k public.lesson_step_keys;a public.lesson_step_answers;ok boolean;had boolean;picks text[];given text[];rescue jsonb;begin l:=public.require_learning_lesson(p_lesson_id);
 if p_answer is null or octet_length(p_answer)>4000 then raise exception 'Invalid answer' using errcode='22023';end if;
 select * into k from public.lesson_step_keys where lesson_id=l.id and step=p_step;
 if not found then raise exception 'Unknown step' using errcode='22023';end if;
 if position(':' in p_step)>0 then raise exception 'Unknown step' using errcode='22023';end if;
 ok:=encode(sha256(convert_to(public.normalize_step_answer(p_answer),'UTF8')),'hex')=k.answer_hash;
 perform public.ensure_lesson_progress(l);
 had:=exists(select 1 from public.lesson_step_answers where student_id=auth.uid() and lesson_id=l.id and step=k.step);
 insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,correct,points,first_correct_at,correct_at)
  values(l.org_id,auth.uid(),l.id,k.step,ok,case when ok then k.points else 0 end,case when ok then now() end,case when ok then now() end)
  on conflict(student_id,lesson_id,step) do update set tries=lesson_step_answers.tries+1,correct=lesson_step_answers.correct or excluded.correct,
   first_correct_at=coalesce(lesson_step_answers.first_correct_at,excluded.first_correct_at),
   correct_at=coalesce(excluded.correct_at,lesson_step_answers.correct_at),updated_at=now()
  returning * into a;
 -- awarded: the points this answer paid (only a first clean answer pays, once).
 -- rescue: a wrong answer from the 2nd try on, in counts and line numbers only (never a right option id or line).
 if not ok and a.tries>=2 then
  if cardinality(k.right_ids)>1 then
   picks:=array(select distinct x from unnest(string_to_array(p_answer,',')) x where x<>'');
   rescue:=jsonb_build_object('right',(select count(*) from unnest(picks) x where x=any(k.right_ids)),
    'wrongIds',coalesce((select jsonb_agg(x order by x) from unnest(picks) x where not x=any(k.right_ids)),'[]'::jsonb),
    'missing',(select count(*) from unnest(k.right_ids) r where not r=any(picks)));
  elsif cardinality(k.right_lines)>0 then
   given:=string_to_array(public.normalize_step_answer(p_answer),E'\n');
   rescue:=jsonb_build_object('line',(select min(n) from generate_series(1,greatest(cardinality(given),cardinality(k.right_lines))) n where given[n] is distinct from k.right_lines[n]),
    'lines',cardinality(k.right_lines));
  end if;
 end if;
 return jsonb_build_object('correct',ok,'awarded',case when ok and not had then a.points else 0 end,'tries',a.tries,'run',coalesce(k.runs->p_answer,case when ok or exists(select 1 from public.lesson_progress r where r.student_id=auth.uid() and r.lesson_id=l.id and r.hints_used>=2) then k.runs->'*' end))
  ||case when rescue is null then '{}'::jsonb else jsonb_build_object('rescue',rescue) end;end $$;
revoke all on function public.check_lesson_step(uuid,text,text) from public,anon;
grant execute on function public.check_lesson_step(uuid,text,text) to authenticated;
