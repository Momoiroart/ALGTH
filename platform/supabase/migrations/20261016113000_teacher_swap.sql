-- Date-effective teacher ownership. Raw teacher_id is the target; no background job is needed.
alter table public.classes add column previous_teacher_id uuid, add column teacher_effective_from date,
 add constraint class_previous_teacher_org foreign key(org_id,previous_teacher_id) references public.profiles(org_id,id),
 add constraint class_teacher_handover_shape check ((previous_teacher_id is null and teacher_effective_from is null)
  or (teacher_id is not null and teacher_effective_from is not null and isfinite(teacher_effective_from)));

create function public.effective_class_teacher(p_class uuid,p_day date default public.bangkok_date(now())) returns uuid
language sql stable security definer set search_path=pg_catalog as $$
 select case when c.teacher_effective_from>p_day then c.previous_teacher_id else c.teacher_id end from public.classes c where c.id=p_class
$$;
revoke all on function public.effective_class_teacher(uuid,date) from public,anon,authenticated,service_role;

-- Edge passes its verified actor. Browser callers use teaches_class, which always binds auth.uid().
create function public.class_teacher_access_internal(p_class uuid,p_actor uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.classes c join public.profiles p on p.id=p_actor and p.org_id=c.org_id and p.status='active'
  join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
  where c.id=p_class and c.status in ('active','paused') and
   (p_actor=c.teacher_id or (c.teacher_effective_from>public.bangkok_date(now()) and p_actor=c.previous_teacher_id)))
