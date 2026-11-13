-- T2 P7 Classroom Today, rules and data (GPT; Owner OK relayed by Relief 14 Nov 01:11). No screen here.
-- (1) Attendance: one tap per pupil (present / late / absent / excused), then lock; after the lock only an admin changes
--     a mark, with one audit row each. Late counts as here (and for pay); excused counts as not here.
-- (2) A make-up visitor from another class of the same course joins today's list and is counted once.
-- (3) Homework stars: 1-3 per pupil per task per meeting; no row = not graded.
-- (4) The pupil's current lesson step lives in Claude's progress tables: asked for as a read function (REQUEST 14 Nov),
--     nothing here reads or writes them.
-- Every refusal carries a stable reason key in the error HINT (apps/web .../classroomToday.ts CLASSROOM_REFUSALS).
-- Choices (in the HANDOFF): sending a report does not lock the list by itself (the existing send-back fix flow stays);
-- marks open 15 minutes before the start; on an approved report only present<->late and absent<->excused may swap,
-- so the paid here-count never moves.

-- A. Attendance keeps the four marks and who is a make-up visitor. present stays the pay/legacy column and always
--    follows status (late -> true, excused -> false), so every existing reader keeps working unchanged.
alter table public.attendance add column status text, add column visitor boolean not null default false;
update public.attendance set status=case when present then 'present' else 'absent' end;
alter table public.attendance alter column status set not null,
 add constraint attendance_status_check check (status in ('present','late','absent','excused'));

create function public.attendance_sync_status() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if tg_op='INSERT' then
  -- Older writers send only present; newer ones send status, which wins.
  if new.status is null then new.status:=case when new.present then 'present' else 'absent' end;
  else new.present:=new.status in ('present','late'); end if;
 elsif new.status is distinct from old.status then new.present:=new.status in ('present','late');
 elsif new.present is distinct from old.present then new.status:=case when new.present then 'present' else 'absent' end;
 end if;
 return new;
end $$;
revoke all on function public.attendance_sync_status() from public, anon, authenticated, service_role;
create trigger attendance_sync_status before insert or update on public.attendance
 for each row execute function public.attendance_sync_status();

-- B. The lock. A list is closed when it was locked, or once its report left the teacher (sent, approved, imported).
alter table public.teaching_logs add column attendance_locked_at timestamptz;

-- C. Internal helpers (never callable from the browser).
-- The pay-period and cutover checks, with a reason key the screen can name.
create function public.classroom_write_checks(p_org uuid,p_at timestamptz) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 begin perform public.require_open_pay_period(p_org,p_at);
 exception when insufficient_privilege then raise exception 'Pay period is locked' using errcode='42501', hint='pay-locked'; end;
 begin perform public.require_after_cutover(p_org,p_at);
 exception when invalid_parameter_value then raise exception 'Meeting before cutover' using errcode='22023', hint='cutover'; end;
end $$;

-- here = marked here among the pupils on the list + guests; on the list = members by the end of the meeting + visitors
-- + guests. A row left by a pupil since taken out of the class is on neither side (Relief review 14 Nov, fix 2).
-- Never used on an approved or imported report (its count was paid).
create function public.recount_teaching_log(p_log uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; roster integer; visitors integer; here integer;
begin
 select * into l from public.teaching_logs where id=p_log;
 select * into s from public.sessions where id=l.session_id;
 select count(*) into roster from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at;
 select count(*) filter (where a.visitor and not x.member), count(*) filter (where a.present and (a.visitor or x.member)) into visitors, here
 from public.attendance a cross join lateral (select exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id
   and m.student_id=a.student_id and m.joined_at<=s.ends_at) as member) x
 where a.log_id=l.id;
 update public.teaching_logs set present=here+l.guests, total=roster+visitors+l.guests, updated_at=now() where id=l.id;
end $$;

-- The meeting the caller may mark: in their school, and they are its teacher or a teacher of the class.
create function public.classroom_session_for_marking(p_session uuid) returns public.sessions
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or public.teaches_class(s.class_id)) then
  raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 perform public.classroom_write_checks(s.org_id,s.starts_at);
 if s.status<>'scheduled' then raise exception 'Session was cancelled' using errcode='22023', hint='cancelled'; end if;
 if s.starts_at>now()+interval '15 minutes' then raise exception 'Session has not started' using errcode='22023', hint='not-started'; end if;
 return s;
