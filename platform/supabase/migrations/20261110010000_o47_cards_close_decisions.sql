-- A2b cards 1, 3a and 4c (Owner answers relayed by Relief, TEAM_CHAT 10 November 00:14; addendum
-- docs/proposals/2026-11-10-a2b-cards-addendum.md r2). Card 2 (per-pupil leave) waits for the Owner's card 2b.
-- 20261109220000_o47_replacement_contract.sql is not edited; the functions below are re-created here.
--
-- Card 1 "1a Wait for the replacement date; any admin who can cancel a lesson may also close it": close_replacement
-- becomes a real admin command. A closed lesson counts 0 in its round (it is cancelled) and the round is no longer
-- pending for it. E1: close is refused while the round has any current charge chain, open or void.
-- Cards 3a and 4c: a named finance admin decides, one meeting at a time, whether a held make-up or teacher-added meeting
-- is charged as a separate paid class ('separate') or is included in the round at no extra charge ('included',
-- teacher-added only). No existing meeting gets a decision here: old rows are never billed automatically.

-- Card 1: close a cancelled lesson without a replacement. Lock order as reopen: admin, scheduling lock, recheck, ledger.
create or replace function public.close_replacement(p_original uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); op public.session_replacement_operations; o public.sessions; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_original is null or p_operation is null then raise exception 'Invalid replacement' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into op from public.session_replacement_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='close' and op.original_id=p_original then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 select * into o from public.sessions where org_id=org and id=p_original for update;
 if o.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 -- Only a linkable original (contract invariant 2): a cancelled, timetabled lesson of a class round that is not a
 -- make-up or catch-up and does not itself replace another lesson.
 if o.status<>'cancelled' or o.unscheduled or o.kind in ('makeup','catchup') or o.class_id is null or o.round_number is null
  or exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=o.id) then
  raise exception 'Only a cancelled lesson can be replaced' using errcode='22023'; end if;
 if exists(select 1 from public.session_replacements r where r.org_id=org and r.original_id=o.id) then
  raise exception 'This lesson already has a replacement. Unlink it first.' using errcode='55000'; end if;
 if exists(select 1 from public.session_replacement_closures c where c.org_id=org and c.original_id=o.id) then
  raise exception 'This lesson is already closed' using errcode='55000'; end if;
 -- E1: pupils already charged in this round were priced with this lesson pending, so the round count must not change
 -- under them (the mirror of reopen, contract D3).
 if exists(select 1 from fee_private.charges c where c.org_id=org and c.class_id=o.class_id and c.round_number=o.round_number and c.is_current) then
  raise exception 'Round already charged' using errcode='55000'; end if;
 insert into public.session_replacement_closures(org_id,original_id,closed_by,operation_id) values(org,o.id,auth.uid(),p_operation);
 result:=jsonb_build_object('original_id',o.id,'repeat',false);
 insert into public.session_replacement_operations(operation_id,org_id,actor_id,action,original_id,successor_id,result)
  values(p_operation,org,auth.uid(),'close',o.id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.replacement_closed','sessions',o.id::text,
   jsonb_build_object('session_id',o.id,'operation_id',p_operation));
 return result;
end $$;

-- Cards 3a and 4c: one finance decision per meeting. Finance-private: no client grant, no policy.
create table fee_private.meeting_decisions (
 org_id uuid not null,
 session_id uuid not null,
 decision text not null check (decision in ('separate','included')),
 decided_by uuid not null,
 decided_at timestamptz not null default now(),
 operation_id uuid not null,
 primary key (org_id,session_id),
 foreign key (org_id,session_id) references public.sessions(org_id,id)
);

-- Replay ledger: the same operation ID from the same finance admin, school and arguments returns its first result with
-- repeat=true; any other use of the ID is a conflict (40001).
create table fee_private.meeting_decision_operations (
 operation_id uuid primary key,
 org_id uuid not null,
 actor_id uuid not null,
 action text not null check (action in ('decide','withdraw')),
 session_id uuid not null,
 decision text check (decision in ('separate','included')),
 result jsonb not null,
 created_at timestamptz not null default now()
);

alter table fee_private.meeting_decisions enable row level security;
alter table fee_private.meeting_decision_operations enable row level security;
revoke all on table fee_private.meeting_decisions, fee_private.meeting_decision_operations from public, anon, authenticated, service_role;

