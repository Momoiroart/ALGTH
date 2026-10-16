-- Only P5 receipts may contain zero or more than sixty meetings; older booking/range limits remain intact.
alter table public.session_booking_batches drop constraint session_booking_batches_session_ids_check;
alter table public.session_booking_batches add constraint session_booking_batches_session_ids_check check (
 array_position(session_ids,null) is null and
 (cardinality(session_ids) between 1 and 60 or (coalesce(payload->>'operation'='class-teacher-swap',false) and cardinality(session_ids)>=0))
);

-- P5: one atomic class-teacher change and every eligible meeting from a Bangkok date.
-- Preview uses the same ordered edits in a rollback subtransaction; no receipts/audit/session writes survive it.
create function public.plan_class_teacher_swap(p_class uuid,p_from date,p_teacher uuid,p_request uuid,p_commit boolean,p_expected jsonb,p_ack boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; s public.sessions; sid uuid; peer record; plan jsonb; result jsonb;
 plans jsonb:='[]'; skipped jsonb:='[]'; issues jsonb:='[]'; warnings jsonb:='[]'; reason text; child uuid; before_state jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_teacher is null or p_from is null or not isfinite(p_from) or p_from<public.bangkok_date(now()) then
  raise exception 'Invalid teacher swap' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into c from public.classes where id=p_class and org_id=org and status in ('active','paused') and not needs_admin_review for update;
 if c.id is null then raise exception 'Class unavailable' using errcode='42501'; end if;
 perform 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_teacher and p.org_id=org and p.status='active' and r.role='teacher' for share of p,r;
 if not found then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 -- Same class-course restriction as the existing class-teacher trigger; report it before simulating meetings.
 if exists(select 1 from public.class_operational_courses cc join public.operational_courses oc on oc.id=cc.course_id and oc.org_id=cc.org_id
  where cc.org_id=org and cc.class_id=p_class and oc.restrict_teachers and not exists
   (select 1 from public.operational_course_teachers t where t.org_id=org and t.course_id=cc.course_id and t.teacher_id=p_teacher)) then
  raise exception 'Teacher not eligible for course' using errcode='22023'; end if;
 begin
  for sid in select id from public.sessions where org_id=org and class_id=p_class and public.bangkok_date(starts_at)>=p_from
   and teacher_id is distinct from p_teacher order by starts_at,id loop
   select * into s from public.sessions where org_id=org and id=sid for update;
   reason:=null; plan:=null;
   if exists(select 1 from public.teaching_logs where org_id=org and session_id=s.id) then reason:='reported';
   elsif s.starts_at<=now() then reason:='past';
   elsif s.status<>'scheduled' then reason:='cancelled';
   elsif exists(select 1 from public.highest_overlap_cases h where h.org_id=org and h.id=s.mixed_group_id) then reason:='group-protected';
   else
    begin perform public.require_open_pay_period(org,s.starts_at);
    exception when sqlstate '42501' then reason:='locked'; end;
   end if;
   if reason is null then
    begin
     plan:=public.prepare_session_edit(s.id,s.starts_at,s.ends_at,s.room_id,p_teacher,s.room_share_requested,null);
     if exists(select 1 from jsonb_array_elements(plan->'issues') i where i->>'reason'='mix-reported') then reason:='group-protected'; end if;
     -- Regrouping can also touch peers outside this class. Never change past/reported/locked peers indirectly.
     if reason is null then
      for peer in select x.id,x.starts_at from public.sessions x where x.org_id=org and x.id<>s.id
       and x.id in (select (value->>'id')::uuid from jsonb_array_elements(coalesce(nullif(plan#>'{rows,0,mixed,regroup}','null'::jsonb),'[]'::jsonb))
        union select (value->>'id')::uuid from jsonb_array_elements(coalesce(nullif(plan#>'{rows,0,mixed,members}','null'::jsonb),'[]'::jsonb))) order by x.id loop
       if peer.starts_at<=now() or exists(select 1 from public.teaching_logs l where l.org_id=org and l.session_id=peer.id)
        or exists(select 1 from public.sessions x join public.highest_overlap_cases h on h.org_id=x.org_id and h.id=x.mixed_group_id where x.org_id=org and x.id=peer.id) then
        reason:='group-protected'; exit; end if;
       begin perform public.require_open_pay_period(org,peer.starts_at);
       exception when sqlstate '42501' then reason:='group-protected'; end;
       if reason is not null then exit; end if;
      end loop;
     end if;
    exception when sqlstate '42501' then reason:=case when s.mixed_group_id is not null then 'group-protected' else 'protected' end;
     when sqlstate '55000' then reason:='group-protected';
     when sqlstate '22023' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-invalid')),'warnings','[]'::jsonb);
    end;
   end if;
   if reason is not null then
    skipped:=skipped||jsonb_build_array(jsonb_build_object('id',s.id,'starts_at',s.starts_at,'reason',reason));
    continue;
   end if;
   before_state:=jsonb_build_object('starts_at',s.starts_at,'ends_at',s.ends_at,'teacher',s.teacher_id,'room',s.room_id,'share',s.room_share_requested,
    'group',s.mixed_group_id,'mode',s.mixed_pay_mode,'teacher_overlap_ok',s.teacher_overlap_ok);
   plans:=plans||jsonb_build_array(jsonb_build_object('id',s.id,'before',before_state,'preview',plan));
   issues:=issues||(select coalesce(jsonb_agg(value||jsonb_build_object('id',s.id)),'[]'::jsonb) from jsonb_array_elements(plan->'issues'));
   warnings:=warnings||(select coalesce(jsonb_agg(value||jsonb_build_object('id',s.id)),'[]'::jsonb) from jsonb_array_elements(plan->'warnings'));
   if jsonb_array_length(plan->'issues')=0 then
    child:=md5('class-teacher-swap:'||p_request::text||':'||s.id::text)::uuid;
    perform public.save_session_edit(child,s.id,s.starts_at,s.ends_at,s.room_id,p_teacher,s.room_share_requested,null,plan->'settings',true);
   end if;
  end loop;
  result:=jsonb_build_object('class_id',c.id,'from',p_from,'old_teacher',c.teacher_id,'new_teacher',p_teacher,
   'class_snapshot',to_jsonb(c),'plans',plans,'skipped',skipped,'issues',issues,'warnings',warnings,'count',jsonb_array_length(plans));
  if p_commit then
   if result is distinct from p_expected then raise exception 'Teacher swap changed' using errcode='40001'; end if;
   if jsonb_array_length(issues)>0 then raise exception 'Teacher swap has conflicts' using errcode='23P01'; end if;
   if jsonb_array_length(warnings)>0 and p_ack is distinct from true then raise exception 'Travel acknowledgment required' using errcode='22023'; end if;
  end if;
  -- Last write: default teacher, membership visibility and meetings commit or roll back together.
  if jsonb_array_length(issues)=0 then update public.classes set teacher_id=p_teacher where id=p_class and org_id=org; end if;
  if not p_commit then raise exception 'Preview rollback' using errcode='PT001'; end if;
 exception when sqlstate 'PT001' then null;
 end;
 return result;
end $$;
revoke all on function public.plan_class_teacher_swap(uuid,date,uuid,uuid,boolean,jsonb,boolean) from public,anon,authenticated,service_role;

create function public.preview_class_teacher_swap(p_class uuid,p_from date,p_teacher uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
begin
 return public.plan_class_teacher_swap(p_class,p_from,p_teacher,gen_random_uuid(),false,null,true);
end $$;
revoke all on function public.preview_class_teacher_swap(uuid,date,uuid) from public,anon,authenticated,service_role;
grant execute on function public.preview_class_teacher_swap(uuid,date,uuid) to authenticated;

create function public.save_class_teacher_swap(p_request uuid,p_class uuid,p_from date,p_teacher uuid,p_expected jsonb,p_acknowledge boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; result jsonb; ids uuid[];
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 payload:=jsonb_build_object('operation','class-teacher-swap','class',p_class,'from',p_from,'teacher',p_teacher,
  'expected_md5',md5(coalesce(p_expected::text,'')),'acknowledged',p_acknowledge);
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from payload then raise exception 'Request already used' using errcode='40001'; end if;
  return jsonb_build_object('class_id',p_class,'session_ids',old.session_ids,'count',cardinality(old.session_ids));
 end if;
 result:=public.plan_class_teacher_swap(p_class,p_from,p_teacher,p_request,true,p_expected,p_acknowledge);
 select coalesce(array_agg((value->>'id')::uuid order by ordinality),'{}'::uuid[]) into ids from jsonb_array_elements(result->'plans') with ordinality;
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,ids);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'class.teacher_swapped','classes',p_class::text,
  jsonb_build_object('request_id',p_request,'effective_from',p_from,'from',jsonb_build_object('teacher_id',result->'old_teacher'),'to',jsonb_build_object('teacher_id',p_teacher),'session_ids',ids,'skipped',result->'skipped'));
 return jsonb_build_object('class_id',p_class,'session_ids',ids,'count',cardinality(ids));
end $$;
revoke all on function public.save_class_teacher_swap(uuid,uuid,date,uuid,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function public.save_class_teacher_swap(uuid,uuid,date,uuid,jsonb,boolean) to authenticated;
