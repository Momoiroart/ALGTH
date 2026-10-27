-- Card 3 (Owner Go 26 Oct, plan review/2026-10-26_claude-plan-parent M2): a verified parent reads whether their own child
-- was present at each of the last 12 held classes. Read-only; returns only the session, class, start time and a yes/no.
-- It never returns attendance.comment, teaching_logs.note, the teacher or a cancel reason. Cancelled and future
-- classes are left out. Only checked reports count (approved, or imported history), so a draft or a sent-back report
-- never shows. When more than one report covers a class, the child counts as present if any report says so.
create function public.child_attendance(p_student uuid)
returns table(session_id uuid, class_id uuid, starts_at timestamptz, present boolean)
language sql stable security definer set search_path=pg_catalog as $$
 select s.id, s.class_id, s.starts_at, bool_or(a.present)
 from public.attendance a
 join public.teaching_logs l on l.id=a.log_id and l.org_id=a.org_id
 join public.sessions s on s.id=l.session_id and s.org_id=l.org_id
 where public.is_guardian_of(p_student)
 and a.student_id=p_student and a.org_id=public.current_org()
 and s.status<>'cancelled' and s.starts_at<now()
 -- Q-CARD3-1 option (a) until the Owner answers.
 and l.status in ('approved','imported')
 group by s.id, s.class_id, s.starts_at
 order by s.starts_at desc
 limit 12
$$;
revoke all on function public.child_attendance(uuid) from public,anon,authenticated,service_role;
grant execute on function public.child_attendance(uuid) to authenticated;
