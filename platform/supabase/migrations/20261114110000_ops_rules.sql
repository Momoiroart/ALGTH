-- T2 P11 rules (GPT; OWNER APPROVAL 14 Nov 10:17, "P11 rules, no screen"). No screen and no drag UI here.
-- (1) Move a meeting to a new time and/or room. Room and teacher clashes are found and refused inside the database,
--     under the room-schedule lock, and a room clash names up to five free rooms in the same branch.
-- (2) Batch attendance confirm: a teacher closes several of their own lists at once (each through lock_attendance).
-- (3) Batch session lock: an admin freezes finished, fully approved meetings; a locked meeting, its reports, marks and
--     stars do not change until an admin unlocks it with a reason.
-- (4) Who changed what: one meeting's history and an admin feed, read from audit_log.
-- Every refusal carries a stable reason key in the error HINT (apps/web .../ops-rules/opsRules.ts OPS_REFUSALS).
-- Not here: P12, any rate or money rule, P8 pay logic (pay columns stay writable on a locked meeting), Claude's tables.

-- A. The session lock. Who locked it is kept; both are set or both are empty.
alter table public.sessions add column locked_at timestamptz, add column locked_by uuid;
alter table public.sessions add constraint sessions_locked_by_fk foreign key(org_id,locked_by) references public.profiles(org_id,id),
 add constraint sessions_lock_pair check((locked_at is null)=(locked_by is null));
grant select(locked_at,locked_by) on public.sessions to authenticated;

-- B. A locked meeting keeps its class, teacher, room, time, status and kind, and is never deleted. Pay, room sharing,
--    mixed-pay and round columns stay writable so the existing pay and sharing flows keep working.
create function public.guard_locked_session() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if old.locked_at is null then
  if tg_op='DELETE' then return old; end if;
  return new;
 end if;
 if tg_op='DELETE' or (new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at,new.status,new.kind)
   is distinct from (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at,old.status,old.kind) then
  raise exception 'Meeting is locked' using errcode='55000', hint='session-locked';
 end if;
 return new;
end $$;
revoke all on function public.guard_locked_session() from public,anon,authenticated,service_role;
create trigger a0_guard_locked_session before update or delete on public.sessions
 for each row execute function public.guard_locked_session();

-- C. Reports, marks and stars of a locked meeting. A report may still get its pay recalculated (pay keys only).
--    A mark or star removed by the cascade of a pupil's own delete (the pupil purge: auth.users -> profiles ->
--    student_profiles -> attendance / homework_scores) passes: it runs inside the foreign-key trigger and the pupil is gone.
create function public.ops_row_locked(p_table text,p_row jsonb) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select case when p_row is null then false
  when p_table='attendance' then exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id
   where l.id=(p_row->>'log_id')::uuid and s.locked_at is not null)
  else exists(select 1 from public.sessions s where s.id=(p_row->>'session_id')::uuid and s.locked_at is not null) end
$$;
create function public.guard_locked_session_rows() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare n jsonb:=case when tg_op<>'DELETE' then to_jsonb(new) end; o jsonb:=case when tg_op<>'INSERT' then to_jsonb(old) end;
 pay_keys text[]:=array['payable','pay_amount','pay_detail','updated_at'];
begin
 if tg_op='DELETE' and pg_trigger_depth()>1 and tg_table_name in ('attendance','homework_scores')
   and not exists(select 1 from public.student_profiles sp where sp.user_id=(o->>'student_id')::uuid) then
  return old;
 end if;
 if public.ops_row_locked(tg_table_name,n) or public.ops_row_locked(tg_table_name,o) then
  if not (tg_table_name='teaching_logs' and tg_op='UPDATE' and (n-pay_keys)=(o-pay_keys)) then
   raise exception 'Meeting is locked' using errcode='55000', hint='session-locked';
  end if;
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function public.ops_row_locked(text,jsonb), public.guard_locked_session_rows() from public,anon,authenticated,service_role;
create trigger a0_guard_locked_session_rows before insert or update or delete on public.teaching_logs
 for each row execute function public.guard_locked_session_rows();