end $$;

-- The caller's own report for the meeting, held FOR UPDATE; made as an empty draft on the first tap. Refuses once closed.
create function public.classroom_own_open_log(s public.sessions) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs;
begin
 insert into public.teaching_logs(org_id,session_id,author_id,is_ta,status) values(s.org_id,s.id,auth.uid(),auth.uid()<>s.teacher_id,'draft')
 on conflict(session_id,author_id) do nothing;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid() for update;
 if l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501', hint='report-sent'; end if;
 if l.attendance_locked_at is not null then raise exception 'Attendance is locked' using errcode='42501', hint='attendance-locked'; end if;
 return l;
end $$;
revoke all on function public.classroom_write_checks(uuid,timestamptz), public.recount_teaching_log(uuid),
 public.classroom_session_for_marking(uuid), public.classroom_own_open_log(public.sessions) from public, anon, authenticated, service_role;

-- D. One tap = one mark. Sent again after a lost reply it sets the same mark, never adds a pupil twice.
create function public.mark_attendance(p_session uuid,p_student uuid,p_status text) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs; is_member boolean; was_visitor boolean;
begin
 if p_status is null or p_status not in ('present','late','absent','excused') then raise exception 'Invalid mark' using errcode='22023', hint='bad-mark'; end if;
 s:=public.classroom_session_for_marking(p_session);
 perform 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_student for share;
 is_member:=exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_student and m.joined_at<=s.ends_at);
 l:=public.classroom_own_open_log(s);
 was_visitor:=exists(select 1 from public.attendance a where a.log_id=l.id and a.student_id=p_student and a.visitor);
 if not is_member and not was_visitor then raise exception 'Not on the list' using errcode='22023', hint='not-on-list'; end if;
 insert into public.attendance(org_id,log_id,student_id,present,status,visitor) values(s.org_id,l.id,p_student,p_status in ('present','late'),p_status,not is_member)
 on conflict(log_id,student_id) do update set status=excluded.status, visitor=attendance.visitor and excluded.visitor;
 perform public.recount_teaching_log(l.id);
 select * into l from public.teaching_logs where id=l.id;
 return l;
end $$;

-- E. Lock: every pupil on the list has a mark. Sending it again on a locked list answers with the same report.
create function public.lock_attendance(p_session uuid) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or public.teaches_class(s.class_id)) then
  raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid() for update;
 if l.id is null then raise exception 'No report yet' using errcode='22023', hint='no-report'; end if;
 if l.attendance_locked_at is not null then return l; end if;
 if l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501', hint='report-sent'; end if;
 if exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at
  and not exists(select 1 from public.attendance a where a.log_id=l.id and a.student_id=m.student_id)) then
  raise exception 'Some pupils have no mark' using errcode='22023', hint='unmarked'; end if;
 update public.teaching_logs set attendance_locked_at=now(), updated_at=now() where id=l.id returning * into l;
 return l;
end $$;

