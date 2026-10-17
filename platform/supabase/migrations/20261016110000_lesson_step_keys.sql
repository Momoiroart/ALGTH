-- fastx phase 1 (the Owner 16 Oct 07:22: "the server checks every point it awards"; Relief 07:26 conditions 2 and 3):
-- a Python step lesson checks each step's answer on the server. The client gets option ids and texts but never which
-- one is right; the right answer exists only as a hash in lesson_step_keys, which no student can read.
--
--   lesson_step_keys     per lesson step: sha-256 of the normalised right answer, its practice points, gate (the
--                        challenge: the lesson passes only when it is answered right) and runs: the recorded CPython
--                        run of each choice ('*': the step's own program, for a predict step), so the server hands back
--                        the run of exactly the child's pick and the app bundle never holds outputs. service_role only: no policy,
--                        no grant to anon or authenticated, so it is read only inside the SECURITY DEFINER RPC below.
--   lesson_step_answers  a learner's own answers, one row per step. Points are paid once and only for a first clean
--                        answer (right on the first try); a later right answer pays nothing (Relief 07:57 #4). correct_at
--                        is the latest right answer: a gate counts only if answered right since the open retry began
--                        (lesson_progress.retry_started_at), so Practise again needs the challenge again (#3, #6). Rows go
--                        with the pupil (on delete cascade, so purge_roster_pupil's FK pin is unchanged, #1). Learners and
--                        staff read it like lesson_progress.
--   check_lesson_step    the step check: the answer is normalised (CRLF -> LF, trailing newlines dropped; spaces are
--                        kept, they are part of printed output) and its hash compared with the key.
--                        From the 2nd try on a step a wrong answer also gets a rescue (Relief's clarity list 16 Oct
--                        §4), never a right answer: a choice step with several right ids (right_ids) counts the
--                        child's own ticks {right, wrongIds (the child's ticks that are wrong), missing}; a console step
--                        (right_lines: the normalised right output by line) names {line (1-based first mismatch), lines}.
--   validate_learning_result  byte for byte as 20260926020000, plus one line: a lesson's gate steps must be answered
--                        right on the server before its result can pass. Lessons with no step keys (every C and Luau
--                        lesson) are unchanged. record_lesson_run and complete_lesson both read it, so a crafted
--                        passed:true no longer passes a step lesson.
-- Practice points stay in lesson_step_answers: the XP ledger keeps its one completion award per lesson, unchanged.
create table public.lesson_step_keys(
 lesson_id uuid not null references public.lessons(id) on delete cascade,
 step text not null check(step ~ '^[a-z0-9-]{1,40}$'),
 answer_hash text not null check(answer_hash ~ '^[0-9a-f]{64}$'),
 points integer not null default 0 check(points between 0 and 20),
 gate boolean not null default false,
 runs jsonb not null default '{}'::jsonb check(jsonb_typeof(runs)='object' and octet_length(runs::text)<=16384),
 right_ids text[] not null default '{}' check(cardinality(right_ids)<=20),
 right_lines text[] not null default '{}' check(cardinality(right_lines)<=200),
 primary key(lesson_id,step));
alter table public.lesson_step_keys enable row level security;
revoke all on public.lesson_step_keys from public,anon,authenticated;
grant all on public.lesson_step_keys to service_role;

create table public.lesson_step_answers(
 org_id uuid not null,
 student_id uuid not null,
 lesson_id uuid not null,
 step text not null,
 tries integer not null default 1 check(tries>=1),
 correct boolean not null default false,
 points integer not null default 0 check(points between 0 and 20),
 first_correct_at timestamptz,
 correct_at timestamptz,
 revealed boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key(student_id,lesson_id,step),
 foreign key(org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade,
 foreign key(org_id,lesson_id) references public.lessons(org_id,id) on delete cascade,
 foreign key(lesson_id,step) references public.lesson_step_keys(lesson_id,step) on delete cascade);
alter table public.lesson_step_answers enable row level security;
create policy visible_student on public.lesson_step_answers for select to authenticated using(org_id=public.current_org() and public.can_view_student(student_id));
revoke all on public.lesson_step_answers from public,anon,authenticated;
grant select on public.lesson_step_answers to authenticated;
grant all on public.lesson_step_answers to service_role;

create function public.normalize_step_answer(p_answer text) returns text language sql immutable set search_path=pg_catalog as $$
 select rtrim(replace(p_answer,E'\r\n',E'\n'),E'\n') $$;
revoke all on function public.normalize_step_answer(text) from public,anon;
grant execute on function public.normalize_step_answer(text) to authenticated;

create function public.check_lesson_step(p_lesson_id uuid,p_step text,p_answer text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;k public.lesson_step_keys;a public.lesson_step_answers;ok boolean;had boolean;picks text[];given text[];rescue jsonb;begin l:=public.require_learning_lesson(p_lesson_id);
 if p_answer is null or octet_length(p_answer)>4000 then raise exception 'Invalid answer' using errcode='22023';end if;
 select * into k from public.lesson_step_keys where lesson_id=l.id and step=p_step;
 if not found then raise exception 'Unknown step' using errcode='22023';end if;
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
revoke all on function public.check_lesson_step(uuid,text,text) from public,anon;
grant execute on function public.check_lesson_step(uuid,text,text) to authenticated;

-- "Show me how" (the Owner 16 Oct 11:47: "Yes, half points"): after 3 tries on a Learn or Practise step (never a gate),
-- the server hands back the right answer (choice: the right ids; console: the right lines), marks the step shown and
-- right, and pays half its practice points once (nothing if the step had already paid). In a Practise-again round (the
-- lesson completed and a retry open) it also sets lesson_progress.retry_revealed, as hint 3 does in use_lesson_hint, so
-- the retry is no longer clean.
create function public.reveal_lesson_step(p_lesson_id uuid,p_step text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;k public.lesson_step_keys;a public.lesson_step_answers;r public.lesson_progress;paid boolean;begin l:=public.require_learning_lesson(p_lesson_id);
 select * into k from public.lesson_step_keys where lesson_id=l.id and step=p_step;
 if not found or k.gate then raise exception 'Unknown step' using errcode='22023';end if;
 -- The learner's lesson_progress row first, under lock (use_lesson_hint's order), then the step's answer row.
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 select * into a from public.lesson_step_answers where student_id=auth.uid() and lesson_id=l.id and step=k.step for update;
 if not found or a.tries<3 then raise exception 'Not available yet' using errcode='22023';end if;
 paid:=a.correct;
 update public.lesson_step_answers set revealed=true,correct=true,points=case when correct then points else k.points/2 end,
  first_correct_at=coalesce(first_correct_at,now()),correct_at=coalesce(correct_at,now()),updated_at=now()
  where student_id=auth.uid() and lesson_id=l.id and step=k.step returning * into a;
 if r.completed_at is not null and r.retry_started_at is not null then update public.lesson_progress set retry_revealed=true,updated_at=now() where student_id=auth.uid() and lesson_id=l.id;end if;
 return jsonb_build_object('awarded',case when paid then 0 else a.points end,
  'answer',case when cardinality(k.right_ids)>0 then to_jsonb(k.right_ids) else to_jsonb(k.right_lines) end);end $$;
revoke all on function public.reveal_lesson_step(uuid,text) from public,anon;
grant execute on function public.reveal_lesson_step(uuid,text) to authenticated;

create or replace function public.validate_learning_result(p_lesson public.lessons,p_result jsonb) returns boolean language plpgsql stable set search_path=pg_catalog as $$
declare ids jsonb; begin
 if jsonb_typeof(p_result)<>'object' or jsonb_typeof(p_result->'checks')<>'array' or octet_length(p_result::text)>32768 then raise exception 'Invalid check result' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_result->'checks') x where jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'passed') is distinct from 'boolean') then raise exception 'Invalid check values' using errcode='22023'; end if;
 select jsonb_agg(x->>'id' order by x->>'id') into ids from jsonb_array_elements(p_result->'checks') x;
 if ids is distinct from (select jsonb_agg(x#>>'{}' order by x#>>'{}') from jsonb_array_elements(p_lesson.check_ids) x) then raise exception 'Check IDs do not match lesson' using errcode='22023'; end if;
 if p_result ? 'runtimeError' and p_result->'runtimeError'<>'null'::jsonb and jsonb_typeof(p_result->'runtimeError')<>'string' then raise exception 'Invalid runtime error' using errcode='22023'; end if;
 if exists(select 1 from public.lesson_step_keys k where k.lesson_id=p_lesson.id and k.gate and not exists(select 1 from public.lesson_step_answers a where a.student_id=auth.uid() and a.lesson_id=k.lesson_id and a.step=k.step and a.correct_at>=coalesce((select r.retry_started_at from public.lesson_progress r where r.student_id=auth.uid() and r.lesson_id=k.lesson_id),'-infinity'::timestamptz))) then return false; end if;
 return coalesce(p_result->>'runtimeError','')='' and not exists(select 1 from jsonb_array_elements(p_result->'checks') x where not (x->>'passed')::boolean);
 end $$;
