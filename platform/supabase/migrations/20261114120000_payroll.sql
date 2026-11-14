-- T2 P12 payroll (GPT). No screen. No new rate, tier or money rule.
-- (1) Payroll run: issue_payslips(p_date) turns a LOCKED pay period into one payslip per teacher who
--     had a (not cancelled) meeting or a report in it, or a fix to carry; a teacher paid nothing gets a
--     0 payslip so they can still ask about a missing meeting. One payroll lock per school (shared with
--     resolve_pay_dispute) keeps two runs from racing for the same fix. Meeting lines are exactly the approved, payable reports that lock_pay_period put in payouts,
--     each naming the confirmed SalaryRevision tier (pay_rates row of this school) it was priced at.
--     A paid report whose tier cannot be traced stops the run ('no-rate-source'); a teacher whose
--     meeting lines do not add up to their payouts row stops it too ('payout-mismatch').
-- (2) Payslip data: payslip_for(p_teacher, p_date) = tiles (hours, routine, camp, adjustments, net),
--     lines and disputes. Buckets: camp = 'intensive' meetings, routine = every other kind,
--     adjustment = a fixed dispute carried onto a later payslip.
-- (3) Disputes per line: open -> reviewing -> corrected | kept, or withdrawn by the teacher.
--     'corrected' re-prices the meeting with compute_session_pay (confirmed tiers only) from the
--     facts the admin confirms; the raise (never a cut) becomes a pay_adjustment that the next
--     payslip issued after it carries once. Issued payslips are never rewritten. A fix line stores the
--     meeting before and after (old/new minutes and amounts); its minutes are signed (new - old), so the
--     hours across payslips stay right when a fix shortens a meeting but raises its pay.
-- (4) Export data: payroll_bank_rows(p_date) (packages/pay toCsv writes RFC 4180) and
--     payslip_line_tiers(p_line) for the multi-rate view. No bank account data is stored anywhere.
-- Clients only read (RLS: a teacher their own, an admin their school); every write is an RPC
-- with its own audit_log row.

create table public.payslips (
 id uuid primary key default gen_random_uuid(), org_id uuid not null,
 period_start date not null, period_end date not null, payday date not null,
 teacher_id uuid not null,
 -- Can be below 0 only on a payslip whose lines are fixes that shortened a meeting (fix minutes are new - old).
 minutes integer not null default 0,
 meeting_count integer not null default 0 check(meeting_count>=0),
 routine_amount numeric(12,2) not null default 0 check(routine_amount>=0),
 camp_amount numeric(12,2) not null default 0 check(camp_amount>=0),
 adjustment_amount numeric(12,2) not null default 0 check(adjustment_amount>=0),
 net_amount numeric(12,2) not null default 0,
 issued_by uuid not null, issued_at timestamptz not null default now(),
 unique(org_id,id), unique(org_id,period_start,teacher_id),
 check(net_amount=routine_amount+camp_amount+adjustment_amount),
 check(period_end>=period_start and payday>period_end),
 foreign key(org_id,period_start) references public.pay_periods(org_id,start_date),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id),
 foreign key(org_id,issued_by) references public.profiles(org_id,id)
);

create table public.pay_disputes (
 id uuid primary key default gen_random_uuid(), org_id uuid not null,
 payslip_id uuid not null, line_id uuid, session_id uuid, teacher_id uuid not null,
 kind text not null check(kind in ('wrong-hours','wrong-attendance','wrong-rate','missing-meeting','other')),
 note text not null check(length(btrim(note)) between 3 and 500),
 status text not null default 'open' check(status in ('open','reviewing','corrected','kept','withdrawn')),
 answer text check(answer is null or length(btrim(answer)) between 3 and 500),
 opened_at timestamptz not null default now(),
 reviewed_by uuid, reviewed_at timestamptz, resolved_by uuid, resolved_at timestamptz,
 unique(org_id,id),
 -- A missing meeting names the meeting, never a line; every other kind but 'other' names a line.
 check(kind<>'missing-meeting' or (line_id is null and session_id is not null)),
 check(kind='missing-meeting' or session_id is null),
 check(kind in ('other','missing-meeting') or line_id is not null),
 check((status in ('open','reviewing'))=(resolved_at is null)),
 check(status not in ('corrected','kept') or (answer is not null and resolved_by is not null)),
 check((reviewed_by is null)=(reviewed_at is null)),
 foreign key(org_id,payslip_id) references public.payslips(org_id,id),
 foreign key(org_id,session_id) references public.sessions(org_id,id),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id),
 foreign key(org_id,reviewed_by) references public.profiles(org_id,id),
 foreign key(org_id,resolved_by) references public.profiles(org_id,id)
);
-- One live (not withdrawn) dispute per line, per missing meeting, and per payslip for 'other' with no line.
create unique index pay_disputes_one_live on public.pay_disputes(payslip_id,coalesce(line_id,session_id,payslip_id)) where status<>'withdrawn';
create index pay_disputes_open on public.pay_disputes(org_id,status) where status in ('open','reviewing');

