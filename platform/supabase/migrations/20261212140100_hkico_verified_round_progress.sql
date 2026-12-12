-- Wave 2 / completion for the seven marked HKICO papers only.
-- Preserve the finish RPC, scope, lock, score and response from 20261119000000.
-- Add progress only on the open-to-finished transition. No historical backfill,
-- change to keys, XP, grants on tables, or changes to the generic lesson validator.
create or replace function public.finish_test_round(p_lesson_id uuid,p_class_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare s public.restricted_lesson_scopes;r public.restricted_test_rounds;has_round boolean;n_keys int;begin
 s:=public.restricted_test_scope(p_class_id,p_lesson_id);
 if s.id is null then raise exception 'Test not open' using errcode='42501';end if;
 n_keys:=public.restricted_test_marked(s.lesson_id,s.content_version);
 if n_keys=0 then raise exception 'Test not marked' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':'||s.lesson_id::text,0));
 select * into r from public.restricted_test_rounds
  where student_id=auth.uid() and lesson_id=s.lesson_id and content_version=s.content_version
  order by round desc limit 1;
 has_round:=found;
 if not has_round then
  -- Finishing with no answer at all still gives a round, scored 0 (unanswered = wrong).
  insert into public.restricted_test_rounds(org_id,student_id,lesson_id,content_version,round,total)
   values(s.org_id,auth.uid(),s.lesson_id,s.content_version,
    coalesce((select max(x.round) from public.restricted_test_rounds x where x.student_id=auth.uid() and x.lesson_id=s.lesson_id),0)+1,n_keys)
   returning * into r;
 end if;
 if r.finished_at is null then
  update public.restricted_test_rounds set finished_at=now(),
   score=(select count(*)::int from public.restricted_test_answers x
          where x.student_id=r.student_id and x.lesson_id=r.lesson_id and x.round=r.round and x.correct)
   where student_id=r.student_id and lesson_id=r.lesson_id and round=r.round;

  -- A score (even zero) is independent of completion. Every step must have its
  -- own locked answer in this round, including steps excluded from the score.
  -- Blockly 6 and Python 7 only save answers. Legacy Scratch 6/7 are not here.
  if has_round and r.org_id=s.org_id and r.total=n_keys
     and s.course_id='d1000000-0000-4000-8000-000000000031'
     and s.course_version_id='d1000000-0000-4000-8000-000000000131'
     and s.content_version='hkico-papers-2026-12-v1'
     and exists (
       select 1 from public.lessons l
       join public.course_versions v on v.org_id=l.org_id and v.course_id=l.course_id and v.id=s.course_version_id
       join (values
         ('f1810000-0000-4000-8000-000000001004'::uuid,'hkico-scratch-set4-final'),
         ('f1810000-0000-4000-8000-000000001008'::uuid,'hkico-scratch-set8-final'),
         ('f1810000-0000-4000-8000-000000001009'::uuid,'hkico-scratch-set9-final'),
         ('f1810000-0000-4000-8000-000000002004'::uuid,'hkico-blockly-set4-final'),
         ('f1810000-0000-4000-8000-000000002005'::uuid,'hkico-blockly-set5-final'),
         ('f1810000-0000-4000-8000-000000003004'::uuid,'hkico-python-set4-final'),
         ('f1810000-0000-4000-8000-000000003005'::uuid,'hkico-python-set5-final')
       ) as paper(id,slug) on paper.id=l.id and paper.slug=l.slug
       where l.org_id=s.org_id and l.course_id=s.course_id and l.id=r.lesson_id
         and l.content_version=r.content_version and v.version=s.content_version
         and l.kind='trace' and not l.completion_enabled and l.xp_reward=0
     )
     and exists (
       -- Keys are unique per version/step. Answers are unique per pupil, lesson,
       -- round and step. A missing step cannot be replaced by a different one.
       select 1 from public.restricted_test_keys k
       left join public.restricted_test_answers a on a.student_id=r.student_id
         and a.lesson_id=k.lesson_id and a.round=r.round and a.step=k.step
       where k.org_id=r.org_id and k.lesson_id=r.lesson_id and k.content_version=r.content_version
       having count(*)>0 and max(k.step)=count(*) and count(a.step)=count(*)
         and count(a.correct)=r.total and bool_and((a.correct is null)=(k.right_id is null))
         and count(*)=(select count(*) from public.restricted_test_answers x
           where x.student_id=r.student_id and x.lesson_id=r.lesson_id and x.round=r.round)
     ) then
   insert into public.lesson_progress as lp(org_id,student_id,lesson_id,content_version,status,completed_at)
    values(r.org_id,r.student_id,r.lesson_id,r.content_version,'completed',now())
   on conflict(student_id,lesson_id) do update
    set status='completed',completed_at=coalesce(lp.completed_at,now()),updated_at=now()
    where lp.org_id=excluded.org_id and lp.content_version=excluded.content_version
      and (lp.status<>'completed' or lp.completed_at is null);
  end if;
 end if;
 return public.restricted_test_state(auth.uid(),s.lesson_id,s.content_version);
end $$;
revoke all on function public.finish_test_round(uuid,uuid) from public,anon;
grant execute on function public.finish_test_round(uuid,uuid) to authenticated;
