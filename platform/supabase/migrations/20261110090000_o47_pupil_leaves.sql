-- A2b card 2: per-pupil leave and make-up (addendum r1 section 2 with Relief's r2 notes; Owner 07:00 answer 15c
-- "Do not wait; charge N now and track the make-up separately", TEAM_CHAT 10 November 08:34).
-- One pupil misses one lesson that still runs for the rest of the class. The lesson stays in that pupil's round and the
-- pupil gets one make-up visit: a seat in a host meeting (another class's meeting, or a make-up of their own class).
-- Settled for this slice (2b):
--  2b-1 = N: a closed leave does not lower the pupil's count, so fee_private.priced() is not changed;
--  2b-2 = no hold: a pending leave never stops a round charge, and close/reopen have no money effect (no E3 check).
-- Attendance stays V1: the host teacher sees the visitors and counts them in the guests number; save_teaching_log is
-- unchanged. Earlier migrations are not edited; the functions below are re-created with the marked changes only.

-- The leave. A pupil's leave blocks the delete of their student profile (restrict): K19's purge deletes it first.
create table public.pupil_leaves (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null,
 student_id uuid not null,
 original_id uuid not null,
 host_id uuid,
 recorded_by uuid not null,
 recorded_at timestamptz not null default now(),
 booked_by uuid,
 booked_at timestamptz,
 closed_by uuid,
 closed_at timestamptz,
 unique (org_id,student_id,original_id),
 check (host_id<>original_id),
 check (not (host_id is not null and closed_at is not null)),
 check ((host_id is null)=(booked_at is null) and (booked_at is null)=(booked_by is null)),
 check ((closed_at is null)=(closed_by is null)),
 foreign key (org_id,student_id) references public.student_profiles(org_id,user_id) on delete restrict,
 foreign key (org_id,original_id) references public.sessions(org_id,id),
 foreign key (org_id,host_id) references public.sessions(org_id,id)
);
create index pupil_leaves_original on public.pupil_leaves(org_id,original_id);
create index pupil_leaves_host on public.pupil_leaves(org_id,host_id) where host_id is not null;

-- Replay ledger, the shape of session_replacement_operations: the same operation ID from the same admin, school and
-- arguments returns its first result with repeat=true; any other use of the ID is a conflict (40001). No foreign keys,
-- so a withdrawn leave keeps its ledger row.
create table public.pupil_leave_operations (
 operation_id uuid primary key,
 org_id uuid not null,
 actor_id uuid not null,
 action text not null check (action in ('record','withdraw','book','unbook','close','reopen')),
 leave_id uuid,
 student_id uuid,
 original_id uuid,
 host_id uuid,
 result jsonb not null,
 created_at timestamptz not null default now()
);

alter table public.pupil_leaves enable row level security;
alter table public.pupil_leave_operations enable row level security;
revoke all on table public.pupil_leaves, public.pupil_leave_operations from public, anon, authenticated, service_role;

-- Shared start of the five leave commands: admin, scheduling lock, recheck, ledger replay. Returns the earlier result
-- (with repeat=true) for an exact retry, NULL for a fresh operation.
create function public.o47_leave_replay(p_org uuid, p_operation uuid, p_action text, p_leave uuid, p_host uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare op public.pupil_leave_operations;
begin
 select * into op from public.pupil_leave_operations where operation_id=p_operation;
 if op.operation_id is null then return null; end if;
 if op.org_id=p_org and op.actor_id=auth.uid() and op.action=p_action and op.leave_id=p_leave
  and op.host_id is not distinct from p_host then
  return op.result||jsonb_build_object('repeat',true); end if;
 raise exception 'Operation ID already used' using errcode='40001';
end $$;
revoke all on function public.o47_leave_replay(uuid,uuid,text,uuid,uuid) from public, anon, authenticated, service_role;

-- Record: the pupil will miss this lesson. The lesson is booked, timetabled, of a class round and neither a make-up nor
-- a catch-up; the pupil is a member of its class by then and not marked present in a saved log of it.
create function public.record_pupil_leave(p_student uuid, p_original uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); op public.pupil_leave_operations; o public.sessions; new_id uuid:=gen_random_uuid(); result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_student is null or p_original is null or p_operation is null then raise exception 'Invalid leave' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into op from public.pupil_leave_operations where operation_id=p_operation;
 if op.operation_id is not null then
  if op.org_id=org and op.actor_id=auth.uid() and op.action='record' and op.student_id=p_student and op.original_id=p_original then
   return op.result||jsonb_build_object('repeat',true); end if;
  raise exception 'Operation ID already used' using errcode='40001';
 end if;
 select * into o from public.sessions where org_id=org and id=p_original for update;
 if o.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if o.status<>'scheduled' or o.unscheduled or o.kind in ('makeup','catchup') or o.class_id is null or o.round_number is null then
  raise exception 'Only a booked class lesson can take a pupil''s leave' using errcode='22023'; end if;
 if not exists(select 1 from public.class_members m where m.org_id=org and m.class_id=o.class_id and m.student_id=p_student
  and m.joined_at<=o.ends_at) then
  raise exception 'This pupil is not in this class' using errcode='22023'; end if;
 if exists(select 1 from public.pupil_leaves l where l.org_id=org and l.student_id=p_student and l.original_id=o.id) then
  raise exception 'This pupil already has leave for this lesson' using errcode='55000'; end if;
 if exists(select 1 from public.attendance a join public.teaching_logs g on g.org_id=a.org_id and g.id=a.log_id
  where a.org_id=org and g.session_id=o.id and a.student_id=p_student and a.present) then
  raise exception 'Marked present in this lesson' using errcode='55000'; end if;
 insert into public.pupil_leaves(id,org_id,student_id,original_id,recorded_by) values(new_id,org,p_student,o.id,auth.uid());
 result:=jsonb_build_object('id',new_id,'original_id',o.id,'repeat',false);
 insert into public.pupil_leave_operations(operation_id,org_id,actor_id,action,leave_id,student_id,original_id,host_id,result)
  values(p_operation,org,auth.uid(),'record',new_id,p_student,o.id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.pupil_leave_recorded','sessions',o.id::text,
   jsonb_build_object('leave_id',new_id,'student_id',p_student,'session_id',o.id,'operation_id',p_operation));
 return result;
end $$;

-- Withdraw: a leave recorded in error is removed. A closed leave is reopened first.
create function public.withdraw_pupil_leave(p_leave uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); prev jsonb; l public.pupil_leaves; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_leave is null or p_operation is null then raise exception 'Invalid leave' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 prev:=public.o47_leave_replay(org,p_operation,'withdraw',p_leave,null);
 if prev is not null then return prev; end if;
 select * into l from public.pupil_leaves where org_id=org and id=p_leave for update;
 if l.id is null then raise exception 'Leave unavailable' using errcode='42501'; end if;
 if l.closed_at is not null then raise exception 'This leave is closed. Reopen it first.' using errcode='55000'; end if;
 delete from public.pupil_leaves where org_id=org and id=l.id;
 result:=jsonb_build_object('id',l.id,'original_id',l.original_id,'repeat',false);
 insert into public.pupil_leave_operations(operation_id,org_id,actor_id,action,leave_id,student_id,original_id,host_id,result)
  values(p_operation,org,auth.uid(),'withdraw',l.id,l.student_id,l.original_id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.pupil_leave_withdrawn','sessions',l.original_id::text,
   jsonb_build_object('leave_id',l.id,'student_id',l.student_id,'session_id',l.original_id,'operation_id',p_operation));
 return result;
end $$;

-- Book (E4): a seat for the pupil in a host meeting; replaces an earlier host. The host is booked, timetabled, of a
-- class, not a catch-up, private or intro meeting, and not the missed lesson. In another class the pupil must not be a
-- member; in the pupil's own class the host must be a make-up that is not linked as a replacement and has no finance
-- decision (so it is never counted or charged twice).
create function public.book_pupil_makeup(p_leave uuid, p_host uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); prev jsonb; l public.pupil_leaves; o public.sessions; h public.sessions; x public.sessions;
 result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_leave is null or p_host is null or p_operation is null then raise exception 'Invalid leave' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 prev:=public.o47_leave_replay(org,p_operation,'book',p_leave,p_host);
 if prev is not null then return prev; end if;
 select * into l from public.pupil_leaves where org_id=org and id=p_leave for update;
 if l.id is null then raise exception 'Leave unavailable' using errcode='42501'; end if;
 if p_host=l.original_id then raise exception 'This meeting cannot host a make-up' using errcode='22023'; end if;
 -- Both meetings in ID order, as link_replacement locks them.
 for x in select * from public.sessions where org_id=org and id in (l.original_id,p_host) order by id for update loop
  if x.id=l.original_id then o:=x; else h:=x; end if;
 end loop;
 if h.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if l.closed_at is not null then raise exception 'This leave is closed. Reopen it first.' using errcode='55000'; end if;
 if o.status<>'scheduled' then raise exception 'This lesson was cancelled for the whole class' using errcode='55000'; end if;
 if l.host_id is not distinct from h.id then raise exception 'Already booked in this meeting' using errcode='55000'; end if;
 if h.status<>'scheduled' or h.unscheduled or h.class_id is null or h.kind in ('catchup','private','intro') then
  raise exception 'This meeting cannot host a make-up' using errcode='22023'; end if;
 if h.class_id=o.class_id then
  if h.kind<>'makeup' then
   raise exception 'In the pupil''s own class, only a make-up meeting can host' using errcode='22023'; end if;
  if exists(select 1 from public.session_replacements r where r.org_id=org and (r.successor_id=h.id or r.original_id=h.id)) then
   raise exception 'This meeting already replaces another lesson. Unlink it first.' using errcode='55000'; end if;
  if exists(select 1 from fee_private.meeting_decisions d where d.org_id=org and d.session_id=h.id) then
   raise exception 'Confirmed as a separate paid class. Withdraw that first.' using errcode='55000'; end if;
 elsif exists(select 1 from public.class_members m where m.org_id=org and m.class_id=h.class_id and m.student_id=l.student_id) then
  raise exception 'This pupil is already in that class' using errcode='22023';
 end if;
 update public.pupil_leaves set host_id=h.id, booked_by=auth.uid(), booked_at=now() where org_id=org and id=l.id;
 result:=jsonb_build_object('id',l.id,'original_id',l.original_id,'host_id',h.id,'repeat',false);
 insert into public.pupil_leave_operations(operation_id,org_id,actor_id,action,leave_id,student_id,original_id,host_id,result)
  values(p_operation,org,auth.uid(),'book',l.id,l.student_id,l.original_id,h.id,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.pupil_makeup_booked','sessions',l.original_id::text,
   jsonb_build_object('leave_id',l.id,'student_id',l.student_id,'session_id',l.original_id,'host_id',h.id,'operation_id',p_operation));
 return result;
end $$;

-- Unbook: the host is cleared and the leave is pending again (also after the host was cancelled).
create function public.unbook_pupil_makeup(p_leave uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); prev jsonb; l public.pupil_leaves; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_leave is null or p_operation is null then raise exception 'Invalid leave' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 prev:=public.o47_leave_replay(org,p_operation,'unbook',p_leave,null);
 if prev is not null then return prev; end if;
 select * into l from public.pupil_leaves where org_id=org and id=p_leave for update;
 if l.id is null then raise exception 'Leave unavailable' using errcode='42501'; end if;
 if l.host_id is null then raise exception 'No make-up is booked' using errcode='55000'; end if;
 update public.pupil_leaves set host_id=null, booked_by=null, booked_at=null where org_id=org and id=l.id;
 result:=jsonb_build_object('id',l.id,'original_id',l.original_id,'repeat',false);
 insert into public.pupil_leave_operations(operation_id,org_id,actor_id,action,leave_id,student_id,original_id,host_id,result)
  values(p_operation,org,auth.uid(),'unbook',l.id,l.student_id,l.original_id,l.host_id,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.pupil_makeup_unbooked','sessions',l.original_id::text,
   jsonb_build_object('leave_id',l.id,'student_id',l.student_id,'session_id',l.original_id,'host_id',l.host_id,'operation_id',p_operation));
 return result;
end $$;

-- Close: no make-up will happen. Refused while a live (booked) host holds the seat; a cancelled host is cleared.
-- 2b-1: the pupil's round count stays N, so there is no charge check.
create function public.close_pupil_leave(p_leave uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); prev jsonb; l public.pupil_leaves; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_leave is null or p_operation is null then raise exception 'Invalid leave' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 prev:=public.o47_leave_replay(org,p_operation,'close',p_leave,null);
 if prev is not null then return prev; end if;
 select * into l from public.pupil_leaves where org_id=org and id=p_leave for update;
 if l.id is null then raise exception 'Leave unavailable' using errcode='42501'; end if;
 if l.closed_at is not null then raise exception 'This leave is already closed' using errcode='55000'; end if;
 if l.host_id is not null and exists(select 1 from public.sessions s where s.org_id=org and s.id=l.host_id and s.status='scheduled') then
  raise exception 'Unbook the make-up first' using errcode='55000'; end if;
 update public.pupil_leaves set host_id=null, booked_by=null, booked_at=null, closed_by=auth.uid(), closed_at=now()
  where org_id=org and id=l.id;
 result:=jsonb_build_object('id',l.id,'original_id',l.original_id,'repeat',false);
 insert into public.pupil_leave_operations(operation_id,org_id,actor_id,action,leave_id,student_id,original_id,host_id,result)
  values(p_operation,org,auth.uid(),'close',l.id,l.student_id,l.original_id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.pupil_leave_closed','sessions',l.original_id::text,
   jsonb_build_object('leave_id',l.id,'student_id',l.student_id,'session_id',l.original_id,'operation_id',p_operation));
 return result;
end $$;

-- Reopen: a closed leave is pending again.
create function public.reopen_pupil_leave(p_leave uuid, p_operation uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); prev jsonb; l public.pupil_leaves; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_leave is null or p_operation is null then raise exception 'Invalid leave' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 prev:=public.o47_leave_replay(org,p_operation,'reopen',p_leave,null);
 if prev is not null then return prev; end if;
 select * into l from public.pupil_leaves where org_id=org and id=p_leave for update;
 if l.id is null then raise exception 'Leave unavailable' using errcode='42501'; end if;
 if l.closed_at is null then raise exception 'This leave is not closed' using errcode='55000'; end if;
 update public.pupil_leaves set closed_by=null, closed_at=null where org_id=org and id=l.id;
 result:=jsonb_build_object('id',l.id,'original_id',l.original_id,'repeat',false);
 insert into public.pupil_leave_operations(operation_id,org_id,actor_id,action,leave_id,student_id,original_id,host_id,result)
  values(p_operation,org,auth.uid(),'reopen',l.id,l.student_id,l.original_id,null,result);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'session.pupil_leave_reopened','sessions',l.original_id::text,
   jsonb_build_object('leave_id',l.id,'student_id',l.student_id,'session_id',l.original_id,'operation_id',p_operation));
 return result;
end $$;

revoke all on function public.record_pupil_leave(uuid,uuid,uuid), public.withdraw_pupil_leave(uuid,uuid),
 public.book_pupil_makeup(uuid,uuid,uuid), public.unbook_pupil_makeup(uuid,uuid), public.close_pupil_leave(uuid,uuid),
 public.reopen_pupil_leave(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.record_pupil_leave(uuid,uuid,uuid), public.withdraw_pupil_leave(uuid,uuid),
 public.book_pupil_makeup(uuid,uuid,uuid), public.unbook_pupil_makeup(uuid,uuid), public.close_pupil_leave(uuid,uuid),
 public.reopen_pupil_leave(uuid,uuid) to authenticated;

-- Guard (addendum 2.6, as its own trigger). "a2_" sorts after a0_o47_replacement_guard (which takes the scheduling lock)
-- and a1_o47_decision_guard, and before every other BEFORE trigger on sessions (aa_, ab_, derive_, guard_, session_).
--  * The missed lesson of a leave keeps its school, class, round, timetable state and its side of the make-up/catch-up
--    line. Cancelling it is allowed: the leave is then superseded and the whole-lesson path (card 1) governs.
--  * A host with a booked visitor keeps its school, class and timetable state and cannot become a catch-up, private or
--    intro meeting; an own-class host stays a make-up. Moving its time, or cancelling it, is allowed: a cancelled host
--    makes the leave pending again (derived, no write).
create function public.o47_pupil_leave_guard() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if ((new.org_id,new.class_id,new.round_number,new.unscheduled) is distinct from (old.org_id,old.class_id,old.round_number,old.unscheduled)
   or (new.kind in ('makeup','catchup')) is distinct from (old.kind in ('makeup','catchup')))
  and exists(select 1 from public.pupil_leaves l where l.org_id=old.org_id and l.original_id=old.id) then
  raise exception 'A pupil has leave for this lesson. Withdraw it first.' using errcode='55000';
 end if;
 if exists(select 1 from public.pupil_leaves l where l.org_id=old.org_id and l.host_id=old.id) then
  if (new.org_id,new.class_id,new.unscheduled) is distinct from (old.org_id,old.class_id,old.unscheduled)
   or (new.kind in ('catchup','private','intro') and new.kind is distinct from old.kind)
   or (new.kind<>'makeup' and exists(select 1 from public.pupil_leaves l join public.sessions o on o.org_id=l.org_id and o.id=l.original_id
     where l.org_id=old.org_id and l.host_id=old.id and o.class_id=old.class_id)) then
   raise exception 'A pupil''s make-up is booked in this meeting. Unbook it first.' using errcode='55000';
  end if;
 end if;
 return new;
end $$;
revoke all on function public.o47_pupil_leave_guard() from public, anon, authenticated, service_role;
create trigger a2_o47_pupil_leave_guard before update on public.sessions
 for each row execute function public.o47_pupil_leave_guard();

-- Body as in 20261110010000_o47_cards_close_decisions.sql; the one new check is marked (an own-class make-up that hosts
-- a pupil's visit is that pupil's make-up, so it cannot also be confirmed as a separate paid class).
create or replace function public.decide_meeting_charge(p_session uuid, p_decision text, p_operation uuid) returns jsonb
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
 if exists(select 1 from public.pupil_leaves l join public.sessions o on o.org_id=l.org_id and o.id=l.original_id   -- new (card 2)
  where l.org_id=org and l.host_id=t.id and o.class_id=t.class_id) then
  raise exception 'A pupil''s make-up is booked in this meeting. Unbook it first.' using errcode='55000'; end if;
 if t.unscheduled then
  if p_decision='separate' and t.kind not in ('private','makeup','intro') then
   raise exception 'Only a private, make-up or intro meeting can be charged separately' using errcode='22023'; end if;
 elsif t.kind='makeup' then
  if p_decision='included' then
   raise exception 'Link it as a replacement in Calendar instead' using errcode='22023'; end if;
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

-- Body as in 20261110010000_o47_cards_close_decisions.sql; the one new check is marked (an own-class make-up that hosts a
-- pupil's visit cannot also replace a cancelled lesson for the whole class).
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
 if exists(select 1 from fee_private.meeting_decisions d where d.org_id=org and d.session_id=s.id) then
  raise exception 'Confirmed as a separate paid class. Withdraw that first.' using errcode='55000'; end if;
 if exists(select 1 from public.pupil_leaves l join public.sessions v on v.org_id=l.org_id and v.id=l.original_id      -- new (card 2)
  where l.org_id=org and l.host_id=s.id and v.class_id=s.class_id) then
  raise exception 'A pupil''s make-up is booked in this meeting. Unbook it first.' using errcode='55000'; end if;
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

-- Body as in 20261110010000_o47_cards_close_decisions.sql; the one new check is marked (addendum 2.7: the pupil's own
-- make-up visit is part of their round, so the host meeting is never charged to them separately). 2b-2: no pending-leave
-- hold on the round charge.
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
  select d.decision into dec from fee_private.meeting_decisions d where d.org_id=org and d.session_id=t.id;
  if t.unscheduled then
   if dec is null then raise exception 'Teacher-added meeting on hold' using errcode='55000'; end if;
   if dec='included' then raise exception 'Included in the round at no extra charge' using errcode='55000'; end if;
  end if;
  if exists(select 1 from public.session_replacements r where r.org_id=org and r.successor_id=t.id) then
   raise exception 'Already included in the round' using errcode='55000'; end if;
  if exists(select 1 from public.pupil_leaves l where l.org_id=org and l.student_id=p_student and l.host_id=t.id) then   -- new (card 2)
   raise exception 'Already included in the round' using errcode='55000'; end if;
  if t.kind='makeup' and dec is distinct from 'separate' then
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

-- Body as in 20261110010000_o47_cards_close_decisions.sql, plus the class's pupil leaves (marked, addendum 2.9): IDs, the
-- pupil's display name, the derived state and whether a saved log marks the pupil present in the missed lesson. No fee
-- data. A leave is listed under the class of its missed lesson.
create or replace function public.list_class_replacements(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); links jsonb; closures jsonb; leaves jsonb;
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
 select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'student_id',l.student_id,'display_name',p.display_name,                 -- new (card 2)
   'original_id',l.original_id,'host_id',l.host_id,
   'state',case when o.status='cancelled' then 'superseded' when l.closed_at is not null then 'closed'
    when h.status='scheduled' then 'booked' else 'pending' end,
   'marked_present',exists(select 1 from public.attendance a join public.teaching_logs g on g.org_id=a.org_id and g.id=a.log_id
    where a.org_id=l.org_id and g.session_id=l.original_id and a.student_id=l.student_id and a.present))
   order by l.original_id,p.display_name,l.id),'[]') into leaves
  from public.pupil_leaves l join public.sessions o on o.org_id=l.org_id and o.id=l.original_id
  left join public.sessions h on h.org_id=l.org_id and h.id=l.host_id
  left join public.profiles p on p.org_id=l.org_id and p.id=l.student_id
 where l.org_id=org and o.class_id=p_class;
 return jsonb_build_object('links',links,'closures',closures,'leaves',leaves);
