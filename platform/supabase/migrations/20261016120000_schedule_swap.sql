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
 pattern jsonb; effective_pay jsonb; source_metadata jsonb; metadata_source text; day_limit date;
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
   cancelled:=cancelled||jsonb_build_array(to_jsonb(s)||jsonb_build_object('base_pay',public.compute_session_pay(org,s.pay_kind,s.course_levels,(extract(epoch from s.ends_at-s.starts_at)/60)::integer,1,false,false,'taught',public.bangkok_date(s.starts_at),public.bangkok_date(s.starts_at)),'mixed_peers',
    (select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]'::jsonb) from public.sessions x
     where x.org_id=org and x.mixed_group_id=s.mixed_group_id and x.id<>s.id and x.status<>'cancelled')));
   perform public.cancel_session(s.id,btrim(p_reason));
  end loop;
  metadata_source:=case when jsonb_array_length(cancelled)>0 then 'preserved' else 'class-default' end;
  if jsonb_array_length(cancelled)>0 then
   source_metadata:=jsonb_build_object('kind',cancelled#>'{0,kind}','pay_kind',cancelled#>'{0,pay_kind}',
    'course_levels',cancelled#>'{0,course_levels}','round_number',cancelled#>'{0,round_number}');
   if exists(select 1 from jsonb_array_elements(cancelled) x where jsonb_build_object('kind',x->'kind','pay_kind',x->'pay_kind',
    'course_levels',x->'course_levels','round_number',x->'round_number') is distinct from source_metadata) then
    issues:=issues||jsonb_build_array(jsonb_build_object('reason','heterogeneous-meeting-metadata'));
   end if;
  else
   source_metadata:=effective_pay||jsonb_build_object('kind','weekly','round_number',
    (select current_round from public.class_operations_details where org_id=org and class_id=p_class));
  end if;
  target:=coalesce(p_count,jsonb_array_length(cancelled));
  if target=0 then issues:=issues||jsonb_build_array(jsonb_build_object('reason','no-eligible-meetings'));
  elsif target>500 then issues:=issues||jsonb_build_array(jsonb_build_object('reason','too-many-meetings'));
  elsif jsonb_array_length(issues)=0 then
   d:=greatest(p_from,c.starts_on); day_limit:=least(d+3507,c.ends_on);
   while n<target and d<=day_limit loop
    at_time:=(d+p_time::time) at time zone 'Asia/Bangkok';
    if extract(dow from d)::integer=any(p_weekdays) and at_time>now() then
     n:=n+1;
     meeting:=jsonb_build_object('starts_at',at_time,'minutes',p_minutes,'teacher_id',p_teacher,'room_id',p_room,'share_room',p_share_room,'mixed_pay',p_mixed_pay);
     if p_mixed_pay is null then meeting:=meeting-'mixed_pay'; end if;
     plan:=public.prepare_session_batch(p_class,(source_metadata->>'round_number')::integer,jsonb_build_array(meeting),source_metadata->>'kind',source_metadata->>'pay_kind',array(select jsonb_array_elements_text(source_metadata->'course_levels')));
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
     meetings:=meetings||jsonb_build_array(meeting||jsonb_build_object('ends_at',at_time+p_minutes*interval '1 minute','base_pay',public.compute_session_pay(org,source_metadata->>'pay_kind',array(select jsonb_array_elements_text(source_metadata->'course_levels')),p_minutes,1,false,false,'taught',d,d))||source_metadata);
     settings:=settings||jsonb_build_array(plan);
     issues:=issues||(select coalesce(jsonb_agg(value||jsonb_build_object('row',n)),'[]') from jsonb_array_elements(plan->'issues'));
     warnings:=warnings||(select coalesce(jsonb_agg(value||jsonb_build_object('row',n)),'[]') from jsonb_array_elements(plan->'warnings'));
     if jsonb_array_length(plan->'issues')=0 then
      child:=md5('class-schedule-swap:'||p_request::text||':'||n::text)::uuid;
      receipt:=public.book_session_batch(child,p_class,(source_metadata->>'round_number')::integer,jsonb_build_array(meeting),source_metadata->>'kind',source_metadata->>'pay_kind',array(select jsonb_array_elements_text(source_metadata->'course_levels')),plan->'settings');
      -- NULL means the original meetings were unnumbered, not the class's new current round.
      if metadata_source='preserved' and source_metadata->>'round_number' is null then
       update public.sessions set round_number=null,round_meeting_number=null where org_id=org
        and id in (select value::uuid from jsonb_array_elements_text(receipt->'session_ids'));
      end if;
      ids:=ids||array(select value::uuid from jsonb_array_elements_text(receipt->'session_ids'));
     end if;
    end if;
    d:=d+1;
   end loop;
   if n<target then issues:=issues||jsonb_build_array(jsonb_build_object('reason','insufficient-dates')); end if;
  end if;
  result:=jsonb_build_object('class_id',c.id,'from',p_from,'class_snapshot',to_jsonb(c),'cancelled',cancelled,'meetings',meetings,
   'skipped',skipped,'settings',settings,'issues',issues,'warnings',warnings,'count',target,'reason',btrim(p_reason),'weekly_pattern',pattern,'metadata_source',metadata_source,'replacement_metadata',source_metadata);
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
