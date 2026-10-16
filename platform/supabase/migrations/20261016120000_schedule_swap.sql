-- P6 reuses cancelled time without weakening live meeting or moved-meeting protection.
create or replace function public.generate_class_sessions_record(p_actor uuid,p_class uuid,p_from date,p_to date,p_kind text,p_pay_kind text,
 p_course_levels text[],p_skip_dates date[],p_dry_run boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.ops_admin_org(p_actor); c public.classes; v_cutover timestamptz; v_from date; v_to date; d date; slot jsonb;
 v_start timestamptz; v_end timestamptz; v_room uuid; v_constraint text; v_type text; v_other text;
 v_created integer:=0; v_skipped integer:=0; v_closed integer:=0; v_clash_count integer:=0; v_clashes jsonb:='[]'::jsonb;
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
    if exists(select 1 from public.sessions x where x.org_id=c.org_id and x.class_id=c.id and x.status<>'cancelled' and x.starts_at=v_start)
       or exists(select 1 from public.sessions x join public.audit_log a on a.org_id=x.org_id and a.entity='sessions'
         and a.entity_id=x.id::text and a.action in ('session.moved','session.rescheduled')
        where x.org_id=c.org_id and x.class_id=c.id and x.status<>'cancelled' and (a.detail->>'from')::timestamptz=v_start
         and not exists(select 1 from public.audit_log b where b.org_id=a.org_id and b.entity='sessions' and b.entity_id=a.entity_id
          and b.action in ('session.moved','session.rescheduled') and b.id<a.id)) then
     v_skipped:=v_skipped+1; continue; end if;
    v_type:=null; v_other:=null;
    if v_room is not null and not exists(select 1 from public.rooms r where r.id=v_room and r.org_id=c.org_id and r.active) then
     v_type:='room_unavailable';
    else
     begin
      insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
      values(c.org_id,c.id,v_room,c.teacher_id,v_start,v_end,p_kind,p_pay_kind,p_course_levels);
     exception when exclusion_violation then
      get stacked diagnostics v_constraint=constraint_name;
      v_type:=case v_constraint when 'sessions_teacher_free' then 'teacher' when 'sessions_room_free' then 'room' end;
      if v_type is null then raise; end if;
     end;
     if v_type is null then v_created:=v_created+1; continue; end if;
     select k.code into v_other from public.sessions x join public.classes k on k.id=x.class_id and k.org_id=x.org_id
      where x.org_id=c.org_id and x.status<>'cancelled' and tstzrange(x.starts_at,x.ends_at) && tstzrange(v_start,v_end)
       and ((v_type='teacher' and x.teacher_id=c.teacher_id) or (v_type='room' and x.room_id=v_room and not x.room_shared))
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

-- Only these two explicit bulk operations may exceed the legacy sixty-row receipt bound.
alter table public.session_booking_batches drop constraint session_booking_batches_session_ids_check;
alter table public.session_booking_batches add constraint session_booking_batches_session_ids_check check (
 array_position(session_ids,null) is null and (cardinality(session_ids) between 1 and 60
  or (coalesce(payload->>'operation'='class-teacher-swap',false) and cardinality(session_ids)>=0)
  or (coalesce(payload->>'operation'='class-schedule-swap',false) and cardinality(session_ids) between 1 and 500))
);

create function public.plan_class_schedule_swap(p_class uuid,p_from date,p_weekdays integer[],p_time text,p_minutes integer,
 p_teacher uuid,p_room uuid,p_count integer,p_share_room boolean,p_mixed_pay text,p_reason text,
 p_request uuid,p_commit boolean,p_expected jsonb,p_ack boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; s public.sessions; peer record; sid uuid; reason text; target integer;
 cancelled jsonb:='[]'; skipped jsonb:='[]'; meetings jsonb:='[]'; settings jsonb:='[]'; issues jsonb:='[]'; warnings jsonb:='[]';
 result jsonb; plan jsonb; meeting jsonb; receipt jsonb; child uuid; ids uuid[]:='{}'; d date; at_time timestamptz; n integer:=0;
 pattern jsonb; effective_pay jsonb; day_limit date;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_teacher is null or p_from is null or not isfinite(p_from) or p_from<public.bangkok_date(now()) or p_from>'2090-01-01'::date
  or p_weekdays is null or cardinality(p_weekdays) not between 1 and 7 or array_ndims(p_weekdays)<>1
  or exists(select 1 from unnest(p_weekdays) x where x is null or x not between 0 and 6)
  or cardinality(p_weekdays)<>(select count(distinct x) from unnest(p_weekdays) x)
  or p_time is null or p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or p_minutes is null or p_minutes not between 15 and 480
  or (p_count is not null and p_count not between 1 and 500) or p_share_room is null
  or (p_mixed_pay is not null and p_mixed_pay not in ('highest','separate'))
  or p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Invalid schedule swap' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into c from public.classes where org_id=org and id=p_class and status='active' and declined_at is null and not needs_admin_review for update nowait;
 if c.id is null then raise exception 'Class unavailable' using errcode='42501'; end if;
 perform 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_teacher and p.org_id=org and p.status='active' and r.role='teacher' for share of p,r;
 if not found then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('day',case when x=0 then 7 else x end,'start',p_time,'minutes',p_minutes,'room_id',p_room)) order by case when x=0 then 7 else x end)
  into pattern from unnest(p_weekdays) x;
 select jsonb_build_object('pay_kind',coalesce(o.default_pay_kind,'regular'),'course_levels',coalesce(o.default_course_levels,'{}'::text[])) into effective_pay
  from public.class_operational_courses cc join public.operational_courses o on o.org_id=cc.org_id and o.id=cc.course_id where cc.org_id=org and cc.class_id=p_class;
 effective_pay:=coalesce(effective_pay,jsonb_build_object('pay_kind','regular','course_levels','[]'::jsonb));
 begin
  for sid in select id from public.sessions where org_id=org and class_id=p_class and public.bangkok_date(starts_at)>=p_from order by starts_at,id loop
   select * into s from public.sessions where org_id=org and id=sid for update;
   reason:=null;
   if exists(select 1 from public.teaching_logs where org_id=org and session_id=s.id) then reason:='reported';
   elsif s.starts_at<=now() then reason:='past';
   elsif s.status<>'scheduled' then reason:='cancelled';
   elsif exists(select 1 from public.highest_overlap_cases where org_id=org and id=s.mixed_group_id) then reason:='group-protected';
   else
    begin perform public.require_open_pay_period(org,s.starts_at);
    exception when sqlstate '42501' then reason:='locked'; end;
   end if;
   if reason is null and s.mixed_group_id is not null then
    for peer in select x.id,x.starts_at from public.sessions x where x.org_id=org and x.mixed_group_id=s.mixed_group_id and x.id<>s.id and x.status<>'cancelled' order by x.id for update loop
     if peer.starts_at<=now() or exists(select 1 from public.teaching_logs where org_id=org and session_id=peer.id) then reason:='group-protected'; exit; end if;
     begin perform public.require_open_pay_period(org,peer.starts_at);
     exception when sqlstate '42501' then reason:='group-protected'; end;
     if reason is not null then exit; end if;
    end loop;
   end if;
   if reason is not null then
    skipped:=skipped||jsonb_build_array(jsonb_build_object('id',s.id,'starts_at',s.starts_at,'reason',reason,'before',to_jsonb(s))); continue;
   end if;
   cancelled:=cancelled||jsonb_build_array(to_jsonb(s)||jsonb_build_object('mixed_peers',
    (select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]'::jsonb) from public.sessions x
     where x.org_id=org and x.mixed_group_id=s.mixed_group_id and x.id<>s.id and x.status<>'cancelled')));
   perform public.cancel_session(s.id,btrim(p_reason));
  end loop;
  target:=coalesce(p_count,jsonb_array_length(cancelled));
  if target=0 then issues:=issues||jsonb_build_array(jsonb_build_object('reason','no-eligible-meetings'));
  elsif target>500 then issues:=issues||jsonb_build_array(jsonb_build_object('reason','too-many-meetings'));
  else
   d:=greatest(p_from,c.starts_on); day_limit:=least(d+3507,c.ends_on);
   while n<target and d<=day_limit loop
    at_time:=(d+p_time::time) at time zone 'Asia/Bangkok';
    if extract(dow from d)::integer=any(p_weekdays) and at_time>now() then
     n:=n+1;
     meeting:=jsonb_build_object('starts_at',at_time,'minutes',p_minutes,'teacher_id',p_teacher,'room_id',p_room,'share_room',p_share_room,'mixed_pay',p_mixed_pay);
     if p_mixed_pay is null then meeting:=meeting-'mixed_pay'; end if;
     plan:=public.prepare_session_batch(p_class,null,jsonb_build_array(meeting),'weekly',null,'{}');
     -- A protected meeting of this class may have a different teacher/room. It is still not a new vacant lesson slot.
     if exists(select 1 from public.sessions x where x.org_id=org and x.class_id=p_class and x.status<>'cancelled'
      and x.starts_at<at_time+p_minutes*interval '1 minute' and x.ends_at>at_time) then
      plan:=jsonb_set(plan,'{issues}',(plan->'issues')||jsonb_build_array(jsonb_build_object('row',1,'reason','class-conflict')));
     end if;
     if p_mixed_pay='highest' then
      for peer in select x.id,x.starts_at from public.sessions x where x.org_id=org and x.id in
       (select (value->>'id')::uuid from jsonb_array_elements(coalesce(plan#>'{rows,0,mixed,members}','[]'))) loop
       if peer.starts_at<=now() or exists(select 1 from public.highest_overlap_cases h join public.sessions x on x.org_id=h.org_id and x.mixed_group_id=h.id where x.id=peer.id and x.org_id=org) then
        plan:=jsonb_set(plan,'{issues}',(plan->'issues')||jsonb_build_array(jsonb_build_object('row',1,'reason','group-protected'))); exit;
       end if;
      end loop;
     end if;
     meetings:=meetings||jsonb_build_array(meeting||jsonb_build_object('ends_at',at_time+p_minutes*interval '1 minute')||effective_pay);
     settings:=settings||jsonb_build_array(plan);
     issues:=issues||(select coalesce(jsonb_agg(value||jsonb_build_object('row',n)),'[]') from jsonb_array_elements(plan->'issues'));
     warnings:=warnings||(select coalesce(jsonb_agg(value||jsonb_build_object('row',n)),'[]') from jsonb_array_elements(plan->'warnings'));
     if jsonb_array_length(plan->'issues')=0 then
      child:=md5('class-schedule-swap:'||p_request::text||':'||n::text)::uuid;
      receipt:=public.book_session_batch(child,p_class,null,jsonb_build_array(meeting),'weekly',null,'{}',plan->'settings');
      ids:=ids||array(select value::uuid from jsonb_array_elements_text(receipt->'session_ids'));
     end if;
    end if;
    d:=d+1;
   end loop;
   if n<target then issues:=issues||jsonb_build_array(jsonb_build_object('reason','insufficient-dates')); end if;
  end if;
  result:=jsonb_build_object('class_id',c.id,'from',p_from,'class_snapshot',to_jsonb(c),'cancelled',cancelled,'meetings',meetings,
   'skipped',skipped,'settings',settings,'issues',issues,'warnings',warnings,'count',target,'reason',btrim(p_reason),'weekly_pattern',pattern);
  if p_commit then
   if result is distinct from p_expected then raise exception 'Schedule swap changed' using errcode='40001'; end if;
   if jsonb_array_length(issues)>0 then raise exception 'Schedule swap has conflicts' using errcode='23P01'; end if;
   if jsonb_array_length(warnings)>0 and p_ack is distinct from true then raise exception 'Travel acknowledgment required' using errcode='22023'; end if;
   update public.classes set weekly_pattern=pattern where org_id=org and id=p_class;
  else raise exception 'Preview rollback' using errcode='PT001'; end if;
 exception when sqlstate 'PT001' then null;
 end;
 return case when p_commit then result||jsonb_build_object('session_ids',ids) else result end;
end $$;
revoke all on function public.plan_class_schedule_swap(uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text,uuid,boolean,jsonb,boolean) from public,anon,authenticated,service_role;

create function public.preview_class_schedule_swap(p_class uuid,p_from date,p_weekdays integer[],p_time text,p_minutes integer,
 p_teacher uuid,p_room uuid,p_count integer,p_share_room boolean,p_mixed_pay text,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 return public.plan_class_schedule_swap(p_class,p_from,p_weekdays,p_time,p_minutes,p_teacher,p_room,p_count,p_share_room,p_mixed_pay,p_reason,gen_random_uuid(),false,null,true);
end $$;
revoke all on function public.preview_class_schedule_swap(uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text) from public,anon,authenticated,service_role;
grant execute on function public.preview_class_schedule_swap(uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text) to authenticated;

create function public.save_class_schedule_swap(p_request uuid,p_class uuid,p_from date,p_weekdays integer[],p_time text,p_minutes integer,
 p_teacher uuid,p_room uuid,p_count integer,p_share_room boolean,p_mixed_pay text,p_reason text,p_expected jsonb,p_acknowledge boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; result jsonb; ids uuid[]; cancelled_ids uuid[];
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 payload:=jsonb_build_object('operation','class-schedule-swap','class',p_class,'from',p_from,'weekdays',p_weekdays,'time',p_time,
  'minutes',p_minutes,'teacher',p_teacher,'room',p_room,'count',p_count,'share',p_share_room,'mixed_pay',p_mixed_pay,'reason',p_reason,
  'expected_md5',md5(coalesce(p_expected::text,'')),'acknowledged',p_acknowledge);
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from payload then raise exception 'Request already used' using errcode='40001'; end if;
  return jsonb_build_object('class_id',p_class,'session_ids',old.session_ids,'count',cardinality(old.session_ids),'cancelled_ids',
   (select coalesce(jsonb_agg(value->'id'),'[]') from jsonb_array_elements(p_expected->'cancelled')));
 end if;
 result:=public.plan_class_schedule_swap(p_class,p_from,p_weekdays,p_time,p_minutes,p_teacher,p_room,p_count,p_share_room,p_mixed_pay,p_reason,p_request,true,p_expected,p_acknowledge);
 select array_agg(value::uuid) into ids from jsonb_array_elements_text(result->'session_ids');
 select coalesce(array_agg((value->>'id')::uuid),'{}'::uuid[]) into cancelled_ids from jsonb_array_elements(result->'cancelled');
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,ids);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'class.schedule_replaced','classes',p_class::text,
  jsonb_build_object('request_id',p_request,'effective_from',p_from,'cancelled_ids',cancelled_ids,'session_ids',ids,'reason',btrim(p_reason),
   'from',jsonb_build_object('weekly_pattern',result#>'{class_snapshot,weekly_pattern}'),'to',jsonb_build_object('weekly_pattern',result->'weekly_pattern'),
   'replacement_teacher_id',p_teacher,'skipped',result->'skipped'));
 return jsonb_build_object('class_id',p_class,'cancelled_ids',cancelled_ids,'session_ids',ids,'count',cardinality(ids));
end $$;
revoke all on function public.save_class_schedule_swap(uuid,uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function public.save_class_schedule_swap(uuid,uuid,date,integer[],text,integer,uuid,uuid,integer,boolean,text,text,jsonb,boolean) to authenticated;
