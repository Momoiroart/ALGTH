-- Unscheduled classes (Owner request 28 Sep; Claude built it in GPT's operations area under a one-time
-- Owner exception while GPT was out of tokens). When an urgent class happens before the admin has put
-- it on the calendar, the teacher records the session on the spot and reports it as usual. The session
-- is marked unscheduled so the admin sees it in review; the admin approves (pay is computed from the
-- confirmed rules exactly as for any session) or sends it back with a reason. The teacher/room clash
-- constraints, the pay-period lock and the audit trail apply unchanged.
alter table public.sessions add column unscheduled boolean not null default false;
alter table public.sessions add column created_by uuid;
alter table public.sessions add constraint sessions_created_by_fk foreign key(org_id,created_by) references public.profiles(org_id,id);
alter table public.sessions add constraint sessions_unscheduled_creator check(not unscheduled or created_by is not null);

-- A teacher may add a past session only for a class they teach or have taught. Pay kind, course levels
-- and kind follow the class's latest scheduled session, so the same confirmed rate rules apply.
create function public.create_unscheduled_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); c public.classes; tpl public.sessions; s public.sessions;
begin
 if me is null or not public.has_role('teacher') then raise exception 'Teacher required' using errcode='42501'; end if;
 select * into c from public.classes where id=p_class and org_id=public.current_org() and status in ('active','paused');
 if c.id is null or not (c.teacher_id=me or exists(select 1 from public.sessions x where x.org_id=c.org_id and x.class_id=c.id and x.teacher_id=me))
 then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 -- Same lock order as the scheduling RPCs: room schedule first, then the pay period.
 perform public.lock_room_schedule(c.org_id);
 perform public.require_open_pay_period(c.org_id,p_starts_at);
 if (select count(*) from public.sessions x where x.org_id=c.org_id and x.created_by=me and x.unscheduled and x.created_at>now()-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 select * into tpl from public.sessions x where x.org_id=c.org_id and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,unscheduled,created_by)
 values(c.org_id,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),true,me)
 returning * into s;
 return s;
end $$;

-- The teacher can withdraw their own unscheduled session (for example a wrong date) until its report is
-- submitted. It is cancelled, not deleted, so the audit trail keeps it.
create function public.withdraw_unscheduled_session(p_id uuid) returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if auth.uid() is null or not public.has_role('teacher') then raise exception 'Teacher required' using errcode='42501'; end if;
 select * into s from public.sessions where id=p_id and org_id=public.current_org() and unscheduled and created_by=auth.uid() and status='scheduled';
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.lock_room_schedule(s.org_id);
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=s.id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 update public.sessions set status='cancelled',cancel_reason='Withdrawn by teacher' where id=s.id returning * into s;
 return s;
end $$;

-- Evidence check: unchanged, plus a flag so the admin knows the session was not on the calendar.
create or replace function public.teaching_log_evidence(p_log uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; flags text[]:=array[]::text[]; active_present integer; marked_present integer;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org();
 if l.id is null then raise exception 'Log unavailable' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id;
 if s.id is null then flags:=array_append(flags,'no-session'); else
  if s.unscheduled then flags:=array_append(flags,'unscheduled-session'); end if;
  if s.status='cancelled' then flags:=array_append(flags,'session-cancelled'); end if;
  if s.teacher_id<>l.author_id and not l.is_ta then flags:=array_append(flags,'teacher-not-assigned'); end if;
  if s.starts_at>now() then flags:=array_append(flags,'future-session'); end if;
  select count(*) into marked_present from public.attendance where log_id=l.id and present;
  select count(*) into active_present from public.attendance a where a.log_id=l.id and a.present and exists(select 1 from public.activity_events e where e.org_id=l.org_id and e.student_id=a.student_id and e.kind in ('run','lesson_completed') and e.created_at between s.starts_at-interval '15 minutes' and s.ends_at+interval '15 minutes');
  if l.present>marked_present then flags:=array_append(flags,'unverified-guests'); end if;
  if cardinality(l.lessons)=0 or exists(select 1 from unnest(l.lessons) claimed where not exists(
   select 1 from public.activity_events e join public.lessons lesson on lesson.id=e.lesson_id
   join public.class_courses cc on cc.class_id=s.class_id and cc.course_id=lesson.course_id and cc.org_id=l.org_id
   where e.org_id=l.org_id and e.kind in ('run','lesson_completed')
    and (lesson.id::text=claimed or lesson.slug=claimed)
    and exists(select 1 from public.attendance a where a.log_id=l.id and a.student_id=e.student_id and a.present)
    and e.created_at between s.starts_at-interval '15 minutes' and s.ends_at+interval '15 minutes'))
   then flags:=array_append(flags,'lessons-without-activity'); end if;
  if marked_present>0 and active_present<marked_present then flags:=array_append(flags,'present-without-activity'); end if;
 end if;
 if l.present=0 then flags:=array_append(flags,'no-attendance'); end if;
 return jsonb_build_object('matches',cardinality(flags)=0,'flags',to_jsonb(flags),'marked_present',coalesce(marked_present,0),'active_present',coalesce(active_present,0));
end $$;

revoke all on function public.create_unscheduled_session(uuid,timestamptz,integer,uuid),public.withdraw_unscheduled_session(uuid) from public,anon;
grant execute on function public.create_unscheduled_session(uuid,timestamptz,integer,uuid),public.withdraw_unscheduled_session(uuid) to authenticated;
