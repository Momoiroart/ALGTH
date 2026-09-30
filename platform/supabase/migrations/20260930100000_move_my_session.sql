-- R-M (Relief; MIGRATION_PLAN r2 7.4, cut 4): a teacher moves their own meeting to the time it really took place, then
-- reports it. Until now only an admin could (update_session), and an unscheduled report left the planned meeting
-- unreported. The rules:
-- - an active teacher, the meeting's own teacher, and a scheduled meeting of an active or paused class;
-- - the start only: the length stays. The length sets the pay, and nobody would see a teacher's change to it (Claude
--   30 Sep 07:10 P2 #1), so lengths stay the admin's (update_session);
-- - no submitted or approved report for it (a draft or returned one moves with it);
-- - within 7 days of the planned start: the admin's newest start ('session.rescheduled', written by update_session),
--   else the start before the teacher's first move ('session.moved'), else the start. So moves never add up (07:10
--   P3), and an admin's new time is the new plan (08:22 P3). Every move writes 'session.moved' with both starts, which
--   also keeps the generator from making the meeting's first planned start again (K18, 09:59 P3 #1);
-- - both pay periods open, and the cutover line T at both ends: a meeting before T belongs to the old form, so it never
--   moves into the platform to be reported twice (07:10 P3), and nothing moves to before T;
-- - the school's scheduling lock first (every session writer's lock order), then the meeting's row, so two moves never
--   race; a clash with another meeting of the teacher or of the room is refused by sessions_teacher_free or
--   sessions_room_free (23P01), which the app shows as a clash;
-- - also audited by the sessions trigger (write_audit), with the teacher as the actor.
-- Not installed anywhere yet (W4 installs 010000-110000), so this file is its only version. Types in the body are
-- written pg_catalog.<name>: a caller's temporary type is searched before pg_catalog even with search_path=pg_catalog.
create function public.move_my_session(p_session uuid,p_starts_at timestamptz)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid:=public.current_org(); s public.sessions; v_planned pg_catalog.timestamptz;
begin
 if auth.uid() is null or v_org is null or not public.has_role('teacher',v_org) then raise exception 'Teacher required' using errcode='42501'; end if;
 if p_session is null or p_starts_at is null then raise exception 'Invalid move' using errcode='22023'; end if;
 perform public.lock_room_schedule(v_org);
 select * into s from public.sessions where id=p_session and org_id=v_org for update;
 if s.id is null or s.teacher_id is distinct from auth.uid() or s.status<>'scheduled'
    or not exists(select 1 from public.classes c where c.id=s.class_id and c.org_id=v_org and c.status in ('active','paused')) then
  raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_after_cutover(s.org_id,s.starts_at);
 v_planned:=coalesce(
  (select (a.detail->>'to')::pg_catalog.timestamptz from public.audit_log a where a.org_id=v_org and a.action='session.rescheduled'
    and a.entity='sessions' and a.entity_id=p_session::pg_catalog.text order by a.id desc limit 1),
  (select (a.detail->>'from')::pg_catalog.timestamptz from public.audit_log a where a.org_id=v_org and a.action='session.moved'
    and a.entity='sessions' and a.entity_id=p_session::pg_catalog.text order by a.id limit 1),
  s.starts_at);
 if abs(extract(epoch from p_starts_at-v_planned))>7*86400 then raise exception 'Move too far' using errcode='22023'; end if;
 if exists(select 1 from public.teaching_logs where session_id=p_session and status in ('submitted','approved')) then
  raise exception 'Session has a submitted log' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 perform public.require_open_pay_period(s.org_id,p_starts_at);
 perform public.require_after_cutover(s.org_id,p_starts_at);
 if p_starts_at is distinct from s.starts_at then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'session.moved','sessions',p_session::pg_catalog.text,jsonb_build_object('from',s.starts_at,'to',p_starts_at));
  update public.sessions set starts_at=p_starts_at,ends_at=p_starts_at+(s.ends_at-s.starts_at)
  where id=p_session and org_id=v_org returning * into s;
 end if;
 return s;
end $$;
revoke all on function public.move_my_session(uuid,timestamptz) from public, anon, authenticated, service_role;
grant execute on function public.move_my_session(uuid,timestamptz) to authenticated;
-- The planned-start lookups above and the generator's first-planned-start test, one index entry per move or reschedule.
create index audit_log_session_moves on public.audit_log(org_id,entity_id,id) where action in ('session.moved','session.rescheduled');
