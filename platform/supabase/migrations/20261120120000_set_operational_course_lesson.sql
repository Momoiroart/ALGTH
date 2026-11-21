-- T1 P4·C (GPT, 20 Nov; target AUTO-APPROVED 12:05): the admin links a sold (operational) course to the lesson course
-- it teaches, so the class setup wizard shows ONE course. A small audited RPC of its own, beside save_operational_course
-- (which keeps its name/kind/teachers job), with the same rules: admin only, same school, the catalog lock, revision
-- check (a lost reply can be retried), one audit row. The lesson course must be published and have lessons.
create function public.set_operational_course_lesson(p_course uuid, p_revision bigint, p_lesson_course uuid)
returns public.operational_courses language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.operational_courses; saved public.operational_courses;
begin
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_course is null or p_revision is null or p_revision<1 then raise exception 'Invalid course' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 select * into old from public.operational_courses where org_id=org and id=p_course for update;
 if not found then raise exception 'Course unavailable' using errcode='42501'; end if;
 -- Same request again after a lost reply: nothing to do.
 if old.lesson_course_id is not distinct from p_lesson_course then return old; end if;
 if old.revision<>p_revision then raise exception 'Course changed' using errcode='40001'; end if;
 if p_lesson_course is not null and not exists(select 1 from public.courses c where c.org_id=org and c.id=p_lesson_course
  and c.published and exists(select 1 from public.lessons l where l.org_id=org and l.course_id=c.id)) then
  raise exception 'Lesson course unavailable' using errcode='22023'; end if;
 update public.operational_courses set lesson_course_id=p_lesson_course, revision=revision+1, updated_at=now()
  where org_id=org and id=p_course returning * into saved;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),'set_operational_course_lesson','operational_courses',p_course::text,
  jsonb_build_object('revision',saved.revision,'lesson_course',p_lesson_course,'previous_lesson_course',old.lesson_course_id));
 return saved;
end $$;
revoke all on function public.set_operational_course_lesson(uuid,bigint,uuid) from public,anon,authenticated,service_role;
grant execute on function public.set_operational_course_lesson(uuid,bigint,uuid) to authenticated;