create table public.pay_adjustments (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, teacher_id uuid not null,
 dispute_id uuid not null unique, from_payslip_id uuid not null, session_id uuid not null,
 amount numeric(12,2) not null check(amount>0),
 detail jsonb not null check(jsonb_typeof(detail)='object'),
 created_by uuid not null, created_at timestamptz not null default now(),
 unique(org_id,id),
 foreign key(org_id,dispute_id) references public.pay_disputes(org_id,id),
 foreign key(org_id,from_payslip_id) references public.payslips(org_id,id),
 foreign key(org_id,session_id) references public.sessions(org_id,id),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id),
 foreign key(org_id,created_by) references public.profiles(org_id,id)
);

create table public.payslip_lines (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, payslip_id uuid not null,
 line_kind text not null check(line_kind in ('meeting','adjustment')),
 log_id uuid unique, adjustment_id uuid unique, session_id uuid,
 date date not null, class_name text not null default '',
 schedule_kind text not null, bucket text not null check(bucket in ('routine','camp','adjustment')),
 minutes integer not null check(minutes>=0 or line_kind='adjustment'), pay_kind text not null, course_levels text[] not null default '{}',
 rate_id uuid references public.pay_rates(id), rate numeric(10,2), per_minutes integer,
 present integer, english boolean, ta boolean,
 amount numeric(12,2) not null check(amount>=0),
 -- Fix lines only: the meeting before and after the fix. minutes = new - old (below 0 when the fix shortened it), amount = new - old.
 old_minutes integer check(old_minutes>=0), new_minutes integer check(new_minutes>=0),
 old_amount numeric(12,2) check(old_amount>=0), new_amount numeric(12,2) check(new_amount>=0),
 unique(org_id,id),
 check(line_kind<>'meeting' or (log_id is not null and session_id is not null and rate_id is not null and adjustment_id is null and bucket in ('routine','camp')
  and old_minutes is null and new_minutes is null and old_amount is null and new_amount is null)),
 check(line_kind<>'adjustment' or (adjustment_id is not null and log_id is null and bucket='adjustment'
  and old_minutes is not null and new_minutes is not null and old_amount is not null and new_amount is not null
  and amount=new_amount-old_amount and minutes=new_minutes-old_minutes)),
 foreign key(org_id,payslip_id) references public.payslips(org_id,id),
 foreign key(org_id,log_id) references public.teaching_logs(org_id,id),
 foreign key(org_id,adjustment_id) references public.pay_adjustments(org_id,id),
 foreign key(org_id,session_id) references public.sessions(org_id,id)
);
create index payslip_lines_slip on public.payslip_lines(payslip_id,date);
alter table public.pay_disputes add foreign key(org_id,line_id) references public.payslip_lines(org_id,id);

alter table public.payslips enable row level security;
alter table public.payslip_lines enable row level security;
alter table public.pay_disputes enable row level security;
alter table public.pay_adjustments enable row level security;
create policy payslip_read on public.payslips for select to authenticated
 using(org_id=public.current_org() and (public.has_role('admin') or (teacher_id=auth.uid() and public.has_role('teacher'))));
create policy payslip_line_read on public.payslip_lines for select to authenticated
 using(org_id=public.current_org() and (public.has_role('admin') or exists(select 1 from public.payslips p
  where p.id=payslip_lines.payslip_id and p.teacher_id=auth.uid() and public.has_role('teacher'))));
create policy pay_dispute_read on public.pay_disputes for select to authenticated
 using(org_id=public.current_org() and (public.has_role('admin') or (teacher_id=auth.uid() and public.has_role('teacher'))));
create policy pay_adjustment_read on public.pay_adjustments for select to authenticated
 using(org_id=public.current_org() and (public.has_role('admin') or (teacher_id=auth.uid() and public.has_role('teacher'))));
revoke all on public.payslips,public.payslip_lines,public.pay_disputes,public.pay_adjustments from anon,authenticated;
grant select on public.payslips,public.payslip_lines,public.pay_disputes,public.pay_adjustments to authenticated;
grant all on public.payslips,public.payslip_lines,public.pay_disputes,public.pay_adjustments to service_role;

