-- O47 (A2b contract r2.4, docs/proposals/2026-11-09-a2b-o47-contract.md): a cancelled lesson does not count towards a
-- round's price; a replacement meeting booked for it in the same round does, once. An admin links the replacement
-- (successor) to the cancelled lesson (original). Until every cancelled lesson of a round is linked, the round cannot
-- be charged (fail closed). Closing a cancelled lesson without a replacement waits for the Owner (card 1) and is
-- refused for now. Owner 22:38: an unlinked make-up is not charged on its own (card 3), and a replacement cancelled
-- after its round was charged is marked owed (card 5). No historical migration is edited; the functions below are
-- re-created with the marked changes only.

-- D1: when a meeting was cancelled. Set by the guard trigger below on every status change; old rows are filled from the
-- generic audit rows (write_audit: entity 'sessions', detail.after.status). A cancelled meeting with no such row keeps
-- NULL, and linking a replacement to it is refused (fail closed).
alter table public.sessions add column cancelled_at timestamptz;

alter table public.sessions disable trigger user;
with ev as (
 select a.id,a.org_id,a.entity_id,a.created_at,a.detail->'after'->>'status' st from public.audit_log a
 where a.entity='sessions' and a.action in ('insert','update') and a.detail->'after'->>'status' in ('scheduled','cancelled')
), last_open as (
 select org_id,entity_id,max(id) id from ev where st='scheduled' group by 1,2
), first_cancel as (
 select distinct on (e.org_id,e.entity_id) e.org_id,e.entity_id,e.created_at from ev e
  left join last_open o on o.org_id=e.org_id and o.entity_id=e.entity_id
 where e.st='cancelled' and (o.id is null or e.id>o.id)
 order by e.org_id,e.entity_id,e.id
)
update public.sessions s set cancelled_at=f.created_at from first_cancel f
 where s.status='cancelled' and f.org_id=s.org_id and f.entity_id=s.id::text;
alter table public.sessions enable trigger user;

alter table public.sessions add constraint sessions_cancelled_at_check check (status='cancelled' or cancelled_at is null);
-- Readable like status: candidate_round2 gives authenticated a column list on sessions, so a new column needs its own grant.
grant select(cancelled_at) on public.sessions to authenticated;

-- The link: one replacement per cancelled lesson and one cancelled lesson per replacement. Deleting a linked meeting
-- (or its class) fails on the foreign key rather than losing the link silently.
create table public.session_replacements (
 org_id uuid not null,
 original_id uuid not null,
 successor_id uuid not null,
 operation_id uuid not null,
 linked_by uuid not null,
 linked_at timestamptz not null default now(),
 -- Owner 22:38 (card 5, "Allow cancel + credit note"): set when the replacement is cancelled after its round was
 -- charged. The link and the charge stay; the lesson is owed, to be rebooked or credited later (no screen yet).
 owed_at timestamptz,
 primary key (org_id,original_id),
 unique (org_id,successor_id),
 check (original_id<>successor_id),
 foreign key (org_id,original_id) references public.sessions(org_id,id),
 foreign key (org_id,successor_id) references public.sessions(org_id,id)
);

-- A cancelled lesson closed without a replacement (no command writes it until the Owner answers card 1).
create table public.session_replacement_closures (
 org_id uuid not null,
 original_id uuid not null,
 closed_by uuid not null,
 closed_at timestamptz not null default now(),
 operation_id uuid not null,
 primary key (org_id,original_id),
 foreign key (org_id,original_id) references public.sessions(org_id,id)
);

-- Replay ledger: the same operation ID from the same admin, school and arguments returns its first result with
-- repeat=true; any other use of the ID is a conflict (40001).
create table public.session_replacement_operations (
 operation_id uuid primary key,
 org_id uuid not null,
 actor_id uuid not null,
 action text not null check (action in ('link','unlink','close','reopen')),
 original_id uuid,
 successor_id uuid,
 result jsonb not null,
 created_at timestamptz not null default now()
);

alter table public.session_replacements enable row level security;
alter table public.session_replacement_closures enable row level security;
alter table public.session_replacement_operations enable row level security;
revoke all on table public.session_replacements, public.session_replacement_closures, public.session_replacement_operations
 from public, anon, authenticated, service_role;