create trigger a0_guard_locked_session_rows before insert or update or delete on public.attendance
 for each row execute function public.guard_locked_session_rows();
create trigger a0_guard_locked_session_rows before insert or update or delete on public.homework_scores
 for each row execute function public.guard_locked_session_rows();

-- D. Closing a list leaves one audit row, whether it was closed one at a time or in a batch.
create function public.audit_attendance_locked() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(new.org_id,auth.uid(),'attendance.locked','teaching_logs',new.id::text,
  jsonb_build_object('session_id',new.session_id,'marked',(select count(*) from public.attendance a where a.log_id=new.id),'present',new.present));
 return null;
end $$;
revoke all on function public.audit_attendance_locked() from public,anon,authenticated,service_role;
create trigger audit_attendance_locked after update of attendance_locked_at on public.teaching_logs for each row
 when (old.attendance_locked_at is null and new.attendance_locked_at is not null) execute function public.audit_attendance_locked();

-- E. Batch session lock (admin). Each meeting gets its own outcome; one refusal never stops the others.
--    Locked only when: not cancelled, ended, has at least one report, and every report is approved or imported.
create function public.lock_sessions(p_sessions uuid[]) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); sid uuid; s public.sessions; why text; outcome text; items jsonb:='[]';
 n_locked integer:=0; n_already integer:=0; n_refused integer:=0;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501', hint='no-access'; end if;
 if p_sessions is null or cardinality(p_sessions) not between 1 and 60 or array_position(p_sessions,null) is not null then
  raise exception 'Give 1 to 60 meetings' using errcode='22023', hint='bad-list'; end if;
 perform public.lock_room_schedule(org);
 for sid in select distinct x from unnest(p_sessions) x order by 1 loop
  why:=null; outcome:='refused';
  select * into s from public.sessions where id=sid and org_id=org for update;
  if s.id is null then why:='not-found';
  elsif s.locked_at is not null then outcome:='already-locked';
  elsif s.status='cancelled' then why:='cancelled';
  elsif s.ends_at>now() then why:='not-ended';
  elsif not exists(select 1 from public.teaching_logs l where l.org_id=org and l.session_id=s.id) then why:='no-report';
  elsif exists(select 1 from public.teaching_logs l where l.org_id=org and l.session_id=s.id and l.status not in ('approved','imported')) then why:='report-open';
  else
   update public.sessions set locked_at=now(), locked_by=auth.uid() where id=s.id and org_id=org;
   insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.locked','sessions',s.id::text,
    jsonb_build_object('reports',(select count(*) from public.teaching_logs l where l.org_id=org and l.session_id=s.id)));
   outcome:='locked';
  end if;
  if outcome='locked' then n_locked:=n_locked+1; elsif outcome='already-locked' then n_already:=n_already+1; else n_refused:=n_refused+1; end if;
  items:=items||jsonb_build_array(jsonb_build_object('session_id',sid,'outcome',outcome,'reason',why));
 end loop;
 return jsonb_build_object('locked',n_locked,'already',n_already,'refused',n_refused,'items',items);
end $$;

-- F. Unlock (admin), always with a reason. Unlocking an open meeting changes nothing.
create function public.unlock_session(p_session uuid,p_reason text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; why text:=btrim(coalesce(p_reason,''));
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501', hint='no-access'; end if;
 if length(why) not between 3 and 500 then raise exception 'Reason needed' using errcode='22023', hint='reason-missing'; end if;
 perform public.lock_room_schedule(org);
 select * into s from public.sessions where id=p_session and org_id=org for update;
 if s.id is null then raise exception 'Meeting not found' using errcode='22023', hint='not-found'; end if;
 if s.locked_at is null then return jsonb_build_object('session_id',s.id,'unlocked',false); end if;
 update public.sessions set locked_at=null, locked_by=null where id=s.id and org_id=org;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.unlocked','sessions',s.id::text,
  jsonb_build_object('reason',why,'locked_at',s.locked_at,'locked_by',s.locked_by));
 return jsonb_build_object('session_id',s.id,'unlocked',true);
end $$;

