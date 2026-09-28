-- Operations-only historical report roster correction.
-- Existing actor, assignment, period, state, input and locked-log guards are preserved.
-- Current memberships are eligible only if joined by this exact session end.
-- Removed memberships cannot be reconstructed without a future core history contract.
create or replace function public.save_teaching_log(p_session uuid,p_lessons text[],p_attendance jsonb,p_guests integer,p_note text,p_english boolean,p_is_ta boolean)
returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs; roster integer; present_count integer;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or (p_is_ta and public.teaches_class(s.class_id))) then raise exception 'Session access denied' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if s.status<>'scheduled' then raise exception 'Session was cancelled' using errcode='22023'; end if;
 if s.starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_attendance is null or jsonb_typeof(p_attendance)<>'array' or jsonb_array_length(p_attendance)>200 or p_guests is null or p_guests not between 0 and 50
  or p_note is null or length(p_note)>4000 or p_english is null or p_is_ta is null or p_lessons is null or cardinality(p_lessons)>20
  or exists(select 1 from unnest(p_lessons) x where length(x) not between 1 and 80) then raise exception 'Invalid log' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_attendance) a where jsonb_typeof(a->'present') is distinct from 'boolean'
  or not exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at and m.student_id::text=a->>'student_id')) then raise exception 'Attendance must list class members' using errcode='22023'; end if;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid() for update;
 if l.id is not null and l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501'; end if;
 select count(*) into roster from public.class_members where org_id=s.org_id and class_id=s.class_id and joined_at<=s.ends_at;
 select count(distinct a->>'student_id') filter (where (a->>'present')::boolean) into present_count from jsonb_array_elements(p_attendance) a;
 insert into public.teaching_logs(org_id,session_id,author_id,lessons,guests,present,total,english,is_ta,note,status)
 values(s.org_id,s.id,auth.uid(),p_lessons,p_guests,present_count+p_guests,roster+p_guests,p_english,p_is_ta,p_note,'draft')
 on conflict(session_id,author_id) do update set lessons=excluded.lessons,guests=excluded.guests,present=excluded.present,total=excluded.total,english=excluded.english,is_ta=excluded.is_ta,note=excluded.note,status='draft',updated_at=now()
 returning * into l;
 delete from public.attendance where log_id=l.id;
 insert into public.attendance(org_id,log_id,student_id,present,comment)
 select distinct on (a->>'student_id') s.org_id,l.id,(a->>'student_id')::uuid,(a->>'present')::boolean,left(coalesce(a->>'comment',''),1000) from jsonb_array_elements(p_attendance) a;
 return l;
end $$;