-- Which decisions a meeting may take (addendum 3.2):
--  timetabled make-up, not linked as a replacement: 'separate' only (card 3a);
--  teacher-added meeting of a class round: 'separate' for a private, make-up or intro meeting, 'included' for any kind
--  (card 4c); anything else needs no decision.
create function public.decide_meeting_charge(p_session uuid, p_decision text, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); op fee_private.meeting_decision_operations; t public.sessions; result jsonb;
begin
 if p_session is null or p_operation is null or p_decision is null or p_decision not in ('separate','included') then
  raise exception 'Invalid decision' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from fee_private.finance_org(false) then raise exception 'Finance access denied' using errcode='42501'; end if;
 select * into op from fee_private.meeting_decision_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='decide' and op.session_id=p_session and op.decision=p_decision then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 select * into t from public.sessions where org_id=org and id=p_session for update;
 if t.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if t.status<>'scheduled' or t.class_id is null or t.round_number is null
  or exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=t.id) then
  raise exception 'No decision is needed for this meeting' using errcode='55000'; end if;
 if t.unscheduled then
  if p_decision='separate' and t.kind not in ('private','makeup','intro') then
   raise exception 'Only a private, make-up or intro meeting can be charged separately' using errcode='22023'; end if;
 elsif t.kind='makeup' then
  if p_decision='included' then
   raise exception 'Link it as a replacement or book a pupil''s make-up instead' using errcode='22023'; end if;
 else
  raise exception 'No decision is needed for this meeting' using errcode='55000';
 end if;
 if exists(select 1 from fee_private.meeting_decisions d where d.org_id=org and d.session_id=t.id) then
  raise exception 'Already decided. Withdraw it first.' using errcode='55000'; end if;
 insert into fee_private.meeting_decisions(org_id,session_id,decision,decided_by,operation_id) values(org,t.id,p_decision,auth.uid(),p_operation);
 result:=jsonb_build_object('session_id',t.id,'decision',p_decision,'repeat',false);
 insert into fee_private.meeting_decision_operations(operation_id,org_id,actor_id,action,session_id,decision,result)
  values(p_operation,org,auth.uid(),'decide',t.id,p_decision,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),case p_decision when 'separate' then 'fee.meeting_confirmed_separate' else 'fee.meeting_marked_included' end,
   'sessions',t.id::text,jsonb_build_object('session_id',t.id,'operation_id',p_operation));
 return result;
end $$;

-- Withdraw a decision, so it can be made again. Refused while the meeting has a current charge of its own (open or void).
create function public.withdraw_meeting_decision(p_session uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); op fee_private.meeting_decision_operations; t public.sessions;
 d fee_private.meeting_decisions; result jsonb;
begin
 if p_session is null or p_operation is null then raise exception 'Invalid decision' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from fee_private.finance_org(false) then raise exception 'Finance access denied' using errcode='42501'; end if;
 select * into op from fee_private.meeting_decision_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='withdraw' and op.session_id=p_session then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 select * into t from public.sessions where org_id=org and id=p_session for update;
 if t.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 select * into d from fee_private.meeting_decisions x where x.org_id=org and x.session_id=t.id;
 if d.session_id is null then raise exception 'No decision is recorded for this meeting' using errcode='55000'; end if;
 if exists(select 1 from fee_private.charges c where c.org_id=org and c.session_id=t.id and c.is_current) then
  raise exception 'Meeting already charged' using errcode='55000'; end if;
 delete from fee_private.meeting_decisions where org_id=org and session_id=t.id;
 result:=jsonb_build_object('session_id',t.id,'decision',d.decision,'repeat',false);
 insert into fee_private.meeting_decision_operations(operation_id,org_id,actor_id,action,session_id,decision,result)
  values(p_operation,org,auth.uid(),'withdraw',t.id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.meeting_decision_withdrawn','sessions',t.id::text,
   jsonb_build_object('session_id',t.id,'operation_id',p_operation));
 return result;
end $$;

revoke all on function public.decide_meeting_charge(uuid,text,uuid), public.withdraw_meeting_decision(uuid,uuid)
 from public, anon, authenticated, service_role;
grant execute on function public.decide_meeting_charge(uuid,text,uuid), public.withdraw_meeting_decision(uuid,uuid) to authenticated;