-- G. Batch attendance confirm (teacher): each list closes through lock_attendance, so the rules stay in one place.
--    A refused list keeps its reason; the others still close. Sent again, closed lists answer "already-locked".
create function public.confirm_attendance_batch(p_sessions uuid[]) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); sid uuid; was boolean; l public.teaching_logs; h text; outcome text; why text; n integer;
 items jsonb:='[]'; n_locked integer:=0; n_already integer:=0; n_refused integer:=0; pupils integer:=0;
begin
 if org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501', hint='no-access'; end if;
 if p_sessions is null or cardinality(p_sessions) not between 1 and 20 or array_position(p_sessions,null) is not null then
  raise exception 'Give 1 to 20 meetings' using errcode='22023', hint='bad-list'; end if;
 for sid in select distinct x from unnest(p_sessions) x order by 1 loop
  why:=null; n:=0; was:=false;
  -- "was" is a first look without a row lock; lock_attendance re-reads the list under FOR UPDATE. Only a list this
  -- transaction closed (attendance_locked_at = now()) counts as "locked", so a double tap from two tabs is "already-locked".
  select t.attendance_locked_at is not null into was from public.teaching_logs t where t.session_id=sid and t.author_id=auth.uid();
  begin
   l:=public.lock_attendance(sid);
   select count(*) into n from public.attendance a where a.log_id=l.id;
   outcome:=case when not coalesce(was,false) and l.attendance_locked_at=now() then 'locked' else 'already-locked' end;
  exception when insufficient_privilege or invalid_parameter_value or object_not_in_prerequisite_state then
   get stacked diagnostics h=pg_exception_hint;
   outcome:='refused'; why:=coalesce(nullif(h,''),'other');
  end;
  if outcome='locked' then n_locked:=n_locked+1; pupils:=pupils+n; elsif outcome='already-locked' then n_already:=n_already+1; else n_refused:=n_refused+1; end if;
  items:=items||jsonb_build_array(jsonb_build_object('session_id',sid,'outcome',outcome,'reason',why,'pupils',n));
 end loop;
 return jsonb_build_object('locked',n_locked,'already',n_already,'refused',n_refused,'pupils',pupils,'items',items);
end $$;

-- H. The teacher's own lists still to close: an open report (draft or sent back) on a meeting that has started
--    (marks open 15 minutes before). ready = every member on the list has a mark.
create function public.attendance_to_confirm() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); result jsonb;
begin
 if org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501', hint='no-access'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('session_id',r.session_id,'log_id',r.log_id,'class_name',r.class_name,'starts_at',r.starts_at,
   'on_list',r.members+r.visitors,'marked',r.members+r.visitors-r.unmarked,'unmarked',r.unmarked,'ready',r.unmarked=0) order by r.starts_at desc,r.session_id),'[]')
 into result
 from (
  select s.id as session_id, l.id as log_id, c.name as class_name, s.starts_at,
   (select count(*)::integer from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at) as members,
   (select count(*)::integer from public.attendance a where a.log_id=l.id and a.visitor and not exists(select 1 from public.class_members m
     where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=a.student_id and m.joined_at<=s.ends_at)) as visitors,
   (select count(*)::integer from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at
     and not exists(select 1 from public.attendance a where a.log_id=l.id and a.student_id=m.student_id)) as unmarked
  from public.teaching_logs l
  join public.sessions s on s.id=l.session_id and s.org_id=l.org_id
  join public.classes c on c.id=s.class_id and c.org_id=s.org_id
  where l.org_id=org and l.author_id=auth.uid() and l.status in ('draft','rejected') and l.attendance_locked_at is null
   and s.status='scheduled' and s.locked_at is null and s.starts_at<=now()+interval '15 minutes'
  order by s.starts_at desc, s.id limit 50
 ) r;
 return result;
end $$;

-- I. Moving a meeting. The meeting keeps its length and teacher; p_room null keeps its room.
create function public.ops_pay_locked(p_org uuid,p_at timestamptz) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.pay_periods pp where pp.org_id=p_org and pp.locked_at is not null
  and pp.start_date=(select f.start_date from public.pay_period_for(public.bangkok_date(p_at)) f))
