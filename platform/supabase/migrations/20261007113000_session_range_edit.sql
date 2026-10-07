-- Range means a set of meetings, never one long meeting. Preserve each clock.
create function public.plan_session_range_edit(p_class uuid,p_ids uuid[],p_changes jsonb,p_request uuid,p_commit boolean,p_expected jsonb,p_ack boolean)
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
   share:=case when p_changes ? 'share' then (p_changes->>'share')::boolean else s.room_share_requested end;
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

create function public.preview_session_range_edit(p_class uuid,p_ids uuid[],p_changes jsonb)
returns jsonb language sql security definer set search_path=pg_catalog as $$
 select public.plan_session_range_edit(p_class,p_ids,p_changes,gen_random_uuid(),false,null,false)
$$;
revoke all on function public.preview_session_range_edit(uuid,uuid[],jsonb) from public,anon,authenticated,service_role;
grant execute on function public.preview_session_range_edit(uuid,uuid[],jsonb) to authenticated;

create function public.save_session_range_edit(p_request uuid,p_class uuid,p_ids uuid[],p_changes jsonb,p_expected jsonb,p_acknowledge boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; result jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 payload:=jsonb_build_object('operation','range-edit','class',p_class,'ids',p_ids,'changes',p_changes,'expected',p_expected,'acknowledged',p_acknowledge);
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