-- F. The admin change, one audit row each (before, after, reason). On an approved report the here-count was paid:
--    only present<->late and absent<->excused, and the counts are not redone.
create function public.admin_set_attendance(p_log uuid,p_student uuid,p_status text,p_reason text) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; a public.attendance; why text:=btrim(coalesce(p_reason,''));
begin
 if not public.has_role('admin') then raise exception 'Admin only' using errcode='42501', hint='no-access'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org() for update;
 if l.id is null then raise exception 'No report' using errcode='22023', hint='no-report'; end if;
 -- Nobody changes the marks of their own report after the lock (as review_teaching_log; Relief review 14 Nov, fix 1).
 if l.author_id=auth.uid() then raise exception 'Own report' using errcode='42501', hint='own-report'; end if;
 if p_status is null or p_status not in ('present','late','absent','excused') then raise exception 'Invalid mark' using errcode='22023', hint='bad-mark'; end if;
 if length(why) not between 3 and 500 then raise exception 'Reason needed' using errcode='22023', hint='reason-missing'; end if;
 select * into s from public.sessions where id=l.session_id for share;
 perform public.classroom_write_checks(l.org_id,s.starts_at);
 select * into a from public.attendance where log_id=l.id and student_id=p_student for update;
 -- On the list = a member by the end of the meeting, or a make-up visitor (a row left by a pupil taken out is not).
 if not coalesce(a.visitor,false) and not exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id
  and m.student_id=p_student and m.joined_at<=s.ends_at) then raise exception 'Not on the list' using errcode='22023', hint='not-on-list'; end if;
 if a.status=p_status then return l; end if;
 if l.status in ('approved','imported') and coalesce(a.present,false)<>(p_status in ('present','late')) then
  raise exception 'Approved count cannot change' using errcode='42501', hint='paid-count'; end if;
 insert into public.attendance(org_id,log_id,student_id,present,status) values(l.org_id,l.id,p_student,p_status in ('present','late'),p_status)
 on conflict(log_id,student_id) do update set status=excluded.status;
 if l.status not in ('approved','imported') then perform public.recount_teaching_log(l.id); end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(l.org_id,auth.uid(),'attendance.changed','attendance',l.id::text||':'||p_student::text,
  jsonb_build_object('log_id',l.id,'student_id',p_student,'before',a.status,'after',p_status,'reason',why));
 select * into l from public.teaching_logs where id=l.id;
 return l;
end $$;

-- G. Make-up visitors: an active pupil of another class (not archived) on the same course. Counted once.
create function public.add_visitor(p_session uuid,p_student uuid) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs; here_course uuid;
begin
 s:=public.classroom_session_for_marking(p_session);
 select cc.course_id into here_course from public.class_operational_courses cc where cc.org_id=s.org_id and cc.class_id=s.class_id;
 if here_course is null then raise exception 'Class has no course' using errcode='22023', hint='no-course'; end if;
 perform 1 from public.profiles p join public.student_profiles sp on sp.user_id=p.id and sp.org_id=p.org_id
  where p.id=p_student and p.org_id=s.org_id and p.status in ('active','roster_only') for share of p;
 if not found then raise exception 'Not a pupil' using errcode='22023', hint='not-a-pupil'; end if;
 -- A pupil who joined this class only after the meeting ended was not on its list, so they may come in as a visitor
 -- (Relief review 14 Nov, fix 3); the same rule as the list, find_visitors and recount.
 if exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_student and m.joined_at<=s.ends_at) then
  raise exception 'Already in this class' using errcode='22023', hint='already-member'; end if;
 if not exists(select 1 from public.class_members m join public.classes c on c.org_id=m.org_id and c.id=m.class_id and c.status<>'archived'
  join public.class_operational_courses cc on cc.org_id=m.org_id and cc.class_id=m.class_id and cc.course_id=here_course
  where m.org_id=s.org_id and m.student_id=p_student and (m.class_id<>s.class_id or m.joined_at>s.ends_at)) then
  raise exception 'Pupil learns another course' using errcode='22023', hint='other-course'; end if;
 l:=public.classroom_own_open_log(s);
 insert into public.attendance(org_id,log_id,student_id,present,status,visitor) values(s.org_id,l.id,p_student,true,'present',true)
 on conflict(log_id,student_id) do nothing;
 perform public.recount_teaching_log(l.id);
 select * into l from public.teaching_logs where id=l.id;
 return l;
end $$;

create function public.remove_visitor(p_session uuid,p_student uuid) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs;
begin
 s:=public.classroom_session_for_marking(p_session);
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid();
 if l.id is null then raise exception 'No report yet' using errcode='22023', hint='no-report'; end if;
 l:=public.classroom_own_open_log(s);
 delete from public.attendance a where a.log_id=l.id and a.student_id=p_student and a.visitor;
 perform public.recount_teaching_log(l.id);
 select * into l from public.teaching_logs where id=l.id;
 return l;
end $$;

