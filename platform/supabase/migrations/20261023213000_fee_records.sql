-- Rule 41 (adopted by the Owner 23 Oct 2026): fee records. Named finance admins keep checked copies of what each pupil
-- is charged and of the money received, to compare with the school's own accounting (41a). The platform moves no money;
-- an unpaid charge blocks nothing. OFF until 41i, by the switch below: while it is off every fee function refuses.
-- The tables live in a private schema that no API role can reach (41e); every read and write goes through the
-- functions below, which recheck the caller's rights each time. Audit rows hold IDs, the action, field names and
-- counts only: never an amount, a date, a method or a reference (41g).
-- Deletion (41h): no fee table references a profile or a pupil row, and nothing cascades. Withdrawing the choice
-- removes the pupil's charges and receipts and keeps the choice row; the pupil purge removes every fee row first
-- (purge_roster_pupil, replaced at the end); deleting a slip only clears its receipt's slip link (set null).
-- Owner SQL only, none inferred (41i): the switch, the finance grants, prices, discount codes, the method, reversal and
-- reconciliation code lists and the notice versions. No real value goes into this file or its tests.

create schema fee_private;
revoke all on schema fee_private from public, anon, authenticated, service_role;

-- 41i: the school's switch, owner SQL only.
--   enable:  insert into fee_private.settings(org_id,enabled) values('<school>',true)
--             on conflict(org_id) do update set enabled=true, updated_at=now();
--   disable: update fee_private.settings set enabled=false, updated_at=now() where org_id='<school>';
create table fee_private.settings (
 org_id uuid primary key references public.orgs(id),
 enabled boolean not null default false,
 updated_at timestamptz not null default now()
);

-- 41e: the finance grant, owner SQL only. can_correct: may revise charges, reverse receipts and reconcile.
--   grant:  insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('<school>','<admin>',false)
--            on conflict(org_id,admin_id) do update set can_correct=excluded.can_correct, granted_at=now(), revoked_at=null;
--   revoke: update fee_private.finance_admins set revoked_at=now() where org_id='<school>' and admin_id='<admin>';
-- admin_id is not a foreign key: the grant only counts while the person is an active admin of the school.
create table fee_private.finance_admins (
 org_id uuid not null references public.orgs(id),
 admin_id uuid not null,
 can_correct boolean not null default false,
 granted_at timestamptz not null default now(),
 revoked_at timestamptz,
 primary key (org_id, admin_id)
);

-- The Owner's code lists (41b, 41i): payment method categories, reversal reasons and reconciliation "differs" reasons.
--   insert into fee_private.codes(org_id,kind,code) values('<school>','method','<code>');
create table fee_private.codes (
 org_id uuid not null references public.orgs(id),
 kind text not null check (kind in ('method','reversal','differs')),
 code text not null check (code ~ '^[a-z_]{2,40}$'),
 active boolean not null default true,
 primary key (org_id, kind, code)
);

-- 41d: the Owner-approved notice wording versions a choice may be recorded under.
create table fee_private.notice_versions (
 org_id uuid not null references public.orgs(id),
 version text not null check (version ~ '^[a-z0-9._-]{1,40}$'),
 created_at timestamptz not null default now(),
 primary key (org_id, version)
);

-- 41b: price lines (owner SQL). A charge uses the line in force on its date; a new line never changes a charge (41f).
-- A round line is a package: one amount for a round of exactly `meetings` booked meetings (Owner 23 Oct 2026, option B).
create table fee_private.prices (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null,
 course_id uuid not null,
 unit text not null check (unit in ('round','meeting')),
 meetings integer check (meetings between 1 and 999),
 amount numeric(12,2) not null check (amount > 0),
 valid_from date not null,
 constraint prices_meetings check ((unit = 'round') = (meetings is not null)),
 unique (org_id, id),
 unique nulls not distinct (org_id, course_id, unit, meetings, valid_from),
 foreign key (org_id, course_id) references public.operational_courses(org_id, id)
);

-- 41b: discount codes (owner SQL): a fixed THB amount or a percent, from a start date.
create table fee_private.discounts (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.orgs(id),
 code text not null check (code ~ '^[A-Z0-9_-]{2,40}$'),
 kind text not null check (kind in ('fixed','percent')),
 value numeric(12,2) not null check (value > 0 and (kind = 'fixed' or value <= 100)),
 valid_from date not null,
 unique (org_id, id),
 unique (org_id, code, valid_from)
);

-- 41d: the guardian's yes or no, one current row per pupil. Withdrawal marks the row and keeps it.
create table fee_private.choices (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null,
 student_id uuid not null,
 guardian_id uuid not null,
 choice boolean not null,
 notice_version text not null,
 recorded_by uuid not null,
 recorded_at timestamptz not null default now(),
 withdrawn_by uuid,
 withdrawn_at timestamptz,
 foreign key (org_id, notice_version) references fee_private.notice_versions(org_id, version),
 constraint choices_withdrawn check ((withdrawn_at is null) = (withdrawn_by is null))
);
create unique index choices_current on fee_private.choices(org_id, student_id) where withdrawn_at is null;

