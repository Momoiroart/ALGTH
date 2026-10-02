-- POSN P2 topic modules for the boss preview (Owner: Claude, TEAM_SETUP section 2; Relief reviews). An add-on to
-- content.sql, which stays as it was run (its header: later course content comes as versioned add-on scripts): it
-- gives a database loaded by content.sql the units the local seed now has. It adds the three topic modules, moves the 20
-- POSN lessons into them in the P1 ledger's order (Loops 1-9, Nested loops and patterns 10-19, Arrays and strings 20),
-- then deletes the seven paper units once they are empty. Lesson ids and content_version stay, so progress, drafts,
-- XP and lesson access are untouched (all keyed by lesson id); class pins and accounts are not touched.
-- Synthetic preview only: refuses a database marked real-data or production, a school without settings, and POSN
-- content other than content.sql's 20 lessons on posn-2026-09-v1; runs only with the typed preview confirmation.
-- Run as the database owner, after content.sql, in ONE run that first confirms the target:
--   select set_config('algth.preview_target', 'preview', true);
-- Errors are fixed text; nothing is printed. Safe to run again: the module inserts skip existing rows, the update sets
-- the same values, and the delete then finds no paper unit. The values are the seed's (supabase/seed/20_learning.sql);
-- courses/posn/src/bootstrap-topics.test.ts pins every line of the block.
do $topics$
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
 if not exists (select 1 from public.courses c where c.id = 'd1000000-0000-4000-8000-000000000003' and c.org_id = v_org and c.slug = 'posn')
  or (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003') <> 20
  or exists (select 1 from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003' and l.content_version <> 'posn-2026-09-v1') then
  raise exception 'Content not loaded' using errcode = '55000'; end if;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1310000-0000-4000-8000-000000000004',v_org,'d1000000-0000-4000-8000-000000000003','posn-loops','{"en":"POSN · Loops","th":"สอวน. · ลูป"}',140) on conflict do nothing;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1310000-0000-4000-8000-000000000005',v_org,'d1000000-0000-4000-8000-000000000003','posn-nested-loops','{"en":"POSN · Nested loops and patterns","th":"สอวน. · ลูปซ้อนและรูปแบบ"}',150) on conflict do nothing;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1310000-0000-4000-8000-000000000006',v_org,'d1000000-0000-4000-8000-000000000003','posn-arrays-strings','{"en":"POSN · Arrays and strings","th":"สอวน. · อาร์เรย์และสตริง"}',160) on conflict do nothing;
 update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values
   ('f1300000-0000-4000-8000-000025600001'::uuid,'posn-2560-q1','e1310000-0000-4000-8000-000000000004'::uuid,1),
   ('f1300000-0000-4000-8000-000025600002'::uuid,'posn-2560-q2','e1310000-0000-4000-8000-000000000004'::uuid,2),
   ('f1300000-0000-4000-8000-000025600003'::uuid,'posn-2560-q3','e1310000-0000-4000-8000-000000000004'::uuid,3),
   ('f1300000-0000-4000-8000-000025620002'::uuid,'posn-2562-q2','e1310000-0000-4000-8000-000000000004'::uuid,4),
   ('f1300000-0000-4000-8000-000025671001'::uuid,'posn-2567m-q1','e1310000-0000-4000-8000-000000000004'::uuid,5),
   ('f1300000-0000-4000-8000-000025600009'::uuid,'posn-2560-q9','e1310000-0000-4000-8000-000000000004'::uuid,6),
   ('f1300000-0000-4000-8000-000025661007'::uuid,'posn-2566m-q7','e1310000-0000-4000-8000-000000000004'::uuid,7),
   ('f1300000-0000-4000-8000-000025640006'::uuid,'posn-2564-q6','e1310000-0000-4000-8000-000000000004'::uuid,8),
   ('f1300000-0000-4000-8000-000025661006'::uuid,'posn-2566m-q6','e1310000-0000-4000-8000-000000000004'::uuid,9),
   ('f1300000-0000-4000-8000-000025640001'::uuid,'posn-2564-q1','e1310000-0000-4000-8000-000000000005'::uuid,10),
   ('f1300000-0000-4000-8000-000025650009'::uuid,'posn-2565-q9','e1310000-0000-4000-8000-000000000005'::uuid,11),
   ('f1300000-0000-4000-8000-000025620008'::uuid,'posn-2562-q8','e1310000-0000-4000-8000-000000000005'::uuid,12),
   ('f1300000-0000-4000-8000-000025630002'::uuid,'posn-2563-q2','e1310000-0000-4000-8000-000000000005'::uuid,13),
   ('f1300000-0000-4000-8000-000025650001'::uuid,'posn-2565-q1','e1310000-0000-4000-8000-000000000005'::uuid,14),
   ('f1300000-0000-4000-8000-000025661005'::uuid,'posn-2566m-q5','e1310000-0000-4000-8000-000000000005'::uuid,15),
   ('f1300000-0000-4000-8000-000025671007'::uuid,'posn-2567m-q7','e1310000-0000-4000-8000-000000000005'::uuid,16),
   ('f1300000-0000-4000-8000-000025600004'::uuid,'posn-2560-q4','e1310000-0000-4000-8000-000000000005'::uuid,17),
   ('f1300000-0000-4000-8000-000025630003'::uuid,'posn-2563-q3','e1310000-0000-4000-8000-000000000005'::uuid,18),
   ('f1300000-0000-4000-8000-000025650002'::uuid,'posn-2565-q2','e1310000-0000-4000-8000-000000000005'::uuid,19),
   ('f1300000-0000-4000-8000-000025640002'::uuid,'posn-2564-q2','e1310000-0000-4000-8000-000000000006'::uuid,20)
 ) as v(id,slug,module_id,sort_order) where lessons.org_id=v_org and lessons.id=v.id and lessons.slug=v.slug;
 get diagnostics v_moved = row_count;
 if v_moved <> 20 then
  raise exception 'Lessons not moved' using errcode = '55000'; end if;
 delete from public.modules m where m.org_id=v_org and m.course_id='d1000000-0000-4000-8000-000000000003' and m.id in (
   'e1300000-0000-4000-8000-000000002560',
   'e1300000-0000-4000-8000-000000002562',
   'e1300000-0000-4000-8000-000000025671',
   'e1300000-0000-4000-8000-000000002564',
   'e1300000-0000-4000-8000-000000002565',
   'e1300000-0000-4000-8000-000000025661',
   'e1300000-0000-4000-8000-000000002563'
 ) and not exists (select 1 from public.lessons l where l.module_id=m.id);
 if (select count(*) from public.modules m where m.org_id = v_org and m.course_id = 'd1000000-0000-4000-8000-000000000003') <> 3 then
  raise exception 'Units not replaced' using errcode = '55000'; end if;
end $topics$;