-- A decided meeting keeps the class, type and timetable state it was decided for. The message stays neutral, because
-- teachers and non-finance admins hit it too and must not learn the decision itself.
-- "a1_" sorts after a0_o47_replacement_guard (which already takes the scheduling lock) and before every other BEFORE
-- trigger on sessions (aa_, ab_, derive_, guard_, session_).
create function public.o47_decision_guard() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if (new.org_id,new.class_id,new.kind,new.unscheduled) is distinct from (old.org_id,old.class_id,old.kind,old.unscheduled)
  and exists(select 1 from fee_private.meeting_decisions d where d.org_id=old.org_id and d.session_id=old.id) then
  raise exception 'Locked by a fee record. Ask a finance admin.' using errcode='55000';
 end if;
 return new;
end $$;
revoke all on function public.o47_decision_guard() from public, anon, authenticated, service_role;
create trigger a1_o47_decision_guard before update on public.sessions
 for each row execute function public.o47_decision_guard();

-- Body as in 20261109220000_o47_replacement_contract.sql; the one new check is marked (a make-up confirmed as a separate
-- paid class cannot also be counted in the round as a replacement).
create or replace function public.link_replacement(p_original uuid, p_successor uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); op public.session_replacement_operations; o public.sessions; s public.sessions; x public.sessions;
 result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_original is null or p_successor is null or p_operation is null then raise exception 'Invalid replacement' using errcode='22023'; end if;
 if p_original=p_successor then raise exception 'A lesson cannot replace itself' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into op from public.session_replacement_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='link' and op.original_id=p_original and op.successor_id=p_successor then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 -- Both meetings in ID order, so two links never wait on each other's rows in opposite orders.
 for x in select * from public.sessions where org_id=org and id in (p_original,p_successor) order by id for update loop
  if x.id=p_original then o:=x; else s:=x; end if;
 end loop;
 if o.id is null or s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if o.class_id<>s.class_id or o.round_number is null or s.round_number is distinct from o.round_number then
  raise exception 'The replacement must be in the same class and round' using errcode='22023'; end if;
 if o.status<>'cancelled' or o.unscheduled or o.kind in ('makeup','catchup')
  or exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=o.id) then
  raise exception 'Only a cancelled lesson can be replaced' using errcode='22023'; end if;
 if exists(select 1 from public.session_replacement_closures c where c.org_id=org and c.original_id=o.id) then
  raise exception 'This lesson was closed without a replacement. Reopen it first.' using errcode='55000'; end if;
 if exists(select 1 from public.session_replacements r where r.org_id=org and r.original_id=o.id) then
  raise exception 'This lesson already has a replacement. Unlink it first.' using errcode='55000'; end if;
 if s.status<>'scheduled' or s.unscheduled or s.kind not in (o.kind,'makeup') then
  raise exception 'The replacement must be a booked meeting of the same type, or a make-up' using errcode='22023'; end if;
 if exists(select 1 from public.session_replacements r where r.org_id=org and (r.successor_id=s.id or r.original_id=s.id)) then
  raise exception 'This meeting already replaces another lesson. Unlink it first.' using errcode='55000'; end if;
 if exists(select 1 from fee_private.charges c where c.org_id=org and c.session_id=s.id and c.is_current) then
  raise exception 'Already charged as a separate meeting' using errcode='55000'; end if;
 if exists(select 1 from fee_private.meeting_decisions d where d.org_id=org and d.session_id=s.id) then          -- new (card 3a)
  raise exception 'Confirmed as a separate paid class. Withdraw that first.' using errcode='55000'; end if;
 -- D1: the replacement must be booked at or after the cancellation (>= lets a swap's same-transaction booking qualify).
 if o.cancelled_at is null or s.created_at<o.cancelled_at then
  raise exception 'The replacement must be booked after the lesson was cancelled' using errcode='22023'; end if;
 insert into public.session_replacements(org_id,original_id,successor_id,operation_id,linked_by)
  values(org,o.id,s.id,p_operation,auth.uid());
 result:=jsonb_build_object('original_id',o.id,'successor_id',s.id,'repeat',false);
 insert into public.session_replacement_operations(operation_id,org_id,actor_id,action,original_id,successor_id,result)
  values(p_operation,org,auth.uid(),'link',o.id,s.id,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.replacement_linked','sessions',o.id::text,
   jsonb_build_object('session_id',o.id,'successor_id',s.id,'operation_id',p_operation));
 return result;
end $$;

-- Body as in 20261109220000_o47_replacement_contract.sql; the session branch now reads the finance decision (marked).
create or replace function public.raise_fee_charge(p_student uuid, p_class uuid, p_round integer, p_session uuid, p_discount text, p_operation uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); prev jsonb; p record; new_id uuid:=gen_random_uuid(); done uuid; t public.sessions;
 dec text;
begin
 if p_operation is null or p_student is null or p_class is null or (p_round is null)=(p_session is null) then
  raise exception 'Invalid charge' using errcode='22023'; end if;
 prev:=fee_private.earlier(org,p_operation,true);
 if prev is not null then return prev; end if;
 perform public.lock_room_schedule(org);
 if not fee_private.choice_yes(org,p_student) then raise exception 'No fee choice' using errcode='55000'; end if;
 if not exists(select 1 from public.class_members m where m.org_id=org and m.class_id=p_class and m.student_id=p_student) then
  raise exception 'Not found' using errcode='P0002'; end if;
 if p_session is not null then
  select * into t from public.sessions s where s.org_id=org and s.id=p_session and s.class_id=p_class
   and s.kind in ('private','makeup','intro') and s.status='scheduled';
  if t.id is null then raise exception 'Not found' using errcode='P0002'; end if;
  select d.decision into dec from fee_private.meeting_decisions d where d.org_id=org and d.session_id=t.id;   -- new (cards 3a, 4c)
  if t.unscheduled then                                                                                     -- new (card 4c)
   if dec is null then raise exception 'Teacher-added meeting on hold' using errcode='55000'; end if;
   if dec='included' then raise exception 'Included in the round at no extra charge' using errcode='55000'; end if;
  end if;
  if exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=t.id) then
   raise exception 'Already included in the round' using errcode='55000'; end if;
  -- Card 3a: an unlinked make-up is charged on its own only after a named finance admin confirms it as separate.
  if t.kind='makeup' and dec is distinct from 'separate' then                                               -- changed (card 3a)
   raise exception 'Separate make-up charge on hold' using errcode='55000'; end if;
 elsif public.o47_round_pending(org,p_class,p_round) then
  raise exception 'Replacement pending' using errcode='55000';
 end if;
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