-- The confirmed tier of this school that an approved snapshot was priced at (same rule as pay_breakdown).
create function public.payroll_rate_of(p_org uuid,p_detail jsonb) returns uuid
language sql stable security definer set search_path=pg_catalog as $$
 select r.id from public.pay_rates r
 where r.org_id=p_org and r.confirmed_at is not null
  and r.id=case when p_detail->>'rate_id' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (p_detail->>'rate_id')::uuid end
  and r.amount=case when p_detail->>'rate' ~ '^\d+(\.\d+)?$' then (p_detail->>'rate')::numeric end
  and r.per_minutes=case when p_detail->>'per_minutes' ~ '^\d+$' then (p_detail->>'per_minutes')::integer end
$$;
revoke all on function public.payroll_rate_of(uuid,jsonb) from public,anon,authenticated;

-- (1) Payroll run. Admin only, one run per locked period.
create function public.issue_payslips(p_date date) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.current_org(); v_actor uuid:=auth.uid(); v_period record; v_locked timestamptz;
 v_teacher uuid; v_slip uuid; v_list jsonb:='[]'::jsonb; v_total numeric:=0; v_net numeric;
begin
 if v_actor is null or v_org is null or not public.has_role('admin',v_org) then
  raise exception 'Admin required' using errcode='42501',hint='no-access';
 end if;
 if p_date is null then raise exception 'Pick a date in the pay period' using errcode='22023',hint='bad-date'; end if;
 select * into v_period from public.pay_period_for(p_date);
 -- One payroll lock per school (also taken by resolve_pay_dispute): two runs never race for the same fix.
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':payroll',0));
 select pp.locked_at into v_locked from public.pay_periods pp where pp.org_id=v_org and pp.start_date=v_period.start_date;
 if v_locked is null then raise exception 'Lock the pay period first' using errcode='55000',hint='period-open'; end if;
 if exists(select 1 from public.payslips p where p.org_id=v_org and p.period_start=v_period.start_date) then
  raise exception 'Payslips already issued for this period' using errcode='55000',hint='already-issued';
 end if;
 -- Rates only from SalaryRevision: every paid meeting names a confirmed tier of this school.
 if exists(select 1 from public.teaching_logs l join public.sessions s on s.org_id=l.org_id and s.id=l.session_id
  where l.org_id=v_org and l.status='approved' and l.payable and public.bangkok_date(s.starts_at) between v_period.start_date and v_period.end_date
   and (l.pay_amount is null or public.payroll_rate_of(v_org,l.pay_detail) is null)) then
  raise exception 'A paid meeting has no confirmed rate' using errcode='55000',hint='no-rate-source';
 end if;

 -- Every teacher with a meeting or a report in the period gets a payslip (0 if nothing was paid),
 -- so a teacher whose only meeting was missed can still ask about it ('missing-meeting').
 for v_teacher in
  select s.teacher_id from public.sessions s
  where s.org_id=v_org and s.teacher_id is not null and s.status<>'cancelled'
   and public.bangkok_date(s.starts_at) between v_period.start_date and v_period.end_date
  union
  select l.author_id from public.teaching_logs l join public.sessions s on s.org_id=l.org_id and s.id=l.session_id
  where l.org_id=v_org and public.bangkok_date(s.starts_at) between v_period.start_date and v_period.end_date
  union
  select a.teacher_id from public.pay_adjustments a join public.payslips f on f.id=a.from_payslip_id
  where a.org_id=v_org and f.period_start<v_period.start_date
   and not exists(select 1 from public.payslip_lines x where x.adjustment_id=a.id)
  order by 1
 loop
  insert into public.payslips(org_id,period_start,period_end,payday,teacher_id,issued_by)
  values(v_org,v_period.start_date,v_period.end_date,v_period.payday,v_teacher,v_actor) returning id into v_slip;
  insert into public.payslip_lines(org_id,payslip_id,line_kind,log_id,session_id,date,class_name,schedule_kind,bucket,
   minutes,pay_kind,course_levels,rate_id,rate,per_minutes,present,english,ta,amount)
  select v_org,v_slip,'meeting',l.id,s.id,public.bangkok_date(s.starts_at),coalesce(c.name,''),s.kind,
   case when s.kind='intensive' then 'camp' else 'routine' end,
   (extract(epoch from s.ends_at-s.starts_at)/60)::integer,s.pay_kind,s.course_levels,r.id,r.amount,r.per_minutes,
   l.present,l.english,l.is_ta,l.pay_amount
  from public.teaching_logs l
  join public.sessions s on s.org_id=l.org_id and s.id=l.session_id
  join public.pay_rates r on r.id=public.payroll_rate_of(v_org,l.pay_detail)
  left join public.classes c on c.org_id=s.org_id and c.id=s.class_id
  where l.org_id=v_org and l.author_id=v_teacher and l.status='approved' and l.payable
   and public.bangkok_date(s.starts_at) between v_period.start_date and v_period.end_date;
  -- Fixed disputes from earlier payslips, each carried once. The line keeps the meeting before and after
  -- the fix; its minutes are new - old (signed), so the hours never count a meeting twice and a shorter
  -- meeting takes its lost minutes off.
  insert into public.payslip_lines(org_id,payslip_id,line_kind,adjustment_id,session_id,date,class_name,schedule_kind,bucket,
   minutes,pay_kind,course_levels,rate_id,rate,per_minutes,present,english,ta,amount,old_minutes,new_minutes,old_amount,new_amount)
  select v_org,v_slip,'adjustment',a.id,s.id,public.bangkok_date(s.starts_at),coalesce(c.name,''),s.kind,'adjustment',
   x.new_minutes-x.old_minutes,s.pay_kind,s.course_levels,
   case when a.detail->>'rate_id' ~ '^[0-9a-f-]{36}$' then (a.detail->>'rate_id')::uuid end,
   (a.detail->>'rate')::numeric,(a.detail->>'per_minutes')::integer,
   (a.detail->>'present')::integer,(a.detail->>'english')::boolean,(a.detail->>'ta')::boolean,a.amount,
   x.old_minutes,x.new_minutes,x.old_amount,x.old_amount+a.amount
  from public.pay_adjustments a
  cross join lateral (select coalesce((a.detail->>'old_minutes')::integer,0) old_minutes,
    coalesce((a.detail->>'new_minutes')::integer,(a.detail->>'minutes')::integer,0) new_minutes,
    coalesce((a.detail->>'old_amount')::numeric,0) old_amount) x
  join public.payslips f on f.id=a.from_payslip_id
  join public.sessions s on s.org_id=a.org_id and s.id=a.session_id
  left join public.classes c on c.org_id=s.org_id and c.id=s.class_id
  where a.org_id=v_org and a.teacher_id=v_teacher and f.period_start<v_period.start_date
   and not exists(select 1 from public.payslip_lines x where x.adjustment_id=a.id);
  update public.payslips p set minutes=x.m,meeting_count=x.n,routine_amount=x.r,camp_amount=x.c,adjustment_amount=x.a,net_amount=x.r+x.c+x.a
  from (select coalesce(sum(minutes),0)::integer m,count(*) filter (where line_kind='meeting')::integer n,
    coalesce(sum(amount) filter (where bucket='routine'),0) r,coalesce(sum(amount) filter (where bucket='camp'),0) c,
    coalesce(sum(amount) filter (where bucket='adjustment'),0) a
   from public.payslip_lines where payslip_id=v_slip) x
  where p.id=v_slip returning p.net_amount into v_net;
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,v_actor,'payslip.issued','payslips',v_slip::text,
   jsonb_build_object('period_start',v_period.start_date,'teacher_id',v_teacher,'net',v_net));
  v_list:=v_list||jsonb_build_array(jsonb_build_object('payslip_id',v_slip,'teacher_id',v_teacher,'net',v_net));
  v_total:=v_total+v_net;
 end loop;

 -- Meeting money must equal what the lock wrote to payouts, teacher by teacher.
 if exists(select 1 from public.payslips p
   left join public.payouts o on o.org_id=p.org_id and o.period_start=p.period_start and o.teacher_id=p.teacher_id
   where p.org_id=v_org and p.period_start=v_period.start_date and coalesce(o.amount,0)<>p.routine_amount+p.camp_amount)
  or exists(select 1 from public.payouts o where o.org_id=v_org and o.period_start=v_period.start_date and o.amount>0
   and not exists(select 1 from public.payslips p where p.org_id=o.org_id and p.period_start=o.period_start and p.teacher_id=o.teacher_id)) then
  raise exception 'Payslips do not match the locked payouts' using errcode='55000',hint='payout-mismatch';
 end if;
 return jsonb_build_object('period',jsonb_build_object('start',v_period.start_date,'end',v_period.end_date,'payday',v_period.payday),
  'issued',jsonb_array_length(v_list),'total',v_total,'payslips',v_list);
