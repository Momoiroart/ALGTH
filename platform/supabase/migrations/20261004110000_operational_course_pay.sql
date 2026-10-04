-- W2: catalog pay inputs for NEW meetings only. Amounts and effective dates
-- remain in the existing confirmed pay_rates; no existing meeting/log is updated.
alter table public.operational_courses
 add column default_pay_kind text check(default_pay_kind in ('regular','IL','CUD')),
 add column default_course_levels text[] not null default '{}',
 add constraint operational_course_pay_shape check (
   case when default_pay_kind='regular' then cardinality(default_course_levels) between 1 and 4
    else cardinality(default_course_levels)=0 end
 );
alter table public.sessions
 add column course_pay_source_id uuid,
 add column course_pay_source_revision bigint,
 add constraint session_course_pay_source_fk foreign key(org_id,course_pay_source_id) references public.operational_courses(org_id,id),
 add constraint session_course_pay_source_shape check (
  (course_pay_source_id is null and course_pay_source_revision is null)
  or (course_pay_source_id is not null and course_pay_source_revision is not null and course_pay_source_revision>0)
 );
comment on column public.sessions.course_pay_source_revision is
 'Catalog revision used at creation, not an amount/rate snapshot. Later explicit per-meeting corrections retain this provenance.';

-- Keep a former catalog label available with a teacher's own booked meeting,
-- even if the admin later assigns a different course to the class.
create or replace function public.can_read_operational_course(p_course uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('admin') or exists(select 1 from public.class_operational_courses c
  where c.org_id=public.current_org() and c.course_id=p_course and public.can_read_operational_class(c.class_id))
 or (public.has_role('teacher') and exists(select 1 from public.sessions s where s.org_id=public.current_org()
  and s.teacher_id=auth.uid() and s.course_pay_source_id=p_course))
$$;

create function public.set_operational_course_pay(p_course uuid,p_revision bigint,p_pay_kind text,p_course_levels text[])
returns public.operational_courses language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.operational_courses; levels text[];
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
 update public.operational_courses set default_pay_kind=p_pay_kind,default_course_levels=levels,revision=revision+1,updated_at=now()
  where org_id=org and id=c.id returning * into c;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),'operational_course.pay_defaults_changed','operational_courses',c.id::text,
  jsonb_build_object('revision',c.revision,'pay_kind',p_pay_kind,'course_levels',levels));
 return c;
end $$;
revoke all on function public.set_operational_course_pay(uuid,bigint,text,text[]) from public,anon,authenticated,service_role;
grant execute on function public.set_operational_course_pay(uuid,bigint,text,text[]) to authenticated;

create function public.apply_new_session_course_pay() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare c public.operational_courses;
begin
 -- All booking paths already use this same first lock; the trigger also covers
 -- generation from weekly class slots and teacher extras, without trusting UI.
 perform public.lock_room_schedule(new.org_id);
 select o.* into c from public.class_operational_courses cc join public.operational_courses o
  on o.org_id=cc.org_id and o.id=cc.course_id where cc.org_id=new.org_id and cc.class_id=new.class_id;
 if c.id is null then
  new.course_pay_source_id:=null; new.course_pay_source_revision:=null;
  return new; -- No catalog assignment: existing/manual pay inputs stay intact.
 end if;
 -- An unmapped course is deliberately unpriced, even if an older meeting
 -- template supplied a pay input. Never infer prices from the displayed name.
 new.pay_kind:=coalesce(c.default_pay_kind,'regular');
 new.course_levels:=c.default_course_levels;
 new.course_pay_source_id:=c.id; new.course_pay_source_revision:=c.revision;
 if new.pay_kind='IL' and new.ends_at-new.starts_at<>interval '60 minutes' then
  raise exception 'IL meeting must be 60 minutes' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function public.apply_new_session_course_pay() from public,anon,authenticated,service_role;
-- Alphabetical order places defaults before existing session validation. Only
-- INSERT: editing a catalog cannot reprice, mutate or relabel existing pay inputs.
create trigger aa_new_session_course_pay before insert on public.sessions
 for each row execute function public.apply_new_session_course_pay();