-- Body as in 20261023213000_fee_records.sql, plus two ID lists for the fee screen (marked): the finance decisions of the
-- round's meetings, and the round's meetings that are linked as replacements (already in the round).
create or replace function public.list_fee_round(p_class uuid, p_round integer) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); pupils jsonb; charges jsonb; decisions jsonb; linked jsonb;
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
 select coalesce(jsonb_agg(jsonb_build_object('session_id',d.session_id,'decision',d.decision) order by d.session_id),'[]') into decisions  -- new
  from fee_private.meeting_decisions d join public.sessions s on s.org_id=d.org_id and s.id=d.session_id
 where d.org_id=org and s.class_id=p_class and s.round_number=p_round;
 select coalesce(jsonb_agg(r.successor_id order by r.successor_id),'[]') into linked                                                  -- new
  from public.session_replacements r join public.sessions s on s.org_id=r.org_id and s.id=r.successor_id
 where r.org_id=org and s.class_id=p_class and s.round_number=p_round;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'fee.round_listed','fee_charges',p_class::text,jsonb_build_object('class_id',p_class,'count',jsonb_array_length(charges)));
 return jsonb_build_object('pupils',pupils,'charges',charges,'decisions',decisions,'linked',linked);
end $$;

-- Card 1 screen read (addendum r2 2.9, card-1 slice): the replacement links and closures of one class, so the calendar
-- can show a cancelled lesson as pending, linked, owed or closed. Admin only; IDs and an owed flag, no fee data.
create or replace function public.list_class_replacements(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); links jsonb; closures jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null then raise exception 'Invalid class' using errcode='22023'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('original_id',r.original_id,'successor_id',r.successor_id,'owed',r.owed_at is not null)
   order by r.original_id),'[]') into links
  from public.session_replacements r join public.sessions s on s.org_id=r.org_id and s.id=r.original_id
 where r.org_id=org and s.class_id=p_class;
 select coalesce(jsonb_agg(c.original_id order by c.original_id),'[]') into closures
  from public.session_replacement_closures c join public.sessions s on s.org_id=c.org_id and s.id=c.original_id
 where c.org_id=org and s.class_id=p_class;
 return jsonb_build_object('links',links,'closures',closures);
end $$;
revoke all on function public.list_class_replacements(uuid) from public, anon, authenticated, service_role;
grant execute on function public.list_class_replacements(uuid) to authenticated;