end $$;

-- (2) Payslip data for one teacher and one period.
create function public.payslip_for(p_teacher uuid default null,p_date date default null) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_actor uuid:=auth.uid(); v_org uuid:=public.current_org(); v_teacher uuid; v_name text; v_found boolean;
 v_period record; v_locked boolean; v_slip public.payslips;
begin
 if v_actor is null or v_org is null then raise exception 'No access' using errcode='42501',hint='no-access'; end if;
 v_teacher:=coalesce(p_teacher,v_actor);
 if not (public.has_role('admin',v_org) or (v_teacher=v_actor and public.has_role('teacher',v_org))) then
  raise exception 'No access' using errcode='42501',hint='no-access';
 end if;
 select p.display_name,true into v_name,v_found from public.profiles p where p.id=v_teacher and p.org_id=v_org;
 if v_found is null then raise exception 'No access' using errcode='42501',hint='no-access'; end if;
 select * into v_period from public.pay_period_for(coalesce(p_date,public.bangkok_date(now())));
 v_locked:=coalesce((select pp.locked_at is not null from public.pay_periods pp where pp.org_id=v_org and pp.start_date=v_period.start_date),false);
 select * into v_slip from public.payslips p where p.org_id=v_org and p.period_start=v_period.start_date and p.teacher_id=v_teacher;
 if v_slip.id is null then
  return jsonb_build_object('state','not-issued','locked',v_locked,'teacher_id',v_teacher,'teacher_name',coalesce(v_name,''),
   'period',jsonb_build_object('start',v_period.start_date,'end',v_period.end_date,'payday',v_period.payday));
 end if;
 return jsonb_build_object('state','issued','locked',v_locked,'payslip_id',v_slip.id,'teacher_id',v_teacher,'teacher_name',coalesce(v_name,''),
  'period',jsonb_build_object('start',v_slip.period_start,'end',v_slip.period_end,'payday',v_slip.payday),
  'issued_at',v_slip.issued_at,
  'tiles',jsonb_build_object('minutes',v_slip.minutes,'hours',round(v_slip.minutes/60.0,2),'meetings',v_slip.meeting_count,
   'routine',v_slip.routine_amount,'camp',v_slip.camp_amount,'adjustments',v_slip.adjustment_amount,'net',v_slip.net_amount),
  'lines',coalesce((select jsonb_agg(jsonb_build_object('line_id',x.id,'line_kind',x.line_kind,'session_id',x.session_id,'date',x.date,
    'class_name',x.class_name,'schedule_kind',x.schedule_kind,'bucket',x.bucket,'minutes',x.minutes,'hours',round(x.minutes/60.0,2),
    'pay_kind',x.pay_kind,'course_levels',to_jsonb(x.course_levels),'rate_id',x.rate_id,'rate',x.rate,'per_minutes',x.per_minutes,
    'present',x.present,'english',x.english,'ta',x.ta,'amount',x.amount,
    'old_minutes',x.old_minutes,'new_minutes',x.new_minutes,'old_amount',x.old_amount,'new_amount',x.new_amount,
    'dispute',(select jsonb_build_object('id',d.id,'kind',d.kind,'status',d.status) from public.pay_disputes d
      where d.line_id=x.id and d.status<>'withdrawn'))
    order by x.date,x.line_kind desc,x.id) from public.payslip_lines x where x.payslip_id=v_slip.id),'[]'::jsonb),
  'disputes',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'line_id',d.line_id,'session_id',d.session_id,'kind',d.kind,
    'note',d.note,'status',d.status,'answer',d.answer,'opened_at',d.opened_at,'resolved_at',d.resolved_at,
    'adjustment',(select a.amount from public.pay_adjustments a where a.dispute_id=d.id))
    order by d.opened_at,d.id) from public.pay_disputes d where d.payslip_id=v_slip.id),'[]'::jsonb));
