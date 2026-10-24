-- Explicit admin-authorized groups. Equal group IDs alone are insufficient:
-- the trigger checks teacher, canonical room branch and pay policy as well.
alter table public.sessions add column mixed_group_id uuid;
alter table public.sessions add column mixed_pay_mode text check(mixed_pay_mode in ('highest','separate'));
alter table public.sessions add constraint mixed_booking_complete check((mixed_group_id is null)=(mixed_pay_mode is null));
alter table public.sessions drop constraint sessions_teacher_free;
alter table public.sessions add constraint sessions_teacher_free exclude using gist
 (teacher_id with =, tstzrange(starts_at,ends_at) with &&, (coalesce(mixed_group_id,id)) with <>) where(status<>'cancelled');
create index sessions_mixed_group on public.sessions(org_id,mixed_group_id) where mixed_group_id is not null;

create function public.guard_mixed_booking() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare booking_branch text;
begin
 perform public.lock_room_schedule(new.org_id);
 if tg_op='UPDATE' and old.mixed_group_id is not null and
  (new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at) is distinct from
  (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at) then
  raise exception 'Mixed meetings must be cancelled and rebooked together' using errcode='55000';
 end if;
 if new.mixed_group_id is null then
  if tg_op='UPDATE' and old.mixed_group_id is not null then raise exception 'Cannot detach a mixed meeting' using errcode='55000'; end if;
  return new;
 end if;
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
create trigger guard_mixed_booking before insert or update on public.sessions for each row execute function public.guard_mixed_booking();

create function public.guard_mixed_room_branch() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_room_schedule(new.org_id);
 if public.schedule_branch(new.branch) is distinct from public.schedule_branch(old.branch) and exists(
  select 1 from public.sessions s where s.org_id=new.org_id and s.room_id=new.id and s.mixed_group_id is not null and s.status<>'cancelled') then
  raise exception 'A room with mixed bookings cannot change branch' using errcode='55000'; end if;
 return new;
end $$;
revoke all on function public.guard_mixed_room_branch() from public,anon,authenticated,service_role;
create trigger guard_mixed_room_branch before update of branch on public.rooms for each row execute function public.guard_mixed_room_branch();

