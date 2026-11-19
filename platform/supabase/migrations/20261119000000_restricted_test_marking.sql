-- Scored restricted full tests (OWNER APPROVAL 2026-11-18 23:12). Claude's learning tables.
-- The right choice per question lives only in restricted_test_keys (no client access). The browser only
-- ever learns right/wrong for a choice the server has already locked. No XP and no lesson completion here:
-- XP stays only in complete_lesson, and restricted lessons keep completion_enabled=false.
-- No key row is inserted by this migration: the Owner loads keys.private.sql (made by the export --key).

create table public.restricted_test_keys (
 org_id uuid not null,
 lesson_id uuid not null,
 -- A key marks only the content it was written for; new content needs new keys.
 content_version text not null check(content_version ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
 step integer not null check(step between 1 and 100),
 -- Null = the question is shown and locked like the others but never marked and not counted in the total
 -- (OWNER APPROVAL 2026-11-19 06:41: Set 7 Q8 and Q9 "Leave unmarked").
 right_id text check(right_id is null or right_id ~ '^[a-e]$'),
 primary key(lesson_id,content_version,step),
 foreign key(org_id,lesson_id) references public.lessons(org_id,id) on delete cascade
);

create table public.restricted_test_rounds (
 org_id uuid not null,
 student_id uuid not null,
 lesson_id uuid not null,
 content_version text not null,
 round integer not null check(round between 1 and 10000),
 started_at timestamptz not null default now(),
 finished_at timestamptz,
 score integer,
 total integer not null check(total between 0 and 100),
 primary key(student_id,lesson_id,round),
 check((finished_at is null and score is null) or (finished_at is not null and score between 0 and total)),
 foreign key(org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade,
 foreign key(org_id,lesson_id) references public.lessons(org_id,id) on delete cascade
);

create table public.restricted_test_answers (
 student_id uuid not null,
 lesson_id uuid not null,
 round integer not null,
 step integer not null check(step between 1 and 100),
 choice text not null check(choice ~ '^[a-e]$'),
 -- Null on an unmarked question: the choice is locked, but it is neither right nor wrong.
 correct boolean,
 answered_at timestamptz not null default now(),
 -- One answer per question per round: the first locked choice wins.
 primary key(student_id,lesson_id,round,step),
 foreign key(student_id,lesson_id,round) references public.restricted_test_rounds(student_id,lesson_id,round) on delete cascade
);

alter table public.restricted_test_keys enable row level security;
alter table public.restricted_test_rounds enable row level security;
alter table public.restricted_test_answers enable row level security;
-- No client policies or grants: students read and write only through the functions below.
revoke all on public.restricted_test_keys,public.restricted_test_rounds,public.restricted_test_answers from public,anon,authenticated;
grant all on public.restricted_test_keys,public.restricted_test_rounds,public.restricted_test_answers to service_role;

-- The same conditions as authorize_restricted_lesson (no resource join), for the signed-in student.
-- Returns the scope row, or a row of nulls when the test is not open to this student in this class.
create function public.restricted_test_scope(p_class_id uuid,p_lesson_id uuid)
returns public.restricted_lesson_scopes language sql stable security definer set search_path=pg_catalog as $$
 select s.*
 from public.restricted_lesson_scopes s
 join public.profiles p on p.org_id=s.org_id and p.id=auth.uid() and p.status='active'
 join public.student_profiles sp on sp.org_id=p.org_id and sp.user_id=p.id
   and not sp.must_change_password and sp.onboarding_complete
 join public.classes c on c.org_id=s.org_id and c.id=s.class_id and c.status in ('active','paused')
 join public.class_members m on m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p.id
   and m.joined_at<=now()
 join public.class_courses cc on cc.org_id=s.org_id and cc.class_id=s.class_id
   and cc.course_id=s.course_id and cc.version_id=s.course_version_id
 join public.course_versions v on v.org_id=s.org_id and v.course_id=s.course_id and v.id=s.course_version_id
 join public.lessons l on l.org_id=s.org_id and l.course_id=s.course_id and l.id=s.lesson_id
   and l.content_version=s.content_version and l.completion_enabled=false
 join public.class_lesson_access a on a.org_id=s.org_id and a.class_id=s.class_id
   and a.course_id=s.course_id and a.lesson_id=s.lesson_id
   and a.state='open' and (a.open_at is null or a.open_at<=now())
 where s.enabled and s.class_id=p_class_id and s.lesson_id=p_lesson_id
   and exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p.id and ur.role='student')
   and not exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p.id and ur.role<>'student')
 limit 1
$$;
revoke all on function public.restricted_test_scope(uuid,uuid) from public,anon,authenticated;

-- The number of marked questions (a key row with a right choice): every round total counts only these.
create function public.restricted_test_marked(p_lesson_id uuid,p_content_version text)
returns integer language sql stable security definer set search_path=pg_catalog as $$
 select count(*)::int from public.restricted_test_keys
  where lesson_id=p_lesson_id and content_version=p_content_version and right_id is not null
$$;
revoke all on function public.restricted_test_marked(uuid,text) from public,anon,authenticated;

