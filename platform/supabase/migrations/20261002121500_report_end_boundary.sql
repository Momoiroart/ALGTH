-- Owner approval 2 October 2026: a teacher may save a draft during a class,
-- but submitting or approving a report must wait until the scheduled end.
-- The existing save_teaching_log already permits an ongoing class; unchanged.
-- Existing approved history is not revisited or rewritten by this migration.
-- Keep the approval lock order: log -> meeting -> pay period. The meeting's
-- FOR SHARE lock prevents an end-time change racing the decision. Check the
-- actual server clock after waits, not the transaction's earlier now() value.

create or replace function public.submit_teaching_log(p_log uuid) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions;
begin
 select * into l from public.teaching_logs where id=p_log and author_id=auth.uid() and org_id=public.current_org() and status='draft' and public.has_role('teacher') for update;
 if l.id is null then raise exception 'Only your own draft can be submitted' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id for share;
 perform public.require_open_pay_period(l.org_id,s.starts_at);
 perform public.require_after_cutover(l.org_id,s.starts_at);
 if s.status<>'scheduled' then raise exception 'Session unavailable for submission' using errcode='22023'; end if;
 -- ends_at > starts_at is a table constraint: this also rules out a future start.
 if s.ends_at>clock_timestamp() then raise exception 'Session has not ended' using errcode='P0001'; end if;
 update public.teaching_logs set status='submitted',submitted_at=now(),review_reason=null,updated_at=now()
 where id=p_log and author_id=auth.uid() and org_id=public.current_org() and status='draft' and public.has_role('teacher') returning * into l;
 if l.id is null then raise exception 'Only your own draft can be submitted' using errcode='42501'; end if;
 return l;
end $$;

create or replace function public.review_teaching_log(p_log uuid,p_approve boolean,p_reason text default null) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; pay jsonb; d date;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org() and status='submitted' for update;
 if l.id is null then raise exception 'Only submitted logs can be reviewed' using errcode='42501'; end if;
 if l.author_id=auth.uid() then raise exception 'You cannot review your own log' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id for share;
 d:=public.bangkok_date(s.starts_at);
 perform public.require_open_pay_period(l.org_id,s.starts_at);
 if exists(select 1 from public.pay_periods p where p.org_id=l.org_id and d between p.start_date and p.end_date and p.locked_at is not null) then raise exception 'Pay period is locked' using errcode='42501'; end if;
 if p_approve is null or (not p_approve and (p_reason is null or length(btrim(p_reason)) not between 1 and 1000)) then raise exception 'A reason is required to reject' using errcode='22023'; end if;
 if p_approve then
  if s.ends_at>clock_timestamp() then raise exception 'Session has not ended' using errcode='P0001'; end if;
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
