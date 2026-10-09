-- Highest means one highest eligible meeting amount per author in the group,
-- including partial overlaps. Separate preserves normal per-meeting pay.
-- No new rates or proration rules. Original approval calculations are retained.
create function public.mixed_original_pay(p_detail jsonb) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select coalesce(p_detail->'mixed_original',p_detail)
$$;
revoke all on function public.mixed_original_pay(jsonb) from public,anon,authenticated,service_role;

create function public.mixed_pay_for_log(p_log uuid,p_override jsonb default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; base jsonb; pending boolean; winner uuid; result jsonb;
begin
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org();
 if l.id is null or not public.has_role('admin',l.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id and org_id=l.org_id;
 base:=public.mixed_original_pay(coalesce(p_override,l.pay_detail));
 if s.mixed_pay_mode is distinct from 'highest' then return base; end if;
 -- Wait for every scheduled class's assigned teacher report. Optional TA
 -- reports are grouped separately by author, retaining their half-rate input.
 pending:=exists(select 1 from public.sessions member where member.org_id=l.org_id and member.mixed_group_id=s.mixed_group_id
  and member.status<>'cancelled' and not exists(select 1 from public.teaching_logs report
   where report.org_id=l.org_id and report.session_id=member.id and report.author_id=member.teacher_id and report.status='approved'))
  or exists(select 1 from public.teaching_logs report join public.sessions member on member.id=report.session_id and member.org_id=report.org_id
   where member.org_id=l.org_id and member.mixed_group_id=s.mixed_group_id and member.status<>'cancelled' and report.status='approved'
    and coalesce(case when report.id=p_log then base else public.mixed_original_pay(report.pay_detail) end->'reasons','[]') ? 'no-rate');
 select report.id into winner from public.teaching_logs report join public.sessions member on member.id=report.session_id and member.org_id=report.org_id
 where member.org_id=l.org_id and member.mixed_group_id=s.mixed_group_id and member.status<>'cancelled'
  and report.author_id=l.author_id and report.status='approved'
  and coalesce((case when report.id=p_log then base else public.mixed_original_pay(report.pay_detail) end->>'eligible')::boolean,false)
 order by (case when report.id=p_log then base else public.mixed_original_pay(report.pay_detail) end->>'amount')::numeric desc,report.id limit 1;
 result:=base||jsonb_build_object('mixed_original',base,'mixed_group_id',s.mixed_group_id,'mixed_pay_mode','highest','mixed_winner',winner);
 if coalesce((base->>'eligible')::boolean,false) then
  if pending then result:=result||jsonb_build_object('amount',0,'eligible',false,'reasons',jsonb_build_array('mixed-pending'));
  elsif winner is distinct from l.id then result:=result||jsonb_build_object('amount',0,'eligible',false,'reasons',jsonb_build_array('mixed-covered'));
  end if;
 end if;
 return result;
end $$;
revoke all on function public.mixed_pay_for_log(uuid,jsonb) from public,anon,authenticated,service_role;

create function public.refresh_mixed_pay(p_group uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); l record; pay jsonb;
begin
 if p_group is null then return; end if;
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 for l in select report.*,member.starts_at from public.teaching_logs report join public.sessions member on member.id=report.session_id and member.org_id=report.org_id
  where member.org_id=org and member.mixed_group_id=p_group and member.mixed_pay_mode='highest' and report.status='approved'
  order by report.id for update of report loop
  perform public.require_open_pay_period(org,l.starts_at);
  pay:=public.mixed_pay_for_log(l.id);
  if pay is distinct from l.pay_detail then
   update public.teaching_logs set pay_detail=pay,pay_amount=(pay->>'amount')::numeric,payable=(pay->>'eligible')::boolean,updated_at=now() where id=l.id and org_id=org;
   insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'teaching_log.mixed_pay_allocated','teaching_logs',l.id::text,
    jsonb_build_object('group_id',p_group,'before',l.pay_detail,'after',pay));
  end if;
 end loop;
end $$;
revoke all on function public.refresh_mixed_pay(uuid) from public,anon,authenticated,service_role;

-- Serialize group-affecting pay entry points before existing log/period locks.
-- Retain their original authority, no-self-review, end-time, protected reasons,
-- rate snapshot and compare-and-swap guards inside the private implementation.
create function public.review_teaching_log_before_mixed(p_log uuid,p_approve boolean,p_reason text default null) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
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
revoke all on function public.review_teaching_log_before_mixed(uuid,boolean,text) from public,anon,authenticated,service_role;
create or replace function public.review_teaching_log(p_log uuid,p_approve boolean,p_reason text default null) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; group_id uuid;
begin
 if not public.has_role('admin',public.current_org()) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 l:=public.review_teaching_log_before_mixed(p_log,p_approve,p_reason);
 select mixed_group_id into group_id from public.sessions where id=l.session_id and org_id=l.org_id;
 perform public.refresh_mixed_pay(group_id);
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org(); return l;
end $$;
revoke all on function public.review_teaching_log(uuid,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.review_teaching_log(uuid,boolean,text) to authenticated;

create function public.teaching_pay_preview_before_mixed(p_log uuid) returns jsonb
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
revoke all on function public.teaching_pay_preview_before_mixed(uuid) from public,anon,authenticated,service_role;
create or replace function public.teaching_pay_preview_locked(p_log uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare preview jsonb; pay jsonb; context jsonb; group_id uuid;
begin
 if not public.has_role('admin',public.current_org()) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 preview:=public.teaching_pay_preview_before_mixed(p_log);
 select s.mixed_group_id into group_id from public.sessions s join public.teaching_logs l on l.session_id=s.id and l.org_id=s.org_id
  where l.id=p_log and l.org_id=public.current_org() and s.mixed_pay_mode='highest';
 if group_id is null then return preview; end if;
 pay:=public.mixed_pay_for_log(p_log,preview#>'{after,detail}');
 select jsonb_agg(jsonb_build_object('id',l.id,'status',l.status,'pay',l.pay_detail,'updated_at',l.updated_at) order by l.id) into context
  from public.teaching_logs l join public.sessions s on s.id=l.session_id and s.org_id=l.org_id where s.org_id=public.current_org() and s.mixed_group_id=group_id;
 preview:=jsonb_set(preview,'{after}',jsonb_build_object('payable',(pay->>'eligible')::boolean,'amount',(pay->>'amount')::numeric,'detail',pay));
 preview:=preview||jsonb_build_object('mixed_context',context,'changed',preview->'before' is distinct from preview->'after');
 return (preview-'token')||jsonb_build_object('token',md5((preview-'token')::text));
end $$;
revoke all on function public.teaching_pay_preview_locked(uuid) from public,anon,authenticated,service_role;

create function public.recalculate_teaching_pay_before_mixed(p_log uuid,p_reason text,p_expected jsonb)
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
revoke all on function public.recalculate_teaching_pay_before_mixed(uuid,text,jsonb) from public,anon,authenticated,service_role;
create or replace function public.recalculate_teaching_pay(p_log uuid,p_reason text,p_expected jsonb) returns public.teaching_logs
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; group_id uuid;
begin
 if not public.has_role('admin',public.current_org()) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 l:=public.recalculate_teaching_pay_before_mixed(p_log,p_reason,p_expected);
 select mixed_group_id into group_id from public.sessions where id=l.session_id and org_id=l.org_id;
 perform public.refresh_mixed_pay(group_id);
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org(); return l;
end $$;
revoke all on function public.recalculate_teaching_pay(uuid,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.recalculate_teaching_pay(uuid,text,jsonb) to authenticated;

create function public.refresh_cancelled_mixed_pay() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.mixed_pay_mode='highest' then perform public.refresh_mixed_pay(new.mixed_group_id); end if;
 return null;
end $$;
revoke all on function public.refresh_cancelled_mixed_pay() from public,anon,authenticated,service_role;
create trigger refresh_cancelled_mixed_pay after update of status on public.sessions for each row
 when(old.status is distinct from new.status) execute function public.refresh_cancelled_mixed_pay();

create function public.lock_pay_period_before_mixed(p_date date) returns setof public.payouts
language plpgsql security definer set search_path=pg_catalog as $$
declare p record; o uuid:=public.current_org();
begin
 if auth.uid() is null or o is null or not public.has_role('admin',o) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_date is null then raise exception 'Pay period date is required' using errcode='22023'; end if;
 select * into p from public.pay_period_for(p_date);
 perform pg_advisory_xact_lock(hashtextextended(o::text||':'||p.start_date::text,0));
 if public.current_org() is distinct from o or not public.has_role('admin',o) then raise exception 'Admin required' using errcode='42501'; end if;
 if exists(select 1 from public.ops_settings x where x.org_id=o and not x.pay_locks_enabled) then raise exception 'Pay locks are off' using errcode='42501'; end if;
 if p.end_date>=public.bangkok_date(now()) then raise exception 'Period has not ended' using errcode='22023'; end if;
 if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id and s.org_id=o
  where l.org_id=o and l.status='submitted' and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then
  raise exception 'Review all submitted logs first' using errcode='22023';
 end if;
 if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id and s.org_id=o
  where l.org_id=o and l.status='approved' and l.pay_detail->'reasons'='["no-rate"]'::jsonb
  and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then
  raise exception 'Resolve unpriced reports before locking pay period' using errcode='55000';
 end if;
 insert into public.pay_periods(org_id,start_date,end_date,payday) values(o,p.start_date,p.end_date,p.payday) on conflict do nothing;
 update public.pay_periods set locked_by=auth.uid(),locked_at=now() where org_id=o and start_date=p.start_date and locked_at is null;
 if not found then raise exception 'Period already locked' using errcode='42501'; end if;
 return query insert into public.payouts(org_id,period_start,teacher_id,amount,log_count)
 select o,p.start_date,l.author_id,sum(l.pay_amount),count(*) from public.teaching_logs l join public.sessions s on s.id=l.session_id
 where l.org_id=o and l.status='approved' and l.payable and public.bangkok_date(s.starts_at) between p.start_date and p.end_date group by l.author_id returning *;
end $$;
revoke all on function public.lock_pay_period_before_mixed(date) from public,anon,authenticated,service_role;
create or replace function public.lock_pay_period(p_date date) returns setof public.payouts
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); period record;
begin
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into period from public.pay_period_for(p_date);
 if exists(select 1 from public.sessions s where s.org_id=org and s.mixed_pay_mode='highest' and s.status<>'cancelled'
  and public.bangkok_date(s.starts_at) between period.start_date and period.end_date
  and not exists(select 1 from public.teaching_logs l where l.org_id=org and l.session_id=s.id and l.author_id=s.teacher_id and l.status='approved')) then
  raise exception 'Review all mixed class reports before locking pay period' using errcode='55000'; end if;
 return query select * from public.lock_pay_period_before_mixed(p_date);
end $$;
revoke all on function public.lock_pay_period(date) from public,anon,authenticated,service_role;
grant execute on function public.lock_pay_period(date) to authenticated;

create or replace function public.my_pay_summary(p_date date default null) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare p record; est numeric:=0; confirmed numeric:=0; taught integer; scheduled integer; r record; pay jsonb; mixed_est jsonb:='{}'; mixed_confirmed jsonb:='{}'; item record; key text; amount numeric;
begin
 if not public.has_role('teacher') then raise exception 'Teacher required' using errcode='42501'; end if;
 select * into p from public.pay_period_for(coalesce(p_date,public.bangkok_date(now())));
 for r in select l.status as log_status,l.payable,l.pay_amount,l.pay_detail,l.present,l.english,l.is_ta,s.* from public.teaching_logs l join public.sessions s on s.id=l.session_id
  where l.author_id=auth.uid() and l.org_id=public.current_org() and l.status in ('submitted','approved') and public.bangkok_date(s.starts_at) between p.start_date and p.end_date loop
  if r.mixed_pay_mode='highest' then
   key:=r.mixed_group_id::text;
   if r.log_status='approved' then
    pay:=public.mixed_original_pay(r.pay_detail);
    if r.payable then
     confirmed:=confirmed+coalesce(r.pay_amount,0);
     mixed_confirmed:=jsonb_set(mixed_confirmed,array[key],to_jsonb(coalesce((mixed_confirmed->>key)::numeric,0)+coalesce(r.pay_amount,0)));
    end if;
   else
    pay:=public.compute_session_pay(r.org_id,r.pay_kind,r.course_levels,(extract(epoch from r.ends_at-r.starts_at)/60)::integer,r.present,r.english,r.is_ta,
     case when r.status='cancelled' then 'cancelled' else 'taught' end,public.bangkok_date(r.starts_at),public.bangkok_date(now()));
   end if;
   amount:=case when coalesce((pay->>'eligible')::boolean,false) and r.status<>'cancelled' then (pay->>'amount')::numeric else 0 end;
   mixed_est:=jsonb_set(mixed_est,array[key],to_jsonb(greatest(coalesce((mixed_est->>key)::numeric,0),amount)));
  elsif r.log_status='approved' then
   if r.payable then confirmed:=confirmed+coalesce(r.pay_amount,0); end if;
  else
   pay:=public.compute_session_pay(r.org_id,r.pay_kind,r.course_levels,(extract(epoch from r.ends_at-r.starts_at)/60)::integer,r.present,r.english,r.is_ta,
    case when r.status='cancelled' then 'cancelled' else 'taught' end,public.bangkok_date(r.starts_at),public.bangkok_date(now()));
   if (pay->>'eligible')::boolean then est:=est+coalesce((pay->>'amount')::numeric,0); end if;
  end if;
 end loop;
 for item in select * from jsonb_each_text(mixed_est) loop
  est:=est+greatest(0,item.value::numeric-coalesce((mixed_confirmed->>item.key)::numeric,0));
 end loop;
 select count(*) filter (where exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.author_id=auth.uid() and l.status in ('submitted','approved'))),count(*) into taught,scheduled
 from public.sessions s where s.teacher_id=auth.uid() and s.org_id=public.current_org() and s.status='scheduled' and public.bangkok_date(s.starts_at) between p.start_date and p.end_date;
 return jsonb_build_object('start',p.start_date,'end',p.end_date,'payday',p.payday,'estimated',est,'confirmed',confirmed,'taught',taught,'scheduled',scheduled);
end $$;