-- 41b/41f: charges. A chain of revisions: revision 1 has chain_id = id; each correction is a new row that replaces the
-- previous one, and only the newest is current. One current charge per pupil and round, or per pupil and session.
create table fee_private.charges (
 id uuid primary key,
 org_id uuid not null,
 chain_id uuid not null references fee_private.charges(id),
 student_id uuid not null,
 class_id uuid not null,
 round_number integer check (round_number between 1 and 9999),
 session_id uuid,
 price_id uuid not null,
 discount_id uuid,
 amount numeric(12,2) not null check (amount >= 0),
 status text not null check (status in ('open','void')),
 revision integer not null check (revision > 0),
 replaces uuid unique references fee_private.charges(id),
 is_current boolean not null default true,
 operation_id uuid not null unique,
 recorded_by uuid not null,
 recorded_at timestamptz not null default now(),
 unique (org_id, id),
 foreign key (org_id, class_id) references public.classes(org_id, id),
 foreign key (org_id, session_id) references public.sessions(org_id, id),
 foreign key (org_id, price_id) references fee_private.prices(org_id, id),
 foreign key (org_id, discount_id) references fee_private.discounts(org_id, id),
 constraint charges_target check ((round_number is null) <> (session_id is null)),
 constraint charges_revision check ((revision = 1) = (replaces is null) and (revision = 1) = (chain_id = id))
);
create unique index charges_current on fee_private.charges(chain_id) where is_current;
create unique index charges_round on fee_private.charges(org_id, student_id, class_id, round_number) where is_current and round_number is not null;
create unique index charges_session on fee_private.charges(org_id, student_id, session_id) where is_current and session_id is not null;
create index charges_student on fee_private.charges(org_id, student_id);