-- D1 + D2: the guard on every meeting write. It takes the school's scheduling lock first, as the room-sharing trigger
-- does on every write, so no new lock order. Invariant 9 lives here, so cancel_session, the urgent-class decline, the
-- schedule swap and any later path are all covered.
create function public.o47_replacement_guard() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare orig public.sessions; is_original boolean; is_closed boolean;
begin
 if tg_op='INSERT' then
  new.cancelled_at:=case when new.status='cancelled' then now() end;
  return new;
 end if;
 perform public.lock_room_schedule(old.org_id);
 select o.* into orig from public.session_replacements r join public.sessions o on o.org_id=r.org_id and o.id=r.original_id
  where r.org_id=old.org_id and r.successor_id=old.id;
 is_original:=exists(select 1 from public.session_replacements r where r.org_id=old.org_id and r.original_id=old.id);
 is_closed:=exists(select 1 from public.session_replacement_closures c where c.org_id=old.org_id and c.original_id=old.id);
 if (orig.id is not null or is_original or is_closed)
  and (new.org_id,new.class_id,new.round_number,new.unscheduled) is distinct from (old.org_id,old.class_id,old.round_number,old.unscheduled) then
  raise exception 'This meeting is linked as a replacement. Unlink it before moving it to another class or round.' using errcode='55000';
 end if;
 if new.status is distinct from old.status then
  if new.status='cancelled' then
   if orig.id is not null then
    -- Owner 22:38 (card 5, "Allow cancel + credit note"): once the round is charged (open or void chain) the link
    -- cannot be undone, so the cancel goes ahead, the round charge stays as it is and the replacement is marked owed.
    -- Before the round is charged the link can still be undone, so the admin unlinks first.
    if exists(select 1 from fee_private.charges c where c.org_id=orig.org_id and c.class_id=orig.class_id
     and c.round_number=orig.round_number and c.is_current) then
     update public.session_replacements set owed_at=now() where org_id=old.org_id and successor_id=old.id;
     insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
      values(old.org_id,auth.uid(),'session.replacement_owed','sessions',orig.id::text,
       jsonb_build_object('session_id',orig.id,'successor_id',old.id));
    else
     raise exception 'This meeting replaces a cancelled lesson. Unlink it before cancelling.' using errcode='55000';
    end if;
   end if;
   new.cancelled_at:=now();
  else
   if orig.id is not null then
    -- A restored replacement is taught after all, so it is no longer owed.
    update public.session_replacements set owed_at=null where org_id=old.org_id and successor_id=old.id and owed_at is not null;
   end if;
   if is_original then
    raise exception 'This lesson has a replacement. Unlink the replacement before restoring the lesson.' using errcode='55000';
   end if;
   if is_closed then
    raise exception 'This lesson was closed without a replacement. Reopen it before restoring the lesson.' using errcode='55000';
   end if;
   new.cancelled_at:=null;
  end if;
 else
  new.cancelled_at:=old.cancelled_at;
 end if;
 if new.kind is distinct from old.kind then
  if is_original or is_closed then
   raise exception 'This cancelled lesson has a replacement decision. Unlink or reopen it before changing its type.' using errcode='55000';
  end if;
  if orig.id is not null and new.kind not in (orig.kind,'makeup') then
   raise exception 'A replacement keeps the type of the lesson it replaces, or is a make-up. Unlink it before changing its type.' using errcode='55000';
  end if;
  -- Card 3: a make-up is never charged on its own. A meeting with a current charge of its own (open or void) cannot
  -- become a make-up or stop being one, so a retype cannot slip a charge past the hold (r2.4 m1).
  if 'makeup' in (old.kind,new.kind) and exists(select 1 from fee_private.charges c where c.org_id=old.org_id
   and c.session_id=old.id and c.is_current) then
   raise exception 'Charged meeting cannot change to or from a make-up' using errcode='55000';
  end if;
  -- r2.5 N5: a round charge has no session_id, so the lock above misses it. priced() counts a timetabled meeting by
  -- whether its kind is make-up/catch-up, so crossing that line after the round is charged (open or void chain)
  -- would price later pupils differently. A linked replacement is exempt: priced() counts it whatever its kind.
  if orig.id is null and not old.unscheduled
   and (old.kind in ('makeup','catchup')) is distinct from (new.kind in ('makeup','catchup'))
   and exists(select 1 from fee_private.charges c where c.org_id=old.org_id and c.class_id=old.class_id
    and c.round_number=old.round_number and c.session_id is null and c.is_current) then
   raise exception 'Charged round: meeting cannot change to or from a make-up or catch-up' using errcode='55000';
  end if;
 end if;
 return new;
