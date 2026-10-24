-- Joining two unreported groups must not transiently conflict with an old group ID.
-- Still checked at every statement by default; the complete booking is atomic.
alter table public.sessions drop constraint sessions_teacher_free;
alter table public.sessions add constraint sessions_teacher_free exclude using gist
 (teacher_id with =, tstzrange(starts_at,ends_at) with &&, (coalesce(mixed_group_id,id)) with <>)
 where(status<>'cancelled') deferrable initially immediate;

create or replace function public.book_session_batch(p_request uuid,p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[],p_expected_settings jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); plan jsonb; body jsonb; old public.session_booking_batches; m jsonb; member jsonb; saved uuid; ids uuid[]:='{}';
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 body:=jsonb_build_object('class',p_class,'round',p_round,'meetings',p_meetings,'kind',p_kind,'pay_kind',p_pay_kind,'levels',p_course_levels,'settings',p_expected_settings);
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from body then raise exception 'Request already used' using errcode='40001'; end if;
  return jsonb_build_object('session_ids',old.session_ids,'count',cardinality(old.session_ids));
 end if;
 plan:=public.prepare_session_batch(p_class,p_round,p_meetings,p_kind,p_pay_kind,p_course_levels);
 if plan->'settings' is distinct from p_expected_settings then raise exception 'Booking defaults changed' using errcode='40001'; end if;
 if jsonb_array_length(plan->'issues')>0 then raise exception 'Batch has conflicts' using errcode='23P01'; end if;
 -- Insert in chronological order so newly allocated round numbers follow dates.
 for m in select value from jsonb_array_elements(plan->'rows') order by (value->>'starts_at')::timestamptz,(value->>'row')::integer loop
  perform public.require_after_cutover(org,(m->>'starts_at')::timestamptz);
  perform public.require_open_pay_period(org,(m->>'starts_at')::timestamptz);
  if m#>>'{mixed,group_id}' is not null then
   -- All members move in one statement. The deferrable, initially immediate
   -- exclusion checks the finished statement, not a transient half-moved group.
   update public.sessions set mixed_group_id=(m#>>'{mixed,group_id}')::uuid,mixed_pay_mode=m#>>'{mixed,pay_mode}'
   where org_id=org and id in(select (value->>'id')::uuid from jsonb_array_elements(m#>'{mixed,members}'));
  end if;
  insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,round_number,room_share_requested,mixed_group_id,mixed_pay_mode)
   values(org,p_class,(m->>'room_id')::uuid,(m->>'teacher_id')::uuid,(m->>'starts_at')::timestamptz,(m->>'ends_at')::timestamptz,
    p_kind,p_pay_kind,p_course_levels,(plan->>'round')::integer,(m->>'share_room')::boolean,(m#>>'{mixed,group_id}')::uuid,case when m#>>'{mixed,group_id}' is not null then m#>>'{mixed,pay_mode}' end) returning id into saved;
  ids:=array_append(ids,saved);
 end loop;
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,body,ids);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'sessions.batch_booked','classes',p_class::text,
  jsonb_build_object('request_id',p_request,'session_ids',ids,'count',cardinality(ids),'booking_choices',p_meetings,'mixed_groups',plan#>'{settings,mixed_groups}','travel_warnings',plan->'warnings'));
 return jsonb_build_object('session_ids',ids,'count',cardinality(ids));
end $$;
