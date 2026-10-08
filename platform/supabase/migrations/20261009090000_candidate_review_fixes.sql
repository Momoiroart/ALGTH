-- Fixes from Relief's 8 Oct 22:46 review of the candidate's booking and pay (M and O).
-- M. A meeting that changes room in a date-range edit is not shared in its new room unless sharing is chosen: the old
--    room's permission no longer carries over and so no longer skips the private-room check. (The single edit sends
--    p_share explicitly; its screen now clears it when the room changes.)
-- O. Booking receipts keep no report text: the edit plan records each of the meeting's reports by id, status and
--    update time only, and the range-edit receipt stores an md5 of the previewed plan instead of the plan.
-- Ordering: after 20261008120000_edit_mixed_meeting.sql. Replaces three functions; no table, grant or data change.

create or replace function public.plan_session_range_edit(p_class uuid,p_ids uuid[],p_changes jsonb,p_request uuid,p_commit boolean,p_expected jsonb,p_ack boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; plan jsonb; plans jsonb:='[]'; issues jsonb:='[]'; warnings jsonb:='[]';
 result jsonb; n integer:=0; child uuid; teacher uuid; room uuid; share boolean; mode text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_ids is null or cardinality(p_ids) not between 1 and 60 or array_position(p_ids,null) is not null
  or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x)
  or jsonb_typeof(p_changes) is distinct from 'object' or p_changes='{}'::jsonb
  or exists(select 1 from jsonb_object_keys(p_changes) k where k not in ('teacher','room','share','mode')) then
  raise exception 'Invalid range edit' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if (select count(*) from public.sessions where org_id=org and class_id=p_class and id=any(p_ids))<>cardinality(p_ids) then
  raise exception 'Meeting selection unavailable' using errcode='42501'; end if;
 -- Preview executes the exact ordered edits in a subtransaction, then rolls all
 -- writes back. Later plans therefore see earlier changes, including mixed-group
 -- unions and travel warnings. No audit, receipt or session write survives preview.
 begin
  for s in select * from public.sessions where org_id=org and class_id=p_class and id=any(p_ids) order by starts_at,id for update loop
   teacher:=case when p_changes ? 'teacher' then (p_changes->>'teacher')::uuid else s.teacher_id end;
   room:=case when p_changes ? 'room' then (p_changes->>'room')::uuid else s.room_id end;
   -- A new room never inherits the old room's sharing permission (Relief 8 Oct 22:46 M): unless sharing is chosen,
   -- a meeting that changes room is not shared there.
   share:=case when p_changes ? 'share' then (p_changes->>'share')::boolean
    when room is distinct from s.room_id then false else s.room_share_requested end;
   mode:=case when p_changes ? 'mode' then p_changes->>'mode' else null end;
   begin
    plan:=public.prepare_session_edit(s.id,s.starts_at,s.ends_at,room,teacher,share,mode);
   exception when sqlstate '42501' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-protected')),'warnings','[]'::jsonb);
    when sqlstate '55000' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-grouped')),'warnings','[]'::jsonb);
    when sqlstate '22023' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-invalid')),'warnings','[]'::jsonb);
   end;
   plans:=plans||jsonb_build_array(jsonb_build_object('id',s.id,'before',jsonb_build_object('starts_at',s.starts_at,'ends_at',s.ends_at,'teacher',s.teacher_id,'room',s.room_id,'share',s.room_share_requested),'preview',plan));
   issues:=issues||(select coalesce(jsonb_agg(value||jsonb_build_object('id',s.id)),'[]'::jsonb) from jsonb_array_elements(plan->'issues'));
   warnings:=warnings||(select coalesce(jsonb_agg(value||jsonb_build_object('id',s.id)),'[]'::jsonb) from jsonb_array_elements(plan->'warnings'));
   if jsonb_array_length(plan->'issues')=0 then
    if p_commit and (p_expected#>array['plans',n::text,'preview','settings']) is distinct from plan->'settings' then
     raise exception 'Range edit changed' using errcode='40001'; end if;
    child:=md5(p_request::text||':'||s.id::text)::uuid;
    perform public.save_session_edit(child,s.id,s.starts_at,s.ends_at,room,teacher,share,mode,plan->'settings',case when p_commit then p_ack else true end);
   end if;
   n:=n+1;
  end loop;
  result:=jsonb_build_object('plans',plans,'issues',issues,'warnings',warnings,'count',n);
  if p_commit then
   if jsonb_array_length(issues)>0 then raise exception 'Range has conflicts' using errcode='23P01'; end if;
   if n is distinct from (p_expected->>'count')::integer then raise exception 'Range edit changed' using errcode='40001'; end if;
  else raise exception 'Preview rollback' using errcode='PT001'; end if;
 exception when sqlstate 'PT001' then null;
 end;
 return result;
end $$;
revoke all on function public.plan_session_range_edit(uuid,uuid[],jsonb,uuid,boolean,jsonb,boolean) from public,anon,authenticated,service_role;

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
  -- Only each report's id, status and update time: enough to notice a change between preview and save, and no
  -- report text ever reaches a booking receipt (Relief 22:46 O).
  'reports',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'status',l.status,'updated_at',l.updated_at) order by l.id),'[]'::jsonb)
   from public.teaching_logs l where l.org_id=org and l.session_id=p_id));
 return jsonb_build_object('scheduling_version',2,'settings',snapshot,'issues',issues,'warnings',warnings,
  'rows',jsonb_build_array(jsonb_build_object('row',1,'starts_at',p_starts_at,'ends_at',p_ends_at,'teacher_id',p_teacher,'room_id',p_room,
   'share_room',p_share,'shared',coalesce(r.allow_shared,false) or p_share,'mixed',mixed)));
end $$;
revoke all on function public.prepare_session_edit(uuid,timestamptz,timestamptz,uuid,uuid,boolean,text) from public,anon,authenticated,service_role;

create or replace function public.save_session_range_edit(p_request uuid,p_class uuid,p_ids uuid[],p_changes jsonb,p_expected jsonb,p_acknowledge boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 -- The receipt keeps a hash of the previewed plan, never the plan itself (Relief 22:46 O).
 payload:=jsonb_build_object('operation','range-edit','class',p_class,'ids',p_ids,'changes',p_changes,'expected_md5',pg_catalog.md5(coalesce(p_expected::text,'')),'acknowledged',p_acknowledge);
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from payload then raise exception 'Request already used' using errcode='40001'; end if;
  return jsonb_build_object('session_ids',old.session_ids,'count',cardinality(old.session_ids));
 end if;
 result:=public.plan_session_range_edit(p_class,p_ids,p_changes,p_request,true,p_expected,p_acknowledge);
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,p_ids);
 return jsonb_build_object('session_ids',p_ids,'count',result->'count');
end $$;
revoke all on function public.save_session_range_edit(uuid,uuid,uuid[],jsonb,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function public.save_session_range_edit(uuid,uuid,uuid[],jsonb,jsonb,boolean) to authenticated;
