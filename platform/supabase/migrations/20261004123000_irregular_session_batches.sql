-- W4: admin-only preview + atomic idempotent batches. Existing session triggers
-- remain the authority for pay inheritance, numbering and room/teacher conflicts.
create table public.session_booking_batches (
 org_id uuid not null references public.orgs(id), request_id uuid not null,
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 session_ids uuid[] not null check(cardinality(session_ids) between 1 and 60),
 created_at timestamptz not null default now(), primary key(org_id,request_id)
);
alter table public.session_booking_batches enable row level security;
create policy session_booking_batches_admin on public.session_booking_batches for select to authenticated
 using(org_id=public.current_org() and public.has_role('admin',org_id));
revoke all on public.session_booking_batches from public,anon,authenticated,service_role;
grant select on public.session_booking_batches to authenticated;

-- Internal. Both callers authorize before this helper; it repeats authorization
-- after taking the org mutex. No other role can inspect conflict identities.
create function public.prepare_session_batch(p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; course public.operational_courses;
 d public.class_operations_details; m jsonb; a jsonb; b jsonb; r public.rooms;
 starts timestamptz; ends timestamptz; minutes integer; teacher uuid; room uuid;
 rows jsonb:='[]'; issues jsonb:='[]'; n integer:=0; other integer; resolved_round integer;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_meetings is null or jsonb_typeof(p_meetings)<>'array' then raise exception 'Invalid batch' using errcode='22023'; end if;
 if jsonb_array_length(p_meetings) not between 1 and 60 or (p_round is not null and p_round not between 1 and 9999)
  or p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or p_pay_kind is null or p_pay_kind not in ('regular','IL','CUD') or p_course_levels is null or cardinality(p_course_levels)>4 then
  raise exception 'Invalid batch' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 -- NOWAIT prevents a direct core class update holding the row while awaiting
 -- the org mutex from deadlocking a booking. The caller can retry safely.
 select * into c from public.classes where id=p_class and org_id=org and status='active' and declined_at is null for share nowait;
 if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;
 select * into d from public.class_operations_details where org_id=org and class_id=p_class;
 resolved_round:=coalesce(p_round,d.current_round);
 select oc.* into course from public.operational_courses oc join public.class_operational_courses cc
  on cc.org_id=oc.org_id and cc.course_id=oc.id where cc.org_id=org and cc.class_id=p_class;
 for m in select value from jsonb_array_elements(p_meetings) loop
  n:=n+1;
  if jsonb_typeof(m)<>'object' or not (m ?& array['starts_at','minutes','teacher_id','room_id'])
   or exists(select 1 from jsonb_object_keys(m) k where k<>all(array['starts_at','minutes','teacher_id','room_id']))
   or jsonb_typeof(m->'starts_at')<>'string' or jsonb_typeof(m->'minutes')<>'number'
   or jsonb_typeof(m->'teacher_id')<>'string' or jsonb_typeof(m->'room_id') not in ('string','null')
   or (m->>'minutes') !~ '^[0-9]{1,3}$' then raise exception 'Invalid batch row' using errcode='22023'; end if;
  begin
   starts:=(m->>'starts_at')::timestamptz; minutes:=(m->>'minutes')::integer;
   teacher:=(m->>'teacher_id')::uuid; room:=(m->>'room_id')::uuid;
  exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
   raise exception 'Invalid batch row' using errcode='22023';
  end;
  if not isfinite(starts) or starts<'2000-01-01T00:00:00Z'::timestamptz or starts>='2101-01-01T00:00:00Z'::timestamptz
   or minutes not between 15 and 480 or teacher is null then raise exception 'Invalid batch row' using errcode='22023'; end if;
  ends:=starts+minutes*interval '1 minute';
  if starts<public.ops_cutover_at(org) then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','cutover')); end if;
  if not exists(select 1 from public.user_roles ur join public.profiles pr on pr.id=ur.user_id and pr.org_id=ur.org_id
   where ur.org_id=org and ur.user_id=teacher and ur.role='teacher' and pr.status='active') then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-unavailable')); end if;
  if course.restrict_teachers and not exists(select 1 from public.operational_course_teachers ct
   where ct.org_id=org and ct.course_id=course.id and ct.teacher_id=teacher) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-ineligible')); end if;
  if (case when course.id is null then p_pay_kind else coalesce(course.default_pay_kind,'regular') end)='IL' and minutes<>60 then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','il-duration')); end if;
  r:=null;
  if room is not null then
   select * into r from public.rooms where id=room and org_id=org;
   if r.id is null or not r.active then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','room-unavailable')); end if;
  end if;
  if exists(select 1 from public.sessions s where s.org_id=org and s.teacher_id=teacher and s.status<>'cancelled'
   and tstzrange(s.starts_at,s.ends_at) && tstzrange(starts,ends)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-conflict')); end if;
  if room is not null and not coalesce(r.allow_shared,false) and exists(select 1 from public.sessions s
   where s.org_id=org and s.room_id=room and s.status<>'cancelled' and not s.room_shared
   and tstzrange(s.starts_at,s.ends_at) && tstzrange(starts,ends)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','room-conflict')); end if;
  rows:=rows||jsonb_build_array(jsonb_build_object('row',n,'starts_at',starts,'ends_at',ends,'minutes',minutes,
   'teacher_id',teacher,'room_id',room,'shared',coalesce(r.allow_shared,false)));
 end loop;
 for a in select value from jsonb_array_elements(rows) loop
  for b in select value from jsonb_array_elements(rows) where (value->>'row')::integer>(a->>'row')::integer loop
   if tstzrange((a->>'starts_at')::timestamptz,(a->>'ends_at')::timestamptz) && tstzrange((b->>'starts_at')::timestamptz,(b->>'ends_at')::timestamptz) then
    if a->>'teacher_id'=b->>'teacher_id' then issues:=issues||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','batch-teacher')); end if;
    if a->>'room_id' is not null and a->>'room_id'=b->>'room_id' and not (a->>'shared')::boolean then
     issues:=issues||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','batch-room')); end if;
   end if;
  end loop;
 end loop;
 return jsonb_build_object('rows',rows,'issues',issues,'round',resolved_round,'settings',jsonb_build_object(
  'details_revision',coalesce(d.revision,0),'course_id',course.id,'course_revision',course.revision));
end $$;
revoke all on function public.prepare_session_batch(uuid,integer,jsonb,text,text,text[]) from public,anon,authenticated,service_role;

create function public.preview_session_batch(p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 return public.prepare_session_batch(p_class,p_round,p_meetings,p_kind,p_pay_kind,p_course_levels);
end $$;
revoke all on function public.preview_session_batch(uuid,integer,jsonb,text,text,text[]) from public,anon,authenticated,service_role;
grant execute on function public.preview_session_batch(uuid,integer,jsonb,text,text,text[]) to authenticated;

create function public.book_session_batch(p_request uuid,p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[],p_expected_settings jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); plan jsonb; body jsonb; old public.session_booking_batches; m jsonb; saved uuid; ids uuid[]:='{}';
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
  insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,round_number)
   values(org,p_class,(m->>'room_id')::uuid,(m->>'teacher_id')::uuid,(m->>'starts_at')::timestamptz,(m->>'ends_at')::timestamptz,
    p_kind,p_pay_kind,p_course_levels,(plan->>'round')::integer) returning id into saved;
  ids:=array_append(ids,saved);
 end loop;
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,body,ids);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'sessions.batch_booked','classes',p_class::text,
  jsonb_build_object('request_id',p_request,'session_ids',ids,'count',cardinality(ids)));
 return jsonb_build_object('session_ids',ids,'count',cardinality(ids));
end $$;
revoke all on function public.book_session_batch(uuid,uuid,integer,jsonb,text,text,text[],jsonb) from public,anon,authenticated,service_role;
grant execute on function public.book_session_batch(uuid,uuid,integer,jsonb,text,text,text[],jsonb) to authenticated;
