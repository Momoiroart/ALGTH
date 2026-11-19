-- Supplied papers are saved, unsubmitted answer sessions, not executable passing lessons.
-- Zero XP alone does not stop complete_lesson's completion/achievement side effects.
-- Existing lessons retain their existing contract; explicitly unscored sessions fail closed
-- in the shared validator used by both record_lesson_run and complete_lesson.
alter table public.lessons add column completion_enabled boolean not null default true;
-- Empty check IDs are truthful for an ungraded paper. Executable lessons retain the
-- original nonempty-array constraint; never invent a challenge to satisfy it.
alter table public.lessons drop constraint lessons_check_ids_check;
alter table public.lessons add constraint lessons_check_ids_check
 check(jsonb_typeof(check_ids)='array' and (not completion_enabled or jsonb_array_length(check_ids)>0));

create or replace function public.validate_learning_result(p_lesson public.lessons,p_result jsonb) returns boolean language plpgsql stable set search_path=pg_catalog as $$
declare ids jsonb; begin
 if p_lesson.completion_enabled is distinct from true then raise exception 'Lesson does not accept graded results' using errcode='22023'; end if;
 -- The remaining validator is unchanged from 20261016110000_lesson_step_keys.
 if jsonb_typeof(p_result)<>'object' or jsonb_typeof(p_result->'checks')<>'array' or octet_length(p_result::text)>32768 then raise exception 'Invalid check result' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_result->'checks') x where jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'passed') is distinct from 'boolean') then raise exception 'Invalid check values' using errcode='22023'; end if;
 select jsonb_agg(x->>'id' order by x->>'id') into ids from jsonb_array_elements(p_result->'checks') x;
 if ids is distinct from (select jsonb_agg(x#>>'{}' order by x#>>'{}') from jsonb_array_elements(p_lesson.check_ids) x) then raise exception 'Check IDs do not match lesson' using errcode='22023'; end if;
 if p_result ? 'runtimeError' and p_result->'runtimeError'<>'null'::jsonb and jsonb_typeof(p_result->'runtimeError')<>'string' then raise exception 'Invalid runtime error' using errcode='22023'; end if;
 if exists(select 1 from public.lesson_step_keys k where k.lesson_id=p_lesson.id and k.gate and not exists(select 1 from public.lesson_step_answers a where a.student_id=auth.uid() and a.lesson_id=k.lesson_id and a.step=k.step and a.correct_at>=coalesce((select r.retry_started_at from public.lesson_progress r where r.student_id=auth.uid() and r.lesson_id=k.lesson_id),'-infinity'::timestamptz))) then return false; end if;
 return coalesce(p_result->>'runtimeError','')='' and not exists(select 1 from jsonb_array_elements(p_result->'checks') x where not (x->>'passed')::boolean);
 end $$;
