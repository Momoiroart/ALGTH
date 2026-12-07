-- Mars Academy M1L3 "Initial arrangement and planning" (CP4; SCOPE-MARS §3.6 M1 L03, §9-10 CP4).
-- ADDITIVE and post-CP3: it only inserts the third Mars M1 lesson row; it does not change 20261207090000 or
-- 20261207100000, the open-access predicate, MARS_M1_VERSION, or any HKICO/CK content. mars-m1l3 joins the other two
-- Mars lessons as a signed-in same-org lesson that opens without a class, while its open_to_org_version equals its
-- content_version. The course content version stays v2 (Director decision on CP3, 2026-12-07) so CP2/CP3 evidence and
-- HKICO/M1L1/M1L2 gating stay stable; a v3 bump would have to move ALL Mars M1 lessons' flags in one migration.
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
  -- M1L3 "Initial arrangement and planning": one check per mission (posn/src/mars/m1l3.ts marsCheckIds), so
  -- complete_lesson awards only after a recorded run that passed all five. sort_order 3 keeps it last in the module.
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled, open_to_org_version)
  values
   ('f3000000-0000-4000-8000-000000000003', v_org, v_course, v_module, 'mars-m1l3', '{"en":"Initial arrangement and planning: Plan the Route","th":"การจัดวางและวางแผนเริ่มต้น: วางแผนเส้นทาง"}', 3, 'mars', 50, 'mars-m1-2026-12-v2',
    '["arrange-north","plan-two-turns","plan-long","plan-fix","build-plan"]', true, 'mars-m1-2026-12-v2')
  on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order, kind = excluded.kind, content_version = excluded.content_version,
    check_ids = excluded.check_ids, completion_enabled = excluded.completion_enabled, open_to_org_version = excluded.open_to_org_version;
end $$;
