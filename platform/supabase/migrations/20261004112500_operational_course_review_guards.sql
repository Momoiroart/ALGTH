-- W1 review fixes: validate assigned default teachers as well as future bookings.
-- The companion foundation guard serializes class-teacher edits on the org lock.
-- Do not take a class FOR SHARE lock after the org lock: a concurrent class UPDATE
-- owns that row already when its BEFORE trigger waits for the org lock.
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
  and c.teacher_id is not null and not (c.teacher_id=any(ids))) then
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
   and c.teacher_id is not null and not exists(select 1 from public.operational_course_teachers t
    where t.org_id=org and t.course_id=p_course and t.teacher_id=c.teacher_id)) then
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

-- Existing classes may continue using an archived catalog entry. Archiving
-- removes it only from new assignments; it never cancels or reprices a meeting.
create or replace function public.guard_session_course_teacher() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare course uuid;
begin
 if new.status<>'scheduled' then return new; end if;
 if TG_OP='UPDATE' then
  -- Timing corrections to history keep their original teacher. Moving a past
  -- meeting into the future, changing teacher/class or restoring it still checks.
  if old.ends_at<=now() and new.ends_at<=now() and
    (new.org_id,new.class_id,new.teacher_id,new.status) is not distinct from
    (old.org_id,old.class_id,old.teacher_id,old.status) then return new; end if;
  if (new.org_id,new.class_id,new.teacher_id,new.starts_at,new.ends_at,new.status)
    is not distinct from (old.org_id,old.class_id,old.teacher_id,old.starts_at,old.ends_at,old.status) then return new; end if;
 end if;
 perform public.lock_room_schedule(new.org_id);
 select cc.course_id into course from public.class_operational_courses cc join public.operational_courses c
  on c.org_id=cc.org_id and c.id=cc.course_id where cc.org_id=new.org_id and cc.class_id=new.class_id and c.restrict_teachers;
 if course is not null and not exists(select 1 from public.operational_course_teachers t
  where t.org_id=new.org_id and t.course_id=course and t.teacher_id=new.teacher_id) then
  raise exception 'Teacher not eligible for course' using errcode='22023'; end if;
 return new;
end $$;