-- Pupils who may join as a make-up visitor: name or username contains the words (2-60 letters), at most 20.
create function public.find_visitors(p_session uuid,p_query text) returns table(student_id uuid,display_name text,username text,class_name text)
language plpgsql stable security definer set search_path=pg_catalog as $$
#variable_conflict use_column
declare s public.sessions; q text:=btrim(coalesce(p_query,'')); pattern text;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org();
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or public.teaches_class(s.class_id)) then
  raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 if length(q) not between 2 and 60 then return; end if;
 pattern:='%'||replace(replace(replace(q,'\','\\'),'%','\%'),'_','\_')||'%';
 return query
 select distinct on (p.display_name,p.id) p.id,p.display_name,sp.username,c.name
 from public.class_operational_courses here
 join public.class_operational_courses cc on cc.org_id=here.org_id and cc.course_id=here.course_id
 join public.classes c on c.org_id=cc.org_id and c.id=cc.class_id and c.status<>'archived'
 join public.class_members m on m.org_id=c.org_id and m.class_id=c.id and (c.id<>here.class_id or m.joined_at>s.ends_at)
 join public.profiles p on p.id=m.student_id and p.org_id=m.org_id and p.status in ('active','roster_only')
 join public.student_profiles sp on sp.user_id=p.id and sp.org_id=p.org_id
 where here.org_id=s.org_id and here.class_id=s.class_id
  and (p.display_name ilike pattern escape '\' or sp.username ilike pattern escape '\')
  and not exists(select 1 from public.class_members x where x.org_id=s.org_id and x.class_id=s.class_id and x.student_id=p.id and x.joined_at<=s.ends_at)
 order by p.display_name,p.id,c.name
 limit 20;
end $$;

-- H. The report save keeps visitors and the four marks. Body as in 20260930020000; the changed lines are marked.
create or replace function public.save_teaching_log(p_session uuid,p_lessons text[],p_attendance jsonb,p_guests integer,p_note text,p_english boolean,p_is_ta boolean)
returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 -- new (T2 P7): the same checks and messages as before, each with its reason key in the hint.
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or (p_is_ta and public.teaches_class(s.class_id))) then raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 perform public.classroom_write_checks(s.org_id,s.starts_at);
 if s.status<>'scheduled' then raise exception 'Session was cancelled' using errcode='22023', hint='cancelled'; end if;
 if s.starts_at>now() then raise exception 'Session has not started' using errcode='22023', hint='not-started'; end if;
 if p_attendance is null or jsonb_typeof(p_attendance)<>'array' or jsonb_array_length(p_attendance)>200 or p_guests is null or p_guests not between 0 and 50
  or p_note is null or length(p_note)>4000 or p_english is null or p_is_ta is null or p_lessons is null or cardinality(p_lessons)>20
  or exists(select 1 from unnest(p_lessons) x where length(x) not between 1 and 80) then raise exception 'Invalid log' using errcode='22023'; end if;
 -- new (T2 P7): an optional mark per pupil, which must agree with present.
 if exists(select 1 from jsonb_array_elements(p_attendance) a where a ? 'status' and (jsonb_typeof(a->'status') is distinct from 'string'
  or a->>'status' not in ('present','late','absent','excused')
  or (jsonb_typeof(a->'present')='boolean' and (a->>'present')::boolean<>(a->>'status' in ('present','late'))))) then raise exception 'Invalid log' using errcode='22023'; end if;
 perform 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id
  and m.student_id::text in (select a->>'student_id' from jsonb_array_elements(p_attendance) a) for share;
 if exists(select 1 from jsonb_array_elements(p_attendance) a where jsonb_typeof(a->'present') is distinct from 'boolean'
  or not exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at and m.student_id::text=a->>'student_id')) then raise exception 'Attendance must list class members' using errcode='22023'; end if;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid() for update;
 if l.id is not null and l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501', hint='report-sent'; end if;
 -- new (T2 P7): after the lock the marks stay as they are; lessons, note, comments and guests may still change.
 if l.attendance_locked_at is not null and (
  exists(select 1 from jsonb_array_elements(p_attendance) e left join public.attendance a on a.log_id=l.id and a.student_id::text=e->>'student_id'
   where a.student_id is null or a.present<>(e->>'present')::boolean or (e ? 'status' and a.status<>e->>'status'))
  -- a member's stored mark must be sent back; a row left by a pupil since taken out of the class is ignored (and
  -- dropped below, as the save always did), so it can never block the save for good (Relief review 14 Nov, fix 2).
  or exists(select 1 from public.attendance a where a.log_id=l.id and not a.visitor
   and exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=a.student_id and m.joined_at<=s.ends_at)
   and not exists(select 1 from jsonb_array_elements(p_attendance) e where e->>'student_id'=a.student_id::text))) then
  raise exception 'Attendance is locked' using errcode='42501', hint='attendance-locked'; end if;
 insert into public.teaching_logs(org_id,session_id,author_id,lessons,guests,present,total,english,is_ta,note,status)
 values(s.org_id,s.id,auth.uid(),p_lessons,p_guests,0,0,p_english,p_is_ta,p_note,'draft')
 on conflict(session_id,author_id) do update set lessons=excluded.lessons,guests=excluded.guests,english=excluded.english,is_ta=excluded.is_ta,note=excluded.note,status='draft',updated_at=now()
 returning * into l;
 -- new (T2 P7): visitor rows stay; a member's stored mark stays when present still agrees (late stays late) unless a mark
 -- is sent; members left out are removed as before.
 delete from public.attendance a where a.log_id=l.id and not a.visitor
  and not exists(select 1 from jsonb_array_elements(p_attendance) e where e->>'student_id'=a.student_id::text);
 update public.attendance a set status=coalesce(x.st,case when a.present=x.pres then a.status when x.pres then 'present' else 'absent' end),
  comment=x.cm, visitor=false
 from (select distinct on (e->>'student_id') (e->>'student_id')::uuid sid,(e->>'present')::boolean pres,e->>'status' st,left(coalesce(e->>'comment',''),1000) cm
  from jsonb_array_elements(p_attendance) e) x
 where a.log_id=l.id and a.student_id=x.sid;
 insert into public.attendance(org_id,log_id,student_id,present,status,comment)
 select s.org_id,l.id,x.sid,x.pres,x.st,x.cm
 from (select distinct on (e->>'student_id') (e->>'student_id')::uuid sid,(e->>'present')::boolean pres,e->>'status' st,left(coalesce(e->>'comment',''),1000) cm
  from jsonb_array_elements(p_attendance) e) x
 where not exists(select 1 from public.attendance a where a.log_id=l.id and a.student_id=x.sid);
 perform public.recount_teaching_log(l.id);   -- new (T2 P7): counts include visitors
 select * into l from public.teaching_logs where id=l.id;
 return l;