-- 41b/41f: receipts, always against a chain (charge_id is the chain's first revision), so a revision keeps them. A
-- reversal names the receipt it reverses, takes its amount and subtracts it; at most one per receipt.
create table fee_private.receipts (
 id uuid primary key,
 org_id uuid not null,
 charge_id uuid not null,
 student_id uuid not null,
 amount numeric(12,2) not null check (amount > 0),
 received_on date,
 method text check (method ~ '^[a-z_]{2,40}$'),
 -- 41h: deleting the slip under rule 39 clears this link and keeps the receipt.
 slip_id uuid unique references slip_private.slips(id) on delete set null,
 reverses uuid unique,
 reason text check (reason ~ '^[a-z_]{2,40}$'),
 operation_id uuid not null unique,
 recorded_by uuid not null,
 recorded_at timestamptz not null default now(),
 check_result text check (check_result in ('matched','differs')),
 check_reason text check (check_reason ~ '^[a-z_]{2,40}$'),
 checked_by uuid,
 checked_at timestamptz,
 unique (org_id, id),
 foreign key (org_id, charge_id) references fee_private.charges(org_id, id),
 foreign key (org_id, reverses) references fee_private.receipts(org_id, id),
 constraint receipts_shape check (case when reverses is null
  then received_on is not null and method is not null and reason is null
  else received_on is null and method is null and slip_id is null and reason is not null end),
 constraint receipts_check check ((check_result is null) = (checked_at is null) and (checked_at is null) = (checked_by is null)
  and (check_reason is not null) = (check_result is not distinct from 'differs'))
);
create index receipts_charge on fee_private.receipts(charge_id);
create index receipts_student on fee_private.receipts(org_id, student_id);

create function fee_private.enabled(p_org uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((select s.enabled from fee_private.settings s where s.org_id=p_org),false)
$$;

-- 41e: the caller's school when the caller is an active admin there with a live finance grant (and, when p_correct,
-- the right to correct and reconcile); then the switch. A frozen account or a revoked grant fails at once.
create function fee_private.finance_org(p_correct boolean) returns uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org();
begin
 if org is null or not public.has_role('admin',org) or not exists(select 1 from fee_private.finance_admins f
   where f.org_id=org and f.admin_id=auth.uid() and f.revoked_at is null and (f.can_correct or not p_correct)) then
  raise exception 'Finance access denied' using errcode='42501'; end if;
 if not fee_private.enabled(org) then raise exception 'Fee records are off' using errcode='55000'; end if;
 return org;
end $$;

create function fee_private.choice_yes(p_org uuid, p_student uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((select c.choice from fee_private.choices c where c.org_id=p_org and c.student_id=p_student and c.withdrawn_at is null),false)
$$;

-- 41f: money received on a chain: its receipts less their reversals. Never stored.
create function fee_private.received(p_chain uuid) returns numeric
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(sum(case when r.reverses is null then r.amount else -r.amount end),0) from fee_private.receipts r where r.charge_id=p_chain
$$;

create function fee_private.state(p_status text, p_amount numeric, p_received numeric) returns text
language sql immutable set search_path=pg_catalog as $$
 select case when p_status='void' then 'void' when p_received>p_amount then 'over_paid' when p_received=p_amount then 'paid'
  when p_received<=0 then 'unpaid' else 'part_paid' end
$$;

-- 41b/41f: the price line and discount of a charge and its amount. The date is the Bangkok date of the round's first
-- meeting in the class (or of the session); the line is the newest one in force then for the class's operational
-- course, unless p_price keeps an earlier line (a revision). A round takes only a line whose number of meetings equals
-- the meetings booked in it: make-ups, catch-ups and teacher-added meetings do not count, a cancelled meeting does.
-- No such line: refused, never guessed. A percent is rounded half up to 0.01, once.
create function fee_private.priced(p_org uuid, p_class uuid, p_round integer, p_session uuid, p_price uuid, p_code text,
 out price_id uuid, out discount_id uuid, out amount numeric)
language plpgsql stable security definer set search_path=pg_catalog as $$
declare on_day date; booked integer; base numeric; d fee_private.discounts;
begin
 select (min(s.starts_at) at time zone 'Asia/Bangkok')::date,
   count(*) filter (where not s.unscheduled and s.kind not in ('makeup','catchup'))
  into on_day, booked from public.sessions s
  where s.org_id=p_org and s.class_id=p_class and (case when p_session is null then s.round_number=p_round else s.id=p_session end);
 if on_day is null then raise exception 'Not found' using errcode='P0002'; end if;
 if p_price is null then
  select p.id,p.amount into price_id,base from fee_private.prices p
   join public.class_operational_courses cc on cc.org_id=p.org_id and cc.course_id=p.course_id
  where p.org_id=p_org and cc.class_id=p_class and p.unit=case when p_session is null then 'round' else 'meeting' end and p.valid_from<=on_day
   and (p_session is not null or p.meetings=booked)
  order by p.valid_from desc limit 1;
  if price_id is null then raise exception 'No price' using errcode='22023'; end if;
 else
  select p.id,p.amount into price_id,base from fee_private.prices p where p.org_id=p_org and p.id=p_price;
 end if;
 if p_code is not null then
  select * into d from fee_private.discounts x where x.org_id=p_org and x.code=p_code and x.valid_from<=on_day order by x.valid_from desc limit 1;
  if d.id is null then raise exception 'Unknown discount code' using errcode='22023'; end if;
 end if;
 discount_id:=d.id;
 amount:=case when d.id is null then base when d.kind='percent' then base-round(base*d.value/100,2) else base-d.value end;
 if amount<0 then raise exception 'Discount exceeds price' using errcode='22023'; end if;
end $$;

-- 41f: a retried operation never counts twice: the same operation ID from the same admin and school returns the row it
-- made, with repeat=true; any other use of the ID is a conflict (40001).
-- shortcut: same op id returns the earlier row regardless of args; upgrade to an argument hash if a client reuses IDs.
create function fee_private.earlier(p_org uuid, p_operation uuid, p_charge boolean) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare r record;
begin
 if p_charge then select x.id,x.chain_id as ref,x.org_id,x.recorded_by into r from fee_private.charges x where x.operation_id=p_operation;
 else select x.id,x.charge_id as ref,x.org_id,x.recorded_by into r from fee_private.receipts x where x.operation_id=p_operation; end if;
 if r.id is null then return null; end if;
 if r.org_id<>p_org or r.recorded_by is distinct from auth.uid() then raise exception 'Operation ID already used' using errcode='40001'; end if;
 return jsonb_build_object('id',r.id,case when p_charge then 'chain_id' else 'charge_id' end,r.ref,'repeat',true);
end $$;

create function fee_private.code_ok(p_org uuid, p_kind text, p_code text) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from fee_private.codes c where c.org_id=p_org and c.kind=p_kind and c.code=p_code and c.active)
$$;

revoke all on function fee_private.enabled(uuid), fee_private.finance_org(boolean), fee_private.choice_yes(uuid,uuid),
 fee_private.received(uuid), fee_private.state(text,numeric,numeric), fee_private.priced(uuid,uuid,integer,uuid,uuid,text),
 fee_private.earlier(uuid,uuid,boolean), fee_private.code_ok(uuid,text,text) from public, anon, authenticated, service_role;

-- Browser: whether the caller may open the fee screens. Not fee data, so not audited.
create function public.my_fee_access() returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('finance',f.admin_id is not null,'can_correct',coalesce(f.can_correct,false))
 from (select 1) one left join fee_private.finance_admins f on f.org_id=public.current_org() and f.admin_id=auth.uid()
  and f.revoked_at is null and public.has_role('admin',f.org_id) and fee_private.enabled(f.org_id)
$$;

-- 41d: record a verified guardian's yes or no for one pupil, under an approved notice version. A second current choice
-- is a conflict (withdraw first); the same choice again is a repeat.
create function public.record_fee_choice(p_student uuid, p_guardian uuid, p_choice boolean, p_version text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); c fee_private.choices; new_id uuid;
begin
 if p_choice is null or not exists(select 1 from public.guardian_links g where g.org_id=org and g.guardian_id=p_guardian
   and g.student_id=p_student and g.verified_at is not null)
  or not exists(select 1 from fee_private.notice_versions v where v.org_id=org and v.version=p_version) then
  raise exception 'Invalid choice' using errcode='22023'; end if;
 select * into c from fee_private.choices x where x.org_id=org and x.student_id=p_student and x.withdrawn_at is null;
 if c.id is not null then
  if c.guardian_id=p_guardian and c.choice=p_choice and c.notice_version=p_version then
   return jsonb_build_object('id',c.id,'repeat',true); end if;
  raise exception 'Choice already recorded' using errcode='40001';
 end if;
 begin
  insert into fee_private.choices(org_id,student_id,guardian_id,choice,notice_version,recorded_by)
   values(org,p_student,p_guardian,p_choice,p_version,auth.uid()) returning id into new_id;
 exception when unique_violation then raise exception 'Choice already recorded' using errcode='40001';
 end;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.choice_recorded','fee_choices',new_id::text,jsonb_build_object('student_id',p_student,'guardian_id',p_guardian));
 return jsonb_build_object('id',new_id,'repeat',false);
end $$;

-- 41d/41h: withdraw the pupil's current choice. The choice row stays (marked); the pupil's receipts and charges go.
create function public.withdraw_fee_choice(p_student uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); cid uuid; n_receipts integer; n_charges integer;
begin
 select x.id into cid from fee_private.choices x where x.org_id=org and x.student_id=p_student and x.withdrawn_at is null for update;
 if cid is null then raise exception 'Not found' using errcode='P0002'; end if;
 delete from fee_private.receipts x where x.org_id=org and x.student_id=p_student;
 get diagnostics n_receipts = row_count;
 delete from fee_private.charges x where x.org_id=org and x.student_id=p_student;
 get diagnostics n_charges = row_count;
 update fee_private.choices set withdrawn_by=auth.uid(),withdrawn_at=now() where id=cid;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.choice_withdrawn','fee_choices',cid::text,
   jsonb_build_object('student_id',p_student,'deleted',jsonb_build_object('fee_receipts',n_receipts,'fee_charges',n_charges)));
 return jsonb_build_object('id',cid,'deleted',jsonb_build_object('fee_receipts',n_receipts,'fee_charges',n_charges));
