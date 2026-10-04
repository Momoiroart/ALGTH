-- W3 review: round labels follow date order at read time. Stored insertion
-- ordinals are legacy booking metadata, not displayed meeting numbers.
-- No history, payroll, attendance or booking mutation is needed to renumber.
create index sessions_round_read on public.sessions(org_id,class_id,round_number,starts_at,id)
 where round_number is not null;

create function public.class_round_meetings(p_class uuid,p_round integer)
returns table(id uuid,class_id uuid,teacher_id uuid,room_id uuid,starts_at timestamptz,ends_at timestamptz,
 status text,round_number integer,round_meeting_number bigint)
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); me uuid:=auth.uid(); admin boolean;
begin
 admin:=public.has_role('admin',org);
 if org is null or not (admin or public.has_role('teacher',org))
  or not public.can_read_operational_class(p_class)
  or not exists(select 1 from public.classes c where c.id=p_class and c.org_id=org) then
  raise exception 'Class unavailable' using errcode='42501';
 end if;
 if p_round is null or p_round not between 1 and 9999 then
  raise exception 'Round required' using errcode='22023';
 end if;
 return query
 with numbered as (
  select s.id,row_number() over(order by s.starts_at,s.id) as number
  from public.sessions s
  where s.org_id=org and s.class_id=p_class and s.round_number=p_round
   and s.status='scheduled' and not s.unscheduled
 )
 select s.id,s.class_id,s.teacher_id,s.room_id,s.starts_at,s.ends_at,s.status,s.round_number,n.number
 from public.sessions s left join numbered n on n.id=s.id
 where s.org_id=org and s.class_id=p_class and s.round_number=p_round
  -- Rank BEFORE this filter: a teacher sees their own meetings with the same
  -- numbers as admin, never another teacher's meeting details.
  and (admin or s.teacher_id=me);
end $$;
revoke all on function public.class_round_meetings(uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.class_round_meetings(uuid,integer) to authenticated;

-- Import undo below preserves a room referenced by a surviving class default.
-- Its run lock, teaching-report refusal, id-only audit and retry semantics stay
-- unchanged. Classes in this run are removed first, releasing their defaults.
create or replace function public.undo_migration_run(p_run uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); r import_private.migration_runs;
 v_classes integer := 0; v_rooms integer := 0; v_links integer := 0; v_people uuid[];
begin
 perform public.lock_room_schedule(v_org);
 select * into r from import_private.migration_runs where id=p_run and org_id=v_org for update;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.status<>'undone' then
  if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id
     join import_private.migration_run_items i on i.run_id=p_run and i.entity='class' and i.entity_id=s.class_id) then
   raise exception 'Run has reports' using errcode='42501'; end if;
  delete from public.classes c using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='class' and i.entity_id=c.id and c.org_id=v_org;
  get diagnostics v_classes = row_count;
  delete from public.rooms rm using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='room' and i.entity_id=rm.id and rm.org_id=v_org
    and not exists(select 1 from public.sessions s where s.room_id=rm.id)
    and not exists(select 1 from public.class_operations_details d where d.org_id=rm.org_id and d.default_room_id=rm.id);
  get diagnostics v_rooms = row_count;
  delete from public.person_refs pr using import_private.migration_run_items i
   where i.run_id=p_run and i.entity='link' and pr.org_id=v_org and pr.source_ref=i.ref and pr.person_id=i.entity_id;
  get diagnostics v_links = row_count;
 end if;
 select coalesce(array_agg(i.entity_id order by i.entity_id), '{}') into v_people
  from import_private.migration_run_items i where i.run_id=p_run and i.entity='person'
   and exists(select 1 from public.profiles p where p.id=i.entity_id and p.org_id=v_org and p.status='roster_only')
   and not exists(select 1 from import_private.migration_run_items o
     join import_private.migration_runs other on other.id=o.run_id and other.org_id=o.org_id
     where o.org_id=v_org and o.entity='person' and o.entity_id=i.entity_id and o.run_id<>p_run and other.status<>'undone')
   and not exists(select 1 from public.class_members m where m.org_id=v_org and m.student_id=i.entity_id)
   and not exists(select 1 from public.attendance a where a.org_id=v_org and a.student_id=i.entity_id);
 if r.status<>'undone' then
  update import_private.migration_runs set status='undone', updated_at=now() where id=p_run and org_id=v_org;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, auth.uid(), 'migration.run_undone', 'migration_runs', p_run::text,
   jsonb_build_object('classes', v_classes, 'rooms', v_rooms, 'links', v_links, 'people', cardinality(v_people)));
 end if;
 return jsonb_build_object('classes', v_classes, 'rooms', v_rooms, 'links', v_links, 'people', to_jsonb(v_people));
end $$;
