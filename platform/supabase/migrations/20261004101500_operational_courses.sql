-- W1: operational labels and teacher eligibility, separate from published learning
-- content. No writes to courses/class_courses/class_lesson_access and no pay changes.
create table public.operational_courses (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.orgs(id),
 name text not null check (name=btrim(name) and length(name) between 1 and 120 and name !~ '[[:cntrl:]]'),
 kind text not null check (kind in ('algonova','local','custom')),
 status text not null default 'active' check (status in ('active','archived')),
 restrict_teachers boolean not null default false,
 revision bigint not null default 1 check (revision>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (org_id,id)
);
create unique index operational_courses_name on public.operational_courses(org_id,lower(name));
create table public.operational_course_teachers (
 org_id uuid not null, course_id uuid not null, teacher_id uuid not null,
 primary key (org_id,course_id,teacher_id),
 foreign key (org_id,course_id) references public.operational_courses(org_id,id) on delete cascade,
 foreign key (org_id,teacher_id) references public.profiles(org_id,id)
);
create table public.class_operational_courses (
 org_id uuid not null, class_id uuid not null, course_id uuid not null,
 primary key (org_id,class_id),
 foreign key (org_id,class_id) references public.classes(org_id,id) on delete cascade,
 foreign key (org_id,course_id) references public.operational_courses(org_id,id)
);
create index class_operational_courses_course on public.class_operational_courses(org_id,course_id);

-- Read-only labels for current or historic assigned teachers, never learner access.
create function public.can_read_operational_class(p_class uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('admin') or (public.has_role('teacher') and
   (public.teaches_class(p_class) or exists(select 1 from public.sessions s
    where s.org_id=public.current_org() and s.class_id=p_class and s.teacher_id=auth.uid())))
$$;
create function public.can_read_operational_course(p_course uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('admin') or exists(select 1 from public.class_operational_courses c
  where c.org_id=public.current_org() and c.course_id=p_course and public.can_read_operational_class(c.class_id))
$$;
revoke all on function public.can_read_operational_class(uuid),public.can_read_operational_course(uuid) from public,anon,authenticated,service_role;
grant execute on function public.can_read_operational_class(uuid),public.can_read_operational_course(uuid) to authenticated;
alter table public.operational_courses enable row level security;
alter table public.operational_course_teachers enable row level security;
alter table public.class_operational_courses enable row level security;
create policy operational_course_read on public.operational_courses for select to authenticated
 using (org_id=public.current_org() and public.can_read_operational_course(id));
create policy operational_course_teacher_read on public.operational_course_teachers for select to authenticated
 using (org_id=public.current_org() and public.has_role('admin'));
create policy operational_class_course_read on public.class_operational_courses for select to authenticated
 using (org_id=public.current_org() and public.can_read_operational_class(class_id));
-- All mutations go through the checked, audited RPCs below.
revoke all on public.operational_courses,public.operational_course_teachers,public.class_operational_courses from public,anon,authenticated,service_role;
grant select on public.operational_courses,public.operational_course_teachers,public.class_operational_courses to authenticated;

create function public.save_operational_course(p_id uuid,p_revision bigint,p_name text,p_kind text,p_status text,p_restrict boolean,p_teachers uuid[])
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

create function public.set_class_operational_course(p_class uuid,p_course uuid,p_expected_course uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); current_course uuid; restricted boolean;
begin
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 perform 1 from public.classes where org_id=org and id=p_class for share;
 if not found then raise exception 'Class unavailable' using errcode='42501'; end if;
 select course_id into current_course from public.class_operational_courses where org_id=org and class_id=p_class;
 if current_course is not distinct from p_course then return; end if;
 if current_course is distinct from p_expected_course then raise exception 'Class course changed' using errcode='40001'; end if;
 if p_course is not null then
  select restrict_teachers into restricted from public.operational_courses where org_id=org and id=p_course and status='active';
  if not found then raise exception 'Course unavailable' using errcode='22023'; end if;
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
create function public.guard_session_course_teacher() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare course uuid;
begin
 if new.status<>'scheduled' then return new; end if;
 if TG_OP='UPDATE' then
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
create trigger session_course_teacher before insert or update on public.sessions
 for each row execute function public.guard_session_course_teacher();
revoke all on function public.guard_session_course_teacher() from public,anon,authenticated,service_role;
revoke all on function public.save_operational_course(uuid,bigint,text,text,text,boolean,uuid[]),public.set_class_operational_course(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.save_operational_course(uuid,bigint,text,text,text,boolean,uuid[]),public.set_class_operational_course(uuid,uuid,uuid) to authenticated;
