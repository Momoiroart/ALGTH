-- A meeting that is already part of a mixed class can be rescheduled like any other (Owner, 8 Oct 2026).
-- The checked edit regroups: the moved meeting joins whatever it overlaps at its new place, and the meetings
-- it leaves behind are grouped again by what still overlaps (one left alone becomes an ordinary meeting).
-- Pay stays protected: nothing regroups once any meeting involved has a report, and pay periods must be open.

-- Only the checked edit may move or detach a grouped meeting. It marks its own transaction; every other writer
-- keeps the old refusal.
create or replace function public.guard_mixed_booking() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare booking_branch text; regroup boolean:=coalesce(current_setting('algth.mixed_regroup',true),'')='checked-edit';
begin
 perform public.lock_room_schedule(new.org_id);
 if tg_op='UPDATE' and old.mixed_group_id is not null and
  ((new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at) is distinct from
   (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at) or new.mixed_group_id is null) then
  if not regroup or (new.org_id,new.class_id) is distinct from (old.org_id,old.class_id) then
   raise exception 'Mixed meetings must be cancelled and rebooked together' using errcode='55000'; end if;
  if not public.has_role('admin',new.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
  if exists(select 1 from public.teaching_logs where org_id=old.org_id and session_id=old.id) then
   raise exception 'Reported meetings cannot be regrouped' using errcode='55000'; end if;
 end if;
 if new.mixed_group_id is null then return new; end if;
 if tg_op='INSERT' or (new.mixed_group_id,new.mixed_pay_mode) is distinct from (old.mixed_group_id,old.mixed_pay_mode) then
  if not public.has_role('admin',new.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
  if tg_op='UPDATE' and exists(select 1 from public.teaching_logs where org_id=old.org_id and session_id=old.id) then
   raise exception 'Reported meetings cannot be regrouped' using errcode='55000'; end if;
  select public.schedule_branch(r.branch) into booking_branch from public.rooms r where r.id=new.room_id and r.org_id=new.org_id and r.active;
  if coalesce(booking_branch,'')='' then raise exception 'Mixed meetings need a room with a branch' using errcode='22023'; end if;
  if exists(select 1 from public.sessions s left join public.rooms r on r.id=s.room_id and r.org_id=s.org_id
   where s.org_id=new.org_id and s.mixed_group_id=new.mixed_group_id and s.id<>new.id and s.status<>'cancelled'
    and (s.teacher_id<>new.teacher_id or public.schedule_branch(r.branch)<>booking_branch or s.mixed_pay_mode<>new.mixed_pay_mode
     or (select start_date from public.pay_period_for(public.bangkok_date(s.starts_at)))<>
        (select start_date from public.pay_period_for(public.bangkok_date(new.starts_at))))) then
   raise exception 'Mixed group changed' using errcode='40001'; end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_mixed_booking() from public,anon,authenticated,service_role;

-- The plan for moving one grouped meeting. "members" has the same shape prepare_mixed_meeting returns (the
-- other meetings the moved one will be grouped with); "regroup" is the final group of every other meeting touched.
create function public.plan_mixed_regroup(p_org uuid,p_id uuid,p_class uuid,p_old_group uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz,p_mode text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare branch text; touched uuid[]; near uuid[]; item record; graph jsonb; own_label uuid; own_size integer; members jsonb; regroup jsonb;
begin
 if p_org is distinct from public.current_org() or not public.has_role('admin',p_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_mode is null or p_mode not in ('highest','separate') then raise exception 'Invalid mixed pay choice' using errcode='22023'; end if;
 perform public.lock_room_schedule(p_org);
 -- Meetings of the new teacher that the new time overlaps, with every member of their groups.
 select coalesce(array_agg(distinct m.id),'{}'::uuid[]) into near from public.sessions n
  join public.sessions m on m.org_id=p_org and m.status<>'cancelled' and m.id<>p_id
   and (m.id=n.id or (n.mixed_group_id is not null and m.mixed_group_id=n.mixed_group_id))
  where n.org_id=p_org and n.teacher_id=p_teacher and n.status<>'cancelled' and n.id<>p_id
   and tstzrange(n.starts_at,n.ends_at) && tstzrange(p_start,p_end);
 select coalesce(array_agg(distinct t.x),'{}'::uuid[]) into touched from (
  select unnest(near) as x union
  select m.id from public.sessions m where m.org_id=p_org and m.mixed_group_id=p_old_group and m.status<>'cancelled' and m.id<>p_id) t;
 for item in select s.id,s.starts_at from public.sessions s where s.org_id=p_org and s.id=any(touched) order by s.id for update of s nowait loop
  if exists(select 1 from public.teaching_logs l where l.org_id=p_org and l.session_id=item.id) then return jsonb_build_object('issue','mix-reported'); end if;
  perform public.require_open_pay_period(p_org,item.starts_at);
 end loop;
 if cardinality(near)>0 then
  if p_mode='highest' and to_regprocedure('public.mixed_pay_for_log(uuid,jsonb)') is null then raise exception 'Mixed pay unavailable' using errcode='55000'; end if;
  select public.schedule_branch(r.branch) into branch from public.rooms r where r.id=p_room and r.org_id=p_org and r.active;
  if coalesce(branch,'')='' then return jsonb_build_object('issue','mix-branch'); end if;
 end if;
 -- Final groups: meetings of one teacher joined by overlapping times, with the moved meeting at its new place.
 -- A group is named after its smallest member other than the moved meeting, so a name the moved meeting's old
 -- group still holds is never handed to a different teacher or branch while rows are being rewritten.
 with recursive nodes as (
  select s.id,s.teacher_id,s.starts_at,s.ends_at,s.class_id,public.schedule_branch(r.branch) as room_branch,s.mixed_pay_mode as pay_mode
  from public.sessions s left join public.rooms r on r.id=s.room_id and r.org_id=p_org where s.org_id=p_org and s.id=any(touched)
  union all select p_id,p_teacher,p_start,p_end,p_class,branch,p_mode),
 reach(root,id) as (
  select n.id,n.id from nodes n
  union
  select r.root,b.id from reach r join nodes a on a.id=r.id
   join nodes b on b.teacher_id=a.teacher_id and b.starts_at<a.ends_at and a.starts_at<b.ends_at),
 labelled as (
  select r.id,(min(r.root::text) filter(where r.root<>p_id))::uuid as label,count(*)::integer as size from reach r group by r.id)
 select coalesce(jsonb_agg(jsonb_build_object('id',n.id,'starts_at',n.starts_at,'class_id',n.class_id,'room_branch',n.room_branch,
   'pay_mode',n.pay_mode,'label',l.label,'size',l.size) order by n.id),'[]'::jsonb) into graph
  from nodes n join labelled l on l.id=n.id;
 select (g->>'label')::uuid,(g->>'size')::integer into own_label,own_size from jsonb_array_elements(graph) g where (g->>'id')::uuid=p_id;
 if own_size>1 then
  for item in select g.* from jsonb_to_recordset(graph) as g(id uuid,starts_at timestamptz,class_id uuid,room_branch text,pay_mode text,label uuid,size integer)
   where g.label=own_label and g.id<>p_id order by g.id loop
   if item.room_branch is distinct from branch then return jsonb_build_object('issue','mix-branch'); end if;
   if item.class_id=p_class then return jsonb_build_object('issue','mix-same-class'); end if;
   if item.pay_mode is not null and item.pay_mode<>p_mode then return jsonb_build_object('issue','mix-pay-choice'); end if;
   if (select start_date from public.pay_period_for(public.bangkok_date(item.starts_at)))<>
      (select start_date from public.pay_period_for(public.bangkok_date(p_start))) then return jsonb_build_object('issue','mix-period'); end if;
  end loop;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'class_id',s.class_id,'starts_at',s.starts_at,'ends_at',s.ends_at,
   'teacher_id',s.teacher_id,'room_id',s.room_id,'group_id',s.mixed_group_id,'pay_mode',s.mixed_pay_mode) order by s.id),'[]'::jsonb) into members
  from public.sessions s join jsonb_to_recordset(graph) as g(id uuid,label uuid) on g.id=s.id
  where own_size>1 and g.label=own_label and g.id<>p_id;
 select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'group_id',case when g.size>1 then g.label end,
   'pay_mode',case when g.size<=1 then null when own_size>1 and g.label=own_label then p_mode else g.pay_mode end) order by g.id),'[]'::jsonb) into regroup
  from jsonb_to_recordset(graph) as g(id uuid,pay_mode text,label uuid,size integer) where g.id<>p_id;
 return jsonb_build_object('group_id',case when own_size>1 then own_label end,'pay_mode',case when own_size>1 then p_mode end,'members',members,'regroup',regroup);