end $$;

-- 41b: raise a charge for a pupil of the class, for one round (p_round) or for one private, make-up or trial meeting
-- (p_session), exactly one. The amount is worked out here, never typed. Needs the guardian's current yes.
create function public.raise_fee_charge(p_student uuid, p_class uuid, p_round integer, p_session uuid, p_discount text, p_operation uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); prev jsonb; p record; new_id uuid:=gen_random_uuid(); done uuid;
begin
 if p_operation is null or p_student is null or p_class is null or (p_round is null)=(p_session is null) then
  raise exception 'Invalid charge' using errcode='22023'; end if;
 prev:=fee_private.earlier(org,p_operation,true);
 if prev is not null then return prev; end if;
 if not fee_private.choice_yes(org,p_student) then raise exception 'No fee choice' using errcode='55000'; end if;
 if not exists(select 1 from public.class_members m where m.org_id=org and m.class_id=p_class and m.student_id=p_student) then
  raise exception 'Not found' using errcode='P0002'; end if;
 if p_session is not null and not exists(select 1 from public.sessions s where s.org_id=org and s.id=p_session
   and s.class_id=p_class and s.kind in ('private','makeup','intro')) then
  raise exception 'Not found' using errcode='P0002'; end if;
 select * into p from fee_private.priced(org,p_class,p_round,p_session,null,p_discount);
 begin
  insert into fee_private.charges(id,org_id,chain_id,student_id,class_id,round_number,session_id,price_id,discount_id,amount,status,
    revision,operation_id,recorded_by)
   values(new_id,org,new_id,p_student,p_class,p_round,p_session,p.price_id,p.discount_id,p.amount,'open',1,p_operation,auth.uid())
   on conflict (operation_id) do nothing returning id into done;
 exception when unique_violation then raise exception 'Charge already exists' using errcode='40001';
 end;
 if done is null then return fee_private.earlier(org,p_operation,true); end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.charge_raised','fee_charges',new_id::text,
   jsonb_build_object('student_id',p_student,'class_id',p_class,'session_id',p_session,'price_id',p.price_id,'discount_id',p.discount_id));
 return jsonb_build_object('id',new_id,'chain_id',new_id,'repeat',false);