$$;

-- What stops the move (blocked keys), the clashes, free rooms in the same branch when the room clashes, travel warnings.
create function public.session_move_findings(p_org uuid,s public.sessions,p_starts_at timestamptz,p_room uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_end timestamptz:=p_starts_at+(s.ends_at-s.starts_at); v_room uuid:=coalesce(p_room,s.room_id); r public.rooms; cls public.classes;
 v_blocked text[]:='{}'; v_clashes jsonb; v_free jsonb:='[]'; v_warn jsonb; v_branch text;
begin
 select * into cls from public.classes where id=s.class_id and org_id=p_org;
 if v_room is not null then select * into r from public.rooms where id=v_room and org_id=p_org; end if;
 if s.status='cancelled' then v_blocked:=array_append(v_blocked,'cancelled'); end if;
 if s.locked_at is not null then v_blocked:=array_append(v_blocked,'session-locked'); end if;
 if s.mixed_group_id is not null then v_blocked:=array_append(v_blocked,'mixed-group'); end if;
 if exists(select 1 from public.teaching_logs l where l.org_id=p_org and l.session_id=s.id and l.status in ('submitted','approved','imported')) then
  v_blocked:=array_append(v_blocked,'report-sent'); end if;
 if public.ops_pay_locked(p_org,s.starts_at) or public.ops_pay_locked(p_org,p_starts_at) then v_blocked:=array_append(v_blocked,'pay-locked'); end if;
 if p_starts_at is distinct from s.starts_at then
  begin perform public.require_after_cutover(p_org,p_starts_at);
  exception when invalid_parameter_value then v_blocked:=array_append(v_blocked,'cutover'); end;
 end if;
 if p_room is not null and (r.id is null or not r.active) then v_blocked:=array_append(v_blocked,'room-unavailable'); end if;
 if p_starts_at=s.starts_at and v_room is not distinct from s.room_id then v_blocked:=array_append(v_blocked,'no-change'); end if;

 -- Teacher: any other live meeting of the same teacher in the new time. Room: the room is not a shared room and
 -- another live, unshared meeting is in it at the new time (the sessions_room_free rule).
 select coalesce(jsonb_agg(jsonb_build_object('kind',h.kind,'session_id',h.id,'class_id',h.class_id,'class_name',hc.name,
   'starts_at',h.starts_at,'ends_at',h.ends_at,'room_name',hr.name,'teacher_name',ht.display_name) order by h.kind,h.starts_at,h.id),'[]')
 into v_clashes
 from (
  select 'teacher'::text as kind, x.id, x.class_id, x.room_id, x.teacher_id, x.starts_at, x.ends_at from public.sessions x
   where x.org_id=p_org and x.id<>s.id and x.status<>'cancelled' and x.teacher_id=s.teacher_id and x.starts_at<v_end and p_starts_at<x.ends_at
  union all
  select 'room', x.id, x.class_id, x.room_id, x.teacher_id, x.starts_at, x.ends_at from public.sessions x
   where v_room is not null and not coalesce(r.allow_shared,false) and x.org_id=p_org and x.id<>s.id and x.status<>'cancelled'
    and x.room_id=v_room and not x.room_shared and x.starts_at<v_end and p_starts_at<x.ends_at
 ) h
 left join public.classes hc on hc.id=h.class_id and hc.org_id=p_org
 left join public.rooms hr on hr.id=h.room_id and hr.org_id=p_org
 left join public.profiles ht on ht.id=h.teacher_id and ht.org_id=p_org;

 v_branch:=public.schedule_branch(coalesce(nullif(btrim(r.branch),''),cls.branch));
 if exists(select 1 from jsonb_array_elements(v_clashes) e where e->>'kind'='room') then
  select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'name',f.name,'branch',f.branch,'capacity',f.capacity) order by f.name),'[]') into v_free
  from (select fr.id, fr.name, fr.branch, fr.capacity from public.rooms fr
   where fr.org_id=p_org and fr.active and fr.id<>v_room and v_branch<>'' and public.schedule_branch(fr.branch)=v_branch
    and (fr.allow_shared or not exists(select 1 from public.sessions x where x.org_id=p_org and x.room_id=fr.id and x.id<>s.id
     and x.status<>'cancelled' and not x.room_shared and x.starts_at<v_end and p_starts_at<x.ends_at))
   order by fr.name limit 5) f;
 end if;

 -- Travel warnings as in the edit preview, without the meeting's own old time.
 select coalesce(jsonb_agg(w order by w->>'starts_at'),'[]') into v_warn
 from jsonb_array_elements(public.session_travel_warnings(p_org,s.teacher_id,p_starts_at,v_end,v_branch,0)) w
 where w->>'session_id' is distinct from s.id::text;

 return jsonb_build_object('blocked',to_jsonb(v_blocked),'clashes',v_clashes,'free_rooms',v_free,'warnings',v_warn,
  'to',jsonb_build_object('starts_at',p_starts_at,'ends_at',v_end,'room_id',v_room));