create function public.prepare_mixed_meeting(p_org uuid,p_class uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz,p_mode text)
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
  and tstzrange(s.starts_at,s.ends_at) && tstzrange(p_start,p_end);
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
revoke all on function public.prepare_mixed_meeting(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated,service_role;

create or replace function public.prepare_session_batch(p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; course public.operational_courses;
 d public.class_operations_details; m jsonb; a jsonb; b jsonb; r public.rooms;
 starts timestamptz; ends timestamptz; minutes integer; teacher uuid; room uuid; share_requested boolean; mixed jsonb;
 rows jsonb:='[]'; issues jsonb:='[]'; n integer:=0; other integer; resolved_round integer; warnings jsonb:='[]'; branch text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_meetings is null or jsonb_typeof(p_meetings)<>'array' then raise exception 'Invalid batch' using errcode='22023'; end if;
 if jsonb_array_length(p_meetings) not between 1 and 60 or (p_round is not null and p_round not between 1 and 9999)
  or p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or (p_pay_kind is not null and p_pay_kind not in ('regular','IL','CUD')) or p_course_levels is null or cardinality(p_course_levels)>4 then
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
   or exists(select 1 from jsonb_object_keys(m) k where k<>all(array['starts_at','minutes','teacher_id','room_id','share_room','mixed_pay']))
   or (m ? 'mixed_pay' and (jsonb_typeof(m->'mixed_pay')<>'string' or m->>'mixed_pay' not in ('highest','separate')))
   or (m ? 'share_room' and jsonb_typeof(m->'share_room')<>'boolean')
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
  share_requested:=coalesce((m->>'share_room')::boolean,false);
  if share_requested and room is null then raise exception 'Room required for sharing' using errcode='22023'; end if;
  if starts<public.ops_cutover_at(org) then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','cutover')); end if;
  if exists(select 1 from public.pay_periods pp where pp.org_id=org and pp.locked_at is not null
   and pp.start_date=(select period.start_date from public.pay_period_for(public.bangkok_date(starts)) period)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','pay-locked')); end if;
  if not exists(select 1 from public.user_roles ur join public.profiles pr on pr.id=ur.user_id and pr.org_id=ur.org_id
   where ur.org_id=org and ur.user_id=teacher and ur.role='teacher' and pr.status='active') then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-unavailable')); end if;
  if course.restrict_teachers and not exists(select 1 from public.operational_course_teachers ct
   where ct.org_id=org and ct.course_id=course.id and ct.teacher_id=teacher) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-ineligible')); end if;
  r:=null;
  if room is not null then
   select * into r from public.rooms where id=room and org_id=org;
   if r.id is null or not r.active then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','room-unavailable')); end if;
  end if;
  mixed:=null;
  if m ? 'mixed_pay' then
   mixed:=public.prepare_mixed_meeting(org,p_class,teacher,room,starts,ends,m->>'mixed_pay');
   if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason',mixed->>'issue')); end if;
  elsif exists(select 1 from public.sessions s where s.org_id=org and s.teacher_id=teacher and s.status<>'cancelled'
   and tstzrange(s.starts_at,s.ends_at) && tstzrange(starts,ends)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-conflict')); end if;
  if room is not null and not (coalesce(r.allow_shared,false) or share_requested) and exists(select 1 from public.sessions s
   where s.org_id=org and s.room_id=room and s.status<>'cancelled' and not s.room_shared
   and tstzrange(s.starts_at,s.ends_at) && tstzrange(starts,ends)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','room-conflict')); end if;
  branch:=public.schedule_branch(coalesce(nullif(btrim(r.branch),''),c.branch));
  warnings:=warnings||public.session_travel_warnings(org,teacher,starts,ends,branch,n);
  rows:=rows||jsonb_build_array(jsonb_build_object('row',n,'starts_at',starts,'ends_at',ends,'minutes',minutes,
   'teacher_id',teacher,'room_id',room,'shared',(coalesce(r.allow_shared,false) or share_requested),'share_room',share_requested,'branch',branch,'mixed',mixed));
 end loop;
 for a in select value from jsonb_array_elements(rows) loop
  for b in select value from jsonb_array_elements(rows) where (value->>'row')::integer>(a->>'row')::integer loop
   if tstzrange((a->>'starts_at')::timestamptz,(a->>'ends_at')::timestamptz) && tstzrange((b->>'starts_at')::timestamptz,(b->>'ends_at')::timestamptz) then
    if a->>'teacher_id'=b->>'teacher_id' then issues:=issues||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','batch-teacher')); end if;
    if a->>'room_id' is not null and a->>'room_id'=b->>'room_id' and not ((a->>'shared')::boolean or (b->>'shared')::boolean) then
     issues:=issues||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','batch-room')); end if;
   end if;
   if a->>'teacher_id'=b->>'teacher_id' and a->>'branch'<>b->>'branch'
    and a->>'branch' not in ('','online') and b->>'branch' not in ('','online') then
    if (a->>'ends_at')::timestamptz <= (b->>'starts_at')::timestamptz
      and (b->>'starts_at')::timestamptz-(a->>'ends_at')::timestamptz <= interval '2 hours' then
     warnings:=warnings||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','travel',
      'branch',a->'branch','other_branch',b->'branch','starts_at',b->'starts_at','ends_at',b->'ends_at',
      'gap_minutes',extract(epoch from (b->>'starts_at')::timestamptz-(a->>'ends_at')::timestamptz)/60));
    elsif (b->>'ends_at')::timestamptz <= (a->>'starts_at')::timestamptz
      and (a->>'starts_at')::timestamptz-(b->>'ends_at')::timestamptz <= interval '2 hours' then
     warnings:=warnings||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','travel',
      'branch',a->'branch','other_branch',b->'branch','starts_at',b->'starts_at','ends_at',b->'ends_at',
      'gap_minutes',extract(epoch from (a->>'starts_at')::timestamptz-(b->>'ends_at')::timestamptz)/60));
    end if;
   end if;
  end loop;
 end loop;
 return jsonb_build_object('rows',rows,'issues',issues,'warnings',warnings,'scheduling_version',2,'round',resolved_round,'settings',jsonb_build_object(
  'mixed_groups',(select jsonb_agg(value->'mixed' order by (value->>'row')::integer) from jsonb_array_elements(rows)),'travel_warnings',warnings,'details_revision',coalesce(d.revision,0),'course_id',course.id,'course_revision',course.revision));
end $$;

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
   for member in select value from jsonb_array_elements(m#>'{mixed,members}') loop
    update public.sessions set mixed_group_id=(m#>>'{mixed,group_id}')::uuid,mixed_pay_mode=m#>>'{mixed,pay_mode}'
    where org_id=org and id=(member->>'id')::uuid;
   end loop;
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
