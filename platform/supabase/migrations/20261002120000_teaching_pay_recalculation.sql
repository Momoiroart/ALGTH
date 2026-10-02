-- Owner approval 2 October 2026: explicit, audited admin correction of an
-- approved report before its pay period is closed or paid. Confirmation is a
-- compare-and-swap of the entire server preview, never a client-supplied price.
-- There is no automatic repricing when a rate is confirmed.

-- Private shared implementation: both RPCs take the same short-lived locks and
-- build the same canonical snapshot. Log -> meeting -> period matches approval.
-- SHARE on pay_rates prevents a confirmation or a service-side rate insert from
-- changing the calculation between preview verification and the update. It is
-- table-wide (all schools), held only for this short RPC transaction; reads and
-- other pay previews still proceed. No browser/user interaction holds a lock.
create function public.teaching_pay_preview_locked(p_log uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 actor uuid:=auth.uid(); org uuid:=public.current_org();
 l public.teaching_logs; s public.sessions; period record;
 pay jsonb; before_pay jsonb; after_pay jsonb; snapshot jsonb;
 reasons jsonb; protected_reason text;
begin
 if actor is null or org is null or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501';
 end if;
 select * into l from public.teaching_logs where id=p_log and org_id=org for update;
 if l.id is null then raise exception 'Log unavailable' using errcode='42501'; end if;
 if l.author_id=actor then
  raise exception 'You cannot recalculate your own log' using errcode='42501';
 end if;
 if l.status<>'approved' or l.session_id is null then
  raise exception 'Only approved reports can be recalculated' using errcode='55000';
 end if;
 select * into s from public.sessions where id=l.session_id and org_id=org for share;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 select * into period from public.pay_period_for(public.bangkok_date(s.starts_at));
 -- Exactly the same advisory key as require_open_pay_period/lock_pay_period.
 -- A closing period either includes this correction or makes it fail closed.
 perform pg_advisory_xact_lock(hashtextextended(org::text||':'||period.start_date::text,0));
 if exists(select 1 from public.pay_periods p where p.org_id=org and p.locked_at is not null
  and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then
  raise exception 'Pay period is locked' using errcode='55000';
 end if;
 -- Unpaid means not included in a payout, not payable=false. The explicit check
 -- also protects a payout if an inconsistent period row were ever unlocked.
 if exists(select 1 from public.payouts p where p.org_id=org
  and p.period_start=period.start_date and p.teacher_id=l.author_id) then
  raise exception 'Report has already been paid' using errcode='55000';
 end if;
 lock table public.pay_rates in share mode;
 -- Recheck authority after waits; a deactivated admin cannot continue.
 if public.current_org() is distinct from org or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501';
 end if;
 pay:=public.compute_session_pay(org,s.pay_kind,s.course_levels,
  (extract(epoch from s.ends_at-s.starts_at)/60)::integer,l.present,l.english,l.is_ta,
  case when s.status='cancelled' then 'cancelled' else 'taught' end,
  public.bangkok_date(s.starts_at),public.bangkok_date(now()));
 -- A pricing correction is never a way to erase the recorded lack of teaching
 -- or attendance. Keep those original disqualifiers even if inconsistent legacy
 -- inputs would now omit one. All other current calculation reasons remain too.
 reasons:=pay->'reasons';
 foreach protected_reason in array array['not-taught','no-attendance'] loop
  if coalesce(l.pay_detail->'reasons','[]'::jsonb) ? protected_reason
   and not reasons ? protected_reason then
   reasons:=reasons||jsonb_build_array(protected_reason);
  end if;
 end loop;
 pay:=jsonb_set(jsonb_set(pay,'{reasons}',reasons),'{eligible}',to_jsonb(jsonb_array_length(reasons)=0));
 before_pay:=jsonb_build_object('payable',l.payable,'amount',l.pay_amount,'detail',l.pay_detail);
 after_pay:=jsonb_build_object('payable',(pay->>'eligible')::boolean,'amount',(pay->>'amount')::numeric,'detail',pay);
 snapshot:=jsonb_build_object('log_id',l.id,'before',before_pay,'after',after_pay,
  'context',jsonb_build_object('session_id',s.id,'teacher_id',l.author_id,
   'starts_at',s.starts_at,'ends_at',s.ends_at,'session_status',s.status,
   'pay_kind',s.pay_kind,'course_levels',s.course_levels,'present',l.present,
   'english',l.english,'is_ta',l.is_ta,'period_start',period.start_date,'period_end',period.end_date,
   'log_updated_at',l.updated_at,'reviewed_at',l.reviewed_at),
  'changed',before_pay is distinct from after_pay);
 -- The token identifies the preview; it is not a privilege or signed authority.
 -- Confirmation compares the complete object and computes all amounts again.
 return snapshot||jsonb_build_object('token',md5(snapshot::text));
end $$;
revoke all on function public.teaching_pay_preview_locked(uuid) from public,anon,authenticated,service_role;

create function public.preview_teaching_pay(p_log uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
begin
 return public.teaching_pay_preview_locked(p_log);
end $$;
revoke all on function public.preview_teaching_pay(uuid) from public,anon,authenticated,service_role;
grant execute on function public.preview_teaching_pay(uuid) to authenticated;

create function public.recalculate_teaching_pay(p_log uuid,p_reason text,p_expected jsonb)
returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare
 preview jsonb; l public.teaching_logs; reason text:=btrim(p_reason,E' \t\r\n');
begin
 -- Check authority before input details, including for anonymous callers.
 if auth.uid() is null or public.current_org() is null or not public.has_role('admin',public.current_org()) then
  raise exception 'Admin required' using errcode='42501';
 end if;
 if reason is null or length(reason) not between 1 and 500 then
  raise exception 'A reason is required to recalculate' using errcode='22023';
 end if;
 preview:=public.teaching_pay_preview_locked(p_log);
 if p_expected is distinct from preview then
  raise exception 'Pay preview changed; preview again' using errcode='40001';
 end if;
 if not (preview->>'changed')::boolean then
  raise exception 'Pay calculation is unchanged; preview again' using errcode='40001';
 end if;
 -- Approval identity/date/reason and all teaching evidence stay untouched.
 update public.teaching_logs set payable=(preview#>>'{after,payable}')::boolean,
  pay_amount=(preview#>>'{after,amount}')::numeric,pay_detail=preview#>'{after,detail}',updated_at=now()
 where id=p_log and org_id=public.current_org() and status='approved' returning * into l;
 if l.id is null then raise exception 'Log unavailable' using errcode='42501'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(l.org_id,auth.uid(),'teaching_log.pay_recalculated','teaching_logs',l.id::text,
  jsonb_build_object('reason',reason,'before',preview->'before','after',preview->'after',
   'context',preview->'context','preview_token',preview->'token'));
 return l;
end $$;
revoke all on function public.recalculate_teaching_pay(uuid,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.recalculate_teaching_pay(uuid,text,jsonb) to authenticated;