end $$;

-- 41f: correct a charge with a new revision: open or void, and its discount code. The price line stays the one first
-- used (a new price never changes a charge); the amount is worked out again. Needs the right to correct.
create function public.revise_fee_charge(p_charge uuid, p_status text, p_discount text, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(true); prev jsonb; c fee_private.charges; p record; new_id uuid:=gen_random_uuid();
 fields text[]:='{}';
begin
 if p_operation is null or p_status is null or p_status not in ('open','void') then raise exception 'Invalid charge' using errcode='22023'; end if;
 -- The whole chain is locked first, so a concurrent revision or receipt waits and then sees this one.
 perform 1 from fee_private.charges x where x.org_id=org and x.chain_id=p_charge for update;
 prev:=fee_private.earlier(org,p_operation,true);
 if prev is not null then return prev; end if;
 select * into c from fee_private.charges x where x.org_id=org and x.chain_id=p_charge and x.is_current;
 if c.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 select * into p from fee_private.priced(org,c.class_id,c.round_number,c.session_id,c.price_id,p_discount);
 if c.status<>p_status then fields:=fields||'status'::text; end if;
 if c.discount_id is distinct from p.discount_id then fields:=fields||'discount_id'::text; end if;
 if cardinality(fields)=0 then raise exception 'Nothing to change' using errcode='22023'; end if;
 update fee_private.charges set is_current=false where id=c.id;
 insert into fee_private.charges(id,org_id,chain_id,student_id,class_id,round_number,session_id,price_id,discount_id,amount,status,
   revision,replaces,operation_id,recorded_by)
  values(new_id,org,c.chain_id,c.student_id,c.class_id,c.round_number,c.session_id,c.price_id,p.discount_id,p.amount,p_status,
   c.revision+1,c.id,p_operation,auth.uid());
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.charge_revised','fee_charges',c.chain_id::text,
   jsonb_build_object('id',new_id,'replaces',c.id,'student_id',c.student_id,'fields',to_jsonb(fields)));
 return jsonb_build_object('id',new_id,'chain_id',c.chain_id,'repeat',false);
end $$;

-- 41b/41c: record money received for an open charge. From an accepted slip of the same pupil (at most one receipt per
-- slip), the amount and date default to the slip check's (39i) when it read one; otherwise both are typed.
create function public.record_fee_receipt(p_charge uuid, p_amount numeric, p_received_on date, p_method text, p_slip uuid, p_operation uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); prev jsonb; c fee_private.charges; k record; amt numeric:=p_amount;
 on_day date:=p_received_on; new_id uuid:=gen_random_uuid(); done uuid;
begin
 if p_operation is null then raise exception 'Invalid receipt' using errcode='22023'; end if;
 perform 1 from fee_private.charges x where x.org_id=org and x.chain_id=p_charge for update;
 prev:=fee_private.earlier(org,p_operation,false);
 if prev is not null then return prev; end if;
 select * into c from fee_private.charges x where x.org_id=org and x.chain_id=p_charge and x.is_current;
 if c.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if c.status<>'open' then raise exception 'Charge is void' using errcode='55000'; end if;
 if not fee_private.choice_yes(org,c.student_id) then raise exception 'No fee choice' using errcode='55000'; end if;
 if p_slip is not null then
  select x.id,ck.verdict,ck.amount,ck.transferred_at into k from slip_private.slips x
   left join slip_private.slip_checks ck on ck.slip_id=x.id
  where x.id=p_slip and x.org_id=org and x.student_id=c.student_id and x.status='accepted';
  if k.id is null then raise exception 'Slip not usable' using errcode='22023'; end if;
  if k.verdict='valid' then
   amt:=coalesce(amt,k.amount);
   on_day:=coalesce(on_day,(k.transferred_at at time zone 'Asia/Bangkok')::date);
  end if;
 end if;
 if amt is null or amt<=0 or amt<>round(amt,2) or on_day is null or on_day<'2020-01-01'
  or on_day>(now() at time zone 'Asia/Bangkok')::date or not fee_private.code_ok(org,'method',p_method) then
  raise exception 'Invalid receipt' using errcode='22023'; end if;
 begin
  insert into fee_private.receipts(id,org_id,charge_id,student_id,amount,received_on,method,slip_id,operation_id,recorded_by)
   values(new_id,org,c.chain_id,c.student_id,amt,on_day,p_method,p_slip,p_operation,auth.uid())
   on conflict (operation_id) do nothing returning id into done;
 exception when unique_violation then raise exception 'Slip already recorded' using errcode='40001';
 end;
 if done is null then return fee_private.earlier(org,p_operation,false); end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.receipt_recorded','fee_receipts',new_id::text,
   jsonb_build_object('charge_id',c.chain_id,'student_id',c.student_id,'slip_id',p_slip));
 return jsonb_build_object('id',new_id,'charge_id',c.chain_id,'repeat',false);
