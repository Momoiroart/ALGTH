-- R-T (Relief; MIGRATION_PLAN 7.3, cut 6): an admin changes a meeting's kind and pay kind. No RPC changed them after
-- creation, and an unscheduled meeting copies the latest meeting's type, so an intro lesson, a make-up, a catch-up
-- (CUD) or an individual lesson (IL) set up or reported as a regular meeting stayed wrong. The change is allowed until
-- the report is approved (approval freezes the amount, operations.sql), and only in an open pay period, and it is
-- audited with its before and after. Clients never write sessions directly (select policy only).
create function public.set_session_type(p_session uuid, p_kind text, p_pay_kind text) returns public.sessions
language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 if p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or p_pay_kind is null or p_pay_kind not in ('regular','IL','CUD') then
  raise exception 'Invalid session type' using errcode='22023';
 end if;
 -- The school's scheduling lock first, as update_session and the other schedule writers take it: the update below
 -- fires the room-sharing trigger, which takes it too, so taking it after the row lock could deadlock (Claude 06:21 #2).
 perform public.lock_room_schedule(public.current_org());
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for update;
 -- A cancelled meeting keeps its type, as the calendar offers the change on scheduled meetings only (Claude 06:21 #5).
 if s.id is null or s.status<>'scheduled' then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.org_id=s.org_id and l.status='approved') then
  raise exception 'Session has an approved log' using errcode='42501';
 end if;
 -- IL is paid for 60 minutes only (compute_session_pay's 'il-duration'): refused here, rather than approved unpayable
 -- for good; the admin changes the end time first (Claude 06:21 #1).
 if p_pay_kind='IL' and (extract(epoch from s.ends_at-s.starts_at)/60)::integer<>60 then
  raise exception 'IL needs 60 minutes' using errcode='22023';
 end if;
 -- No change: no update and no audit row. A change is audited with what it was and what it became; write_audit keeps
 -- only the status, start and room of a meeting (Claude 06:21 #4).
 if s.kind=p_kind and s.pay_kind=p_pay_kind then return s; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(s.org_id,auth.uid(),'session.type_changed','sessions',s.id::text,
  jsonb_build_object('before',jsonb_build_object('kind',s.kind,'pay_kind',s.pay_kind),'after',jsonb_build_object('kind',p_kind,'pay_kind',p_pay_kind)));
 update public.sessions set kind=p_kind,pay_kind=p_pay_kind where id=s.id and org_id=s.org_id returning * into s;
 return s;
end $$;
revoke all on function public.set_session_type(uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function public.set_session_type(uuid,text,text) to authenticated;

-- review_teaching_log reads the meeting FOR SHARE (Claude 06:21 R-T P3 #3): an approval racing a type change then
-- prices the pay kind the change committed, never the old one, and freezes that. Lock order log, then meeting, then
-- pay period, as submit_teaching_log. Body as in 20260927020000_operations.sql; the one new line is marked.
create or replace function public.review_teaching_log(p_log uuid,p_approve boolean,p_reason text default null) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; pay jsonb; d date;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org() and status='submitted' for update;
 if l.id is null then raise exception 'Only submitted logs can be reviewed' using errcode='42501'; end if;
 if l.author_id=auth.uid() then raise exception 'You cannot review your own log' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id for share;   -- new
 d:=public.bangkok_date(s.starts_at);
 perform public.require_open_pay_period(l.org_id,s.starts_at);
 if exists(select 1 from public.pay_periods p where p.org_id=l.org_id and d between p.start_date and p.end_date and p.locked_at is not null) then raise exception 'Pay period is locked' using errcode='42501'; end if;
 if p_approve is null or (not p_approve and (p_reason is null or length(btrim(p_reason)) not between 1 and 1000)) then raise exception 'A reason is required to reject' using errcode='22023'; end if;
 if p_approve then
  pay:=public.compute_session_pay(l.org_id,s.pay_kind,s.course_levels,(extract(epoch from s.ends_at-s.starts_at)/60)::integer,l.present,l.english,l.is_ta,
   case when s.status='cancelled' then 'cancelled' else 'taught' end,d,public.bangkok_date(now()));
  update public.teaching_logs set status='approved',payable=(pay->>'eligible')::boolean,pay_amount=(pay->>'amount')::numeric,pay_detail=pay,review_reason=nullif(btrim(coalesce(p_reason,'')),''),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  where id=l.id returning * into l;
 else
  update public.teaching_logs set status='rejected',payable=false,pay_amount=null,pay_detail=null,review_reason=btrim(p_reason),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  where id=l.id returning * into l;
 end if;
 return l;
end $$;
