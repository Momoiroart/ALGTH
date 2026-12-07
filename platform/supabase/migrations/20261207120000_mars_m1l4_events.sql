-- Mars Academy M1L4 "Events" (CP5; SCOPE-MARS §3.6 M1 L04, §9-10 CP5).
-- ADDITIVE and post-CP4: it only inserts the fourth Mars M1 lesson row; it does not change 20261207090000,
-- 20261207100000 or 20261207110000, the open-access predicate, MARS_M1_VERSION, or any HKICO/CK content. mars-m1l4 joins
-- the other Mars lessons as a signed-in same-org lesson that opens without a class, while its open_to_org_version equals
-- its content_version. The course content version stays v2 (Director decision on CP3, 2026-12-07).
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
  -- M1L4 "Events": one check per mission (posn/src/mars/m1l4.ts marsCheckIds), so complete_lesson awards only after a
  -- recorded run that passed all five. sort_order 4 keeps it last in the module.
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled, open_to_org_version)
  values
   ('f3000000-0000-4000-8000-000000000004', v_org, v_course, v_module, 'mars-m1l4', '{"en":"Events: Wake the Base","th":"เหตุการณ์: ปลุกฐานให้ทำงาน"}', 4, 'mars', 50, 'mars-m1-2026-12-v2',
    '["signal-drop","signal-twice","signal-turn","signal-fix","build-events"]', true, 'mars-m1-2026-12-v2')
  on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order, kind = excluded.kind, content_version = excluded.content_version,
    check_ids = excluded.check_ids, completion_enabled = excluded.completion_enabled, open_to_org_version = excluded.open_to_org_version;
end $$;