end $$;

-- 41f: reverse one receipt (a record fix, not a refund): at most once, never a reversal. Needs the right to correct.
create function public.reverse_fee_receipt(p_receipt uuid, p_reason text, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(true); prev jsonb; r fee_private.receipts; new_id uuid:=gen_random_uuid();
begin
 if p_operation is null or not fee_private.code_ok(org,'reversal',p_reason) then raise exception 'Invalid reversal' using errcode='22023'; end if;
 select * into r from fee_private.receipts x where x.org_id=org and x.id=p_receipt for update;
 prev:=fee_private.earlier(org,p_operation,false);
 if prev is not null then return prev; end if;
 if r.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if r.reverses is not null then raise exception 'Invalid reversal' using errcode='22023'; end if;
 if exists(select 1 from fee_private.receipts x where x.reverses=r.id) then raise exception 'Already reversed' using errcode='40001'; end if;
 begin
  insert into fee_private.receipts(id,org_id,charge_id,student_id,amount,reverses,reason,operation_id,recorded_by)
   values(new_id,org,r.charge_id,r.student_id,r.amount,r.id,p_reason,p_operation,auth.uid());
 exception when unique_violation then raise exception 'Already reversed' using errcode='40001';
 end;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.receipt_reversed','fee_receipts',new_id::text,
   jsonb_build_object('reverses',r.id,'charge_id',r.charge_id,'student_id',r.student_id));
 return jsonb_build_object('id',new_id,'charge_id',r.charge_id,'repeat',false);
end $$;

-- 41b/41f: the reconciliation check of one receipt: matched, or differs with a reason code. A newer check replaces the
-- older one; nothing resolves a difference on its own. Needs the right to correct and reconcile.
create function public.reconcile_fee_receipt(p_receipt uuid, p_result text, p_reason text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(true);
begin
 if p_result is null or p_result not in ('matched','differs') or (p_result='matched' and p_reason is not null)
  or (p_result='differs' and not fee_private.code_ok(org,'differs',p_reason)) then
  raise exception 'Invalid check' using errcode='22023'; end if;
 update fee_private.receipts set check_result=p_result,check_reason=p_reason,checked_by=auth.uid(),checked_at=now()
  where org_id=org and id=p_receipt;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.receipt_checked','fee_receipts',p_receipt::text,jsonb_build_object('fields',jsonb_build_array('check_result','check_reason')));
end $$;

-- One chain as a list row: the current revision, what was received, the computed state and the receipts.
create function fee_private.chain_json(c fee_private.charges) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('id',c.id,'chain_id',c.chain_id,'student_id',c.student_id,'class_id',c.class_id,'round_number',c.round_number,
  'session_id',c.session_id,'revision',c.revision,'status',c.status,'amount',c.amount,
  'discount_code',(select d.code from fee_private.discounts d where d.id=c.discount_id),
  'received',fee_private.received(c.chain_id),'due',c.amount-fee_private.received(c.chain_id),
  'state',fee_private.state(c.status,c.amount,fee_private.received(c.chain_id)),
  'receipts',(select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'amount',r.amount,'received_on',r.received_on,'method',r.method,
    'slip_id',r.slip_id,'reverses',r.reverses,'reason',r.reason,'recorded_at',r.recorded_at,'check_result',r.check_result,
    'check_reason',r.check_reason,'checked_at',r.checked_at) order by r.recorded_at,r.id),'[]') from fee_private.receipts r where r.charge_id=c.chain_id))
$$;
revoke all on function fee_private.chain_json(fee_private.charges) from public, anon, authenticated, service_role;

-- Finance admin: one class round. Its pupils with their choice (null: none recorded), and the current charges for the
-- round and for its sessions, each with its receipts. Audited with IDs and a count.
create function public.list_fee_round(p_class uuid, p_round integer) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); pupils jsonb; charges jsonb;
begin
 if p_class is null or p_round is null then raise exception 'Invalid round' using errcode='22023'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('student_id',m.student_id,'display_name',p.display_name,
   'choice',(select c.choice from fee_private.choices c where c.org_id=org and c.student_id=m.student_id and c.withdrawn_at is null))
   order by p.display_name,m.student_id),'[]') into pupils
  from public.class_members m join public.profiles p on p.org_id=m.org_id and p.id=m.student_id
 where m.org_id=org and m.class_id=p_class;
 select coalesce(jsonb_agg(fee_private.chain_json(c) order by c.student_id,c.session_id nulls first),'[]') into charges
  from fee_private.charges c where c.org_id=org and c.class_id=p_class and c.is_current
   and (c.round_number=p_round or c.session_id in (select s.id from public.sessions s where s.org_id=org and s.class_id=p_class and s.round_number=p_round));
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.round_listed','fee_charges',p_class::text,jsonb_build_object('class_id',p_class,'count',jsonb_array_length(charges)));
 return jsonb_build_object('pupils',pupils,'charges',charges);