$$;
revoke all on function public.class_teacher_access_internal(uuid,uuid) from public,anon,authenticated,service_role;
create function public.class_teacher_access(p_class uuid,p_actor uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.class_teacher_access_internal(p_class,p_actor) and exists(select 1 from public.classes c where c.id=p_class and not c.needs_admin_review and c.declined_at is null)
$$;
revoke all on function public.class_teacher_access(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.class_teacher_access(uuid,uuid) to service_role;
create or replace function public.teaches_class(p_class uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('teacher') and exists(select 1 from public.classes c where c.id=p_class and c.org_id=public.current_org())
  and public.class_teacher_access_internal(p_class,auth.uid())
$$;

create function public.guard_class_teacher_handover() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.teacher_effective_from>public.bangkok_date(now()) and new.previous_teacher_id is not null then
  perform 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
   where p.id=new.previous_teacher_id and p.org_id=new.org_id and p.status in ('active','frozen') and r.role='teacher' for share of p,r;
  if not found then raise exception 'Class teacher not allowed' using errcode='42501'; end if;
  if exists(select 1 from public.class_operational_courses cc join public.operational_courses o on o.org_id=cc.org_id and o.id=cc.course_id
   where cc.org_id=new.org_id and cc.class_id=new.id and o.restrict_teachers and not exists(select 1 from public.operational_course_teachers t
    where t.org_id=new.org_id and t.course_id=o.id and t.teacher_id=new.previous_teacher_id)) then
   raise exception 'Teacher not eligible for course' using errcode='22023'; end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_class_teacher_handover() from public,anon,authenticated,service_role;
create trigger guard_class_teacher_handover before insert or update of previous_teacher_id,teacher_effective_from,teacher_id,status on public.classes
 for each row execute function public.guard_class_teacher_handover();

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
 if c.teacher_effective_from>public.bangkok_date(now()) and c.teacher_effective_from<>p_from then
  raise exception 'Pending teacher swap has another date' using errcode='22023'; end if;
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
     when sqlstate '22023' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason',case sqlerrm when 'Room unavailable' then 'room-unavailable' when 'Room required for sharing' then 'room-required' when 'Teacher unavailable' then 'teacher-unavailable' else 'edit-invalid' end)),'warnings','[]'::jsonb);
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
  result:=jsonb_build_object('class_id',c.id,'from',p_from,'old_teacher',public.effective_class_teacher(c.id),'new_teacher',p_teacher,
   'class_snapshot',to_jsonb(c),'plans',plans,'skipped',skipped,'issues',issues,'warnings',warnings,'count',jsonb_array_length(plans));
  if p_commit then
   if result is distinct from p_expected then raise exception 'Teacher swap changed' using errcode='40001'; end if;
   if jsonb_array_length(issues)>0 then raise exception 'Teacher swap has conflicts' using errcode='23P01'; end if;
   if jsonb_array_length(warnings)>0 and p_ack is distinct from true then raise exception 'Travel acknowledgment required' using errcode='22023'; end if;
  end if;
  -- Last write: default teacher, membership visibility and meetings commit or roll back together.
  if jsonb_array_length(issues)=0 then
   update public.classes set previous_teacher_id=case when p_from>public.bangkok_date(now()) then public.effective_class_teacher(c.id) end,
    teacher_effective_from=case when p_from>public.bangkok_date(now()) then p_from end,
    teacher_id=p_teacher where id=p_class and org_id=org;
  end if;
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

-- Existing consumers: same guards and grants, with date-effective ownership/defaults.
create or replace function public.create_unscheduled_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes; tpl public.sessions; s public.sessions;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status in ('active','paused') for share;
 if c.id is null or not public.class_teacher_access_internal(c.id,me) then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=org and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 perform public.require_open_pay_period(org,p_starts_at);
 perform public.require_after_cutover(org,p_starts_at);   -- new (R6)
 if (select count(*) from public.sessions x where x.org_id=org and x.created_by=me and x.unscheduled and x.created_at>now()-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 select * into tpl from public.sessions x where x.org_id=org and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,unscheduled,created_by)
 values(org,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),true,me)
 returning * into s;
 return s;
end $$;

create or replace function public.schedule_extra_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare
 me uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes;
 tpl public.sessions; s public.sessions; checked_at timestamptz;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status='active' for share;
 if c.id is null or not public.class_teacher_access_internal(c.id,me) then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=org and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 perform public.require_open_pay_period(org,p_starts_at);
 perform public.require_after_cutover(org,p_starts_at);
 select * into tpl from public.sessions x where x.org_id=org and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 checked_at:=clock_timestamp();
 if p_starts_at<checked_at or public.bangkok_date(p_starts_at)<>public.bangkok_date(checked_at) then
  raise exception 'Extra session must start today at or after now' using errcode='22023';
 end if;
 if public.current_org() is distinct from org or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 if (select count(*) from public.sessions x where x.org_id=org and x.created_by=me and x.unscheduled and x.created_at>checked_at-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,unscheduled,created_by)
 values(org,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),'scheduled',true,me)
 returning * into s;
 return s;
end $$;

create or replace function public.schedule_sessions(p_class uuid,p_room uuid,p_teacher uuid,p_first_start timestamptz,p_minutes integer,p_weeks integer,
 p_kind text default 'weekly',p_pay_kind text default null,p_course_levels text[] default '{}')
returns setof public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; t uuid;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status='active' for share nowait;
 if c.id is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 t:=coalesce(p_teacher,public.effective_class_teacher(c.id,public.bangkok_date(p_first_start)));
 if p_first_start is null or p_minutes is null or p_minutes not between 15 and 480 or p_weeks is null or p_weeks not between 1 and 52 then raise exception 'Invalid schedule' using errcode='22023'; end if;
 perform public.require_after_cutover(org,p_first_start); -- new
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 if exists(select 1 from generate_series(0,p_weeks-1) w where not exists(select 1 from public.profiles pr join public.user_roles ur on ur.user_id=pr.id and ur.org_id=pr.org_id
  where pr.id=coalesce(p_teacher,public.effective_class_teacher(c.id,public.bangkok_date(p_first_start+w*interval '7 days'))) and pr.org_id=org and pr.status='active' and ur.role='teacher')) then
  raise exception 'Teacher unavailable' using errcode='22023'; end if;
 return query insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
 select c.org_id,c.id,p_room,coalesce(p_teacher,public.effective_class_teacher(c.id,public.bangkok_date(p_first_start+w*interval '7 days'))),p_first_start+(w*interval '7 days'),p_first_start+(w*interval '7 days')+(p_minutes*interval '1 minute'),p_kind,p_pay_kind,coalesce(p_course_levels,'{}')
 from generate_series(0,p_weeks-1) w returning *;
end $$;

create or replace function public.generate_class_sessions_record(p_actor uuid,p_class uuid,p_from date,p_to date,p_kind text,p_pay_kind text,
 p_course_levels text[],p_skip_dates date[],p_dry_run boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.ops_admin_org(p_actor); c public.classes; v_cutover timestamptz; v_from date; v_to date; d date; slot jsonb;
 v_start timestamptz; v_end timestamptz; v_room uuid; v_constraint text; v_type text; v_other text;
 v_teacher uuid; v_created integer:=0; v_skipped integer:=0; v_closed integer:=0; v_clash_count integer:=0; v_clashes jsonb:='[]'::jsonb;
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(v_org);
 select * into c from public.classes where id=p_class and org_id=v_org and status='active' for share nowait;
 if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=c.teacher_id and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;

 if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366
  or p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or (p_pay_kind is not null and p_pay_kind not in ('regular','IL','CUD'))
  or p_course_levels is null or cardinality(p_course_levels)>4 or array_ndims(p_course_levels)>1
  or exists(select 1 from unnest(p_course_levels) x where x is null or x !~ '^[a-z0-9-]{1,40}$')
  or p_skip_dates is null or p_dry_run is null then raise exception 'Invalid schedule' using errcode='22023'; end if;
 v_cutover:=public.ops_cutover_at(v_org);
 v_from:=greatest(c.starts_on,public.bangkok_date(v_cutover),p_from);
 v_to:=least(c.ends_on,p_to);
 begin
  for i in 0..v_to-v_from loop
   d:=v_from+i;
   for slot in select x.value from jsonb_array_elements(c.weekly_pattern) x
    where (x.value->>'day')::integer=extract(isodow from d)::integer order by x.value->>'start' loop
    v_start:=(d+(slot->>'start')::time) at time zone 'Asia/Bangkok';
    v_teacher:=public.effective_class_teacher(c.id,d);
    v_end:=v_start+(slot->>'minutes')::integer*interval '1 minute';
    v_room:=(slot->>'room_id')::uuid;
    continue when v_start<v_cutover;
    if d=any(p_skip_dates) then v_closed:=v_closed+1; continue; end if;
    -- A start that holds a meeting, or that is the first planned start of a meeting of this class that was moved
    -- (by its teacher through move_my_session, or an admin through update_session): a second generation of the
    -- window never makes it again, so a moved meeting is not recreated, reported twice and paid twice (Claude 30 Sep
    -- 08:22, K18). Only a meeting's first planned start is skipped (the 'from' of its first move or reschedule): a
    -- start it only passed through, such as a week on and back, or an admin's wrong week corrected, is still made
    -- (Claude 30 Sep 09:59 P3 #1).
    if exists(select 1 from public.sessions x where x.org_id=c.org_id and x.class_id=c.id and x.starts_at=v_start)
       or exists(select 1 from public.sessions x join public.audit_log a on a.org_id=x.org_id and a.entity='sessions'
         and a.entity_id=x.id::text and a.action in ('session.moved','session.rescheduled')
        where x.org_id=c.org_id and x.class_id=c.id and (a.detail->>'from')::timestamptz=v_start
         and not exists(select 1 from public.audit_log b where b.org_id=a.org_id and b.entity='sessions' and b.entity_id=a.entity_id
          and b.action in ('session.moved','session.rescheduled') and b.id<a.id)) then
     v_skipped:=v_skipped+1; continue; end if;
    if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=v_teacher and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
    v_type:=null; v_other:=null;
    if v_room is not null and not exists(select 1 from public.rooms r where r.id=v_room and r.org_id=c.org_id and r.active) then
     v_type:='room_unavailable';
    else
     begin
      insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
      values(c.org_id,c.id,v_room,v_teacher,v_start,v_end,p_kind,p_pay_kind,p_course_levels);
     exception when exclusion_violation then
      get stacked diagnostics v_constraint=constraint_name;
      v_type:=case v_constraint when 'sessions_teacher_free' then 'teacher' when 'sessions_room_free' then 'room' end;
      if v_type is null then raise; end if;
     end;
     if v_type is null then v_created:=v_created+1; continue; end if;
     select k.code into v_other from public.sessions x join public.classes k on k.id=x.class_id and k.org_id=x.org_id
      where x.org_id=c.org_id and x.status<>'cancelled' and tstzrange(x.starts_at,x.ends_at) && tstzrange(v_start,v_end)
       and ((v_type='teacher' and x.teacher_id=v_teacher) or (v_type='room' and x.room_id=v_room and not x.room_shared))
      order by x.starts_at,x.id limit 1;
    end if;
    v_clash_count:=v_clash_count+1;
    if v_clash_count<=200 then
     v_clashes:=v_clashes||jsonb_build_object('date',to_char(d::timestamp,'YYYY-MM-DD'),'start',slot->>'start','type',v_type,'other_code',v_other);
    end if;
   end loop;
  end loop;
  if p_dry_run then raise exception 'Dry run' using errcode='OPSDR'; end if;   -- private sentinel, caught just below
 exception when sqlstate 'OPSDR' then null;
 end;
 if not p_dry_run and v_created>0 then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(c.org_id,p_actor,'sessions.generated','classes',c.id::text,
   jsonb_build_object('created',v_created,'skipped',v_skipped,'clash_count',v_clash_count,'from',v_from,'to',v_to));
 end if;
 return jsonb_build_object('created',v_created,'skipped',v_skipped,'closed_days',v_closed,'clashes',v_clashes,
  'clash_count',v_clash_count,'dry_run',p_dry_run);
end $$;

create or replace function public.get_teaching_context()
returns jsonb
language plpgsql stable security definer
set search_path=pg_catalog
as $$
declare
 actor uuid := auth.uid();
 org uuid := public.current_org();
 result jsonb;
begin
 if actor is null or org is null or not public.has_role('teacher',org) then
  raise exception 'Teaching context unavailable' using errcode='42501';
 end if;

 with own_sessions as materialized (
  select s.class_id,s.ends_at from public.sessions s
  where s.org_id=org and s.teacher_id=actor
 ), context_classes as materialized (
  select c.id,c.org_id,c.name,c.teacher_id,c.previous_teacher_id,c.teacher_effective_from,c.status from public.classes c
  where c.org_id=org and exists(select 1 from own_sessions s where s.class_id=c.id)
 ), context_members as materialized (
  select m.org_id,m.class_id,m.student_id,m.joined_at from public.class_members m
  where m.org_id=org
   and exists(select 1 from context_classes c where c.id=m.class_id)
   and exists(select 1 from own_sessions s where s.class_id=m.class_id and m.joined_at<=s.ends_at)
 ), context_profiles as (
  select p.id,p.display_name,p.status from public.profiles p
  where p.org_id=org and exists(select 1 from context_members m where m.student_id=p.id)
 )
 select jsonb_build_object(
  'classes',coalesce((select jsonb_agg(to_jsonb(c) order by c.id) from context_classes c),'[]'::jsonb),
  'class_members',coalesce((select jsonb_agg(to_jsonb(m) order by m.class_id,m.student_id) from context_members m),'[]'::jsonb),
  'profiles',coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from context_profiles p),'[]'::jsonb)
 ) into result;
 return result;
end $$;

create or replace function public.get_teaching_calendar_context(p_from timestamptz,p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); actor uuid:=auth.uid(); result jsonb;
begin
 if org is null or actor is null or not public.has_role('teacher',org) then raise exception 'Calendar unavailable' using errcode='42501'; end if;
 if p_from is null or p_to is null or p_to<=p_from or p_to-p_from>interval '32 days' then raise exception 'Invalid calendar range' using errcode='22023'; end if;
 select jsonb_build_object('classes',coalesce(jsonb_agg(to_jsonb(c) order by c.id),'[]'::jsonb)) into result
 from (select cl.id,cl.org_id,cl.name,cl.teacher_id,cl.previous_teacher_id,cl.teacher_effective_from,cl.status from public.classes cl where cl.org_id=org and exists(
   select 1 from public.sessions s where s.org_id=org and s.class_id=cl.id and s.teacher_id=actor and tstzrange(s.starts_at,s.ends_at,'[)') && tstzrange(p_from,p_to,'[)')
 )) c;
 return result;
end $$;

create or replace function public.accept_parent_token(p_user uuid,p_hash text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare invitation public.parent_invites%rowtype; account_email text; existing_org uuid; account_status text; v_ok boolean;
begin
 select lower(u.email) into account_email from auth.users u where u.id=p_user and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now());
 if account_email is null then raise exception 'Verified email required' using errcode='42501'; end if;
 select * into invitation from public.parent_invites where token_hash=p_hash for update;
 if invitation.id is null or invitation.accepted_at is not null or invitation.expires_at<=now() or invitation.recipient_email is null or invitation.recipient_email<>account_email then
  raise exception 'Invalid invitation' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=invitation.student_id and org_id=invitation.org_id and status='active') then
  raise exception 'Invalid invitation' using errcode='42501'; end if;
 perform public.lock_account_roles(p_user);
 select org_id,status into existing_org,account_status from public.profiles where id=p_user for update;
 if existing_org is not null and (existing_org<>invitation.org_id or account_status<>'active') then
  raise exception 'Account access denied' using errcode='42501'; end if;
 -- Child login identities may not turn themselves into guardians.
 if exists(select 1 from public.user_roles where user_id=p_user and role='student') then
  raise exception 'Adult account required' using errcode='42501'; end if;
 -- Staff accounts (any school) may not become parents; the triggers enforce the same rule.
 if exists(select 1 from public.user_roles where user_id=p_user and role in ('teacher','admin')) then
  raise exception 'Staff accounts cannot be parents' using errcode='42501'; end if;
 -- The issuer must still be allowed to invite for this pupil (the account functions' reset/invite scope).
 perform 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='admin'
  where p.id=invitation.created_by and p.org_id=invitation.org_id and p.status='active'
  for share of p, r;
 v_ok := found;
 if not v_ok then
  perform 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
   join public.classes c on c.org_id=p.org_id and public.class_teacher_access(c.id,p.id)
   join public.class_members m on m.org_id=c.org_id and m.class_id=c.id
   where p.id=invitation.created_by and p.org_id=invitation.org_id and p.status='active'
    and c.status in ('active','paused') and not c.needs_admin_review and m.student_id=invitation.student_id
   limit 1 for share of p, r, c, m;
  v_ok := found;
 end if;
 if not v_ok then raise exception 'Invalid invitation' using errcode='42501'; end if;
 if existing_org is null then
  insert into public.profiles(id,org_id,display_name) values(p_user,invitation.org_id,'Parent');
 end if;
 insert into public.user_roles(user_id,org_id,role) values(p_user,invitation.org_id,'parent') on conflict do nothing;
 insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(invitation.org_id,p_user,invitation.student_id,now())
 on conflict(org_id,guardian_id,student_id) do update set verified_at=excluded.verified_at;
 update public.parent_invites set accepted_at=now() where id=invitation.id;
end $$;

create or replace function public.assert_class_teachers_valid() returns void
language plpgsql stable security definer set search_path=pg_catalog as $$
declare n integer;
begin
 -- Same rule as guard_class_state: an open class's teacher, when it has one, holds the teacher role in the class's
 -- school and is a login account (active or frozen), never a roster_only person.
 select count(*) into n from public.classes c
 cross join lateral unnest(array[c.teacher_id,case when c.teacher_effective_from>public.bangkok_date(now()) then c.previous_teacher_id end]) as assigned(teacher)
 where c.status<>'archived' and assigned.teacher is not null and not exists(
  select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='teacher'
  where p.id=assigned.teacher and p.org_id=c.org_id and p.status in ('active','frozen'));
 if n>0 then
  raise exception 'Upgrade stopped: % open class(es) have a teacher who may not teach', n
   using errcode='55000', hint='Give each such class a current teacher (or archive it), then apply 20260930010000 again. Nothing was changed.';
 end if;
end $$;

create or replace function public.save_operational_course(p_id uuid,p_revision bigint,p_name text,p_kind text,p_status text,p_restrict boolean,p_teachers uuid[])
returns public.operational_courses language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.operational_courses; saved public.operational_courses; ids uuid[]; previous_ids uuid[];
begin
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_id is null or p_revision is null or p_revision<0 or p_name is null or length(btrim(p_name)) not between 1 and 120
  or p_name ~ '[[:cntrl:]]' or p_kind is null or p_kind not in ('algonova','local','custom')
  or p_status is null or p_status not in ('active','archived') or p_restrict is null or p_teachers is null
  or cardinality(p_teachers)>200 or array_position(p_teachers,null) is not null then
  raise exception 'Invalid course' using errcode='22023';
 end if;
 select coalesce(array_agg(distinct t order by t),'{}'::uuid[]) into ids from unnest(p_teachers) t;
 if (p_restrict and cardinality(ids)=0) or (not p_restrict and cardinality(ids)>0) then
  raise exception 'Invalid teacher selection' using errcode='22023'; end if;
 -- Same first lock as every schedule mutation; serializes eligibility changes,
 -- class assignment and simultaneous bookings without taking session rows first.
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 select * into old from public.operational_courses where id=p_id and org_id=org for update;
 select coalesce(array_agg(teacher_id order by teacher_id),'{}'::uuid[]) into previous_ids
  from public.operational_course_teachers where org_id=org and course_id=p_id;
 -- Stable client id + identical payload: a lost response can be retried safely.
 if old.id is not null and old.name=btrim(p_name) and old.kind=p_kind and old.status=p_status
  and old.restrict_teachers=p_restrict and previous_ids=ids then return old; end if;
 if (old.id is null and p_revision<>0) or (old.id is not null and old.revision<>p_revision) then
  raise exception 'Course changed' using errcode='40001'; end if;
 if exists(select 1 from unnest(ids) t where not exists(select 1 from public.profiles p
  where p.org_id=org and p.id=t and (t=any(previous_ids) or (p.status='active' and exists(select 1 from public.user_roles r
   where r.org_id=org and r.user_id=p.id and r.role='teacher'))))) then
  raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_restrict and exists(select 1 from public.class_operational_courses cc join public.classes c
  on c.org_id=cc.org_id and c.id=cc.class_id where cc.org_id=org and cc.course_id=p_id
  and ((c.teacher_id is not null and not (c.teacher_id=any(ids)))
   or (c.teacher_effective_from>public.bangkok_date(now()) and not (c.previous_teacher_id=any(ids))))) then
  raise exception 'Course teachers conflict with assigned classes' using errcode='55000'; end if;
 if p_restrict and exists(select 1 from public.class_operational_courses cc join public.sessions s
  on s.org_id=cc.org_id and s.class_id=cc.class_id where cc.org_id=org and cc.course_id=p_id
  and s.status='scheduled' and s.ends_at>now() and not (s.teacher_id=any(ids))) then
  raise exception 'Course teachers conflict with booked meetings' using errcode='55000'; end if;
 if old.id is null then
  insert into public.operational_courses(id,org_id,name,kind,status,restrict_teachers)
   values(p_id,org,btrim(p_name),p_kind,p_status,p_restrict) returning * into saved;
 else
  update public.operational_courses set name=btrim(p_name),kind=p_kind,status=p_status,restrict_teachers=p_restrict,
   revision=revision+1,updated_at=now() where id=p_id and org_id=org returning * into saved;
 end if;
 delete from public.operational_course_teachers where org_id=org and course_id=p_id;
 insert into public.operational_course_teachers(org_id,course_id,teacher_id) select org,p_id,t from unnest(ids) t;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),case when old.id is null then 'create_operational_course' else 'update_operational_course' end,
  'operational_courses',p_id::text,jsonb_build_object('revision',saved.revision,'kind',p_kind,'status',p_status,'restricted',p_restrict,'teacher_count',cardinality(ids)));
 return saved;
