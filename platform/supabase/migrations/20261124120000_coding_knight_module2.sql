-- Coding Knight Module 2: The Frost Peaks (Lessons 6, 7, 8; kind 'grid', 12 stages each).
-- Idempotent across local and preview DBs.
do $$
declare
  v_org_id uuid;
  v_course_id uuid := 'd1000000-0000-4000-8000-000000000009';
  v_mod2_id uuid := 'e1900000-0000-4000-8000-000000000002';
begin
  select id into v_org_id from public.orgs order by created_at limit 1;
  if v_org_id is null then
    return;
  end if;

  -- 1. Module 2: The Frost Peaks
  insert into public.modules(id, org_id, course_id, slug, title, sort_order)
  values(v_mod2_id, v_org_id, v_course_id, 'ck-level-2', '{"en":"Module 2 · The Frost Peaks","th":"โมดูล 2 · ยอดเขาหิมะ"}', 2)
  on conflict (id) do update set org_id = excluded.org_id, slug = excluded.slug, title = excluded.title, sort_order = excluded.sort_order;

  -- 2. Lesson 6: Snowy peaks (12 stages)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000106', v_org_id, v_course_id, v_mod2_id,
    'ck-l6', '{"en":"Level 6 · Snowy peaks","th":"ด่านที่ 6 · ยอดเขาหิมะ"}', 1, 'grid', 50,
    'ck-l6-2026-11-v1', '["ck6-t1","ck6-t2","ck6-t3","ck6-t4","ck6-t5","ck6-t6","ck6-t7","ck6-t8","ck6-t9","ck6-t10","ck6-t11","ck6-t12"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 3. Lesson 7: The castle of keys (12 stages)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000107', v_org_id, v_course_id, v_mod2_id,
    'ck-l7', '{"en":"Level 7 · The castle of keys","th":"ด่านที่ 7 · ปราสาทแห่งกุญแจ"}', 2, 'grid', 50,
    'ck-l7-2026-11-v1', '["ck7-t1","ck7-t2","ck7-t3","ck7-t4","ck7-t5","ck7-t6","ck7-t7","ck7-t8","ck7-t9","ck7-t10","ck7-t11","ck7-t12"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 4. Lesson 8: The dragon tower (12 stages)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000108', v_org_id, v_course_id, v_mod2_id,
    'ck-l8', '{"en":"Level 8 · The dragon tower","th":"ด่านที่ 8 · หอคอยมังกร"}', 3, 'grid', 50,
    'ck-l8-2026-11-v1', '["ck8-t1","ck8-t2","ck8-t3","ck8-t4","ck8-t5","ck8-t6","ck8-t7","ck8-t8","ck8-t9","ck8-t10","ck8-t11","ck8-t12"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 5. Open access for classes that have Coding Knight
  insert into public.class_lesson_access(org_id, class_id, course_id, lesson_id, state)
  select c.org_id, c.id, l.course_id, l.id, 'open'
  from public.classes c
  cross join public.lessons l
  where l.id in ('f1900000-0000-4000-8000-000000000106', 'f1900000-0000-4000-8000-000000000107', 'f1900000-0000-4000-8000-000000000108')
    and exists (select 1 from public.class_courses cc where cc.class_id = c.id and cc.course_id = v_course_id)
  on conflict (org_id, class_id, lesson_id) do update set state = 'open';
end $$;