end $$;
revoke all on function public.o47_replacement_guard() from public, anon, authenticated, service_role;
-- "a0_" sorts before every other BEFORE trigger on sessions (aa_, ab_, derive_, guard_, session_).
create trigger a0_o47_replacement_guard before insert or update on public.sessions
 for each row execute function public.o47_replacement_guard();

-- A round is pending while it has a cancelled lesson (not a make-up, catch-up or teacher-added meeting) that is neither
-- linked to a replacement nor closed.
create function public.o47_round_pending(p_org uuid, p_class uuid, p_round integer) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.sessions s
  where s.org_id=p_org and s.class_id=p_class and s.round_number=p_round and s.status='cancelled' and not s.unscheduled
   and s.kind not in ('makeup','catchup')
   and not exists(select 1 from public.session_replacements r where r.org_id=s.org_id and (r.original_id=s.id or r.successor_id=s.id))
   and not exists(select 1 from public.session_replacement_closures c where c.org_id=s.org_id and c.original_id=s.id))
$$;
revoke all on function public.o47_round_pending(uuid,uuid,integer) from public, anon, authenticated, service_role;

-- Link a scheduled replacement to a cancelled lesson of the same class and round.
create function public.link_replacement(p_original uuid, p_successor uuid, p_operation uuid) returns jsonb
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

-- D2: remove a link. Refused while any current round charge (open or void) exists for the class and round, as that
-- charge was priced with the replacement counted.
create function public.unlink_replacement(p_successor uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); op public.session_replacement_operations; r public.session_replacements; x public.sessions;
 cls uuid; rnd integer; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_successor is null or p_operation is null then raise exception 'Invalid replacement' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into op from public.session_replacement_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='unlink' and op.successor_id=p_successor then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 select * into r from public.session_replacements where org_id=org and successor_id=p_successor;
 if r.original_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 for x in select * from public.sessions where org_id=org and id in (r.original_id,r.successor_id) order by id for update loop
  if x.id=r.original_id then cls:=x.class_id; rnd:=x.round_number; end if;
 end loop;
 if exists(select 1 from fee_private.charges c where c.org_id=org and c.class_id=cls and c.round_number=rnd and c.is_current) then
  raise exception 'Round already charged' using errcode='55000'; end if;
 delete from public.session_replacements where org_id=org and original_id=r.original_id;
 result:=jsonb_build_object('original_id',r.original_id,'successor_id',r.successor_id,'repeat',false);
 insert into public.session_replacement_operations(operation_id,org_id,actor_id,action,original_id,successor_id,result)
  values(p_operation,org,auth.uid(),'unlink',r.original_id,r.successor_id,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.replacement_unlinked','sessions',r.original_id::text,
   jsonb_build_object('session_id',r.original_id,'successor_id',r.successor_id,'operation_id',p_operation));
 return result;
end $$;

