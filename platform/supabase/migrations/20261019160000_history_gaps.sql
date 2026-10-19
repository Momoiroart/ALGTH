-- History gaps before Admin v2 (Relief research 19 Oct, 01-current-admin-audit.md §4; Owner pick "Close history gaps
-- first"). Nothing here changes how a screen reads or writes: removing a pupil from a class still deletes the roster row,
-- but the membership is archived first, and class edits, lesson access and course assignment leave audit rows. Audit
-- details carry IDs, states and class labels only (rule 23; class names never hold a child's name, rule 12).
-- Audit rows come from signed-in users' own writes only: the service-role functions (imports, class setup, the purge)
-- already write one audit row per call (Relief 20:07: the import contract). Erasure wins over history (Owner, 19 Oct): a
-- purged person's roster history goes with them, and the archive writes nothing for a pupil who no longer exists.

-- 1. Roster archive: who was in which class, from when to when.
create table public.class_member_history (
 id bigint generated always as identity primary key,
 org_id uuid not null, class_id uuid not null, student_id uuid not null,
 joined_at timestamptz not null, left_at timestamptz not null default now(), left_by uuid,
 -- Erasure (rule 31): the history of a purged pupil is deleted with the profile. No link to the class, so a deleted
 -- class keeps its history.
 foreign key (org_id, student_id) references public.profiles(org_id, id) on delete cascade
);
create index class_member_history_class on public.class_member_history(org_id, class_id, left_at desc);
create index class_member_history_student on public.class_member_history(org_id, student_id, left_at desc);
alter table public.class_member_history enable row level security;
revoke all on public.class_member_history from public, anon, authenticated, service_role;
grant select on public.class_member_history to authenticated;
create policy class_member_history_admin_read on public.class_member_history for select to authenticated
 using (org_id = public.current_org() and public.has_role('admin', org_id));

-- A list of IDs for an audit detail, or only its count past 200 (audit_log detail is capped at 32 KB).
create function public.audit_id_list(p_key text, p_ids uuid[]) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select case when cardinality(p_ids) <= 200 then jsonb_build_object(p_key, to_jsonb(p_ids), 'count', cardinality(p_ids))
  else jsonb_build_object('count', cardinality(p_ids)) end
$$;
revoke all on function public.audit_id_list(text, uuid[]) from public, anon, authenticated, service_role;

-- 2. Roster changes, one audit row per class and statement (a class setup adding 25 pupils is one row).
create function public.audit_class_members_added() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if auth.uid() is null then return null; end if; -- a service path (import, setup, purge) writes its own audit row
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  select a.org_id, auth.uid(), 'class_member.added', 'classes', a.class_id::text, public.audit_id_list('student_ids', array_agg(a.student_id order by a.student_id))
  from added a group by a.org_id, a.class_id;
 return null;
end $$;
revoke all on function public.audit_class_members_added() from public, anon, authenticated, service_role;
create trigger audit_class_members_added after insert on public.class_members
 referencing new table as added for each statement execute function public.audit_class_members_added();

create function public.archive_class_members() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 -- In a purge the profile is already gone when its roster rows cascade: nothing is archived or audited for that pupil.
 insert into public.class_member_history(org_id, class_id, student_id, joined_at, left_by)
  select g.org_id, g.class_id, g.student_id, g.joined_at, auth.uid() from gone g
  where exists (select 1 from public.profiles p where p.org_id = g.org_id and p.id = g.student_id);
 if auth.uid() is null then return null; end if;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  select g.org_id, auth.uid(), 'class_member.removed', 'classes', g.class_id::text, public.audit_id_list('student_ids', array_agg(g.student_id order by g.student_id))
  from gone g where exists (select 1 from public.profiles p where p.org_id = g.org_id and p.id = g.student_id)
  group by g.org_id, g.class_id;
 return null;
end $$;
revoke all on function public.archive_class_members() from public, anon, authenticated, service_role;
create trigger archive_class_members after delete on public.class_members
 referencing old table as gone for each statement execute function public.archive_class_members();

-- 3. Class rows: created, deleted, and every change to these columns with before/after. learning_platform keeps its
-- own audit (audit_class_platform).
create function public.audit_class_change() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare col text; changed jsonb := '{}'; o jsonb; n jsonb;
begin
 if auth.uid() is null then return null; end if; -- a service path (import, setup, purge) writes its own audit row
 if tg_op = 'INSERT' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (new.org_id, auth.uid(), 'class.created', 'classes', new.id::text, jsonb_build_object('status', new.status));
  return null;
 end if;
 if tg_op = 'DELETE' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (old.org_id, auth.uid(), 'class.deleted', 'classes', old.id::text, jsonb_build_object('status', old.status));
  return null;
 end if;
 o := to_jsonb(old); n := to_jsonb(new);
 foreach col in array array['name','code','branch','teacher_id','status','starts_on','ends_on','weekly_pattern'] loop
  if o->col is distinct from n->col then
   changed := changed || jsonb_build_object(col, jsonb_build_object('from', o->col, 'to', n->col));
  end if;
 end loop;
 if changed <> '{}' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (new.org_id, auth.uid(), 'class.updated', 'classes', new.id::text, jsonb_build_object('changed', changed));
 end if;
 return null;
end $$;
revoke all on function public.audit_class_change() from public, anon, authenticated, service_role;
create trigger audit_class_change after insert or update or delete on public.classes
 for each row execute function public.audit_class_change();

-- 4. Lesson access: one row per class and statement, each lesson with its state before and after (capped at 200).
create function public.audit_lesson_access_rows(p_rows jsonb, p_action text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if auth.uid() is null then return; end if; -- a service path writes its own audit row
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  select (r->>'org_id')::uuid, auth.uid(), p_action, 'classes', r->>'class_id',
   case when count(*) <= 200 then jsonb_build_object('lessons', jsonb_agg(r->'lesson' order by r->'lesson'->>'lesson_id'), 'count', count(*))
    else jsonb_build_object('count', count(*)) end
  from jsonb_array_elements(p_rows) r group by r->>'org_id', r->>'class_id';
end $$;
revoke all on function public.audit_lesson_access_rows(jsonb, text) from public, anon, authenticated, service_role;

create function public.audit_lesson_access_added() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.audit_lesson_access_rows(coalesce((select jsonb_agg(jsonb_build_object('org_id', a.org_id, 'class_id', a.class_id,
  'lesson', jsonb_build_object('lesson_id', a.lesson_id, 'to', a.state))) from added a), '[]'), 'lesson_access.added');
 return null;
end $$;
create function public.audit_lesson_access_changed() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.audit_lesson_access_rows(coalesce((select jsonb_agg(jsonb_build_object('org_id', n.org_id, 'class_id', n.class_id,
  'lesson', jsonb_build_object('lesson_id', n.lesson_id, 'from', o.state, 'to', n.state)))
  from after_rows n join before_rows o on o.org_id = n.org_id and o.class_id = n.class_id and o.lesson_id = n.lesson_id
  where o.state is distinct from n.state or o.open_at is distinct from n.open_at), '[]'), 'lesson_access.changed');
 return null;
end $$;
create function public.audit_lesson_access_removed() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.audit_lesson_access_rows(coalesce((select jsonb_agg(jsonb_build_object('org_id', g.org_id, 'class_id', g.class_id,
  'lesson', jsonb_build_object('lesson_id', g.lesson_id, 'from', g.state))) from gone g), '[]'), 'lesson_access.removed');
 return null;
end $$;
revoke all on function public.audit_lesson_access_added() from public, anon, authenticated, service_role;
revoke all on function public.audit_lesson_access_changed() from public, anon, authenticated, service_role;
revoke all on function public.audit_lesson_access_removed() from public, anon, authenticated, service_role;
create trigger audit_lesson_access_added after insert on public.class_lesson_access
 referencing new table as added for each statement execute function public.audit_lesson_access_added();
create trigger audit_lesson_access_changed after update on public.class_lesson_access
 referencing old table as before_rows new table as after_rows for each statement execute function public.audit_lesson_access_changed();
create trigger audit_lesson_access_removed after delete on public.class_lesson_access
 referencing old table as gone for each statement execute function public.audit_lesson_access_removed();

-- 5. Course assignment: learning courses (class_courses, with the version) and operational courses.
create function public.audit_class_course() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if auth.uid() is null then return null; end if; -- a service path (import, setup, purge) writes its own audit row
 if tg_op = 'INSERT' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (new.org_id, auth.uid(), 'class_course.added', 'classes', new.class_id::text, jsonb_build_object('course_id', new.course_id, 'version_id', new.version_id));
 elsif tg_op = 'DELETE' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (old.org_id, auth.uid(), 'class_course.removed', 'classes', old.class_id::text, jsonb_build_object('course_id', old.course_id, 'version_id', old.version_id));
 elsif old.version_id is distinct from new.version_id or old.course_id is distinct from new.course_id then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (new.org_id, auth.uid(), 'class_course.changed', 'classes', new.class_id::text,
    jsonb_build_object('course_id', jsonb_build_object('from', old.course_id, 'to', new.course_id), 'version_id', jsonb_build_object('from', old.version_id, 'to', new.version_id)));
 end if;
 return null;
end $$;
revoke all on function public.audit_class_course() from public, anon, authenticated, service_role;
create trigger audit_class_course after insert or update or delete on public.class_courses
 for each row execute function public.audit_class_course();

create function public.audit_class_operational_course() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if auth.uid() is null then return null; end if; -- a service path (import, setup, purge) writes its own audit row
 if tg_op = 'INSERT' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (new.org_id, auth.uid(), 'class_operational_course.set', 'classes', new.class_id::text, jsonb_build_object('course_id', new.course_id));
 elsif tg_op = 'DELETE' then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (old.org_id, auth.uid(), 'class_operational_course.removed', 'classes', old.class_id::text, jsonb_build_object('course_id', old.course_id));
 elsif old.course_id is distinct from new.course_id then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
   values (new.org_id, auth.uid(), 'class_operational_course.changed', 'classes', new.class_id::text, jsonb_build_object('from', old.course_id, 'to', new.course_id));
 end if;
 return null;
end $$;
revoke all on function public.audit_class_operational_course() from public, anon, authenticated, service_role;
create trigger audit_class_operational_course after insert or update or delete on public.class_operational_courses
 for each row execute function public.audit_class_operational_course();

-- 6. Erasure wins for payment slips too (Owner, 19 Oct): a purged parent's or pupil's slips are deleted with the profile.
-- The files are removed by the payment-slip function's orphan sweep (a storage object with no slip row); no trigger, so
-- the purge cascade stays trigger-free. reviewed_by stays a staff reference (staff are never purged by E7).
alter table slip_private.slips drop constraint slips_org_id_student_id_fkey,
 add constraint slips_org_id_student_id_fkey foreign key (org_id, student_id) references public.profiles(org_id, id) on delete cascade,
 drop constraint slips_org_id_parent_id_fkey,
 add constraint slips_org_id_parent_id_fkey foreign key (org_id, parent_id) references public.profiles(org_id, id) on delete cascade;
