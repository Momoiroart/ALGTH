-- POSN Python CP-A (the plan in TEAM_CHAT 16 Oct 20:53, Relief OK 20:54): the server holds the test cases of a
-- lesson's code steps (the Owner 16 Oct 07:22: "the server checks every point it awards"). A Python lesson is a step
-- lesson (lessons.kind 'trace') whose steps are choice or console steps (20261016110000) and code steps (fix, write).
-- A code step <step> keeps its cases as gate rows '<step>:case-<n>' in lesson_step_keys: the sha-256 of the case's
-- normalised expected output (answer_hash, as 20261016110000), its input, and visible (an example the child sees in
-- the lesson). Its "Show me how" model program is the non-gate row '<step>:how' (its points are chosen by the build;
-- the server only stores them). A case's expected output never leaves the server (right_lines exist only for visible
-- cases). A hidden case's input is not secret from the learner: code_case_inputs hands it to any enrolled learner
-- whenever they call it; the app only shows it at Check time. The programs run in the child's browser (Pyodide); the
-- server judges the outputs.
--
--   lesson_step_keys   a step id may end in one ':case-<n>' (n 1-99) or ':how'; a row with an input is a gate and a
--                      case row '<step>:case-<n>'.
--   code_case_inputs   every case of ONE code step (visible and hidden: the lesson passes only when every gate row is
--                      right, so all of them are run), as [{id, input, visible}] in case-number order. id is the
--                      'case-<n>' part only (the caller names the step); input is the case's input lines joined by \n.
--                      Any enrolled learner may call it at any time (no Check needed). A step with no cases: [].
--   check_code_cases   one Check of ONE code step: the output of every case of that step (ids 'case-<n>', exactly
--                      that step's cases, each once), judged like check_lesson_step (normalise, hash, compare); a case
--                      that stopped with an error or ran too long is not right. Each case's lesson_step_answers row
--                      gets its try; its points are paid once, for a first clean answer only. correct_at is set only
--                      on a Check where every case of that step is right, so the gate (validate_learning_result) needs
--                      one program that passes all of a step's cases since the open retry, never a patchwork of
--                      Checks. A wrong visible case gets a rescue {line (first different line), lines (how many the
--                      right output has)}; a hidden one says only passed false. The step's '<step>:how' row gets a try
--                      on every Check, so reveal_lesson_step's 3-try rule opens it after 3 Checks, and is marked right
--                      by an all-right Check, so a reveal after the step's cases all passed pays nothing. A step with
--                      no cases: 'Not a code step'. p_code is size-checked and then discarded: the program is not stored.
--   check_lesson_step  as 20261016110000 plus one guard: a step id with ':' (a case or a how row) has no one-step
--                      check, so a case cannot be passed on its own and a how row gets no tries outside a Check. The
--                      lesson's other steps (the challenge) are checked as before.
-- reveal_lesson_step and validate_learning_result are unchanged: a how row is a non-gate (revealable after 3 tries),
-- every case row is a gate (needed for the result to pass). start_lesson_retry is unchanged: a Python lesson is kind
-- 'trace', which 20261005140000 already retries.
-- Grants as the existing learning RPCs: no public or anon, execute for authenticated.
alter table public.lesson_step_keys
 drop constraint lesson_step_keys_step_check,
 add constraint lesson_step_keys_step_form check(step ~ '^[a-z0-9-]{1,40}(:(case-[1-9][0-9]?|how))?$'),
 add column input text check(octet_length(input)<=4000),
 add column visible boolean not null default false,
 add constraint lesson_step_keys_hidden_lines check(input is null or visible or cardinality(right_lines)=0),
 -- a case row has an input and is a gate, and only case rows have inputs; a :how row is never a gate (nothing could set it right)
 add constraint lesson_step_keys_input_gate check((input is not null) = (step ~ ':case-[1-9][0-9]?$') and (input is null or gate) and (step !~ ':how$' or not gate));

create function public.code_case_inputs(p_lesson_id uuid,p_step text) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.lessons;begin l:=public.require_learning_lesson(p_lesson_id);
 return coalesce((select jsonb_agg(jsonb_build_object('id',split_part(k.step,':',2),'input',k.input,'visible',k.visible) order by substring(k.step from ':case-([0-9]+)$')::integer)
  from public.lesson_step_keys k where k.lesson_id=l.id and split_part(k.step,':',1)=p_step and k.input is not null),'[]'::jsonb);end $$;
revoke all on function public.code_case_inputs(uuid,text) from public,anon;
grant execute on function public.code_case_inputs(uuid,text) to authenticated;

create function public.check_code_cases(p_lesson_id uuid,p_step text,p_code text,p_outputs jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r record;a public.lesson_step_answers;ok boolean;allok boolean;had boolean;given text[];rescue jsonb;cases jsonb:='[]'::jsonb;awarded integer:=0;begin l:=public.require_learning_lesson(p_lesson_id);
 -- p_code: size-checked only, then discarded (not stored).
 if p_code is null or octet_length(p_code)>50000 then raise exception 'Invalid program' using errcode='22023';end if;
 if jsonb_typeof(p_outputs) is distinct from 'array' or jsonb_array_length(p_outputs)>50 or octet_length(p_outputs::text)>1048576 then raise exception 'Invalid outputs' using errcode='22023';end if;
 if exists(select 1 from jsonb_array_elements(p_outputs) x where jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'out') is distinct from 'string' or octet_length(x->>'out')>65536) then raise exception 'Invalid outputs' using errcode='22023';end if;
 if not exists(select 1 from public.lesson_step_keys where lesson_id=l.id and split_part(step,':',1)=p_step and input is not null) then raise exception 'Not a code step' using errcode='22023';end if;
 -- Exactly this step's cases ('case-<n>'), each once: no unknown id, none missing, no repeat.
 if (select array_agg(x->>'id' order by x->>'id') from jsonb_array_elements(p_outputs) x) is distinct from (select array_agg(split_part(step,':',2) order by split_part(step,':',2)) from public.lesson_step_keys where lesson_id=l.id and split_part(step,':',1)=p_step and input is not null) then raise exception 'Cases do not match step' using errcode='22023';end if;
 perform public.ensure_lesson_progress(l);
 -- ok per case: printed exactly the expected output, with no error and inside the time limit.
 for r in select c.*,bool_and(c.ok) over () as allok from (select k.step,x->>'id' as id,k.points,k.visible,k.right_lines,x->>'out' as out,
   coalesce(x->>'error','')='' and coalesce(x->>'timedOut','false')<>'true' and encode(sha256(convert_to(public.normalize_step_answer(x->>'out'),'UTF8')),'hex')=k.answer_hash as ok
  from jsonb_array_elements(p_outputs) x join public.lesson_step_keys k on k.lesson_id=l.id and k.step=p_step||':'||(x->>'id')) c order by substring(c.step from ':case-([0-9]+)$')::integer loop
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
  cases:=cases||jsonb_build_array(jsonb_build_object('id',r.id,'passed',ok,'visible',r.visible)||case when rescue is null then '{}'::jsonb else jsonb_build_object('rescue',rescue) end);
 end loop;
 if exists(select 1 from public.lesson_step_keys where lesson_id=l.id and step=p_step||':how' and not gate) then
  insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,correct) values(l.org_id,auth.uid(),l.id,p_step||':how',allok)
   on conflict(student_id,lesson_id,step) do update set tries=lesson_step_answers.tries+1,correct=lesson_step_answers.correct or excluded.correct,updated_at=now();
 end if;
 return jsonb_build_object('correct',allok,'awarded',awarded,'cases',cases);end $$;
revoke all on function public.check_code_cases(uuid,text,text,jsonb) from public,anon;
grant execute on function public.check_code_cases(uuid,text,text,jsonb) to authenticated;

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
 return jsonb_build_object('correct',ok,'awarded',case when ok and not had then a.points else 0 end,'tries',a.tries,'run',coalesce(k.runs->p_answer,k.runs->'*'))
  ||case when rescue is null then '{}'::jsonb else jsonb_build_object('rescue',rescue) end;end $$;
