-- POSN Python B3: the server holds a coding lesson's test cases (the Owner 16 Oct 07:22: "the server checks every point
-- it awards"). Each case is a gate step 'case-<n>' in lesson_step_keys: the sha-256 of its normalised expected output
-- (answer_hash, as 20261016110000), its input, and visible (an example the child sees in the lesson). Hidden cases'
-- inputs reach the child's browser only at Check time (code_case_inputs) and never their expected output; right_lines
-- exist only for visible cases. The coding lesson's programs run in the child's browser (Pyodide); the server judges the
-- outputs.
--
--   code_case_inputs   every case of the lesson with an input (visible and hidden: the lesson passes only when every
--                      gate step is right, so all of them are run), as [{id, input, visible}]; input is the case's
--                      input lines joined by \n.
--   check_code_cases   one Check: the output of every case, judged like check_lesson_step (normalise, hash, compare); a
--                      case that stopped with an error or ran too long is not right. Each case's lesson_step_answers row
--                      gets its try; its points are paid once, for a first clean answer only. correct_at is set only on
--                      a Check where every case is right, so the gate (validate_learning_result) needs one program that
--                      passes all cases since the open retry, never a patchwork of Checks. A wrong visible case gets a
--                      rescue {line (first different line), lines (how many the right output has)}; a hidden one says
--                      only passed false. The lesson's non-gate step 'how' (the "Show me how" model program) gets a try
--                      on every Check, so reveal_lesson_step's 3-try rule opens it after 3 Checks.
--   start_lesson_retry byte for byte as 20261005140000 with its one kind condition widened: a coding lesson
--                      (lessons.kind 'pycode') opens a retry too.
-- Grants as the existing learning RPCs: no public or anon, execute for authenticated.
alter table public.lesson_step_keys
 add column input text check(octet_length(input)<=4000),
 add column visible boolean not null default false,
 add constraint lesson_step_keys_hidden_lines check(input is null or visible or cardinality(right_lines)=0);

create function public.code_case_inputs(p_lesson_id uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.lessons;begin l:=public.require_learning_lesson(p_lesson_id);
 return coalesce((select jsonb_agg(jsonb_build_object('id',k.step,'input',k.input,'visible',k.visible) order by k.visible desc,length(k.step),k.step)
  from public.lesson_step_keys k where k.lesson_id=l.id and k.input is not null),'[]'::jsonb);end $$;
revoke all on function public.code_case_inputs(uuid) from public,anon;
grant execute on function public.code_case_inputs(uuid) to authenticated;

create function public.check_code_cases(p_lesson_id uuid,p_code text,p_outputs jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r record;a public.lesson_step_answers;ok boolean;allok boolean;had boolean;given text[];rescue jsonb;cases jsonb:='[]'::jsonb;awarded integer:=0;begin l:=public.require_learning_lesson(p_lesson_id);
 if p_code is null or octet_length(p_code)>50000 then raise exception 'Invalid program' using errcode='22023';end if;
 if jsonb_typeof(p_outputs) is distinct from 'array' or jsonb_array_length(p_outputs)>50 or octet_length(p_outputs::text)>1048576 then raise exception 'Invalid outputs' using errcode='22023';end if;
 if exists(select 1 from jsonb_array_elements(p_outputs) x where jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'out') is distinct from 'string' or octet_length(x->>'out')>65536) then raise exception 'Invalid outputs' using errcode='22023';end if;
 if not exists(select 1 from public.lesson_step_keys where lesson_id=l.id and input is not null) then raise exception 'Not a coding lesson' using errcode='22023';end if;
 -- Exactly the lesson's cases, each once: no unknown id, none missing, no repeat.
 if (select array_agg(x->>'id' order by x->>'id') from jsonb_array_elements(p_outputs) x) is distinct from (select array_agg(step order by step) from public.lesson_step_keys where lesson_id=l.id and input is not null) then raise exception 'Cases do not match lesson' using errcode='22023';end if;
 perform public.ensure_lesson_progress(l);
 -- ok per case: printed exactly the expected output, with no error and inside the time limit.
 for r in select c.*,bool_and(c.ok) over () as allok from (select k.step,k.points,k.visible,k.right_lines,x->>'out' as out,
   coalesce(x->>'error','')='' and coalesce(x->>'timedOut','false')<>'true' and encode(sha256(convert_to(public.normalize_step_answer(x->>'out'),'UTF8')),'hex')=k.answer_hash as ok
  from jsonb_array_elements(p_outputs) x join public.lesson_step_keys k on k.lesson_id=l.id and k.step=x->>'id') c order by c.visible desc,length(c.step),c.step loop
  ok:=r.ok;allok:=r.allok;rescue:=null;
  had:=exists(select 1 from public.lesson_step_answers where student_id=auth.uid() and lesson_id=l.id and step=r.step);
  insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,correct,points,first_correct_at,correct_at)
   values(l.org_id,auth.uid(),l.id,r.step,ok,case when ok then r.points else 0 end,case when ok then now() end,case when allok then now() end)
   on conflict(student_id,lesson_id,step) do update set tries=lesson_step_answers.tries+1,correct=lesson_step_answers.correct or excluded.correct,
    first_correct_at=coalesce(lesson_step_answers.first_correct_at,excluded.first_correct_at),
    correct_at=coalesce(excluded.correct_at,lesson_step_answers.correct_at),updated_at=now()
   returning * into a;
  if ok and not had then awarded:=awarded+a.points;end if;
  -- rescue: a wrong visible case only, in line numbers (never a right line); a hidden case says only passed false.
  if not ok and r.visible and cardinality(r.right_lines)>0 then
   given:=string_to_array(public.normalize_step_answer(r.out),E'\n');
   rescue:=jsonb_strip_nulls(jsonb_build_object('line',(select min(n) from generate_series(1,greatest(cardinality(given),cardinality(r.right_lines))) n where given[n] is distinct from r.right_lines[n]),
    'lines',cardinality(r.right_lines)));
  end if;
  cases:=cases||jsonb_build_array(jsonb_build_object('id',r.step,'passed',ok,'visible',r.visible)||case when rescue is null then '{}'::jsonb else jsonb_build_object('rescue',rescue) end);
 end loop;
 if exists(select 1 from public.lesson_step_keys where lesson_id=l.id and step='how' and not gate) then
  insert into public.lesson_step_answers(org_id,student_id,lesson_id,step) values(l.org_id,auth.uid(),l.id,'how')
   on conflict(student_id,lesson_id,step) do update set tries=lesson_step_answers.tries+1,updated_at=now();
 end if;
 return jsonb_build_object('correct',allok,'awarded',awarded,'cases',cases);end $$;
revoke all on function public.check_code_cases(uuid,text,jsonb) from public,anon;
grant execute on function public.check_code_cases(uuid,text,jsonb) to authenticated;

create or replace function public.start_lesson_retry(p_lesson_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;begin l:=public.require_learning_lesson(p_lesson_id);
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if not found or r.completed_at is null or l.kind not in ('trace','pycode') then raise exception 'A completed written-test lesson is required' using errcode='22023';end if;
 update public.lesson_progress set retry_started_at=now(),retry_attempts=r.attempts,retry_revealed=false,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;
revoke all on function public.start_lesson_retry(uuid) from public,anon;
grant execute on function public.start_lesson_retry(uuid) to authenticated;
