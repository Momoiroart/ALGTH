-- Wave 2 / Mars M1L5. Same course, scope and version as M1L2 through M1L4.
-- The showpiece has one workspace with four required checks. Only the existing
-- complete_lesson path awards XP once per student and lesson (including retries).
do $$
declare
  v_org uuid;
  v_course uuid := 'd1000000-0000-4000-8000-000000000030';
  v_module uuid := 'e3000000-0000-4000-8000-000000000001';
begin
  select id into v_org from public.orgs order by created_at limit 1;
  if v_org is null then return; end if;
  insert into public.courses(id, org_id, slug, title, published)
  values(v_course, v_org, 'mars', '{"en":"Mars Academy","th":"Mars Academy"}', true)
  on conflict (id) do nothing;
  insert into public.modules(id, org_id, course_id, slug, title, sort_order)
  values(v_module, v_org, v_course, 'mars-m1', '{"en":"Module 1 · Introduction","th":"โมดูล 1 · เริ่มต้น"}', 1)
  on conflict (id) do nothing;
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled, open_to_org_version)
  values
   ('f3000000-0000-4000-8000-000000000005', v_org, v_course, v_module, 'mars-m1l5',
    '{"en":"Project: Mars exhibition","th":"โปรเจกต์ป้ายแนะนำตัวบนฐาน Mars"}', 5, 'mars', 50, 'mars-m1-2026-12-v2',
    '["project-plan","start-scene","repeat-effect","item-events"]', true, 'mars-m1-2026-12-v2')
  on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order, kind = excluded.kind,
    xp_reward = excluded.xp_reward, content_version = excluded.content_version, check_ids = excluded.check_ids,
    completion_enabled = excluded.completion_enabled, open_to_org_version = excluded.open_to_org_version
  where lessons.org_id = excluded.org_id and lessons.course_id = excluded.course_id
    and lessons.module_id = excluded.module_id and lessons.slug = excluded.slug;
  if not found then raise exception 'Mars M1L5 identity mismatch'; end if;
end $$;