end $$;

-- Finance admin: current open charges not yet fully paid, for one pupil or the whole school.
create function public.list_open_fee_charges(p_student uuid default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); result jsonb;
begin
 select coalesce(jsonb_agg(fee_private.chain_json(c)||jsonb_build_object('display_name',p.display_name) order by p.display_name,c.recorded_at),'[]')
  into result from fee_private.charges c left join public.profiles p on p.org_id=c.org_id and p.id=c.student_id
 where c.org_id=org and c.is_current and c.status='open' and (p_student is null or c.student_id=p_student)
  and fee_private.received(c.chain_id)<c.amount;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.charges_listed','fee_charges',coalesce(p_student,org)::text,jsonb_build_object('student_id',p_student,'count',jsonb_array_length(result)));
 return result;
end $$;

revoke all on function public.my_fee_access(), public.record_fee_choice(uuid,uuid,boolean,text), public.withdraw_fee_choice(uuid),
 public.raise_fee_charge(uuid,uuid,integer,uuid,text,uuid), public.revise_fee_charge(uuid,text,text,uuid),
 public.record_fee_receipt(uuid,numeric,date,text,uuid,uuid), public.reverse_fee_receipt(uuid,text,uuid),
 public.reconcile_fee_receipt(uuid,text,text), public.list_fee_round(uuid,integer), public.list_open_fee_charges(uuid)
 from public, anon, authenticated, service_role;
grant execute on function public.my_fee_access(), public.record_fee_choice(uuid,uuid,boolean,text), public.withdraw_fee_choice(uuid),
 public.raise_fee_charge(uuid,uuid,integer,uuid,text,uuid), public.revise_fee_charge(uuid,text,text,uuid),
 public.record_fee_receipt(uuid,numeric,date,text,uuid,uuid), public.reverse_fee_receipt(uuid,text,uuid),
 public.reconcile_fee_receipt(uuid,text,text), public.list_fee_round(uuid,integer), public.list_open_fee_charges(uuid)
 to authenticated;

-- 41e: the 39i amount match, set by the database whenever a check is stored, whatever the edge sends. Yes or no only
-- when the check read an amount, fees are on, the guardian said yes and an open current charge exists for the slip's
-- pupil and session (preferred) or the session's round; otherwise null ("not checked"). It never touches the slip.
-- shortcut: it is worked out when the check is stored; a charge or receipt made later shows after "Check again".
create function fee_private.slip_due(p_slip uuid) returns numeric
language sql stable security definer set search_path=pg_catalog as $$
 select c.amount-fee_private.received(c.chain_id)
 from slip_private.slips x join public.sessions s on s.org_id=x.org_id and s.id=x.session_id
  join fee_private.charges c on c.org_id=x.org_id and c.student_id=x.student_id and c.is_current and c.status='open'
   and (c.session_id=s.id or (c.session_id is null and c.class_id=s.class_id and c.round_number=s.round_number))
 where x.id=p_slip and fee_private.enabled(x.org_id) and fee_private.choice_yes(x.org_id,x.student_id)
 order by c.session_id is null limit 1
$$;
create function fee_private.slip_amount_match() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 new.amount_match:=case when new.verdict='valid' and new.amount is not null then new.amount=fee_private.slip_due(new.slip_id) end;
 return new;
end $$;
revoke all on function fee_private.slip_due(uuid), fee_private.slip_amount_match() from public, anon, authenticated, service_role;
create trigger fee_amount_match before insert or update on slip_private.slip_checks
 for each row execute function fee_private.slip_amount_match();

