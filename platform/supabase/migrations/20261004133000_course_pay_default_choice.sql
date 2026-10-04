-- Owner decision 4 Oct 12:56: catalog pay is a default, never an override.
-- Admin booking RPCs send NULL pay_kind to request the catalog default; supplied
-- pay_kind is explicit. Teacher-created unscheduled meetings have no pay inputs
-- in their public RPCs, so retain mapped default -> prior template precedence.
-- No existing session, log, snapshot or pay_rate is changed by this migration.
create or replace function public.apply_new_session_course_pay() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare c public.operational_courses;
begin
 perform public.lock_room_schedule(new.org_id);
 new.course_pay_source_id:=null; new.course_pay_source_revision:=null;
 select o.* into c from public.class_operational_courses cc join public.operational_courses o
  on o.org_id=cc.org_id and o.id=cc.course_id where cc.org_id=new.org_id and cc.class_id=new.class_id;
 if c.default_pay_kind is null or (not new.unscheduled and new.pay_kind is not null) then
  new.pay_kind:=coalesce(new.pay_kind,'regular');
  return new; -- Caller/template inputs survive; no inherited provenance.
 end if;
 new.pay_kind:=c.default_pay_kind; new.course_levels:=c.default_course_levels;
 new.course_pay_source_id:=c.id; new.course_pay_source_revision:=c.revision;
 -- Preserve real time. Existing compute_session_pay flags il-duration for review.
 return new;
end $$;


-- Existing signatures and grants retained. NOWAIT avoids a class-row/org-lock
-- inversion with direct class edits; callers can retry SQLSTATE 55P03.

create or replace function public.schedule_sessions(p_class uuid,p_room uuid,p_teacher uuid,p_first_start timestamptz,p_minutes integer,p_weeks integer,
 p_kind text default 'weekly',p_pay_kind text default null,p_course_levels text[] default '{}')
returns setof public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; t uuid;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status='active' for share nowait;
 if c.id is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 t:=coalesce(p_teacher,c.teacher_id);
 if p_first_start is null or p_minutes is null or p_minutes not between 15 and 480 or p_weeks is null or p_weeks not between 1 and 52 then raise exception 'Invalid schedule' using errcode='22023'; end if;
 perform public.require_after_cutover(org,p_first_start); -- new
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 return query insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
 select c.org_id,c.id,p_room,t,p_first_start+(w*interval '7 days'),p_first_start+(w*interval '7 days')+(p_minutes*interval '1 minute'),p_kind,p_pay_kind,coalesce(p_course_levels,'{}')
 from generate_series(0,p_weeks-1) w returning *;
end $$;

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
    if exists(select 1 from public.sessions x where x.org_id=c.org_id and x.class_id=c.id and x.starts_at=v_start)
       or exists(select 1 from public.sessions x join public.audit_log a on a.org_id=x.org_id and a.entity='sessions'
         and a.entity_id=x.id::text and a.action in ('session.moved','session.rescheduled')
        where x.org_id=c.org_id and x.class_id=c.id and (a.detail->>'from')::timestamptz=v_start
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

create or replace function public.generate_class_sessions(p_class uuid,p_from date,p_to date,p_kind text default 'weekly',p_pay_kind text default null,
 p_course_levels text[] default '{}',p_skip_dates date[] default '{}',p_dry_run boolean default false)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 return public.generate_class_sessions_record(auth.uid(),p_class,p_from,p_to,p_kind,p_pay_kind,p_course_levels,p_skip_dates,p_dry_run);
end $$;

-- Drop the unused former-course read; current/historic class scope from W1 stays.

create or replace function public.can_read_operational_course(p_course uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('admin') or exists(select 1 from public.class_operational_courses c
  where c.org_id=public.current_org() and c.course_id=p_course and public.can_read_operational_class(c.class_id))
$$;

-- Include prior non-personal mapping/revision in the existing audit action.

create or replace function public.set_operational_course_pay(p_course uuid,p_revision bigint,p_pay_kind text,p_course_levels text[])
returns public.operational_courses language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.operational_courses; levels text[]; before_pay jsonb;
 allowed constant text[]:=array['coding-knight','mars-academy','game-design','unity-game-design','python-start','python-pro','front-end'];
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_course is null or p_revision is null or p_revision<1 or p_course_levels is null
  or (p_pay_kind is not null and p_pay_kind not in ('regular','IL','CUD'))
  or cardinality(p_course_levels)>4 or coalesce(array_ndims(p_course_levels),1)<>1
  or exists(select 1 from unnest(p_course_levels) x where x is null or not(x=any(allowed)))
  or (select count(distinct x) from unnest(p_course_levels) x)<>cardinality(p_course_levels)
  or (p_pay_kind='regular' and cardinality(p_course_levels)=0)
  or (p_pay_kind is distinct from 'regular' and cardinality(p_course_levels)>0) then
  raise exception 'Invalid course pay mapping' using errcode='22023'; end if;
 select coalesce(array_agg(x order by x),'{}'::text[]) into levels from unnest(p_course_levels) x;
 perform public.lock_room_schedule(org);
 select * into c from public.operational_courses where id=p_course and org_id=org for update;
 if c.id is null then raise exception 'Course unavailable' using errcode='42501'; end if;
 if public.current_org() is distinct from org or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 if c.default_pay_kind is not distinct from p_pay_kind and c.default_course_levels=levels then return c; end if;
 if c.revision<>p_revision then raise exception 'Course changed' using errcode='40001'; end if;
 before_pay:=jsonb_build_object('pay_kind',c.default_pay_kind,'course_levels',c.default_course_levels,'revision',c.revision);
 update public.operational_courses set default_pay_kind=p_pay_kind,default_course_levels=levels,revision=revision+1,updated_at=now()
  where org_id=org and id=c.id returning * into c;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),'operational_course.pay_defaults_changed','operational_courses',c.id::text,
  jsonb_build_object('revision',c.revision,'pay_kind',p_pay_kind,'course_levels',levels,'before',before_pay));
 return c;
end $$;