end $$;
revoke all on function public.ops_pay_locked(uuid,timestamptz), public.session_move_findings(uuid,public.sessions,timestamptz,uuid)
 from public,anon,authenticated,service_role;

-- The check before the move (admin, writes nothing). ok = nothing blocks and nothing clashes; warnings still need a tick.
create function public.check_session_move(p_session uuid,p_starts_at timestamptz,p_room uuid default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; f jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501', hint='no-access'; end if;
 if p_starts_at is null then raise exception 'New time needed' using errcode='22023', hint='bad-time'; end if;
 select * into s from public.sessions where id=p_session and org_id=org;
 if s.id is null then raise exception 'Meeting not found' using errcode='22023', hint='not-found'; end if;
 f:=public.session_move_findings(org,s,p_starts_at,p_room);
 return f||jsonb_build_object('ok',jsonb_array_length(f->'blocked')=0 and jsonb_array_length(f->'clashes')=0,
  'needs_ack',jsonb_array_length(f->'warnings')>0,
  'session',jsonb_build_object('id',s.id,'class_id',s.class_id,'class_name',(select c.name from public.classes c where c.id=s.class_id and c.org_id=org),
   'starts_at',s.starts_at,'ends_at',s.ends_at,'room_id',s.room_id,'teacher_id',s.teacher_id));
end $$;

-- The move (admin). Same request id + same payload = the same answer (replay); a different payload is refused.
create function public.move_session(p_request uuid,p_session uuid,p_starts_at timestamptz,p_room uuid,p_acknowledge boolean,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); why text:=nullif(btrim(coalesce(p_reason,'')),''); payload jsonb; old_receipt public.session_booking_batches;
 s public.sessions; moved public.sessions; f jsonb; k text; c text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501', hint='no-access'; end if;
 if why is not null and length(why)>500 then raise exception 'Reason too long' using errcode='22023', hint='reason-too-long'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023', hint='request-missing'; end if;
 if p_starts_at is null then raise exception 'New time needed' using errcode='22023', hint='bad-time'; end if;
 perform public.lock_room_schedule(org);
 payload:=jsonb_build_object('operation','move','session',p_session,'start',p_starts_at,'room',p_room,
  'acknowledged',coalesce(p_acknowledge,false),'reason',why);
 select * into old_receipt from public.session_booking_batches where org_id=org and request_id=p_request;
 if old_receipt.request_id is not null then
  if old_receipt.payload is distinct from payload then raise exception 'Request already used' using errcode='40001', hint='request-used'; end if;
  select * into s from public.sessions where id=p_session and org_id=org;
  return jsonb_build_object('session_id',s.id,'starts_at',s.starts_at,'ends_at',s.ends_at,'room_id',s.room_id,'replay',true);
 end if;
 select * into s from public.sessions where id=p_session and org_id=org for update;
 if s.id is null then raise exception 'Meeting not found' using errcode='22023', hint='not-found'; end if;
 -- The findings first, so the refusal is the same first reason check_session_move shows (cancelled before pay-locked ...).
 f:=public.session_move_findings(org,s,p_starts_at,p_room);
 if jsonb_array_length(f->'blocked')>0 then
  k:=f->'blocked'->>0;
  raise exception 'Move refused' using errcode=case k when 'pay-locked' then '42501' when 'session-locked' then '55000' when 'mixed-group' then '55000' else '22023' end, hint=k;
 end if;
 -- Then hold both pay periods (old and new day) so a period cannot close mid-move.
 begin perform public.require_open_pay_period(org,s.starts_at); perform public.require_open_pay_period(org,p_starts_at);
 exception when insufficient_privilege then raise exception 'Pay period is locked' using errcode='42501', hint='pay-locked'; end;
 if exists(select 1 from jsonb_array_elements(f->'clashes') e where e->>'kind'='room') then
  raise exception 'Room is taken' using errcode='23P01', hint='room-clash'; end if;
 if jsonb_array_length(f->'clashes')>0 then raise exception 'Teacher is busy' using errcode='23P01', hint='teacher-clash'; end if;
 if jsonb_array_length(f->'warnings')>0 and p_acknowledge is distinct from true then
  raise exception 'Travel acknowledgment required' using errcode='22023', hint='travel-ack'; end if;
 begin
  update public.sessions set starts_at=p_starts_at, ends_at=(f#>>'{to,ends_at}')::timestamptz, room_id=(f#>>'{to,room_id}')::uuid,
   teacher_overlap_ok=false, room_share_requested=false
  where id=s.id and org_id=org returning * into moved;
 exception when exclusion_violation then
  get stacked diagnostics c=constraint_name;
  raise exception 'Clash' using errcode='23P01', hint=case when c='sessions_room_free' then 'room-clash' else 'teacher-clash' end;
 end;
 if moved.starts_at is distinct from s.starts_at then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.rescheduled','sessions',s.id::text,
   jsonb_build_object('from',s.starts_at,'to',moved.starts_at,'room_from',s.room_id,'room_to',moved.room_id,'reason',why,'request_id',p_request));
 else
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.room_changed','sessions',s.id::text,
   jsonb_build_object('from',s.room_id,'to',moved.room_id,'reason',why,'request_id',p_request));
 end if;
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,array[s.id]);
 return jsonb_build_object('session_id',moved.id,'starts_at',moved.starts_at,'ends_at',moved.ends_at,'room_id',moved.room_id,'replay',false);
