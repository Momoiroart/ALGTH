-- P3: preserve edit reasons and explicit cancellation history; scheduling checks stay unchanged.
create or replace function public.save_session_edit(p_request uuid,p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text,p_expected_settings jsonb,p_acknowledge boolean,p_reason text)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; plan jsonb; s public.sessions; original timestamptz; group_id uuid; mode text; regroup jsonb; reason text:=nullif(btrim(p_reason),'');
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if reason is not null and length(reason)>500 then raise exception 'Reason too long' using errcode='22023'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 -- The receipt keeps a hash of the previewed settings, never the snapshot (Relief 23:33 P3 6); the single edit and
 -- every meeting of a date-range edit save through here.
 payload:=jsonb_build_object('operation','edit','session',p_id,'start',p_starts_at,'end',p_ends_at,'room',p_room,'teacher',p_teacher,'share',p_share,
  'mode',p_mode,'settings_md5',pg_catalog.md5(coalesce(p_expected_settings::text,'')),'acknowledged',p_acknowledge);
 -- Null/blank reasons retain the historical receipt shape for old-client retries.
 if reason is not null then payload:=payload||jsonb_build_object('reason',reason); end if;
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
 if coalesce((plan#>>'{rows,0,mixed,teacher_overlap_ok}')::boolean,false) then
  perform public.permit_session_overlap(p_id,org,p_teacher,p_starts_at,p_ends_at,p_room);
 end if;
 update public.sessions set starts_at=p_starts_at,ends_at=p_ends_at,room_id=p_room,teacher_id=p_teacher,
  mixed_group_id=group_id,mixed_pay_mode=case when group_id is not null then mode end,
  teacher_overlap_ok=false,room_share_requested=false where id=p_id and org_id=org;
 -- The existing move trigger clears prior sharing. Re-authorize only this
 -- freshly previewed final room/time; no room-wide policy or peer is changed.

 update public.sessions set room_share_requested=p_share,
  teacher_overlap_ok=coalesce((plan#>>'{rows,0,mixed,teacher_overlap_ok}')::boolean,false) where id=p_id and org_id=org returning * into s;
 perform set_config('algth.mixed_regroup','',true);
 set constraints public.sessions_teacher_free,public.sessions_room_free immediate;
 if s.starts_at is distinct from original then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.rescheduled','sessions',s.id::text,
   jsonb_build_object('from',original,'to',s.starts_at,'reason',reason));
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.edited','sessions',s.id::text,
  jsonb_build_object('reason',reason,'request_id',p_request,'from',plan#>'{settings,session}','to',to_jsonb(s),'mixed',plan#>'{rows,0,mixed}','travel_warnings',plan->'warnings'));
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,array[p_id]);
 return s;
end $$;

revoke all on function public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean,text) to authenticated;

-- Keep old clients and internal range-edit callers working without an ambiguous default overload.
create or replace function public.save_session_edit(p_request uuid,p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text,p_expected_settings jsonb,p_acknowledge boolean)
returns public.sessions language sql security definer set search_path=pg_catalog as $$
 select public.save_session_edit(p_request,p_id,p_starts_at,p_ends_at,p_room,p_teacher,p_share,p_mode,p_expected_settings,p_acknowledge,null::text)
$$;
revoke all on function public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function public.save_session_edit(uuid,uuid,timestamptz,timestamptz,uuid,uuid,boolean,text,jsonb,boolean) to authenticated;

create or replace function public.cancel_session(p_id uuid,p_reason text) returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; before_session jsonb;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 if p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Reason required' using errcode='22023'; end if;
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 before_session:=to_jsonb(s);
 update public.sessions set status='cancelled',cancel_reason=btrim(p_reason) where id=p_id and org_id=public.current_org() and status='scheduled' returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(s.org_id,auth.uid(),'session.cancelled','sessions',s.id::text,
  jsonb_build_object('reason',s.cancel_reason,'from',before_session,'to',to_jsonb(s)));
 return s;
end $$;