-- Shared state shape. Never returns a right choice: only the student's own locked choices and right/wrong.
-- total = marked questions; questions = every key row (marked or not); unmarked = the steps never marked.
create function public.restricted_test_state(p_student uuid,p_lesson_id uuid,p_content_version text)
returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 with k as (select public.restricted_test_marked(p_lesson_id,p_content_version) n,
             (select count(*)::int from public.restricted_test_keys
              where lesson_id=p_lesson_id and content_version=p_content_version) q,
             (select coalesce(jsonb_agg(step order by step),'[]'::jsonb) from public.restricted_test_keys
              where lesson_id=p_lesson_id and content_version=p_content_version and right_id is null) u),
 r as (select * from public.restricted_test_rounds
       where student_id=p_student and lesson_id=p_lesson_id and content_version=p_content_version
       order by round desc limit 1)
 select jsonb_build_object(
  'round',coalesce((select round from r),1),
  'finished',coalesce((select finished_at is not null from r),false),
  'score',(select score from r),
  'total',coalesce((select total from r),(select n from k)),
  'questions',(select q from k),
  'unmarked',(select u from k),
  'best',(select max(score) from public.restricted_test_rounds
          where student_id=p_student and lesson_id=p_lesson_id and content_version=p_content_version
            and finished_at is not null),
  'answers',coalesce((select jsonb_agg(jsonb_build_object('step',x.step,'choice',x.choice,'correct',x.correct) order by x.step)
            from public.restricted_test_answers x join r on x.student_id=r.student_id and x.lesson_id=r.lesson_id
             and x.round=r.round),'[]'::jsonb))
$$;
revoke all on function public.restricted_test_state(uuid,uuid,text) from public,anon,authenticated;

create function public.get_test_state(p_lesson_id uuid,p_class_id uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare s public.restricted_lesson_scopes;begin
 s:=public.restricted_test_scope(p_class_id,p_lesson_id);
 if s.id is null then raise exception 'Test not open' using errcode='42501';end if;
 return public.restricted_test_state(auth.uid(),s.lesson_id,s.content_version);
end $$;

create function public.check_test_answer(p_lesson_id uuid,p_class_id uuid,p_step integer,p_choice text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare s public.restricted_lesson_scopes;right_choice text;r public.restricted_test_rounds;a public.restricted_test_answers;n_keys int;begin
 s:=public.restricted_test_scope(p_class_id,p_lesson_id);
 if s.id is null then raise exception 'Test not open' using errcode='42501';end if;
 if p_choice is null or p_choice !~ '^[a-e]$' then raise exception 'Invalid choice' using errcode='22023';end if;
 -- No key row = not a question of this test. A row with a null right choice is an unmarked question: it locks,
 -- and its correct stays null.
 select k.right_id into right_choice from public.restricted_test_keys k
  where k.lesson_id=s.lesson_id and k.content_version=s.content_version and k.step=p_step;
 if not found then raise exception 'Unknown step' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':'||s.lesson_id::text,0));
 select * into r from public.restricted_test_rounds
  where student_id=auth.uid() and lesson_id=s.lesson_id and content_version=s.content_version
  order by round desc limit 1;
 if not found then
  -- The first check opens round 1 (or the next number after rounds on older content).
  n_keys:=public.restricted_test_marked(s.lesson_id,s.content_version);
  insert into public.restricted_test_rounds(org_id,student_id,lesson_id,content_version,round,total)
   values(s.org_id,auth.uid(),s.lesson_id,s.content_version,
    coalesce((select max(x.round) from public.restricted_test_rounds x where x.student_id=auth.uid() and x.lesson_id=s.lesson_id),0)+1,n_keys)
   returning * into r;
 end if;
 if r.finished_at is not null then raise exception 'Round finished' using errcode='22023';end if;
 insert into public.restricted_test_answers(student_id,lesson_id,round,step,choice,correct)
  values(auth.uid(),s.lesson_id,r.round,p_step,p_choice,case when right_choice is null then null else p_choice=right_choice end)
  on conflict(student_id,lesson_id,round,step) do nothing;
 select * into a from public.restricted_test_answers
  where student_id=auth.uid() and lesson_id=s.lesson_id and round=r.round and step=p_step;
 -- The first locked choice is returned even when another choice is sent later.
 return jsonb_build_object('round',a.round,'step',a.step,'choice',a.choice,'correct',a.correct);
end $$;

create function public.finish_test_round(p_lesson_id uuid,p_class_id uuid)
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
 end if;
 return public.restricted_test_state(auth.uid(),s.lesson_id,s.content_version);
end $$;

create function public.start_test_round(p_lesson_id uuid,p_class_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare s public.restricted_lesson_scopes;r public.restricted_test_rounds;n_keys int;begin
 s:=public.restricted_test_scope(p_class_id,p_lesson_id);
 if s.id is null then raise exception 'Test not open' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':'||s.lesson_id::text,0));
 select * into r from public.restricted_test_rounds
  where student_id=auth.uid() and lesson_id=s.lesson_id and content_version=s.content_version
  order by round desc limit 1;
 -- A new round opens only after the last one is finished; an open round is returned as it is.
 if found and r.finished_at is not null then
  n_keys:=public.restricted_test_marked(s.lesson_id,s.content_version);
  insert into public.restricted_test_rounds(org_id,student_id,lesson_id,content_version,round,total)
   values(s.org_id,auth.uid(),s.lesson_id,s.content_version,
    (select max(x.round) from public.restricted_test_rounds x where x.student_id=auth.uid() and x.lesson_id=s.lesson_id)+1,n_keys);
 end if;
 return public.restricted_test_state(auth.uid(),s.lesson_id,s.content_version);
end $$;

revoke all on function public.get_test_state(uuid,uuid),public.check_test_answer(uuid,uuid,integer,text),
 public.finish_test_round(uuid,uuid),public.start_test_round(uuid,uuid) from public,anon;
grant execute on function public.get_test_state(uuid,uuid),public.check_test_answer(uuid,uuid,integer,text),
 public.finish_test_round(uuid,uuid),public.start_test_round(uuid,uuid) to authenticated;