end $$;

-- J/K. Who changed what. Only the meeting fields people talk about are shown from a row snapshot.
create function public.ops_audit_side(v jsonb) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select case when jsonb_typeof(v)='object' then (select coalesce(jsonb_object_agg(e.key,e.value),'{}'::jsonb) from jsonb_each(v) e
  where e.key in ('status','starts_at','ends_at','room_id','teacher_id','kind')) else v end
$$;
revoke all on function public.ops_audit_side(jsonb) from public,anon,authenticated,service_role;

-- One meeting's history: the meeting, its reports and its marks. A plain row-change line is left out when a named line
-- (session.rescheduled, session.locked ...) was written in the same change by the same person.
-- For an admin, or the meeting's teacher or a teacher of its class. A teacher sees the meeting's own lines and only the
-- report and mark lines of their own reports; a reason is shown to a teacher only on the meeting's own named lines.
create function public.session_history(p_session uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; result jsonb; is_admin boolean;
begin
 select * into s from public.sessions where id=p_session and org_id=org;
 is_admin:=org is not null and public.has_role('admin',org);
 if org is null or s.id is null or not (is_admin
   or (public.has_role('teacher',org) and (s.teacher_id=auth.uid() or public.teaches_class(s.class_id)))) then
  raise exception 'Session access denied' using errcode='42501', hint='no-access'; end if;
 with logs as (select l.id::text as id from public.teaching_logs l where l.org_id=org and l.session_id=s.id
   and (is_admin or l.author_id=auth.uid())),
 rows as (
  select a.* from public.audit_log a where a.org_id=org and (
   (a.entity='sessions' and a.entity_id=s.id::text)
   or (a.entity='teaching_logs' and a.entity_id in (select id from logs))
   or (a.entity='attendance' and split_part(a.entity_id,':',1) in (select id from logs)))
 ),
 kept as (
  select a.* from rows a where not (a.entity='sessions' and a.action='update' and exists(select 1 from rows b
   where b.entity='sessions' and b.action like 'session.%' and b.created_at=a.created_at and b.actor_id is not distinct from a.actor_id))
  order by a.created_at desc, a.id desc limit 200
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',k.id,'at',k.created_at,'actor_name',p.display_name,'action',k.action,'entity',k.entity,
   'from',public.ops_audit_side(coalesce(k.detail->'from',k.detail->'before')),'to',public.ops_audit_side(coalesce(k.detail->'to',k.detail->'after')),
   'reason',case when is_admin or (k.entity='sessions' and k.action like 'session.%') then k.detail->>'reason' end,
   'student_id',st.id,'student_name',st.display_name) order by k.created_at desc,k.id desc),'[]')
 into result
 from kept k
 left join public.profiles p on p.id=k.actor_id and p.org_id=org
 left join public.profiles st on k.entity='attendance' and st.id::text=split_part(k.entity_id,':',2) and st.org_id=org;
 return result;
