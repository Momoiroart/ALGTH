-- Coding Knight Module 3: Code Worksheets (Lessons 9, 10, 11, 12).
-- Idempotent across local and preview DBs.
do $$
declare
  v_org_id uuid;
  v_course_id uuid := 'd1000000-0000-4000-8000-000000000009';
  v_mod3_id uuid := 'e1900000-0000-4000-8000-000000000003';
begin
  select id into v_org_id from public.orgs order by created_at limit 1;
  if v_org_id is null then
    return;
  end if;

  -- 1. Module 3: Code Worksheets
  insert into public.modules(id, org_id, course_id, slug, title, sort_order)
  values(v_mod3_id, v_org_id, v_course_id, 'ck-level-3', '{"en":"Module 3 · Code Worksheets","th":"โมดูล 3 · ใบงานโค้ด"}', 3)
  on conflict (id) do update set org_id = excluded.org_id, slug = excluded.slug, title = excluded.title, sort_order = excluded.sort_order;

  -- 2. Lesson 9: Sort command blocks (9 steps)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000109', v_org_id, v_course_id, v_mod3_id,
    'ck-l9', '{"en":"Level 9 · Sort command blocks","th":"ด่านที่ 9 · แยกกลุ่มบล็อกคำสั่ง"}', 1, 'grid', 50,
    'ck-ws-2026-11-v1', '["hop","left","right","grow","shrink","show","repeat","wait","speed"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 3. Lesson 10: Match story scenes (4 steps)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000110', v_org_id, v_course_id, v_mod3_id,
    'ck-l10', '{"en":"Level 10 · Match story scenes","th":"ด่านที่ 10 · จับคู่คำสั่งกับฉากทั้งสี่"}', 2, 'grid', 50,
    'ck-ws-2026-11-v1', '["curtain","bridge","apple","lake"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 4. Lesson 11: Find the program (2 steps)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000111', v_org_id, v_course_id, v_mod3_id,
    'ck-l11', '{"en":"Level 11 · Find the program","th":"ด่านที่ 11 · หาโปรแกรมที่ตรงกัน"}', 3, 'grid', 50,
    'ck-ws-2026-11-v1', '["octopus","rocket"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 5. Lesson 12: Sequence finale (1 step)
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
  values(
    'f1900000-0000-4000-8000-000000000112', v_org_id, v_course_id, v_mod3_id,
    'ck-l12', '{"en":"Level 12 · Sequence finale","th":"ด่านที่ 12 · เรียงลำดับบทสรุป"}', 4, 'grid', 50,
    'ck-ws-2026-11-v1', '["finale"]', true
  )
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  -- 6. Open access for classes that have Coding Knight
  insert into public.class_lesson_access(org_id, class_id, course_id, lesson_id, state)
  select c.org_id, c.id, l.course_id, l.id, 'open'
  from public.classes c
  cross join public.lessons l
  where l.id in ('f1900000-0000-4000-8000-000000000109', 'f1900000-0000-4000-8000-000000000110', 'f1900000-0000-4000-8000-000000000111', 'f1900000-0000-4000-8000-000000000112')
    and exists (select 1 from public.class_courses cc where cc.class_id = c.id and cc.course_id = v_course_id)
  on conflict (org_id, class_id, lesson_id) do update set state = 'open';
end $$;