end $$;
revoke all on function public.plan_mixed_regroup(uuid,uuid,uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated,service_role;

create or replace function public.prepare_session_edit(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; r public.rooms; mixed jsonb; mode text:=p_mode;
 issues jsonb:='[]'; warnings jsonb; snapshot jsonb; room_branch text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where id=p_id and org_id=org for update;
 if s.id is null or s.status<>'scheduled' then raise exception 'Session unavailable' using errcode='42501'; end if;
 if p_starts_at is null or p_ends_at is null or not isfinite(p_starts_at) or not isfinite(p_ends_at) or p_ends_at<=p_starts_at
  or p_teacher is null or p_share is null or (p_mode is not null and p_mode not in ('highest','separate')) then
  raise exception 'Invalid move' using errcode='22023'; end if;
 -- A grouped meeting keeps its pay choice unless the admin picks another, so a plain reschedule needs no extra step.
 if s.mixed_group_id is not null and mode is null then mode:=s.mixed_pay_mode; end if;
 perform public.require_open_pay_period(org,s.starts_at);
 perform public.require_open_pay_period(org,p_starts_at);
 if p_starts_at is distinct from s.starts_at then perform public.require_after_cutover(org,p_starts_at); end if;
 if exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id and status in ('submitted','approved')) then
  raise exception 'Session has a submitted log' using errcode='42501'; end if;
 if not exists(select 1 from public.user_roles ur join public.profiles p on p.id=ur.user_id and p.org_id=ur.org_id
  where ur.org_id=org and ur.user_id=p_teacher and ur.role='teacher' and p.status='active') then
  raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null then
  select * into r from public.rooms where id=p_room and org_id=org and active;
  if r.id is null then raise exception 'Room unavailable' using errcode='22023'; end if;
 end if;
 if p_share and p_room is null then raise exception 'Room required for sharing' using errcode='22023'; end if;
 if s.mixed_group_id is not null then
  if exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','mix-reported'));
  else
   mixed:=public.plan_mixed_regroup(org,p_id,s.class_id,s.mixed_group_id,p_teacher,p_room,p_starts_at,p_ends_at,mode);
   if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason',mixed->>'issue')); end if;
  end if;
 elsif mode is not null then
  mixed:=public.prepare_mixed_meeting(org,s.class_id,p_teacher,p_room,p_starts_at,p_ends_at,mode,p_id);
  if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason',mixed->>'issue')); end if;
  if mixed->>'group_id' is not null and exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','mix-reported')); end if;
 end if;
 if mode is null and exists(select 1 from public.sessions x where x.org_id=org and x.id<>p_id and x.teacher_id=p_teacher
  and x.status<>'cancelled' and tstzrange(x.starts_at,x.ends_at) && tstzrange(p_starts_at,p_ends_at)) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','teacher-conflict')); end if;
 if p_room is not null and not (r.allow_shared or p_share) and exists(select 1 from public.sessions x where x.org_id=org
  and x.id<>p_id and x.room_id=p_room and x.status<>'cancelled' and not x.room_shared
  and tstzrange(x.starts_at,x.ends_at) && tstzrange(p_starts_at,p_ends_at)) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','room-conflict')); end if;
 select public.schedule_branch(coalesce(nullif(btrim(r.branch),''),c.branch)) into room_branch from public.classes c where c.id=s.class_id and c.org_id=org;
 select coalesce(jsonb_agg(value),'[]'::jsonb) into warnings from jsonb_array_elements(public.session_travel_warnings(org,p_teacher,p_starts_at,p_ends_at,coalesce(room_branch,''),1))
  where value->>'session_id' is distinct from p_id::text;
 snapshot:=jsonb_build_object('version',1,'session',to_jsonb(s),'room',to_jsonb(r),'teacher',p_teacher,'start',p_starts_at,'end',p_ends_at,
  'share',p_share,'mode',mode,'mixed',mixed,'warnings',warnings,
  'reports',(select coalesce(jsonb_agg(to_jsonb(l) order by l.id),'[]'::jsonb) from public.teaching_logs l where l.org_id=org and l.session_id=p_id));
 return jsonb_build_object('scheduling_version',2,'settings',snapshot,'issues',issues,'warnings',warnings,
  'rows',jsonb_build_array(jsonb_build_object('row',1,'starts_at',p_starts_at,'ends_at',p_ends_at,'teacher_id',p_teacher,'room_id',p_room,
   'share_room',p_share,'shared',coalesce(r.allow_shared,false) or p_share,'mixed',mixed)));
end $$;
revoke all on function public.prepare_session_edit(uuid,timestamptz,timestamptz,uuid,uuid,boolean,text) from public,anon,authenticated,service_role;

create or replace function public.save_session_edit(p_request uuid,p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text,p_expected_settings jsonb,p_acknowledge boolean)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; plan jsonb; s public.sessions; original timestamptz; group_id uuid; mode text; regroup jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 payload:=jsonb_build_object('operation','edit','session',p_id,'start',p_starts_at,'end',p_ends_at,'room',p_room,'teacher',p_teacher,'share',p_share,
  'mode',p_mode,'settings',p_expected_settings,'acknowledged',p_acknowledge);
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from payload then raise exception 'Request already used' using errcode='40001'; end if;
  select * into s from public.sessions where id=p_id and org_id=org;
  return s;
 end if;
 plan:=public.prepare_session_edit(p_id,p_starts_at,p_ends_at,p_room,p_teacher,p_share,p_mode);
 if plan->'settings' is distinct from p_expected_settings then raise exception 'Session edit changed' using errcode='40001'; end if;
 if jsonb_array_length(plan->'issues')>0 then raise exception 'Batch has conflicts' using errcode='23P01'; end if;
 if jsonb_array_length(plan->'warnings')>0 and p_acknowledge is distinct from true then raise exception 'Travel acknowledgment required' using errcode='22023'; end if;
 original:=(plan#>>'{settings,session,starts_at}')::timestamptz;
 group_id:=(plan#>>'{rows,0,mixed,group_id}')::uuid;
 mode:=plan#>>'{settings,mode}';
 regroup:=plan#>'{rows,0,mixed,regroup}';
 -- The final teacher and room constraints are checked before returning. Both
 -- remain initially immediate for every other caller, including direct writes.
 set constraints public.sessions_teacher_free,public.sessions_room_free deferred;
 if regroup is not null then
  -- A grouped meeting moves: first settle every other meeting it touches, then the meeting itself.
  perform set_config('algth.mixed_regroup','checked-edit',true);
  update public.sessions x set mixed_group_id=g.group_id,mixed_pay_mode=g.pay_mode
   from jsonb_to_recordset(regroup) as g(id uuid,group_id uuid,pay_mode text)
   where x.org_id=org and x.id=g.id and (x.mixed_group_id,x.mixed_pay_mode) is distinct from (g.group_id,g.pay_mode);
 elsif group_id is not null then
  update public.sessions set mixed_group_id=group_id,mixed_pay_mode=mode where org_id=org
   and id in(select (value->>'id')::uuid from jsonb_array_elements(plan#>'{rows,0,mixed,members}'));
 end if;
 update public.sessions set starts_at=p_starts_at,ends_at=p_ends_at,room_id=p_room,teacher_id=p_teacher,
  mixed_group_id=group_id,mixed_pay_mode=case when group_id is not null then mode end,
  room_share_requested=false where id=p_id and org_id=org;
 -- The existing move trigger clears prior sharing. Re-authorize only this
 -- freshly previewed final room/time; no room-wide policy or peer is changed.
 update public.sessions set room_share_requested=p_share where id=p_id and org_id=org returning * into s;
 perform set_config('algth.mixed_regroup','',true);
 set constraints public.sessions_teacher_free,public.sessions_room_free immediate;
 if s.starts_at is distinct from original then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.rescheduled','sessions',s.id::text,
   jsonb_build_object('from',original,'to',s.starts_at));
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.edited','sessions',s.id::text,
  jsonb_build_object('request_id',p_request,'from',plan#>'{settings,session}','to',to_jsonb(s),'mixed',plan#>'{rows,0,mixed}','travel_warnings',plan->'warnings'));
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,array[p_id]);
 return s;
end $$;
revoke all on function public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean) to authenticated;
