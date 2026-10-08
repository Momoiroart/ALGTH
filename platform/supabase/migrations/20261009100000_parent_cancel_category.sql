-- What parents see when a class is cancelled (Owner, 8 Oct 2026, Relief's 22:44 item F): a fixed category, never the
-- staff's free-text reason, which might mention one pupil. Staff still write and read the reason.
-- 1. sessions.cancel_category: 'teacher_unavailable', 'holiday', 'rescheduled' or 'other'; only on a cancelled meeting.
--    Meetings cancelled before this, or by a path that sets no category (a teacher withdrawing an extra, a declined
--    class), keep it NULL and the parent page shows "Other".
-- 2. cancel_session(p_id, p_reason, p_category): the two-argument function's checks, plus the category (22023
--    'Category required'). The two-argument function stays for callers that predate this and sets no category.
-- Ordering: after 20261009090000. No data is rewritten.
alter table public.sessions add column cancel_category text
 check (cancel_category in ('teacher_unavailable','holiday','rescheduled','other'));
alter table public.sessions add constraint sessions_cancel_category_state check (status='cancelled' or cancel_category is null);

create function public.cancel_session(p_id uuid,p_reason text,p_category text) returns public.sessions
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 if p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Reason required' using errcode='22023'; end if;
 if p_category is null or p_category not in ('teacher_unavailable','holiday','rescheduled','other') then
  raise exception 'Category required' using errcode='22023'; end if;
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 update public.sessions set status='cancelled',cancel_reason=pg_catalog.btrim(p_reason),cancel_category=p_category
  where id=p_id and org_id=public.current_org() and status='scheduled' returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 return s;
end $$;
revoke all on function public.cancel_session(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.cancel_session(uuid,text,text) to authenticated;
