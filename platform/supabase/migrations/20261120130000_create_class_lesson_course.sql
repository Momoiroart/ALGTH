-- T1 P4·C (GPT, 20 Nov; target AUTO-APPROVED 12:05): Create gives the class its lessons. The wizard's one "Course" is the
-- lesson course; the sold course behind it (operational_courses, pay and teachers) names it in lesson_course_id
-- (20261120090000). Create now also links the class to that lesson course (class_courses, newest published version),
-- inside the same one write, so a new class never starts without lessons. Same signature, same rules and answers as
-- 20261114010000; the only additions are the class_courses row and 'lesson_course' in the audit detail.
-- class_courses rows are written the same way the admin Classes page already writes them (admin policy); no schema change.
create or replace function public.create_class_with_meetings(p_request uuid,p_class uuid,p_name text,p_code text,p_branch text,
 p_platform text,p_teacher uuid,p_course uuid,p_room uuid,p_mode text,p_pay_kind text,p_course_levels text[],p_meetings jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); v_name text:=btrim(p_name); v_code text:=nullif(lower(btrim(p_code)),'');
 v_branch text:=btrim(p_branch); v_kind text; body jsonb; m jsonb; starts timestamptz; first_day date; last_day date;
 receipt public.session_booking_batches; prior jsonb; course public.operational_courses; issues jsonb:='[]'; warnings jsonb:='[]';
 plan jsonb; booked jsonb; v_constraint text; v_version uuid;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null or p_class is null or p_teacher is null or p_course is null or p_course_levels is null
  or v_name is null or length(v_name) not between 1 and 120 or v_name ~ '[[:cntrl:]]'
  or (v_code is not null and (length(v_code)>60 or v_code ~ '[[:cntrl:]]'))
  or v_branch is null or length(v_branch)>60 or v_branch ~ '[[:cntrl:]]'
  or p_platform is null or p_platform not in ('ours','algonova')
  or p_mode is null or p_mode not in ('weekly','oneDay','intensive','flexible')
  or p_meetings is null or jsonb_typeof(p_meetings)<>'array' or jsonb_array_length(p_meetings) not between 1 and 60 then
  raise exception 'Invalid class' using errcode='22023'; end if;
 -- Every meeting uses the class's teacher and room (the wizard has no per-meeting override). Times, lengths and the
 -- remaining shape are checked again by prepare_session_batch.
 for m in select value from jsonb_array_elements(p_meetings) loop
  if jsonb_typeof(m)<>'object' or (select count(*) from jsonb_object_keys(m))<>4
   or not (m ?& array['starts_at','minutes','teacher_id','room_id']) or jsonb_typeof(m->'starts_at')<>'string'
   or m->>'teacher_id' is distinct from p_teacher::text
   or (p_room is null and jsonb_typeof(m->'room_id')<>'null') or (p_room is not null and m->>'room_id' is distinct from p_room::text) then
   raise exception 'Invalid meeting' using errcode='22023'; end if;
  begin starts:=(m->>'starts_at')::timestamptz;
  exception when invalid_datetime_format or datetime_field_overflow or invalid_text_representation then
   raise exception 'Invalid meeting' using errcode='22023'; end;
  if not isfinite(starts) then raise exception 'Invalid meeting' using errcode='22023'; end if;
  first_day:=least(first_day,public.bangkok_date(starts)); last_day:=greatest(last_day,public.bangkok_date(starts));
 end loop;
 if p_mode='oneDay' and first_day<>last_day then raise exception 'One-day class on several days' using errcode='22023'; end if;
 v_kind:=case p_mode when 'weekly' then 'weekly' when 'intensive' then 'intensive' when 'oneDay' then 'group' else 'private' end;
 body:=jsonb_build_object('class',p_class,'name',v_name,'code',v_code,'branch',v_branch,'platform',p_platform,'teacher',p_teacher,
  'course',p_course,'room',p_room,'mode',p_mode,'pay_kind',p_pay_kind,'levels',to_jsonb(p_course_levels),'meetings',p_meetings);

 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;

 -- Replay: the booking receipt plus this function's own audit row prove the same request already made this class.
 select * into receipt from public.session_booking_batches where org_id=org and request_id=p_request;
 if receipt.request_id is not null then
  select a.detail into prior from public.audit_log a where a.org_id=org and a.action='class.created_with_meetings'
   and a.entity='classes' and a.entity_id=p_class::text and a.detail->>'request_id'=p_request::text order by a.id desc limit 1;
  if prior is null or prior->'request' is distinct from body then raise exception 'Request already used' using errcode='40001'; end if;
  return jsonb_build_object('created',true,'replayed',true,'class_id',p_class,'session_ids',to_jsonb(receipt.session_ids),
   'count',cardinality(receipt.session_ids),'warnings',coalesce(prior->'warnings','[]'));
 end if;
 if exists(select 1 from public.classes where id=p_class) then raise exception 'Class id already used' using errcode='40001'; end if;

 -- Class-level problems: answered before any write.
 if not exists(select 1 from public.user_roles ur join public.profiles pr on pr.id=ur.user_id and pr.org_id=ur.org_id
  where ur.org_id=org and ur.user_id=p_teacher and ur.role='teacher' and pr.status='active') then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',null,'reason','teacher-unavailable')); end if;
 select * into course from public.operational_courses where org_id=org and id=p_course and status='active';
 if course.id is null then issues:=issues||jsonb_build_array(jsonb_build_object('row',null,'reason','course-unavailable'));
 elsif course.restrict_teachers and not exists(select 1 from public.operational_course_teachers t
  where t.org_id=org and t.course_id=p_course and t.teacher_id=p_teacher) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',null,'reason','teacher-ineligible')); end if;
 if p_room is not null and not exists(select 1 from public.rooms where org_id=org and id=p_room and active) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',null,'reason','room-unavailable')); end if;
 if v_code is not null and exists(select 1 from public.classes where org_id=org and code=v_code) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',null,'reason','code-taken')); end if;
 if jsonb_array_length(issues)>0 then return jsonb_build_object('created',false,'issues',issues,'warnings','[]'::jsonb); end if;

 -- The class, its course, its details and its meetings. A meeting problem rolls this block back, so nothing stays.
 begin
  insert into public.classes(id,org_id,name,code,branch,learning_platform,teacher_id,status,starts_on,ends_on)
   values(p_class,org,v_name,v_code,v_branch,p_platform,p_teacher,'active',first_day,last_day);
  perform public.set_class_operational_course(p_class,p_course,null);
  -- P4·C: the class learns the lesson course its course teaches (operational_courses.lesson_course_id), newest
  -- published version. None linked (older catalog rows) = no lessons yet; the class page then asks for them.
  if course.lesson_course_id is not null then
   select v.id into v_version from public.course_versions v where v.org_id=org and v.course_id=course.lesson_course_id and v.published
    order by v.created_at desc, v.id desc limit 1;
   if v_version is not null then
    insert into public.class_courses(org_id,class_id,course_id,version_id) values(org,p_class,course.lesson_course_id,v_version);
   end if;
  end if;
  insert into public.class_operations_details(org_id,class_id,default_room_id,current_round) values(org,p_class,p_room,1);
  plan:=public.prepare_session_batch(p_class,1,p_meetings,v_kind,p_pay_kind,p_course_levels);
  if jsonb_array_length(plan->'issues')>0 then
   issues:=plan->'issues'; warnings:=plan->'warnings';
   raise exception 'Create has conflicts' using errcode='GW001';
  end if;
  booked:=public.book_session_batch(p_request,p_class,1,p_meetings,v_kind,p_pay_kind,p_course_levels,plan->'settings');
  warnings:=plan->'warnings';
 exception
  when sqlstate 'GW001' then
   return jsonb_build_object('created',false,'issues',issues,'warnings',warnings);
  when unique_violation then
   get stacked diagnostics v_constraint=constraint_name;
   if v_constraint='classes_org_code' then
    return jsonb_build_object('created',false,'issues',jsonb_build_array(jsonb_build_object('row',null,'reason','code-taken')),'warnings','[]'::jsonb);
   end if;
   raise;
 end;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'class.created_with_meetings','classes',p_class::text,
  jsonb_build_object('request_id',p_request,'request',body,'mode',p_mode,'kind',v_kind,'count',booked->'count','session_ids',booked->'session_ids','warnings',warnings,
   'lesson_course',case when v_version is null then null else course.lesson_course_id end));
 return jsonb_build_object('created',true,'replayed',false,'class_id',p_class,'session_ids',booked->'session_ids','count',booked->'count','warnings',warnings);
end $$;
revoke all on function public.create_class_with_meetings(uuid,uuid,text,text,text,text,uuid,uuid,uuid,text,text,text[],jsonb) from public,anon,authenticated,service_role;
grant execute on function public.create_class_with_meetings(uuid,uuid,text,text,text,text,uuid,uuid,uuid,text,text,text[],jsonb) to authenticated;