end $$;

-- I. Homework stars.
create table public.homework_scores (
 org_id uuid not null references public.orgs(id),
 session_id uuid not null, student_id uuid not null,
 task_key text not null check (task_key ~ '^[a-z0-9][a-z0-9._-]{0,59}$'),
 stars smallint not null check (stars between 1 and 3),
 scored_by uuid not null references public.profiles(id), updated_at timestamptz not null default now(),
 primary key (session_id,student_id,task_key),
 foreign key (org_id,session_id) references public.sessions(org_id,id) on delete cascade,
 foreign key (org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade
);
create index homework_scores_student on public.homework_scores(org_id,student_id);
alter table public.homework_scores enable row level security;
create policy homework_scores_read on public.homework_scores for select to authenticated using (org_id=public.current_org() and
 (public.has_role('admin') or exists(select 1 from public.sessions s where s.id=homework_scores.session_id and public.has_role('teacher')
  and (s.teacher_id=auth.uid() or public.teaches_class(s.class_id)))));
revoke all on public.homework_scores from public, anon, authenticated;
grant select on public.homework_scores to authenticated;
grant all on public.homework_scores to service_role;

-- 1-3 stars set them; null clears them (not graded). At most 20 tasks a meeting. The teacher, a class teacher or an admin.
create function public.set_homework_stars(p_session uuid,p_student uuid,p_task text,p_stars smallint) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; r public.homework_scores;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 if s.id is null or not (public.has_role('admin') or (public.has_role('teacher') and (s.teacher_id=auth.uid() or public.teaches_class(s.class_id)))) then
  raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 if s.status<>'scheduled' then raise exception 'Session was cancelled' using errcode='22023', hint='cancelled'; end if;
 if p_task is null or p_task !~ '^[a-z0-9][a-z0-9._-]{0,59}$' then raise exception 'Invalid task' using errcode='22023', hint='bad-task'; end if;
 if p_stars is not null and p_stars not between 1 and 3 then raise exception 'Invalid stars' using errcode='22023', hint='bad-stars'; end if;
 if not exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_student and m.joined_at<=s.ends_at)
  and not exists(select 1 from public.attendance a join public.teaching_logs l on l.id=a.log_id where l.session_id=s.id and a.student_id=p_student and a.visitor) then
  raise exception 'Not on the list' using errcode='22023', hint='not-on-list'; end if;
 perform pg_advisory_xact_lock(hashtextextended('homework_scores:'||s.id::text,0));
 if p_stars is null then
  delete from public.homework_scores where session_id=s.id and student_id=p_student and task_key=p_task;
  return jsonb_build_object('student_id',p_student,'task_key',p_task,'stars',null);
 end if;
 if not exists(select 1 from public.homework_scores h where h.session_id=s.id and h.task_key=p_task)
  and (select count(distinct h.task_key) from public.homework_scores h where h.session_id=s.id)>=20 then
  raise exception 'Too many tasks' using errcode='22023', hint='too-many-tasks'; end if;
 insert into public.homework_scores(org_id,session_id,student_id,task_key,stars,scored_by) values(s.org_id,s.id,p_student,p_task,p_stars,auth.uid())
 on conflict(session_id,student_id,task_key) do update set stars=excluded.stars, scored_by=excluded.scored_by, updated_at=now()
 returning * into r;
 return jsonb_build_object('student_id',r.student_id,'task_key',r.task_key,'stars',r.stars);