end $$;
revoke all on function public.list_class_replacements(uuid) from public, anon, authenticated, service_role;
grant execute on function public.list_class_replacements(uuid) to authenticated;

-- Addendum 2.8 (V1): who visits this meeting for a make-up. Open to admins and to the meeting's teacher (or a teacher of
-- its class). Pupil ID and display name only: no class, leave, fee or reason data. A leave whose missed lesson was later
-- cancelled for the whole class (superseded) is not listed.
create function public.list_session_visitors(p_session uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; visitors jsonb;
begin
 if org is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 if p_session is null then raise exception 'Invalid session' using errcode='22023'; end if;
 select * into s from public.sessions x where x.org_id=org and x.id=p_session;
 if s.id is null or not (public.has_role('admin',org)
  or (public.has_role('teacher',org) and (s.teacher_id=auth.uid() or (s.class_id is not null and public.teaches_class(s.class_id))))) then
  raise exception 'Session unavailable' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('student_id',l.student_id,'display_name',p.display_name)
   order by p.display_name,l.student_id),'[]') into visitors
  from public.pupil_leaves l join public.sessions o on o.org_id=l.org_id and o.id=l.original_id
  left join public.profiles p on p.org_id=l.org_id and p.id=l.student_id
 where l.org_id=org and l.host_id=s.id and o.status='scheduled';
 return visitors;
end $$;
revoke all on function public.list_session_visitors(uuid) from public, anon, authenticated, service_role;
grant execute on function public.list_session_visitors(uuid) to authenticated;

-- 41h / K19: the pupil purge of 20261023213000_fee_records.sql, replaced with the same signature, language, security
-- definer, search_path, owner and grants. The body is unchanged but for the pupil's leaves (marked), deleted after the
-- fee rows and before person_refs, in the same audited, retryable step (their count joins 'deleted'). pupil_leaves
-- restricts the student profile's delete, so E7's Auth delete would fail on a leave this step left behind.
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
 delete from public.pupil_leaves x where x.org_id=v_org and x.student_id=p_user;                                  -- new (card 2)
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('pupil_leaves', v_n); v_total := v_total+v_n;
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