end $$;

-- The admin feed: named meeting, report and mark changes, booked and deleted meetings, and report status changes.
-- Plain row-change lines on meetings are left out (the named line says what changed). Newest first, 1-100 per page;
-- next_before is the id to ask for the next page with, or null at the end.
create function public.ops_audit_feed(p_limit integer default 50,p_before bigint default null) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); items jsonb; n integer; last_id bigint;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501', hint='no-access'; end if;
 if p_limit is null or p_limit not between 1 and 100 then raise exception 'Limit 1 to 100' using errcode='22023', hint='bad-limit'; end if;
 with page as (
  select a.*,
   case a.entity when 'sessions' then a.entity_id
    when 'teaching_logs' then (select l.session_id::text from public.teaching_logs l where l.org_id=org and l.id::text=a.entity_id)
    when 'attendance' then (select l.session_id::text from public.teaching_logs l where l.org_id=org and l.id::text=split_part(a.entity_id,':',1)) end as session_id
  from public.audit_log a
  where a.org_id=org and (p_before is null or a.id<p_before)
   and ((a.entity in ('sessions','teaching_logs','attendance') and a.action like '%.%')
    or (a.entity='sessions' and a.action in ('insert','delete'))
    or (a.entity='teaching_logs' and a.action='update'))
  order by a.id desc limit p_limit
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'at',g.created_at,'actor_name',p.display_name,'action',g.action,'entity',g.entity,
   'entity_id',g.entity_id,'session_id',g.session_id,'class_name',c.name,
   'from',public.ops_audit_side(coalesce(g.detail->'from',g.detail->'before')),'to',public.ops_audit_side(coalesce(g.detail->'to',g.detail->'after')),
   'reason',g.detail->>'reason') order by g.id desc),'[]'), count(*), min(g.id)
 into items, n, last_id
 from page g
 left join public.profiles p on p.id=g.actor_id and p.org_id=org
 left join public.sessions ss on ss.id::text=g.session_id and ss.org_id=org
 left join public.classes c on c.id=ss.class_id and c.org_id=org;
 return jsonb_build_object('items',items,'next_before',case when n=p_limit then last_id end);
end $$;

-- Every call: signed-in people only (each checks the role inside).
revoke all on function public.lock_sessions(uuid[]), public.unlock_session(uuid,text), public.confirm_attendance_batch(uuid[]),
 public.attendance_to_confirm(), public.check_session_move(uuid,timestamptz,uuid),
 public.move_session(uuid,uuid,timestamptz,uuid,boolean,text), public.session_history(uuid), public.ops_audit_feed(integer,bigint)
 from public,anon,authenticated,service_role;
grant execute on function public.lock_sessions(uuid[]), public.unlock_session(uuid,text), public.confirm_attendance_batch(uuid[]),
 public.attendance_to_confirm(), public.check_session_move(uuid,timestamptz,uuid),
 public.move_session(uuid,uuid,timestamptz,uuid,boolean,text), public.session_history(uuid), public.ops_audit_feed(integer,bigint)
 to authenticated;