end $$;

-- J. Today's list: every pupil once (members by the end of the meeting, then visitors), the mark, the stars, the lock.
--    The caller's own report if they have one, else the meeting teacher's (shown, never tapped: own=false).
create function public.classroom_today(p_session uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs; can_teach boolean; own boolean; pupils jsonb;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org();
 can_teach:=s.id is not null and public.has_role('teacher') and (s.teacher_id=auth.uid() or public.teaches_class(s.class_id));
 if s.id is null or not (can_teach or public.has_role('admin')) then raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid();
 if l.id is not null then own:=true;
 else
  select * into l from public.teaching_logs where session_id=s.id and author_id=s.teacher_id;
  own:=l.id is null and can_teach;
 end if;
 with roll as (
  select m.student_id, false as visitor from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at
  union all
  select a.student_id, true from public.attendance a where a.log_id=l.id and a.visitor
   and not exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=a.student_id and m.joined_at<=s.ends_at)
 ), listed as (
  select p.display_name, roll.student_id, jsonb_build_object('student_id',roll.student_id,'display_name',p.display_name,'username',sp.username,
   'visitor',roll.visitor,'status',a.status,
   'stars',coalesce((select jsonb_object_agg(h.task_key,h.stars) from public.homework_scores h where h.session_id=s.id and h.student_id=roll.student_id),'{}'::jsonb)) as pupil
  from roll join public.profiles p on p.id=roll.student_id
  join public.student_profiles sp on sp.user_id=roll.student_id
  left join public.attendance a on a.log_id=l.id and a.student_id=roll.student_id
 )
 select coalesce(jsonb_agg(listed.pupil order by listed.display_name, listed.student_id),'[]'::jsonb) into pupils from listed;
 return jsonb_build_object('session_id',s.id,'log_id',l.id,'own',own,'log_status',l.status,
  'locked',l.id is not null and (l.attendance_locked_at is not null or l.status not in ('draft','rejected')),
  'guests',coalesce(l.guests,0),'pupils',pupils);
end $$;

revoke all on function public.mark_attendance(uuid,uuid,text), public.lock_attendance(uuid), public.admin_set_attendance(uuid,uuid,text,text),
 public.add_visitor(uuid,uuid), public.remove_visitor(uuid,uuid), public.find_visitors(uuid,text),
 public.set_homework_stars(uuid,uuid,text,smallint), public.classroom_today(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mark_attendance(uuid,uuid,text), public.lock_attendance(uuid), public.admin_set_attendance(uuid,uuid,text,text),
 public.add_visitor(uuid,uuid), public.remove_visitor(uuid,uuid), public.find_visitors(uuid,text),
 public.set_homework_stars(uuid,uuid,text,smallint), public.classroom_today(uuid) to authenticated;
