-- T2 P8 pay breakdown (GPT). Read only: no new table, rate, tier or money rule.
-- One teacher, one pay period: each meeting shows what its pay is made of
-- (date, class, schedule kind, hours, the confirmed SalaryRevision tier = pay_rates row,
-- its id as the rate source, and the amount). Totals are the exact sums of the rows.
--  confirmed : approved + payable report whose snapshot names a confirmed pay_rates row
--              with the same rate and minutes; amount = the approved pay_amount.
--  pending   : no report yet (or a draft), report waiting for approval, report sent back
--              (save_teaching_log reopens it), or a highest group still waiting.
--              Estimates follow my_pay_summary exactly: a submitted report shows
--              compute_session_pay's amount; a highest group shows its greatest amount minus what
--              is confirmed in it, on its first waiting row (the others 0).
--  unpriced  : no confirmed tier (reasons exactly ["no-rate"], what lock_pay_period blocks on),
--              or an approved amount whose tier can no longer be traced ('no-rate-source').
--              Listed with the reason, counted 0, never guessed.
--  not_paid  : approved but not payable for any other reason, imported history, cancelled, or
--              (locked period) any meeting without a submitted/approved report, or an approved
--              row still waiting on its highest group: 'period-closed'.
-- Access: a teacher reads only their own; an admin reads any teacher in their school.
-- Packages/pay readPayBreakdown refuses the answer if totals and rows ever differ.
create function public.pay_breakdown(p_teacher uuid default null,p_date date default null) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_actor uuid:=auth.uid(); v_org uuid:=public.current_org(); v_teacher uuid; v_name text; v_found boolean;
 v_today date:=public.bangkok_date(now()); v_period record; v_row record; v_rate record;
 v_pay jsonb; v_tier jsonb; v_state text; v_reasons jsonb; v_amount numeric; v_estimate numeric;
 v_minutes integer; v_report boolean; v_rate_id uuid; v_locked boolean; v_group text; v_item record; v_rest numeric;
 v_mixed_est jsonb:='{}'::jsonb; v_mixed_conf jsonb:='{}'::jsonb; v_mixed_carrier jsonb:='{}'::jsonb;
 v_rows jsonb:='[]'::jsonb; v_confirmed numeric:=0; v_pending numeric:=0;
 v_n_confirmed integer:=0; v_n_pending integer:=0; v_n_unpriced integer:=0; v_n_not_paid integer:=0;
