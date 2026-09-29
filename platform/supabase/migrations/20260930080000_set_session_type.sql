-- R-T (Relief; MIGRATION_PLAN 7.3, cut 6): an admin changes a meeting's kind and pay kind. No RPC changed them after
-- creation, and an unscheduled meeting copies the latest meeting's type, so an intro lesson, a make-up, a catch-up
-- (CUD) or an individual lesson (IL) set up or reported as a regular meeting stayed wrong. The change is allowed until
-- the report is approved (approval freezes the amount, operations.sql), and only in an open pay period. The audit
-- trigger on sessions records it. Clients never write sessions directly (select policy only).
create function public.set_session_type(p_session uuid, p_kind text, p_pay_kind text) returns public.sessions
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 if p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or p_pay_kind is null or p_pay_kind not in ('regular','IL','CUD') then
  raise exception 'Invalid session type' using errcode='22023';
 end if;
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=s.org_id and l.status='approved') then
  raise exception 'Session has an approved log' using errcode='42501';
 end if;
 update public.sessions set kind=p_kind,pay_kind=p_pay_kind where id=s.id and org_id=s.org_id returning * into s;
 return s;
end $$;
revoke all on function public.set_session_type(uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function public.set_session_type(uuid,text,text) to authenticated;