end $$;

-- (2b) Multi-rate view: the confirmed tiers in effect on the meeting's date; the one that priced it is 'used'.
create function public.payslip_line_tiers(p_line uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_line record;
begin
 select x.*,p.teacher_id into v_line from public.payslip_lines x join public.payslips p on p.id=x.payslip_id
 where x.id=p_line and x.org_id=v_org;
 if auth.uid() is null or v_line.id is null or not (public.has_role('admin',v_org) or (v_line.teacher_id=auth.uid() and public.has_role('teacher',v_org))) then
  raise exception 'No access' using errcode='42501',hint='no-access';
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('rate_id',r.id,'pay_kind',r.pay_kind,'course_level',r.course_level,'rate',r.amount,
   'per_minutes',r.per_minutes,'valid_from',r.valid_from,'used',r.id=v_line.rate_id) order by r.amount desc,r.course_level)
  from public.pay_rates r
  where r.org_id=v_org and r.pay_kind=v_line.pay_kind and r.confirmed_at is not null and r.valid_from<=v_line.date
   and (v_line.pay_kind<>'regular' or r.course_level=any(v_line.course_levels))
   and r.valid_from=(select max(y.valid_from) from public.pay_rates y where y.org_id=r.org_id and y.pay_kind=r.pay_kind
    and y.course_level=r.course_level and y.confirmed_at is not null and y.valid_from<=v_line.date)),'[]'::jsonb);
