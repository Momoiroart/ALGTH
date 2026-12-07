-- Mars Academy M1L2 "Loops" (CP3; Owner #11777 recommend Q2=A: L02 Loops on the existing Blockly repeat idea).
-- ADDITIVE and post-CP2: it only inserts the second Mars M1 lesson row; it does not change 20261207090000, the scoped
-- open-access predicate, or any HKICO/CK content. Applied after the CP2 migration, mars-m1l2 joins mars-m1l1 as a
-- signed-in same-org lesson that opens without a class, while its open_to_org_version equals its content_version.
--
-- VERSION PLAN (see m1l2.migration.test.ts and the CP3 notes):
--  * Recommended (this draft): keep the course content version at v2. The lesson row's content_version and
--    open_to_org_version are both 'mars-m1-2026-12-v2', matching MARS_M1_VERSION in courses/posn/src/mars/m1l1.ts and
--    the contentVersion the Mars player records, so no CP2 evidence is invalidated and HKICO gating is untouched.
--  * Alternative (only if the lesson content itself later changes): bump MARS_M1_VERSION to 'mars-m1-2026-12-v3' in
--    m1l1.ts AND set content_version + open_to_org_version to v3 for BOTH mars-m1l1 and mars-m1l2 in one migration, so
--    the two lessons never disagree on the open flag. A bump alone (without moving both flags) re-closes the lesson,
--    as mars_open_access.test.sql line 46 already proves.
do $$
declare
  v_org uuid;
  v_course uuid := 'd1000000-0000-4000-8000-000000000030';
  v_module uuid := 'e3000000-0000-4000-8000-000000000001';
begin
  select id into v_org from public.orgs order by created_at limit 1;
  if v_org is null then return; end if;
  -- The Mars course and module 1 already exist from the CP2 seed; this keeps the insert self-contained on a fresh DB.
  insert into public.courses(id, org_id, slug, title, published)
  values(v_course, v_org, 'mars', '{"en":"Mars Academy","th":"Mars Academy"}', true)
  on conflict (id) do nothing;
  insert into public.modules(id, org_id, course_id, slug, title, sort_order)
  values(v_module, v_org, v_course, 'mars-m1', '{"en":"Module 1 · Introduction","th":"โมดูล 1 · เริ่มต้น"}', 1)
  on conflict (id) do nothing;
  -- M1L2 "Loops": one check per mission (posn/src/mars/m1l2.ts marsCheckIds), so complete_lesson awards only after a
  -- recorded run that passed all five. sort_order 2 keeps it after M1L1 in the module.
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled, open_to_org_version)
  values
   ('f3000000-0000-4000-8000-000000000002', v_org, v_course, v_module, 'mars-m1l2', '{"en":"Loops: Power the Panels","th":"ลูป: เปิดพลังแผงโซลาร์"}', 2, 'mars', 50, 'mars-m1-2026-12-v2',
    '["repeat-straight","repeat-turn","repeat-count","repeat-fix","build-loops"]', true, 'mars-m1-2026-12-v2')
  on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order, kind = excluded.kind, content_version = excluded.content_version,
    check_ids = excluded.check_ids, completion_enabled = excluded.completion_enabled, open_to_org_version = excluded.open_to_org_version;
end $$;
