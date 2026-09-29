-- R-M (Relief; MIGRATION_PLAN r2 7.4, cut 4): a teacher moves their own meeting to the time it really took place, then
-- reports it. Until now only an admin could (update_session), and an unscheduled report left the planned meeting
-- unreported. The rules:
-- - the meeting's own teacher only, and only a scheduled meeting;
-- - no submitted or approved report for it (a draft or returned one moves with it);
-- - the new start within 7 days of the planned one, and 15 to 480 minutes (the length stays when none is given);
-- - both pay periods open, and not to before the cutover line T (checked when the start changes, as update_session);
-- - the school's scheduling lock, so two moves never race; a clash with another meeting of the teacher or of the room
--   is refused by sessions_teacher_free or sessions_room_free (23P01), which the app shows as a clash;
-- - audited by the sessions trigger (write_audit), with the teacher as the actor.
create function public.move_my_session(p_session uuid,p_starts_at timestamptz,p_minutes integer default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); s public.sessions; v_minutes integer;
begin
 if auth.uid() is null or v_org is null or not public.has_role('teacher',v_org) then raise exception 'Teacher required' using errcode='42501'; end if;
 if p_session is null or p_starts_at is null then raise exception 'Invalid move' using errcode='22023'; end if;
 perform public.lock_room_schedule(v_org);
 select * into s from public.sessions where id=p_session and org_id=v_org for update;
 if s.id is null or s.teacher_id is distinct from auth.uid() or s.status<>'scheduled' then raise exception 'Session unavailable' using errcode='42501'; end if;
 v_minutes:=coalesce(p_minutes,(extract(epoch from s.ends_at-s.starts_at)/60)::integer);
 if v_minutes not between 15 and 480 then raise exception 'Invalid move' using errcode='22023'; end if;
 if abs(extract(epoch from p_starts_at-s.starts_at))>7*86400 then raise exception 'Move too far' using errcode='22023'; end if;
 if exists(select 1 from public.teaching_logs where session_id=p_session and status in ('submitted','approved')) then
  raise exception 'Session has a submitted log' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 perform public.require_open_pay_period(s.org_id,p_starts_at);
 if p_starts_at is distinct from s.starts_at then perform public.require_after_cutover(s.org_id,p_starts_at); end if;
 update public.sessions set starts_at=p_starts_at,ends_at=p_starts_at+make_interval(mins=>v_minutes)
 where id=p_session and org_id=v_org returning * into s;
 return s;
end $$;
revoke all on function public.move_my_session(uuid,timestamptz,integer) from public, anon, authenticated, service_role;
grant execute on function public.move_my_session(uuid,timestamptz,integer) to authenticated;
