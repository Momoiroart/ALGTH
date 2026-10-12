-- POSN fastxpson · Python section for the boss preview (Owner 12 Oct: its own section after the C modules; Claude
-- builds, Relief reviews). The add-on after posn-p3-lessons.sql: it adds the Python modules and lessons, each at its
-- number after the 37 C lessons, exactly as the local seed has them (supabase/seed/20_learning.sql). The new lessons get
-- no access row: the course map shows them only after a teacher or admin opens them in Classes > Lesson access.
-- Synthetic preview only: refuses a database marked real-data or production, a school without settings, a database
-- without P2's topic modules or P3's 37 C lessons; runs only with the typed preview confirmation. Run as the database
-- owner, after posn-p3-lessons.sql, in ONE run that first confirms the target:
--   select set_config('algth.preview_target', 'preview', true);
-- Errors are fixed text; nothing is printed. Safe to run again: the inserts skip existing rows and the update sets the
-- same values. courses/posn/src/bootstrap-python.test.ts pins every line of the block; each new Python lesson updates it
-- until the Owner has run it on the preview.
do $py$
declare
 v_org uuid;
 v_moved int;
begin
 if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then
  raise exception 'Not confirmed for the preview' using errcode = '22023'; end if;
 if (select count(*) from public.orgs) <> 1 then
  raise exception 'Expected one school' using errcode = '55000'; end if;
 select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id;
 if v_org is null then
  raise exception 'The school has no settings' using errcode = '55000'; end if;
 if exists (select 1 from public.ops_settings s where s.org_id = v_org and s.real_data_marker is not null) then
  raise exception 'Not a preview database' using errcode = '55000'; end if;
 if not exists (select 1 from public.modules m where m.org_id = v_org and m.course_id = 'd1000000-0000-4000-8000-000000000003' and m.slug = 'posn-loops')
  or exists (select 1 from public.modules m where m.org_id = v_org and m.course_id = 'd1000000-0000-4000-8000-000000000003' and m.id::text like 'e1300000-%') then
  raise exception 'Topic modules not loaded' using errcode = '55000'; end if;
 if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003' and l.module_id::text not like 'e1320000-%') <> 37 then
  raise exception 'C lessons not loaded' using errcode = '55000'; end if;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1320000-0000-4000-8000-000000000004',v_org,'d1000000-0000-4000-8000-000000000003','posn-py-loops','{"en":"POSN Python · Loops","th":"สอวน. Python · ลูป"}',240) on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025685033',v_org,'d1000000-0000-4000-8000-000000000003','e1320000-0000-4000-8000-000000000004','posn-py2568-q33','{"en":"POSN camp 1 test 2568 · Question 33: what does it print?","th":"ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 33: โปรแกรมพิมพ์อะไร"}',38,'trace',50,'posn-2026-09-v1','["posn-py2568-q33:0","posn-py2568-q33:1"]') on conflict do nothing;
 update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values
   ('f1300000-0000-4000-8000-000025685033'::uuid,'posn-py2568-q33','e1320000-0000-4000-8000-000000000004'::uuid,38)
 ) as v(id,slug,module_id,sort_order) where lessons.org_id=v_org and lessons.id=v.id and lessons.slug=v.slug;
 get diagnostics v_moved = row_count;
 if v_moved <> 1 or (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003') <> 38 then
  raise exception 'Lessons not in order' using errcode = '55000'; end if;
end $py$;