end $$;

-- (3) Disputes.
create function public.open_pay_dispute(p_payslip uuid,p_kind text,p_note text,p_line uuid default null,p_session uuid default null) returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_actor uuid:=auth.uid(); v_slip public.payslips; v_id uuid; v_note text:=btrim(coalesce(p_note,''));
begin
 -- Row lock: two questions sent at once wait for each other, so the second gets 'already-disputed'.
 select * into v_slip from public.payslips p where p.id=p_payslip and p.org_id=v_org for update;
 if v_actor is null or v_slip.id is null or v_slip.teacher_id<>v_actor or not public.has_role('teacher',v_org) then
  raise exception 'No access' using errcode='42501',hint='no-access';
 end if;
 if p_kind is null or p_kind not in ('wrong-hours','wrong-attendance','wrong-rate','missing-meeting','other') then
  raise exception 'Pick what is wrong' using errcode='22023',hint='bad-kind';
 end if;
 if length(v_note) not between 3 and 500 then raise exception 'Write what is wrong' using errcode='22023',hint='note-missing'; end if;
 if p_kind='missing-meeting' then
  if p_session is null or p_line is not null or not exists(select 1 from public.sessions s where s.id=p_session and s.org_id=v_org
    and public.bangkok_date(s.starts_at) between v_slip.period_start and v_slip.period_end
    and (s.teacher_id=v_actor or exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.author_id=v_actor))) then
   raise exception 'That meeting is not yours in this pay period' using errcode='22023',hint='not-in-period';
  end if;
  if exists(select 1 from public.sessions s where s.id=p_session and s.status='cancelled') then
   raise exception 'That meeting was cancelled' using errcode='22023',hint='cancelled';
  end if;
  if exists(select 1 from public.payslip_lines x where x.payslip_id=v_slip.id and x.session_id=p_session and x.line_kind='meeting') then
   raise exception 'That meeting is already on the payslip' using errcode='22023',hint='already-paid';
  end if;
 else
  if p_session is not null or (p_line is null and p_kind<>'other') or (p_line is not null and not exists(select 1 from public.payslip_lines x
    where x.id=p_line and x.payslip_id=v_slip.id and x.line_kind='meeting')) then
   raise exception 'Pick a meeting line on this payslip' using errcode='22023',hint='not-on-payslip';
  end if;
 end if;
 if exists(select 1 from public.pay_disputes d where d.payslip_id=v_slip.id and d.status<>'withdrawn'
   and coalesce(d.line_id,d.session_id,d.payslip_id)=coalesce(p_line,p_session,v_slip.id)) then
  raise exception 'This already has a question' using errcode='55000',hint='already-disputed';
 end if;
 begin
  insert into public.pay_disputes(org_id,payslip_id,line_id,session_id,teacher_id,kind,note)
  values(v_org,v_slip.id,p_line,p_session,v_actor,p_kind,v_note) returning id into v_id;
 exception when unique_violation then
  raise exception 'This already has a question' using errcode='55000',hint='already-disputed';
 end;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,v_actor,'pay_dispute.opened','pay_disputes',v_id::text,jsonb_build_object('payslip_id',v_slip.id,'kind',p_kind));
 return v_id;
end $$;

create function public.review_pay_dispute(p_dispute uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_actor uuid:=auth.uid(); v_d public.pay_disputes;
begin
 if v_actor is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501',hint='no-access'; end if;
 select * into v_d from public.pay_disputes d where d.id=p_dispute and d.org_id=v_org for update;
 if v_d.id is null then raise exception 'No access' using errcode='42501',hint='no-access'; end if;
 if v_d.teacher_id=v_actor then raise exception 'Another admin answers your own question' using errcode='42501',hint='own-dispute'; end if;
 -- Already being checked (maybe by another admin): nothing to do, and no second audit row.
 if v_d.status='reviewing' then return; end if;
 if v_d.status<>'open' then raise exception 'This question is not open' using errcode='55000',hint='not-open'; end if;
 update public.pay_disputes set status='reviewing',reviewed_by=v_actor,reviewed_at=now() where id=v_d.id;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,v_actor,'pay_dispute.reviewing','pay_disputes',v_d.id::text,'{}'::jsonb);
end $$;