end $$;

create or replace function public.set_class_operational_course(p_class uuid,p_course uuid,p_expected_course uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); current_course uuid; restricted boolean;
begin
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 perform 1 from public.classes where org_id=org and id=p_class;
 if not found then raise exception 'Class unavailable' using errcode='42501'; end if;
 select course_id into current_course from public.class_operational_courses where org_id=org and class_id=p_class;
 if current_course is not distinct from p_course then return; end if;
 if current_course is distinct from p_expected_course then raise exception 'Class course changed' using errcode='40001'; end if;
 if p_course is not null then
  select restrict_teachers into restricted from public.operational_courses where org_id=org and id=p_course and status='active';
  if not found then raise exception 'Course unavailable' using errcode='22023'; end if;
  if restricted and exists(select 1 from public.classes c where c.org_id=org and c.id=p_class
   and exists(select 1 from unnest(array[c.teacher_id,case when c.teacher_effective_from>public.bangkok_date(now()) then c.previous_teacher_id end]) x
    where x is not null and not exists(select 1 from public.operational_course_teachers t where t.org_id=org and t.course_id=p_course and t.teacher_id=x))) then
   raise exception 'Course teachers conflict with assigned classes' using errcode='55000'; end if;
  if restricted and exists(select 1 from public.sessions s where s.org_id=org and s.class_id=p_class
   and s.status='scheduled' and s.ends_at>now() and not exists(select 1 from public.operational_course_teachers t
    where t.org_id=org and t.course_id=p_course and t.teacher_id=s.teacher_id)) then
   raise exception 'Course teachers conflict with booked meetings' using errcode='55000'; end if;
  insert into public.class_operational_courses(org_id,class_id,course_id) values(org,p_class,p_course)
   on conflict(org_id,class_id) do update set course_id=excluded.course_id;
 else
  delete from public.class_operational_courses where org_id=org and class_id=p_class;
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),'set_class_operational_course','classes',p_class::text,
  jsonb_build_object('course_id',p_course,'previous_course_id',current_course));
end $$;
