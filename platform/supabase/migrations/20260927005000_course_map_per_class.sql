-- The course map keeps each class's own lesson access (one row per class and lesson), so a
-- student in two classes of the same course sees each class's unlocks, not a merged view.
-- Same visibility rules as before: only the caller's own active classes, published courses
-- and versions, never hidden lessons, and no lesson content or answers.
create or replace function public.get_my_course_map() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(row_to_json(t) order by t.course_slug,t.sort_order,t.class_id),'[]'::jsonb) from (
 select l.id,l.slug,l.title,l.kind,l.course_id,c.slug course_slug,l.module_id,l.sort_order,l.content_version,l.check_ids,a.class_id,
 case when bool_or(a.state='open' and (a.open_at is null or a.open_at<=now())) then 'open' else 'locked' end access_state
 from public.lessons l join public.courses c on c.id=l.course_id join public.class_lesson_access a on a.lesson_id=l.id and a.org_id=l.org_id join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes cl on cl.id=a.class_id join public.class_courses cc on cc.class_id=a.class_id and cc.course_id=l.course_id join public.course_versions v on v.id=cc.version_id
 where public.has_role('student') and l.org_id=public.current_org() and m.student_id=auth.uid() and cl.status='active' and c.published and v.published and a.state<>'hidden'
 group by l.id,c.slug,a.class_id
 ) t
$$;
revoke all on function public.get_my_course_map() from public,anon;
grant execute on function public.get_my_course_map() to authenticated;
