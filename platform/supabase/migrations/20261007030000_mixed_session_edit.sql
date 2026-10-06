-- Explicit checked edits preserve a meeting's identity, numbering and reports.
-- Temporary half-updates are checked at the end of this RPC, never left committed.
alter table public.sessions drop constraint sessions_room_free;
alter table public.sessions add constraint sessions_room_free exclude using gist
 (room_id with =, tstzrange(starts_at,ends_at) with &&)
 where(status<>'cancelled' and not room_shared) deferrable initially immediate;

create function public.prepare_mixed_meeting(p_org uuid,p_class uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz,p_mode text,p_exclude uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare branch text; ids uuid[]; groups uuid[]; group_id uuid; members jsonb; item record;
begin
 if p_org is distinct from public.current_org() or not public.has_role('admin',p_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_mode not in ('highest','separate') or p_mode is null then raise exception 'Invalid mixed pay choice' using errcode='22023'; end if;
 if p_mode='highest' and to_regprocedure('public.mixed_pay_for_log(uuid,jsonb)') is null then
  raise exception 'Mixed pay unavailable' using errcode='55000'; end if;
 perform public.lock_room_schedule(p_org);
 select public.schedule_branch(r.branch) into branch from public.rooms r where r.id=p_room and r.org_id=p_org and r.active;
 if coalesce(branch,'')='' then return jsonb_build_object('issue','mix-branch'); end if;
 select array_agg(s.id order by s.id),array_agg(distinct s.mixed_group_id) filter(where s.mixed_group_id is not null)
 into ids,groups from public.sessions s where s.org_id=p_org and s.teacher_id=p_teacher and s.status<>'cancelled'
  and (p_exclude is null or s.id<>p_exclude) and tstzrange(s.starts_at,s.ends_at) && tstzrange(p_start,p_end);
 if ids is null then return jsonb_build_object('group_id',null,'members','[]'::jsonb); end if;
 -- Include entire existing groups so a new partial overlap cannot split their pay.
 for item in select s.*,public.schedule_branch(r.branch) as room_branch from public.sessions s
  left join public.rooms r on r.id=s.room_id and r.org_id=p_org
  where s.org_id=p_org and s.status<>'cancelled' and (s.id=any(ids) or s.mixed_group_id=any(groups))
  order by s.id for update of s nowait loop
  if item.room_branch is distinct from branch or item.teacher_id<>p_teacher then return jsonb_build_object('issue','mix-branch'); end if;
  if item.class_id=p_class then return jsonb_build_object('issue','mix-same-class'); end if;
  if item.mixed_pay_mode is not null and item.mixed_pay_mode<>p_mode then return jsonb_build_object('issue','mix-pay-choice'); end if;
  if exists(select 1 from public.teaching_logs l where l.org_id=p_org and l.session_id=item.id) then return jsonb_build_object('issue','mix-reported'); end if;
  if (select start_date from public.pay_period_for(public.bangkok_date(item.starts_at)))<>
     (select start_date from public.pay_period_for(public.bangkok_date(p_start))) then return jsonb_build_object('issue','mix-period'); end if;
  perform public.require_open_pay_period(p_org,item.starts_at);
 end loop;
 select jsonb_agg(jsonb_build_object('id',s.id,'class_id',s.class_id,'starts_at',s.starts_at,'ends_at',s.ends_at,
  'teacher_id',s.teacher_id,'room_id',s.room_id,'group_id',s.mixed_group_id,'pay_mode',s.mixed_pay_mode) order by s.id),
  min(coalesce(s.mixed_group_id,s.id)::text)::uuid into members,group_id
 from public.sessions s where s.org_id=p_org and s.status<>'cancelled' and (s.id=any(ids) or s.mixed_group_id=any(groups));
 return jsonb_build_object('group_id',group_id,'pay_mode',p_mode,'members',members);
end $$;
revoke all on function public.prepare_mixed_meeting(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text,uuid) from public,anon,authenticated,service_role;

create or replace function public.prepare_mixed_meeting(p_org uuid,p_class uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz,p_mode text)
returns jsonb language sql security definer set search_path=pg_catalog as $$
 select public.prepare_mixed_meeting(p_org,p_class,p_teacher,p_room,p_start,p_end,p_mode,null)
$$;

create function public.prepare_session_edit(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; r public.rooms; mixed jsonb;
 issues jsonb:='[]'; warnings jsonb; snapshot jsonb; room_branch text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where id=p_id and org_id=org for update;
 if s.id is null or s.status<>'scheduled' then raise exception 'Session unavailable' using errcode='42501'; end if;
 if s.mixed_group_id is not null then raise exception 'Mixed meetings must be cancelled and rebooked together' using errcode='55000'; end if;
 if p_starts_at is null or p_ends_at is null or not isfinite(p_starts_at) or not isfinite(p_ends_at) or p_ends_at<=p_starts_at
  or p_teacher is null or p_share is null or (p_mode is not null and p_mode not in ('highest','separate')) then
  raise exception 'Invalid move' using errcode='22023'; end if;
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
 if p_mode is not null then
  mixed:=public.prepare_mixed_meeting(org,s.class_id,p_teacher,p_room,p_starts_at,p_ends_at,p_mode,p_id);
  if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason',mixed->>'issue')); end if;
  if mixed->>'group_id' is not null and exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','mix-reported')); end if;
 end if;
 if p_mode is null and exists(select 1 from public.sessions x where x.org_id=org and x.id<>p_id and x.teacher_id=p_teacher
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
  'share',p_share,'mode',p_mode,'mixed',mixed,'warnings',warnings,
  'reports',(select coalesce(jsonb_agg(to_jsonb(l) order by l.id),'[]'::jsonb) from public.teaching_logs l where l.org_id=org and l.session_id=p_id));
 return jsonb_build_object('scheduling_version',2,'settings',snapshot,'issues',issues,'warnings',warnings,
  'rows',jsonb_build_array(jsonb_build_object('row',1,'starts_at',p_starts_at,'ends_at',p_ends_at,'teacher_id',p_teacher,'room_id',p_room,
   'share_room',p_share,'shared',coalesce(r.allow_shared,false) or p_share,'mixed',mixed)));
end $$;
revoke all on function public.prepare_session_edit(uuid,timestamptz,timestamptz,uuid,uuid,boolean,text) from public,anon,authenticated,service_role;

create function public.preview_session_edit(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text)
returns jsonb language sql security definer set search_path=pg_catalog as $$
 select public.prepare_session_edit(p_id,p_starts_at,p_ends_at,p_room,p_teacher,p_share,p_mode)
$$;
revoke all on function public.preview_session_edit(uuid,timestamptz,timestamptz,uuid,uuid,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.preview_session_edit(uuid,timestamptz,timestamptz,uuid,uuid,boolean,text) to authenticated;

create function public.save_session_edit(p_request uuid,p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text,p_expected_settings jsonb,p_acknowledge boolean)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; plan jsonb; s public.sessions; original timestamptz; group_id uuid;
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
 -- The final teacher and room constraints are checked before returning. Both
 -- remain initially immediate for every other caller, including direct writes.
 set constraints public.sessions_teacher_free,public.sessions_room_free deferred;
 if group_id is not null then
  update public.sessions set mixed_group_id=group_id,mixed_pay_mode=p_mode where org_id=org
   and id in(select (value->>'id')::uuid from jsonb_array_elements(plan#>'{rows,0,mixed,members}'));
 end if;
 update public.sessions set starts_at=p_starts_at,ends_at=p_ends_at,room_id=p_room,teacher_id=p_teacher,
  mixed_group_id=group_id,mixed_pay_mode=case when group_id is not null then p_mode end,
  room_share_requested=false where id=p_id and org_id=org;
 -- The existing move trigger clears prior sharing. Re-authorize only this
 -- freshly previewed final room/time; no room-wide policy or peer is changed.
 update public.sessions set room_share_requested=p_share where id=p_id and org_id=org returning * into s;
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
