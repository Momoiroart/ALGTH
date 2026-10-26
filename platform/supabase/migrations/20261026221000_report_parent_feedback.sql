-- Step 1 (Owner deck answer a1, 26 October 2026): a teaching report has two boxes. note keeps its meaning, the note
-- for the school (staff only); parent_feedback is the teacher's feedback for the families of the class. Parents still
-- cannot read teaching_logs (log_read stays admin or author only, so note, pay and send-back reasons stay hidden); they
-- read approved parent boxes only through family_report_feedback. Old notes are not copied into the new box.
-- save_teaching_log keeps its signature and body (pgTAP pins both), so the parent box has its own save, called right
-- after it by the form.
alter table public.teaching_logs add column parent_feedback text not null default '' check(length(parent_feedback)<=4000);

-- The author's own draft or sent-back report only, with save_teaching_log's period and cutover locks.
create function public.save_teaching_log_parent_feedback(p_log uuid,p_parent_feedback text) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions;
begin
 if p_parent_feedback is null or length(p_parent_feedback)>4000 then raise exception 'Invalid log' using errcode='22023'; end if;
 select * into l from public.teaching_logs where id=p_log and author_id=auth.uid() and org_id=public.current_org() and public.has_role('teacher') for update;
 select * into s from public.sessions where id=l.session_id and org_id=l.org_id;
 if l.id is null or s.id is null then raise exception 'Session access denied' using errcode='42501'; end if;
 if l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 perform public.require_after_cutover(s.org_id,s.starts_at);
 update public.teaching_logs set parent_feedback=p_parent_feedback,updated_at=now() where id=l.id returning * into l;
 return l;
end $$;
revoke all on function public.save_teaching_log_parent_feedback(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.save_teaching_log_parent_feedback(uuid,text) to authenticated;

-- A send-back round also keeps the parent box the admin saw, so a resend can show whether it changed.
create or replace function public.record_teaching_log_send_back() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.teaching_log_reviews(org_id,log_id,round,reason,seen,reviewer_id)
 select new.org_id,new.id,coalesce(max(r.round),0)+1,btrim(new.review_reason),
  jsonb_build_object('lessons',to_jsonb(new.lessons),'present',new.present,'total',new.total,'guests',new.guests,'note',new.note,
   'parent_feedback',new.parent_feedback),
  new.reviewed_by
 from public.teaching_log_reviews r where r.log_id=new.id;
 return null;
end $$;
revoke all on function public.record_teaching_log_send_back() from public,anon,authenticated,service_role;

-- A verified parent reads the approved parent boxes of meetings their child was a member for (same roster rule as
-- save_teaching_log: joined by the meeting's end). No note, no attendance, no pay, nothing about other children.
create function public.family_report_feedback(p_student uuid)
returns table(session_id uuid,class_id uuid,starts_at timestamptz,parent_feedback text)
language sql stable security definer set search_path=pg_catalog as $$
 select s.id,s.class_id,s.starts_at,l.parent_feedback
 from public.teaching_logs l
 join public.sessions s on s.id=l.session_id and s.org_id=l.org_id and s.status='scheduled'
 join public.class_members m on m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_student and m.joined_at<=s.ends_at
 where public.is_guardian_of(p_student) and l.org_id=public.current_org() and l.status='approved' and btrim(l.parent_feedback)<>''
 order by s.starts_at desc,l.created_at
$$;
revoke all on function public.family_report_feedback(uuid) from public,anon,authenticated,service_role;
grant execute on function public.family_report_feedback(uuid) to authenticated;