-- p_facts (all optional, 'corrected' only): minutes 1-600, present 0-200, english, ta.
-- Missing facts keep the line's own numbers. A missing meeting starts from the teacher's own report
-- of it when there is one (present, English, TA), else 0 present / no English / TA if not the booked
-- teacher; its minutes are the booked length.
create function public.resolve_pay_dispute(p_dispute uuid,p_outcome text,p_answer text,p_facts jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.current_org(); v_actor uuid:=auth.uid(); v_d public.pay_disputes; v_answer text:=btrim(coalesce(p_answer,''));
 v_line public.payslip_lines; v_s public.sessions; v_log public.teaching_logs; v_f jsonb:=coalesce(p_facts,'{}'::jsonb);
 v_minutes integer; v_old_minutes integer:=0; v_present integer; v_english boolean; v_ta boolean; v_pay jsonb; v_old numeric:=0; v_new numeric; v_adj uuid;
begin
 if v_actor is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501',hint='no-access'; end if;
 -- Same school-wide payroll lock as issue_payslips: a fix never lands while a run is picking up fixes.
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':payroll',0));
 select * into v_d from public.pay_disputes d where d.id=p_dispute and d.org_id=v_org for update;
 if v_d.id is null then raise exception 'No access' using errcode='42501',hint='no-access'; end if;
 if v_d.teacher_id=v_actor then raise exception 'Another admin answers your own question' using errcode='42501',hint='own-dispute'; end if;
 if v_d.status not in ('open','reviewing') then raise exception 'This question is not open' using errcode='55000',hint='not-open'; end if;
 if p_outcome is null or p_outcome not in ('corrected','kept') then raise exception 'Pick fixed or kept' using errcode='22023',hint='bad-outcome'; end if;
 if length(v_answer) not between 3 and 500 then raise exception 'Write the answer' using errcode='22023',hint='answer-missing'; end if;
 if p_outcome='kept' then
  update public.pay_disputes set status='kept',answer=v_answer,resolved_by=v_actor,resolved_at=now() where id=v_d.id;
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,v_actor,'pay_dispute.kept','pay_disputes',v_d.id::text,'{}'::jsonb);
  return jsonb_build_object('status','kept','adjustment_id',null,'amount',0);
 end if;

 if v_d.line_id is null and v_d.session_id is null then
  raise exception 'Nothing to re-price: keep it and explain' using errcode='55000',hint='no-line';
 end if;
 if jsonb_typeof(v_f)<>'object'
  or (v_f ? 'minutes' and not (jsonb_typeof(v_f->'minutes')='number' and v_f->>'minutes' ~ '^\d+$' and (v_f->>'minutes')::integer between 1 and 600))
  or (v_f ? 'present' and not (jsonb_typeof(v_f->'present')='number' and v_f->>'present' ~ '^\d+$' and (v_f->>'present')::integer between 0 and 200))
  or (v_f ? 'english' and jsonb_typeof(v_f->'english')<>'boolean')
  or (v_f ? 'ta' and jsonb_typeof(v_f->'ta')<>'boolean') then
  raise exception 'Check the corrected numbers' using errcode='22023',hint='bad-facts';
 end if;
 if v_d.line_id is not null then
  select * into v_line from public.payslip_lines x where x.id=v_d.line_id;
  select * into v_s from public.sessions s where s.id=v_line.session_id;
  v_old:=v_line.amount; v_old_minutes:=v_line.minutes;
  v_minutes:=coalesce((v_f->>'minutes')::integer,v_line.minutes); v_present:=coalesce((v_f->>'present')::integer,v_line.present,0);
  v_english:=coalesce((v_f->>'english')::boolean,v_line.english,false); v_ta:=coalesce((v_f->>'ta')::boolean,v_line.ta,false);
 else
  select * into v_s from public.sessions s where s.id=v_d.session_id;
  select * into v_log from public.teaching_logs l where l.org_id=v_org and l.session_id=v_d.session_id and l.author_id=v_d.teacher_id;
  v_minutes:=coalesce((v_f->>'minutes')::integer,(extract(epoch from v_s.ends_at-v_s.starts_at)/60)::integer);
  v_present:=coalesce((v_f->>'present')::integer,v_log.present,0);
  v_english:=coalesce((v_f->>'english')::boolean,v_log.english,false);
  v_ta:=coalesce((v_f->>'ta')::boolean,v_log.is_ta,v_s.teacher_id is distinct from v_d.teacher_id);
 end if;
 -- A highest group is paid once for the whole group; one meeting cannot be re-priced alone.
 if v_s.mixed_pay_mode='highest' then raise exception 'Highest-paid groups are fixed as a group' using errcode='55000',hint='mixed-group'; end if;
 v_pay:=public.compute_session_pay(v_org,v_s.pay_kind,v_s.course_levels,v_minutes,v_present,v_english,v_ta,
  case when v_s.status='cancelled' then 'cancelled' else 'taught' end,public.bangkok_date(v_s.starts_at),public.bangkok_date(now()));
 if not coalesce((v_pay->>'eligible')::boolean,false) then
  if v_pay->'reasons' ? 'no-rate' then raise exception 'No confirmed rate for this meeting' using errcode='55000',hint='no-rate'; end if;
  raise exception 'This meeting is not payable with these numbers' using errcode='55000',hint='not-payable';
 end if;
 v_new:=(v_pay->>'amount')::numeric;
 if v_new-v_old<=0 then raise exception 'The fix does not raise the pay: keep it and explain' using errcode='55000',hint='no-raise'; end if;
 insert into public.pay_adjustments(org_id,teacher_id,dispute_id,from_payslip_id,session_id,amount,detail,created_by)
 values(v_org,v_d.teacher_id,v_d.id,v_d.payslip_id,v_s.id,v_new-v_old,
  v_pay||jsonb_build_object('minutes',v_minutes,'old_minutes',v_old_minutes,'new_minutes',v_minutes,
   'present',v_present,'english',v_english,'ta',v_ta,'old_amount',v_old,'new_amount',v_new),v_actor)
 returning id into v_adj;
 update public.pay_disputes set status='corrected',answer=v_answer,resolved_by=v_actor,resolved_at=now() where id=v_d.id;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,v_actor,'pay_dispute.corrected','pay_disputes',v_d.id::text,
  jsonb_build_object('adjustment_id',v_adj,'amount',v_new-v_old,'rate_id',v_pay->'rate_id'));
 return jsonb_build_object('status','corrected','adjustment_id',v_adj,'amount',v_new-v_old);
