-- Teachers see only whether a pupil in their own class has a verified parent link.
create function public.teacher_parent_link_status(p_class uuid)
returns table(student_id uuid, linked boolean)
language sql stable security definer set search_path = pg_catalog as $$
  select m.student_id, exists (
    select 1 from public.guardian_links g
    where g.org_id = m.org_id and g.student_id = m.student_id and g.verified_at is not null
  )
  from public.class_members m
  where m.class_id = p_class and m.org_id = public.current_org()
    and public.has_role('teacher') and public.teaches_class(p_class);
$$;
revoke all on function public.teacher_parent_link_status(uuid) from public, anon, authenticated;
grant execute on function public.teacher_parent_link_status(uuid) to authenticated;