-- Card 1 (Owner): closing a cancelled lesson without a replacement is not decided yet, so it is refused.
create function public.close_replacement(p_original uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if public.current_org() is null or not public.has_role('admin',public.current_org()) then
  raise exception 'Admin required' using errcode='42501'; end if;
 raise exception 'Closing without a replacement is not available yet' using errcode='55000';
end $$;

-- D3: reopen a closed lesson. Refused while any current round charge (open or void) exists for its class and round.
create function public.reopen_replacement(p_original uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); op public.session_replacement_operations; o public.sessions; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_original is null or p_operation is null then raise exception 'Invalid replacement' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into op from public.session_replacement_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='reopen' and op.original_id=p_original then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 select * into o from public.sessions where org_id=org and id=p_original for update;
 if o.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if not exists(select 1 from public.session_replacement_closures c where c.org_id=org and c.original_id=o.id) then
  raise exception 'This lesson is not closed' using errcode='55000'; end if;
 if exists(select 1 from fee_private.charges c where c.org_id=org and c.class_id=o.class_id and c.round_number=o.round_number and c.is_current) then
  raise exception 'Round already charged' using errcode='55000'; end if;
 delete from public.session_replacement_closures where org_id=org and original_id=o.id;
 result:=jsonb_build_object('original_id',o.id,'repeat',false);
 insert into public.session_replacement_operations(operation_id,org_id,actor_id,action,original_id,successor_id,result)
  values(p_operation,org,auth.uid(),'reopen',o.id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.replacement_reopened','sessions',o.id::text,
   jsonb_build_object('session_id',o.id,'operation_id',p_operation));
 return result;
end $$;

revoke all on function public.link_replacement(uuid,uuid,uuid), public.unlink_replacement(uuid,uuid),
 public.close_replacement(uuid,uuid), public.reopen_replacement(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.link_replacement(uuid,uuid,uuid), public.unlink_replacement(uuid,uuid),
 public.close_replacement(uuid,uuid), public.reopen_replacement(uuid,uuid) to authenticated;

-- D2: the schedule swap skips a linked replacement (reason 'linked-replacement') instead of failing on the guard.
-- Body as in 20261016120000_schedule_swap.sql; the one new line is marked.
create or replace function public.plan_class_schedule_swap(p_class uuid,p_from date,p_weekdays integer[],p_time text,p_minutes integer,
 p_teacher uuid,p_room uuid,p_count integer,p_share_room boolean,p_mixed_pay text,p_reason text,
 p_request uuid,p_commit boolean,p_expected jsonb,p_ack boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; s public.sessions; peer record; sid uuid; reason text; target integer;
 cancelled jsonb:='[]'; skipped jsonb:='[]'; meetings jsonb:='[]'; settings jsonb:='[]'; issues jsonb:='[]'; warnings jsonb:='[]';
 result jsonb; plan jsonb; meeting jsonb; receipt jsonb; child uuid; ids uuid[]:='{}'; d date; at_time timestamptz; n integer:=0;
 pattern jsonb; effective_pay jsonb; source_metadata jsonb; metadata_source text; day_limit date;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_teacher is null or p_from is null or not isfinite(p_from) or p_from<public.bangkok_date(now()) or p_from>'2090-01-01'::date
  or p_weekdays is null or cardinality(p_weekdays) not between 1 and 7 or array_ndims(p_weekdays)<>1
  or exists(select 1 from unnest(p_weekdays) x where x is null or x not between 0 and 6)
  or cardinality(p_weekdays)<>(select count(distinct x) from unnest(p_weekdays) x)
  or p_time is null or p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or p_minutes is null or p_minutes not between 15 and 480
  or (p_count is not null and p_count not between 1 and 500) or p_share_room is null
  or (p_mixed_pay is not null and p_mixed_pay not in ('highest','separate'))
  or p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Invalid schedule swap' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into c from public.classes where org_id=org and id=p_class and status='active' and declined_at is null and not needs_admin_review for update nowait;
 if c.id is null then raise exception 'Class unavailable' using errcode='42501'; end if;
 perform 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_teacher and p.org_id=org and p.status='active' and r.role='teacher' for share of p,r;
 if not found then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('day',case when x=0 then 7 else x end,'start',p_time,'minutes',p_minutes,'room_id',p_room)) order by case when x=0 then 7 else x end)
  into pattern from unnest(p_weekdays) x;
 select jsonb_build_object('pay_kind',coalesce(o.default_pay_kind,'regular'),'course_levels',coalesce(o.default_course_levels,'{}'::text[])) into effective_pay
  from public.class_operational_courses cc join public.operational_courses o on o.org_id=cc.org_id and o.id=cc.course_id where cc.org_id=org and cc.class_id=p_class;
 effective_pay:=coalesce(effective_pay,jsonb_build_object('pay_kind','regular','course_levels','[]'::jsonb));
 begin
  for sid in select id from public.sessions where org_id=org and class_id=p_class and public.bangkok_date(starts_at)>=p_from order by starts_at,id loop
   select * into s from public.sessions where org_id=org and id=sid for update;
   reason:=null;
   if exists(select 1 from public.teaching_logs where org_id=org and session_id=s.id) then reason:='reported';
   elsif s.starts_at<=now() then reason:='past';
   elsif s.status<>'scheduled' then reason:='cancelled';
   elsif exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=s.id) then reason:='linked-replacement'; -- new (O47)
   elsif exists(select 1 from public.highest_overlap_cases where org_id=org and id=s.mixed_group_id) then reason:='group-protected';
   else
    begin perform public.require_open_pay_period(org,s.starts_at);
    exception when sqlstate '42501' then reason:='locked'; end;
   end if;
   if reason is null and s.mixed_group_id is not null then
    for peer in select x.id,x.starts_at from public.sessions x where x.org_id=org and x.mixed_group_id=s.mixed_group_id and x.id<>s.id and x.status<>'cancelled' order by x.id for update loop
     if peer.starts_at<=now() or exists(select 1 from public.teaching_logs where org_id=org and session_id=peer.id) then reason:='group-protected'; exit; end if;
     begin perform public.require_open_pay_period(org,peer.starts_at);
     exception when sqlstate '42501' then reason:='group-protected'; end;
     if reason is not null then exit; end if;
    end loop;
   end if;
   if reason is not null then
    skipped:=skipped||jsonb_build_array(jsonb_build_object('id',s.id,'starts_at',s.starts_at,'reason',reason,'before',to_jsonb(s))); continue;
   end if;
   cancelled:=cancelled||jsonb_build_array(to_jsonb(s)||jsonb_build_object('base_pay',public.compute_session_pay(org,s.pay_kind,s.course_levels,(extract(epoch from s.ends_at-s.starts_at)/60)::integer,1,false,false,'taught',public.bangkok_date(s.starts_at),public.bangkok_date(s.starts_at)),'mixed_peers',
    (select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]'::jsonb) from public.sessions x
     where x.org_id=org and x.mixed_group_id=s.mixed_group_id and x.id<>s.id and x.status<>'cancelled')));
   perform public.cancel_session(s.id,btrim(p_reason));
  end loop;
  metadata_source:=case when jsonb_array_length(cancelled)>0 then 'preserved' else 'class-default' end;
  if jsonb_array_length(cancelled)>0 then
   source_metadata:=jsonb_build_object('kind',cancelled#>'{0,kind}','pay_kind',cancelled#>'{0,pay_kind}',
    'course_levels',cancelled#>'{0,course_levels}','round_number',cancelled#>'{0,round_number}');
   if exists(select 1 from jsonb_array_elements(cancelled) x where jsonb_build_object('kind',x->'kind','pay_kind',x->'pay_kind',
    'course_levels',x->'course_levels','round_number',x->'round_number') is distinct from source_metadata) then
    issues:=issues||jsonb_build_array(jsonb_build_object('reason','heterogeneous-meeting-metadata'));
   end if;
  else
   source_metadata:=effective_pay||jsonb_build_object('kind','weekly','round_number',
    (select current_round from public.class_operations_details where org_id=org and class_id=p_class));
  end if;
  target:=coalesce(p_count,jsonb_array_length(cancelled));
  if target=0 then issues:=issues||jsonb_build_array(jsonb_build_object('reason','no-eligible-meetings'));
  elsif target>500 then issues:=issues||jsonb_build_array(jsonb_build_object('reason','too-many-meetings'));
  elsif jsonb_array_length(issues)=0 then
   d:=greatest(p_from,c.starts_on); day_limit:=least(d+3507,c.ends_on);
   while n<target and d<=day_limit loop
    at_time:=(d+p_time::time) at time zone 'Asia/Bangkok';
    if extract(dow from d)::integer=any(p_weekdays) and at_time>now() then
     n:=n+1;
     meeting:=jsonb_build_object('starts_at',at_time,'minutes',p_minutes,'teacher_id',p_teacher,'room_id',p_room,'share_room',p_share_room,'mixed_pay',p_mixed_pay);
     if p_mixed_pay is null then meeting:=meeting-'mixed_pay'; end if;
     plan:=public.prepare_session_batch(p_class,(source_metadata->>'round_number')::integer,jsonb_build_array(meeting),source_metadata->>'kind',source_metadata->>'pay_kind',array(select jsonb_array_elements_text(source_metadata->'course_levels')));
     -- A protected meeting of this class may have a different teacher/room. It is still not a new vacant lesson slot.
     if exists(select 1 from public.sessions x where x.org_id=org and x.class_id=p_class and x.status<>'cancelled'
      and x.starts_at<at_time+p_minutes*interval '1 minute' and x.ends_at>at_time) then
      plan:=jsonb_set(plan,'{issues}',(plan->'issues')||jsonb_build_array(jsonb_build_object('row',1,'reason','class-conflict')));
     end if;
     if p_mixed_pay='highest' then
      for peer in select x.id,x.starts_at from public.sessions x where x.org_id=org and x.id in
       (select (value->>'id')::uuid from jsonb_array_elements(coalesce(plan#>'{rows,0,mixed,members}','[]'))) loop
       if peer.starts_at<=now() or exists(select 1 from public.highest_overlap_cases h join public.sessions x on x.org_id=h.org_id and x.mixed_group_id=h.id where x.id=peer.id and x.org_id=org) then
        plan:=jsonb_set(plan,'{issues}',(plan->'issues')||jsonb_build_array(jsonb_build_object('row',1,'reason','group-protected'))); exit;
       end if;
      end loop;
     end if;
     meetings:=meetings||jsonb_build_array(meeting||jsonb_build_object('ends_at',at_time+p_minutes*interval '1 minute','base_pay',public.compute_session_pay(org,source_metadata->>'pay_kind',array(select jsonb_array_elements_text(source_metadata->'course_levels')),p_minutes,1,false,false,'taught',d,d))||source_metadata);
     settings:=settings||jsonb_build_array(plan);
     issues:=issues||(select coalesce(jsonb_agg(value||jsonb_build_object('row',n)),'[]') from jsonb_array_elements(plan->'issues'));
     warnings:=warnings||(select coalesce(jsonb_agg(value||jsonb_build_object('row',n)),'[]') from jsonb_array_elements(plan->'warnings'));
     if jsonb_array_length(plan->'issues')=0 then
      child:=md5('class-schedule-swap:'||p_request::text||':'||n::text)::uuid;
      receipt:=public.book_session_batch(child,p_class,(source_metadata->>'round_number')::integer,jsonb_build_array(meeting),source_metadata->>'kind',source_metadata->>'pay_kind',array(select jsonb_array_elements_text(source_metadata->'course_levels')),plan->'settings');
      -- NULL means the original meetings were unnumbered, not the class's new current round.
      if metadata_source='preserved' and source_metadata->>'round_number' is null then
       update public.sessions set round_number=null,round_meeting_number=null where org_id=org
        and id in (select value::uuid from jsonb_array_elements_text(receipt->'session_ids'));
      end if;
      ids:=ids||array(select value::uuid from jsonb_array_elements_text(receipt->'session_ids'));
     end if;
    end if;
    d:=d+1;
   end loop;
   if n<target then issues:=issues||jsonb_build_array(jsonb_build_object('reason','insufficient-dates')); end if;
  end if;
  result:=jsonb_build_object('class_id',c.id,'from',p_from,'class_snapshot',to_jsonb(c),'cancelled',cancelled,'meetings',meetings,
   'skipped',skipped,'settings',settings,'issues',issues,'warnings',warnings,'count',target,'reason',btrim(p_reason),'weekly_pattern',pattern,'metadata_source',metadata_source,'replacement_metadata',source_metadata);
  if p_commit then
   if result is distinct from p_expected then raise exception 'Schedule swap changed' using errcode='40001'; end if;
   if jsonb_array_length(issues)>0 then raise exception 'Schedule swap has conflicts' using errcode='23P01'; end if;
   if jsonb_array_length(warnings)>0 and p_ack is distinct from true then raise exception 'Travel acknowledgment required' using errcode='22023'; end if;
   update public.classes set weekly_pattern=pattern where org_id=org and id=p_class;
  else raise exception 'Preview rollback' using errcode='PT001'; end if;
 exception when sqlstate 'PT001' then null;
 end;
 return case when p_commit then result||jsonb_build_object('session_ids',ids) else result end;
end $$;
revoke all on function public.plan_class_schedule_swap(uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text,uuid,boolean,jsonb,boolean) from public,anon,authenticated,service_role;

-- 41b/41f + O47: the price line and discount of a charge and its amount. The date is the Bangkok date of the round's
-- first meeting in the class (or of the session); the line is the newest one in force then for the class's operational
-- course, unless p_price keeps an earlier line (a revision). A round takes only a line whose number of meetings equals
-- the meetings counted in it: booked lessons that are not cancelled, plus a make-up linked as a replacement (once).
-- Unlinked make-ups, catch-ups, teacher-added meetings and cancelled lessons do not count (O47). A replacement that was
-- cancelled after the round was charged and is owed (card 5) still counts, so a pupil charged later in the round gets
-- the same package as the pupils charged before the cancel (r2.4 M5).
-- No such line: refused, never guessed. A percent is rounded half up to 0.01, once.
-- Body as in 20261023213000_fee_records.sql; only the count changed.
create or replace function fee_private.priced(p_org uuid, p_class uuid, p_round integer, p_session uuid, p_price uuid, p_code text,
 out price_id uuid, out discount_id uuid, out amount numeric)
language plpgsql stable security definer set search_path=pg_catalog as $$
declare on_day date; booked integer; base numeric; d fee_private.discounts;
begin
 select (min(s.starts_at) at time zone 'Asia/Bangkok')::date,
   count(*) filter (where (s.status='scheduled' and not s.unscheduled and (s.kind not in ('makeup','catchup')
    or exists(select 1 from public.session_replacements r where r.org_id=s.org_id and r.successor_id=s.id)))
    or (s.status='cancelled' and exists(select 1 from public.session_replacements r
     where r.org_id=s.org_id and r.successor_id=s.id and r.owed_at is not null)))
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
revoke all on function fee_private.priced(uuid,uuid,integer,uuid,uuid,text) from public, anon, authenticated, service_role;

-- 41b + O47: raise a charge for a pupil of the class, for one round (p_round) or for one private, make-up or trial
-- meeting (p_session), exactly one. The amount is worked out here, never typed. Needs the guardian's current yes.
-- O47: takes the scheduling lock (after the replay check), so a link or cancel cannot slip between the check and the
-- price; a round with a pending cancelled lesson is refused; a session target must be a booked, admin-scheduled meeting
-- that is not linked as a replacement (that one is already in the round) and not an unlinked make-up (card 3, on
-- hold). Body as in 20261023213000_fee_records.sql
-- otherwise; the new lines are marked.
create or replace function public.raise_fee_charge(p_student uuid, p_class uuid, p_round integer, p_session uuid, p_discount text, p_operation uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=fee_private.finance_org(false); prev jsonb; p record; new_id uuid:=gen_random_uuid(); done uuid; t public.sessions;
begin
 if p_operation is null or p_student is null or p_class is null or (p_round is null)=(p_session is null) then
  raise exception 'Invalid charge' using errcode='22023'; end if;
 prev:=fee_private.earlier(org,p_operation,true);
 if prev is not null then return prev; end if;
 perform public.lock_room_schedule(org);                                                                   -- new (O47)
 if not fee_private.choice_yes(org,p_student) then raise exception 'No fee choice' using errcode='55000'; end if;
 if not exists(select 1 from public.class_members m where m.org_id=org and m.class_id=p_class and m.student_id=p_student) then
  raise exception 'Not found' using errcode='P0002'; end if;
 if p_session is not null then                                                                             -- new (O47)
  select * into t from public.sessions s where s.org_id=org and s.id=p_session and s.class_id=p_class
   and s.kind in ('private','makeup','intro') and s.status='scheduled';
  if t.id is null then raise exception 'Not found' using errcode='P0002'; end if;
  if t.unscheduled then raise exception 'Teacher-added meeting on hold' using errcode='55000'; end if;
  if exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=t.id) then
   raise exception 'Already included in the round' using errcode='55000'; end if;
  -- Owner card 3 (22:38, "Hold until linked"): an unlinked make-up is not charged on its own. It stays on hold until
  -- an admin links it as a replacement or confirms it as a separate paid class (that confirmation is a later plan).
  if t.kind='makeup' then raise exception 'Separate make-up charge on hold' using errcode='55000'; end if;
 elsif public.o47_round_pending(org,p_class,p_round) then                                                  -- new (O47)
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