end $$;

create function public.withdraw_pay_dispute(p_dispute uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_actor uuid:=auth.uid(); v_d public.pay_disputes;
begin
 select * into v_d from public.pay_disputes d where d.id=p_dispute and d.org_id=v_org for update;
 if v_actor is null or v_d.id is null or v_d.teacher_id<>v_actor or not public.has_role('teacher',v_org) then
  raise exception 'No access' using errcode='42501',hint='no-access';
 end if;
 if v_d.status not in ('open','reviewing') then raise exception 'This question is not open' using errcode='55000',hint='not-open'; end if;
 update public.pay_disputes set status='withdrawn',resolved_at=now() where id=v_d.id;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,v_actor,'pay_dispute.withdrawn','pay_disputes',v_d.id::text,'{}'::jsonb);
end $$;

-- (4) Bank file rows for an issued period (headers = packages/pay BANK_HEADERS). Admin only.
create function public.payroll_bank_rows(p_date date) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_period record;
begin
 if auth.uid() is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501',hint='no-access'; end if;
 if p_date is null then raise exception 'Pick a date in the pay period' using errcode='22023',hint='bad-date'; end if;
 select * into v_period from public.pay_period_for(p_date);
 if not exists(select 1 from public.payslips p where p.org_id=v_org and p.period_start=v_period.start_date) then
  raise exception 'Issue the payslips first' using errcode='55000',hint='not-issued';
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('payday',p.payday,'period_start',p.period_start,'period_end',p.period_end,
   'teacher_id',p.teacher_id,'teacher',coalesce(f.display_name,''),'paid_meetings',p.meeting_count,'amount_thb',p.net_amount)
   order by f.display_name,p.teacher_id)
  from public.payslips p left join public.profiles f on f.org_id=p.org_id and f.id=p.teacher_id
  where p.org_id=v_org and p.period_start=v_period.start_date and p.net_amount>0),'[]'::jsonb);
end $$;

comment on table public.payslips is 'T2 P12: one issued payslip per teacher per locked pay period; never rewritten.';
comment on table public.pay_disputes is 'T2 P12: a teacher''s question on a payslip line (open -> reviewing -> corrected | kept, or withdrawn).';
comment on table public.pay_adjustments is 'T2 P12: a corrected dispute''s raise, priced by compute_session_pay from confirmed tiers; carried once onto a later payslip.';

revoke all on function public.issue_payslips(date),public.payslip_for(uuid,date),public.payslip_line_tiers(uuid),
 public.open_pay_dispute(uuid,text,text,uuid,uuid),public.review_pay_dispute(uuid),public.resolve_pay_dispute(uuid,text,text,jsonb),
 public.withdraw_pay_dispute(uuid),public.payroll_bank_rows(date) from public,anon;
grant execute on function public.issue_payslips(date),public.payslip_for(uuid,date),public.payslip_line_tiers(uuid),
 public.open_pay_dispute(uuid,text,text,uuid,uuid),public.review_pay_dispute(uuid),public.resolve_pay_dispute(uuid,text,text,jsonb),
 public.withdraw_pay_dispute(uuid),public.payroll_bank_rows(date) to authenticated;