begin
 if v_actor is null or v_org is null then raise exception 'No access' using errcode='42501',hint='no-access'; end if;
 v_teacher:=coalesce(p_teacher,v_actor);
 if not (public.has_role('admin',v_org) or (v_teacher=v_actor and public.has_role('teacher',v_org))) then
  raise exception 'No access' using errcode='42501',hint='no-access';
 end if;
 select p.display_name,true into v_name,v_found from public.profiles p where p.id=v_teacher and p.org_id=v_org;
 if v_found is null then raise exception 'No access' using errcode='42501',hint='no-access'; end if;
 select * into v_period from public.pay_period_for(coalesce(p_date,v_today));
 v_locked:=coalesce((select pp.locked_at is not null from public.pay_periods pp
  where pp.org_id=v_org and pp.start_date=v_period.start_date),false);

 for v_row in
  select s.id session_id,s.starts_at,s.ends_at,s.kind,s.pay_kind,s.course_levels,s.status session_status,
   s.mixed_group_id,s.mixed_pay_mode,c.id class_id,c.name class_name,
   l.id log_id,l.status log_status,l.payable,l.pay_amount,l.pay_detail,l.present,l.english,l.is_ta
  from public.sessions s
  join public.classes c on c.org_id=s.org_id and c.id=s.class_id
  left join public.teaching_logs l on l.org_id=s.org_id and l.session_id=s.id and l.author_id=v_teacher
  where s.org_id=v_org
   and public.bangkok_date(s.starts_at) between v_period.start_date and v_period.end_date
   and (s.teacher_id=v_teacher or l.id is not null)
   and (s.status<>'cancelled' or l.id is not null)
  order by s.starts_at,s.id
 loop
  v_minutes:=(extract(epoch from v_row.ends_at-v_row.starts_at)/60)::integer;
  v_report:=v_row.log_id is not null and v_row.log_status<>'draft';
  v_tier:=null; v_amount:=0; v_estimate:=0;
  v_group:=case when v_row.mixed_pay_mode='highest' and v_row.mixed_group_id is not null then v_row.mixed_group_id::text end;
  if v_row.log_status='approved' then
   v_reasons:=coalesce(v_row.pay_detail->'reasons','[]'::jsonb);
   if v_group is not null then
    -- As my_pay_summary: the group's highest original amount, minus what is already confirmed in it.
    v_pay:=public.mixed_original_pay(v_row.pay_detail);
    v_mixed_est:=jsonb_set(v_mixed_est,array[v_group],to_jsonb(greatest(coalesce((v_mixed_est->>v_group)::numeric,0),
     case when coalesce((v_pay->>'eligible')::boolean,false) and v_row.session_status<>'cancelled'
      and v_pay->>'amount' ~ '^\d+(\.\d+)?$' then (v_pay->>'amount')::numeric else 0 end)));
    if v_row.payable then
     v_mixed_conf:=jsonb_set(v_mixed_conf,array[v_group],to_jsonb(coalesce((v_mixed_conf->>v_group)::numeric,0)+coalesce(v_row.pay_amount,0)));
    end if;
   end if;
   if v_row.payable then
    v_rate_id:=case when v_row.pay_detail->>'rate_id' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     then (v_row.pay_detail->>'rate_id')::uuid end;
    -- The tier must be a confirmed row of this school with the rate and minutes the approval used.
    select r.id,r.pay_kind,r.course_level,r.amount,r.per_minutes,r.valid_from into v_rate from public.pay_rates r
    where r.id=v_rate_id and r.org_id=v_org and r.confirmed_at is not null
     and r.amount=case when v_row.pay_detail->>'rate' ~ '^\d+(\.\d+)?$' then (v_row.pay_detail->>'rate')::numeric end
     and r.per_minutes=case when v_row.pay_detail->>'per_minutes' ~ '^\d+$' then (v_row.pay_detail->>'per_minutes')::integer end;
    if v_rate.id is null or v_row.pay_amount is null then
     v_state:='unpriced'; v_reasons:='["no-rate-source"]'::jsonb;
    else
     v_state:='confirmed'; v_amount:=v_row.pay_amount;
     v_tier:=jsonb_build_object('rate_id',v_rate.id,'pay_kind',v_rate.pay_kind,'course_level',v_rate.course_level,
      'rate',v_rate.amount,'per_minutes',v_rate.per_minutes,'valid_from',v_rate.valid_from);
    end if;
   -- Only exactly ["no-rate"] is what lock_pay_period blocks on; any other stop reason is final.
   elsif v_reasons='["no-rate"]'::jsonb then v_state:='unpriced';
   elsif v_reasons ? 'mixed-pending' then v_state:='pending';
   else v_state:='not_paid';
   end if;
   if jsonb_array_length(v_reasons)=0 and v_state<>'confirmed' then v_reasons:='["not-taught"]'::jsonb; end if;
  elsif v_row.log_status='imported' then v_state:='not_paid'; v_reasons:='["imported-history"]'::jsonb;
  elsif v_row.log_status='submitted' then
   -- Same estimate as my_pay_summary: the existing pay rule with the report's own numbers.
   v_pay:=public.compute_session_pay(v_org,v_row.pay_kind,v_row.course_levels,v_minutes,v_row.present,v_row.english,v_row.is_ta,
    case when v_row.session_status='cancelled' then 'cancelled' else 'taught' end,public.bangkok_date(v_row.starts_at),v_today);
   v_amount:=case when coalesce((v_pay->>'eligible')::boolean,false) and v_row.session_status<>'cancelled'
    and v_pay->>'amount' ~ '^\d+(\.\d+)?$' then (v_pay->>'amount')::numeric else 0 end;
   if coalesce(v_pay->'reasons','[]'::jsonb)='["no-rate"]'::jsonb then
    v_state:='unpriced'; v_reasons:='["no-rate","waiting-approval"]'::jsonb;
   elsif v_group is not null then
    -- A highest group pays once per teacher: its estimate is placed on one row after the loop.
    v_state:='pending'; v_reasons:='["waiting-approval","mixed-pending"]'::jsonb||coalesce(v_pay->'reasons','[]'::jsonb);
    v_mixed_est:=jsonb_set(v_mixed_est,array[v_group],to_jsonb(greatest(coalesce((v_mixed_est->>v_group)::numeric,0),v_amount)));
   else
    v_state:='pending'; v_reasons:='["waiting-approval"]'::jsonb||coalesce(v_pay->'reasons','[]'::jsonb);
    v_estimate:=v_amount;
   end if;
   v_amount:=0;
  elsif v_row.session_status='cancelled' then v_state:='not_paid'; v_reasons:='["cancelled"]'::jsonb;
  elsif v_row.log_status='rejected' then
   -- save_teaching_log reopens a sent-back report, so it is still waiting while the period is open.
   v_state:='pending'; v_reasons:='["report-sent-back"]'::jsonb;
  else
   -- Draft or no report: the existing pay rule decides whether a confirmed tier exists.
   v_pay:=public.compute_session_pay(v_org,v_row.pay_kind,v_row.course_levels,v_minutes,0,false,false,'taught',
    public.bangkok_date(v_row.starts_at),v_today);
   if v_pay->'reasons' ? 'no-rate' then v_state:='unpriced'; v_reasons:='["no-rate","no-report"]'::jsonb;
   else v_state:='pending'; v_reasons:='["no-report"]'::jsonb;
   end if;
  end if;
  -- A locked period pays nothing more: lock_pay_period does not wait for missing, draft or sent-back
  -- reports, and they can no longer be saved, so they are final as not paid. The same holds for an
  -- approved row still waiting on its highest group: once locked, refresh_mixed_pay is refused, so it
  -- is final too (no carrier, no estimate).
  if v_locked and ((v_state in ('pending','unpriced') and coalesce(v_row.log_status,'none') not in ('submitted','approved'))
   or (v_state='pending' and v_row.log_status='approved')) then
   v_state:='not_paid'; v_reasons:=v_reasons||'["period-closed"]'::jsonb; v_estimate:=0;
  end if;
  if v_group is not null and v_state='pending' and v_row.log_status in ('submitted','approved')
   and not v_mixed_carrier ? v_group then
   v_mixed_carrier:=jsonb_set(v_mixed_carrier,array[v_group],to_jsonb(jsonb_array_length(v_rows)));
  end if;

  v_rows:=v_rows||jsonb_build_array(jsonb_build_object(
   'session_id',v_row.session_id,'report_id',case when v_report then v_row.log_id end,
   'date',public.bangkok_date(v_row.starts_at),'starts_at',v_row.starts_at,'ends_at',v_row.ends_at,
   'class_id',v_row.class_id,'class_name',v_row.class_name,'kind',v_row.kind,'pay_kind',v_row.pay_kind,
   'course_levels',to_jsonb(v_row.course_levels),'minutes',v_minutes,'hours',round(v_minutes/60.0,2),
   'present',case when v_report then v_row.present end,'english',case when v_report then v_row.english end,
   'ta',case when v_report then v_row.is_ta end,
   'state',v_state,'reasons',v_reasons,'tier',v_tier,'rate_source',v_tier->'rate_id',
   'amount',v_amount,'estimate',v_estimate));
  v_confirmed:=v_confirmed+v_amount; v_pending:=v_pending+v_estimate;
  case v_state
   when 'confirmed' then v_n_confirmed:=v_n_confirmed+1;
   when 'pending' then v_n_pending:=v_n_pending+1;
   when 'unpriced' then v_n_unpriced:=v_n_unpriced+1;
   else v_n_not_paid:=v_n_not_paid+1;
  end case;
 end loop;
 -- Highest groups: one waiting row of the group carries what is still to come, the others stay 0.
 for v_item in select key,value from jsonb_each_text(v_mixed_est) loop
  v_rest:=greatest(0,v_item.value::numeric-coalesce((v_mixed_conf->>v_item.key)::numeric,0));
  if v_rest>0 and v_mixed_carrier ? v_item.key then
   v_rows:=jsonb_set(v_rows,array[v_mixed_carrier->>v_item.key,'estimate'],to_jsonb(v_rest));
   v_pending:=v_pending+v_rest;
  end if;
 end loop;

 return jsonb_build_object('teacher_id',v_teacher,'teacher_name',coalesce(v_name,''),
  'period',jsonb_build_object('start',v_period.start_date,'end',v_period.end_date,'payday',v_period.payday),
  'rows',v_rows,
  'totals',jsonb_build_object('confirmed',v_confirmed,'pending',v_pending,'estimated',v_confirmed+v_pending,
   'confirmed_count',v_n_confirmed,'pending_count',v_n_pending,'unpriced_count',v_n_unpriced,'not_paid_count',v_n_not_paid));
end $$;
comment on function public.pay_breakdown(uuid,date) is
 'T2 P8: per teacher per pay period pay breakdown; rows carry the confirmed SalaryRevision tier (pay_rates id) and totals equal the rows. Teacher: own only; admin: own school.';
revoke all on function public.pay_breakdown(uuid,date) from public,anon;
grant execute on function public.pay_breakdown(uuid,date) to authenticated;