-- 41h: the pupil purge of 20260930040000, replaced with the same signature, language, security definer, search_path,
-- owner and grants. The body is unchanged but for the three fee deletes before person_refs, after every refusal and
-- lock, so the fee rows go first, in the same audited, retryable step (their counts join 'deleted').
create or replace function public.purge_roster_pupil(p_actor uuid,p_user uuid,p_reason text,p_request text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := public.ops_admin_org(p_actor);
 v_status pg_catalog.text collate pg_catalog."C"; v_n pg_catalog.int4; v_total pg_catalog.int4 := 0;
 v_deleted pg_catalog.jsonb := '{}'::pg_catalog.jsonb;
 v_before pg_catalog.bool; v_fk pg_catalog.record; v_hit pg_catalog.bool;
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 -- p_request: the deletion-request number DR-YYYY-NNN from the Owner, or NULL with reason 'undo' for the undo of a
 -- migration run (E7 sends NULL then). A DR number never comes with reason 'undo' (R15b lens N2). Compared in "C",
 -- never in the caller's collation (R15b recheck P3-1).
 if p_user is null or p_reason is null or length(p_reason)>500 or length(btrim(p_reason))=0
    or (p_request is null and p_reason collate pg_catalog."C" is distinct from 'undo')
    or (p_request is not null and p_request collate pg_catalog."C" !~ '^DR-[0-9]{4}-[0-9]{3}$')
    or (p_request is not null and p_reason collate pg_catalog."C" = 'undo') then
  raise exception 'Invalid purge request' using errcode='22023'; end if;

 perform public.lock_account_roles(p_user);
 select p.status into v_status from public.profiles p where p.id=p_user and p.org_id=v_org for update;
 perform 1 from public.student_profiles s where s.user_id=p_user and s.org_id=v_org for update;
 if v_status is distinct from 'roster_only' or not found then
  raise exception 'Roster pupil required' using errcode='42501'; end if;
 -- The undo rule, checked again under the locks: no class membership and no attendance row, read in READ COMMITTED
 -- so the check sees what was committed before the locks were granted, not an older snapshot (R15b lens N3).
 if p_request is null and (pg_catalog.current_setting('transaction_isolation') is distinct from 'read committed'
    or exists(select 1 from public.class_members m where m.student_id=p_user)
    or exists(select 1 from public.attendance a where a.student_id=p_user)) then
  raise exception 'Purge blocked' using errcode='55000'; end if;

 for v_fk in
  select c.conrelid::pg_catalog.regclass::pg_catalog.text as tbl,
   (select string_agg(format('t.%I',a.attname),',' order by k.i) from unnest(c.conkey) with ordinality k(n,i)
     join pg_catalog.pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n) as cols,
   (select string_agg(format('p.%I',a.attname),',' order by k.i) from unnest(c.confkey) with ordinality k(n,i)
     join pg_catalog.pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.n) as refcols
  from pg_catalog.pg_constraint c
  where c.contype='f' and c.confrelid='public.profiles'::pg_catalog.regclass and c.confdeltype<>'c'
  order by 1, c.conname
 loop
  execute format('select exists(select 1 from %s t where (%s)=(select %s from public.profiles p where p.id=$1))',
   v_fk.tbl, v_fk.cols, v_fk.refcols) into v_hit using p_user;
  if v_hit then raise exception 'Purge blocked' using errcode='55000'; end if;
 end loop;

 -- Rule 41h: the pupil's fee rows first (receipts before the charges they name; the choice record last).
 delete from fee_private.receipts x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('fee_receipts', v_n); v_total := v_total+v_n;
 delete from fee_private.charges x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('fee_charges', v_n); v_total := v_total+v_n;
 delete from fee_private.choices x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('fee_choices', v_n); v_total := v_total+v_n;
 delete from public.person_refs x where x.org_id=v_org and x.person_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('person_refs', v_n); v_total := v_total+v_n;
 delete from public.teacher_notes x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('teacher_notes', v_n); v_total := v_total+v_n;
 delete from public.world_placements x where x.org_id=v_org and x.student_id=p_user;   -- before inventory (its FK)
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('world_placements', v_n); v_total := v_total+v_n;
 delete from public.inventory x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('inventory', v_n); v_total := v_total+v_n;
 delete from public.student_achievements x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('student_achievements', v_n); v_total := v_total+v_n;
 delete from public.xp_ledger x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('xp_ledger', v_n); v_total := v_total+v_n;
 delete from public.lesson_progress x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('lesson_progress', v_n); v_total := v_total+v_n;
 delete from public.predictions x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('predictions', v_n); v_total := v_total+v_n;
 delete from public.code_snapshots x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('code_snapshots', v_n); v_total := v_total+v_n;
 delete from public.notebook_entries x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('notebook_entries', v_n); v_total := v_total+v_n;
 delete from public.activity_events x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('activity_events', v_n); v_total := v_total+v_n;

 -- The mark lookup, word for word the one G7 makes below (and served by the index made for it).
 v_before := exists(select 1 from public.audit_log a where a.org_id=v_org and a.action collate pg_catalog."C"='person.purged'
  and a.entity collate pg_catalog."C"='profiles' and a.entity_id collate pg_catalog."C"=p_user::pg_catalog.text);
 if not v_before or v_total>0 then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, p_actor, 'person.purged', 'profiles', p_user::pg_catalog.text,
   jsonb_build_object('request', p_request,
    'reason', case p_reason collate pg_catalog."C" when 'undo' then 'undo' when 'request' then 'request' else 'other' end,
    'deleted', v_deleted, 'total', v_total, 'repeat', v_before));
 end if;
 return jsonb_build_object('person_id', p_user, 'already_purged', v_before and v_total=0, 'deleted', v_deleted, 'total', v_total);
end $$;
revoke all on function public.purge_roster_pupil(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.purge_roster_pupil(uuid,uuid,text,text) to service_role;
