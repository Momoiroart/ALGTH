-- POSN P3 lessons for the boss preview (Owner: Claude, TEAM_SETUP section 2; Relief reviews). The add-on after
-- posn-topic-modules.sql (P2): it adds the lessons P3 has built so far, each in its topic module, and puts every POSN
-- lesson at its number in the course order, exactly as the local seed has them. Lesson ids and content_version stay,
-- so progress, drafts, XP and lesson access are untouched. The new lessons get no access row: the course map shows them
-- only after a teacher or admin opens them in Classes > Lesson access (or a rerun of preview-learning.sql opens them).
-- Synthetic preview only: refuses a database marked real-data or production, a school without settings, a database
-- that has not had P2's topic modules, and POSN content other than the lessons this add-on expects; runs only with the
-- typed preview confirmation. Run as the database owner, after posn-topic-modules.sql, in ONE run that first confirms
-- the target:
--   select set_config('algth.preview_target', 'preview', true);
-- Errors are fixed text; nothing is printed. Safe to run again: the inserts skip existing rows and the update sets the
-- same values. The values are the seed's (supabase/seed/20_learning.sql); courses/posn/src/bootstrap-p3.test.ts pins
-- every line of the block. Until the Owner has run it on the preview, each P3 stage updates it; after that it is frozen.
do $p3$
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
 if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003') not between 20 and 37 then
  raise exception 'Unexpected POSN lessons' using errcode = '55000'; end if;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025640007',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2564-q7','{"en":"POSN 2564 · Question 7: find the output","th":"สอวน. 2564 ข้อ 7: หาผลลัพธ์ของโปรแกรม"}',15,'trace',50,'posn-2026-09-v1','["posn-2564-q7:0","posn-2564-q7:1"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025662006',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2566e-q6','{"en":"POSN 2566 end-of-camp paper · Question 6: find the output","th":"สอวน. 2566 สอบปลายค่าย ข้อ 6: หาผลลัพธ์ของโปรแกรม"}',10,'trace',50,'posn-2026-09-v1','["posn-2566e-q6:0","posn-2566e-q6:1"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025661004',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2566m-q4','{"en":"POSN 2566 midterm (unofficial translation) · Question 4: sets of printed letters","th":"สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 4: เซตของตัวอักษรที่พิมพ์"}',11,'trace',50,'posn-2026-09-v1','["posn-2566m-q4:0","posn-2566m-q4:1","posn-2566m-q4:2"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025671006',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2567m-q6','{"en":"POSN 2567 practice paper (unofficial) · Question 6: letters in both sets","th":"สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 6: ตัวอักษรที่อยู่ในทั้งสองเซต"}',14,'trace',50,'posn-2026-09-v1','["posn-2567m-q6:0"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025671003',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2567m-q3','{"en":"POSN 2567 practice paper (unofficial) · Question 3: the value in the box","th":"สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 3: ค่าในกรอบสี่เหลี่ยม"}',16,'trace',50,'posn-2026-09-v1','["posn-2567m-q3:0"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025671004',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2567m-q4','{"en":"POSN 2567 practice paper (unofficial) · Question 4: the loop bound in the box","th":"สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 4: ขอบเขตของลูปในกรอบสี่เหลี่ยม"}',13,'trace',50,'posn-2026-09-v1','["posn-2567m-q4:0"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025661003',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000004','posn-2566m-q3','{"en":"POSN 2566 midterm (unofficial translation) · Question 3: the line in the box","th":"สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 3: เส้นตรงในกรอบสี่เหลี่ยม"}',7,'trace',50,'posn-2026-09-v1','["posn-2566m-q3:0"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025640003',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2564-q3','{"en":"POSN 2564 · Question 3: find the output","th":"สอวน. 2564 ข้อ 3: หาผลลัพธ์ของโปรแกรม"}',18,'trace',50,'posn-2026-09-v1','["posn-2564-q3:0","posn-2564-q3:1","posn-2564-q3:2","posn-2564-q3:3","posn-2564-q3:4","posn-2564-q3:5"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025640004',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2564-q4','{"en":"POSN 2564 · Question 4: find the output","th":"สอวน. 2564 ข้อ 4: หาผลลัพธ์ของโปรแกรม"}',24,'trace',50,'posn-2026-09-v1','["posn-2564-q4:0","posn-2564-q4:1","posn-2564-q4:2","posn-2564-q4:3","posn-2564-q4:4","posn-2564-q4:5"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025650003',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2565-q3','{"en":"POSN 2565 · Question 3: find the output","th":"สอวน. 2565 ข้อ 3: หาผลลัพธ์ของโปรแกรม"}',34,'trace',50,'posn-2026-09-v1','["posn-2565-q3:0","posn-2565-q3:1","posn-2565-q3:2","posn-2565-q3:3","posn-2565-q3:4","posn-2565-q3:5","posn-2565-q3:6","posn-2565-q3:7"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025610005',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2561-q5','{"en":"POSN 2561 · Question 5: find the output","th":"สอวน. 2561 ข้อ 5: หาผลลัพธ์ของโปรแกรม"}',20,'trace',50,'posn-2026-09-v1','["posn-2561-q5:0","posn-2561-q5:1","posn-2561-q5:2","posn-2561-q5:3","posn-2561-q5:4"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025661002',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2566m-q2','{"en":"POSN 2566 midterm (unofficial translation) · Question 2: the printed matrix","th":"สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 2: เมทริกซ์ที่พิมพ์ออกมา"}',26,'trace',50,'posn-2026-09-v1','["posn-2566m-q2:0","posn-2566m-q2:1"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025671009',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2567m-q9','{"en":"POSN 2567 practice paper (unofficial) · Question 9: the determinant of the printed matrix","th":"สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 9: ดีเทอร์มิแนนต์ของเมทริกซ์ที่พิมพ์ออกมา"}',30,'trace',50,'posn-2026-09-v1','["posn-2567m-q9:0"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025671005',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2567m-q5','{"en":"POSN 2567 practice paper (unofficial) · Question 5: the square of letters","th":"สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 5: กลุ่มตัวอักษรสี่เหลี่ยม"}',28,'trace',50,'posn-2026-09-v1','["posn-2567m-q5:0","posn-2567m-q5:1"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025661001',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2566m-q1','{"en":"POSN 2566 midterm (unofficial translation) · Question 1: the product of the printed matrices","th":"สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 1: ผลคูณของเมทริกซ์ที่พิมพ์ออกมา"}',35,'trace',50,'posn-2026-09-v1','["posn-2566m-q1:0","posn-2566m-q1:1","posn-2566m-q1:2","posn-2566m-q1:3"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025671008',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2567m-q8','{"en":"POSN 2567 practice paper (unofficial) · Question 8: the inner loop’s bound in the box","th":"สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 8: ขอบเขตของลูปในในกรอบสี่เหลี่ยม"}',36,'trace',50,'posn-2026-09-v1','["posn-2567m-q8:0"]') on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025620003',v_org,'d1000000-0000-4000-8000-000000000003','e1310000-0000-4000-8000-000000000005','posn-2562-q3','{"en":"POSN 2562 · Question 3: three boxes for a triangle of letters","th":"สอวน. 2562 ข้อ 3: เติมค่า 3 กรอบให้พิมพ์สามเหลี่ยมตัวอักษร"}',21,'trace',50,'posn-2026-09-v1','["posn-2562-q3:0","posn-2562-q3:1"]') on conflict do nothing;
 update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values
   ('f1300000-0000-4000-8000-000025600001'::uuid,'posn-2560-q1','e1310000-0000-4000-8000-000000000004'::uuid,1),
   ('f1300000-0000-4000-8000-000025600002'::uuid,'posn-2560-q2','e1310000-0000-4000-8000-000000000004'::uuid,2),
   ('f1300000-0000-4000-8000-000025600003'::uuid,'posn-2560-q3','e1310000-0000-4000-8000-000000000004'::uuid,3),
   ('f1300000-0000-4000-8000-000025620002'::uuid,'posn-2562-q2','e1310000-0000-4000-8000-000000000004'::uuid,4),
   ('f1300000-0000-4000-8000-000025671001'::uuid,'posn-2567m-q1','e1310000-0000-4000-8000-000000000004'::uuid,5),
   ('f1300000-0000-4000-8000-000025600009'::uuid,'posn-2560-q9','e1310000-0000-4000-8000-000000000004'::uuid,6),
   ('f1300000-0000-4000-8000-000025661003'::uuid,'posn-2566m-q3','e1310000-0000-4000-8000-000000000004'::uuid,7),
   ('f1300000-0000-4000-8000-000025661007'::uuid,'posn-2566m-q7','e1310000-0000-4000-8000-000000000004'::uuid,8),
   ('f1300000-0000-4000-8000-000025640006'::uuid,'posn-2564-q6','e1310000-0000-4000-8000-000000000004'::uuid,9),
   ('f1300000-0000-4000-8000-000025662006'::uuid,'posn-2566e-q6','e1310000-0000-4000-8000-000000000004'::uuid,10),
   ('f1300000-0000-4000-8000-000025661004'::uuid,'posn-2566m-q4','e1310000-0000-4000-8000-000000000004'::uuid,11),
   ('f1300000-0000-4000-8000-000025661006'::uuid,'posn-2566m-q6','e1310000-0000-4000-8000-000000000004'::uuid,12),
   ('f1300000-0000-4000-8000-000025671004'::uuid,'posn-2567m-q4','e1310000-0000-4000-8000-000000000004'::uuid,13),
   ('f1300000-0000-4000-8000-000025671006'::uuid,'posn-2567m-q6','e1310000-0000-4000-8000-000000000004'::uuid,14),
   ('f1300000-0000-4000-8000-000025640007'::uuid,'posn-2564-q7','e1310000-0000-4000-8000-000000000004'::uuid,15),
   ('f1300000-0000-4000-8000-000025671003'::uuid,'posn-2567m-q3','e1310000-0000-4000-8000-000000000004'::uuid,16),
   ('f1300000-0000-4000-8000-000025640001'::uuid,'posn-2564-q1','e1310000-0000-4000-8000-000000000005'::uuid,17),
   ('f1300000-0000-4000-8000-000025640003'::uuid,'posn-2564-q3','e1310000-0000-4000-8000-000000000005'::uuid,18),
   ('f1300000-0000-4000-8000-000025650009'::uuid,'posn-2565-q9','e1310000-0000-4000-8000-000000000005'::uuid,19),
   ('f1300000-0000-4000-8000-000025610005'::uuid,'posn-2561-q5','e1310000-0000-4000-8000-000000000005'::uuid,20),
   ('f1300000-0000-4000-8000-000025620003'::uuid,'posn-2562-q3','e1310000-0000-4000-8000-000000000005'::uuid,21),
   ('f1300000-0000-4000-8000-000025620008'::uuid,'posn-2562-q8','e1310000-0000-4000-8000-000000000005'::uuid,22),
   ('f1300000-0000-4000-8000-000025630002'::uuid,'posn-2563-q2','e1310000-0000-4000-8000-000000000005'::uuid,23),
   ('f1300000-0000-4000-8000-000025640004'::uuid,'posn-2564-q4','e1310000-0000-4000-8000-000000000005'::uuid,24),
   ('f1300000-0000-4000-8000-000025650001'::uuid,'posn-2565-q1','e1310000-0000-4000-8000-000000000005'::uuid,25),
   ('f1300000-0000-4000-8000-000025661002'::uuid,'posn-2566m-q2','e1310000-0000-4000-8000-000000000005'::uuid,26),
   ('f1300000-0000-4000-8000-000025661005'::uuid,'posn-2566m-q5','e1310000-0000-4000-8000-000000000005'::uuid,27),
   ('f1300000-0000-4000-8000-000025671005'::uuid,'posn-2567m-q5','e1310000-0000-4000-8000-000000000005'::uuid,28),
   ('f1300000-0000-4000-8000-000025671007'::uuid,'posn-2567m-q7','e1310000-0000-4000-8000-000000000005'::uuid,29),
   ('f1300000-0000-4000-8000-000025671009'::uuid,'posn-2567m-q9','e1310000-0000-4000-8000-000000000005'::uuid,30),
   ('f1300000-0000-4000-8000-000025600004'::uuid,'posn-2560-q4','e1310000-0000-4000-8000-000000000005'::uuid,31),
   ('f1300000-0000-4000-8000-000025630003'::uuid,'posn-2563-q3','e1310000-0000-4000-8000-000000000005'::uuid,32),
   ('f1300000-0000-4000-8000-000025650002'::uuid,'posn-2565-q2','e1310000-0000-4000-8000-000000000005'::uuid,33),
   ('f1300000-0000-4000-8000-000025650003'::uuid,'posn-2565-q3','e1310000-0000-4000-8000-000000000005'::uuid,34),
   ('f1300000-0000-4000-8000-000025661001'::uuid,'posn-2566m-q1','e1310000-0000-4000-8000-000000000005'::uuid,35),
   ('f1300000-0000-4000-8000-000025671008'::uuid,'posn-2567m-q8','e1310000-0000-4000-8000-000000000005'::uuid,36),
   ('f1300000-0000-4000-8000-000025640002'::uuid,'posn-2564-q2','e1310000-0000-4000-8000-000000000006'::uuid,37)
 ) as v(id,slug,module_id,sort_order) where lessons.org_id=v_org and lessons.id=v.id and lessons.slug=v.slug;
 get diagnostics v_moved = row_count;
 if v_moved <> 37 or (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003') <> 37 then
  raise exception 'Lessons not in order' using errcode = '55000'; end if;
end $p3$;
