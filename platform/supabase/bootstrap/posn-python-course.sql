-- POSN Python course for the boss preview (the Owner 16 Oct: POSN Python is its own course, not a section of POSN C;
-- Claude builds, Relief reviews). It replaces posn-python-lessons.sql, which was never run on the preview: it adds the
-- course, its version, its modules and its lessons with their server keys (lesson_step_keys: the step answers and
-- the code steps' cases), exactly as the local seed has them (supabase/seed/20_learning.sql). No class gets the
-- course and no lesson gets an access row: an admin pins the course to a class in Classes and opens its lessons there.
-- Synthetic preview only: refuses a database marked real-data or production, a school without settings, or one whose
-- POSN C course holds Python lessons (posn-python-lessons.sql run after all); runs only with the typed preview
-- confirmation. Safe to run again: the inserts skip existing rows and the keys are upserted. Needs migrations
-- 20261016110000 and 20261016130000 first (checked: check_code_cases and lesson_step_keys.input must exist). Run as the database owner, in ONE run that first confirms the target:
--   select set_config('algth.preview_target', 'preview', true);
-- Errors are fixed text; nothing is printed. Every line of the block comes from the seed or the P3 add-on's guards
-- (courses/posn/src/bootstrap-python.test.ts); each new Python lesson updates it until the Owner has run it.
do $pyc$
declare
 v_org uuid;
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
 if exists (select 1 from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000003' and l.slug like 'posn-py%') then
  raise exception 'Python lessons are in POSN C' using errcode = '55000'; end if;
 if to_regprocedure('public.check_code_cases(uuid,text,text,jsonb)') is null or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = to_regclass('public.lesson_step_keys') and a.attname = 'input' and not a.attisdropped) then
  raise exception 'Needs migrations 20261016110000 and 20261016130000' using errcode = '55000'; end if;
 insert into public.courses(id,org_id,slug,title,published) values('d1000000-0000-4000-8000-000000000004',v_org,'posn-python','{"en":"POSN Python","th":"สอวน. Python"}',true) on conflict do nothing;
 insert into public.course_versions(id,org_id,course_id,version,published) values('d1000000-0000-4000-8000-000000000104',v_org,'d1000000-0000-4000-8000-000000000004','posn-py-2026-10-v1',true) on conflict do nothing;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1400000-0000-4000-8000-000000000001',v_org,'d1000000-0000-4000-8000-000000000004','posn-py-values','{"en":"POSN Python · Variables, input/output and operators","th":"สอวน. Python · ตัวแปร การรับส่งข้อมูล และตัวดำเนินการ"}',210) on conflict do nothing;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1400000-0000-4000-8000-000000000004',v_org,'d1000000-0000-4000-8000-000000000004','posn-py-loops','{"en":"POSN Python · Loops","th":"สอวน. Python · ลูป"}',240) on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000101',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l1','{"en":"Boxes, text and the input surprise","th":"กล่อง ข้อความ และเรื่องแปลกของ input"}',101,'trace',50,'posn-2026-09-v1','["posn-py1-l1:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000101'::uuid and step not in ('predict','boxes','repeat','int-boxes','tile','name','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000101'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"57\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'boxes','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'repeat','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',2,false,'{}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'int-boxes','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'tile','6da88c34ba124c41f977db66a4fc5c1a951708d285c81bb0d47c3206f4c27ca8',2,false,'{"str":{"out":"","error":"TypeError: unsupported operand type(s) for +: ''int'' and ''str''"},"int":{"out":"12\n","error":null},"len":{"out":"6\n","error":null},"print":{"out":"7\n","error":"TypeError: unsupported operand type(s) for +: ''int'' and ''NoneType''"}}'::jsonb,array['int'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'name','6df8464ba2b5b42f6773d3719348cd3a864e04c132bc2992e9195eceb2e5f05f',3,false,'{}'::jsonb,'{}'::text[],array['WunWun','3','Wun!']),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'challenge','9aa465a878959c68ddaee9a778179c97505c18db6759835c680d201282c6313e',5,true,'{}'::jsonb,'{}'::text[],array['ababab','6','ab3'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000102',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l2','{"en":"Numbers: /, //, % and int()","th":"ตัวเลข: /, //, % และ int()"}',102,'trace',50,'posn-2026-09-v1','["posn-py1-l2:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000102'::uuid and step not in ('predict','three','even','negative','tile','mix','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000102'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"3.5\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'three','1eb7c54d52831bbfe8942af0b1c56b7409523a59ed6ca99c1174fef7eb32c1b5',2,false,'{}'::jsonb,array['a','b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'even','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',2,false,'{}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'negative','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'tile','a3e1f4935b0919b346c2caf4da18078a1ebaf6451eb7f7b5dc79c11629b6368c',2,false,'{"div":{"out":"3.4\n","error":null},"mod":{"out":"2\n","error":null},"floor":{"out":"3\n","error":null},"mul":{"out":"85\n","error":null}}'::jsonb,array['floor'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'mix','9020a50651ce4010f9ffef24c4e9ed53dc64497e2801b068bd0f7b8af0f2da2f',3,false,'{}'::jsonb,'{}'::text[],array['3 2','4.25','-4']),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'challenge','fd7bd08686993169f9ac83738b18027d3e1526d5af8abda13c0684322e3cbd0a',5,true,'{}'::jsonb,'{}'::text[],array['5','3','5.75','-6'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000103',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l3','{"en":"Order of operations and **","th":"ลำดับการคำนวณและ **"}',103,'trace',50,'posn-2026-09-v1','["posn-py1-l3:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000103'::uuid and step not in ('predict','order','power','tile','q31','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000103'::uuid,'predict','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',0,false,'{"*":{"out":"14\n","error":null}}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'order','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'power','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'tile','fa185786758c47a8bb2289a9d913b4f5402e7a5880eb3de925e752f9a636a791',2,false,'{"plain":{"out":"14\n","error":null},"paren":{"out":"20\n","error":null},"pow":{"out":"11\n","error":null}}'::jsonb,array['paren'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'q31','18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4',3,false,'{}'::jsonb,array['d'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'challenge','582c0168ba17eac49642bc85ae623204069e8d6ea06cf45af11e7de46ea31d18',5,true,'{}'::jsonb,'{}'::text[],array['1026'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000104',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l4','{"en":"True and false: comparisons, and, or, not","th":"จริงและเท็จ: การเปรียบเทียบ and, or, not"}',104,'trace',50,'posn-2026-09-v1','["posn-py1-l4:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000104'::uuid and step not in ('predict','compare','logic','and','tile','age','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000104'::uuid,'predict','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',0,false,'{"*":{"out":"False\n","error":null}}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'compare','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'logic','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'and','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'tile','7175517a370b5cd2e664e3fd29c4ea9db5ce17058eb9772fe090a5485e49dad6',2,false,'{"and":{"out":"False\n","error":null},"eq":{"out":"False\n","error":null},"or":{"out":"True\n","error":null}}'::jsonb,array['or'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'age','6a4d5205360a20030fa8acb5ea06a21156c4a95f7eb1d96d8449a4889151cf67',3,false,'{}'::jsonb,'{}'::text[],array['True','True','True False']),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'challenge','6b2631417923dd47896c2cac0ff957fa81b0f25cc12ec23e7bf1984130db0ec6',5,true,'{}'::jsonb,'{}'::text[],array['True','False','True'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000105',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l5','{"en":"Workshop: the pocket calculator","th":"เวิร์กช็อป: เครื่องคิดเลขพกพา"}',105,'trace',50,'posn-2026-09-v1','["posn-py1-l5:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000105'::uuid and step not in ('predict','sum','tile','q32','roots','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000105'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"4.5\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'sum','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'tile','fa185786758c47a8bb2289a9d913b4f5402e7a5880eb3de925e752f9a636a791',2,false,'{"plain":{"out":"4.5\n","error":null},"two":{"out":"81\n","error":null},"paren":{"out":"3.0\n","error":null},"floor":{"out":"1\n","error":null}}'::jsonb,array['paren'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'q32','ec38063c881f0a5edfef6a5233925fe7e555746ebdc0865af3eb13c4e1805f46',3,false,'{"odd":{"out":"False\n","error":null},"zero":{"out":"False\n","error":null},"negeven":{"out":"False\n","error":null},"even":{"out":"True\n","error":null}}'::jsonb,array['even'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'roots','a3796de967e0be7cd3503e78741eba8b06dcca85b4d7e3e259403288314fa6a4',3,false,'{}'::jsonb,'{}'::text[],array['4.0','8.0','14.0']),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'challenge','43bb00d0ce7790a53b91256b370c887b24791a5539a6fbfb70c5870e8c91ae5d',5,true,'{"p1":{"out":"Enter n: 7.692960704471083\n","error":null},"p2":{"out":"Enter n: 4.931803700044684\n","error":null},"p3":{"out":"Enter n: 3.1406380562059946\n","error":null},"p4":{"out":"Enter n: 3e-06\n","error":null}}'::jsonb,array['p3'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000106',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-final','{"en":"Module 1 final challenge","th":"โจทย์ท้าทายท้ายบทที่ 1"}',106,'trace',50,'posn-2026-09-v1','["posn-py1-final:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000106'::uuid and step not in ('predict','learn','challenge:case-1','challenge:case-2','challenge:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000106'::uuid,'predict','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',0,false,'{}'::jsonb,array['a'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000106'::uuid,'learn','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',2,false,'{}'::jsonb,array['a'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1310000-0000-4000-8000-000000000106'::uuid,'challenge:case-1','e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683',2,true,'{}'::jsonb,'{}'::text[],array['6'],E'3',true),
 ('f1310000-0000-4000-8000-000000000106'::uuid,'challenge:case-2','f5ca38f748a1d6eaf726b8a42fb575c3c71f1864a8143301782de13da2d9202b',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10',false),
 ('f1310000-0000-4000-8000-000000000106'::uuid,'challenge:how','7896e9c18aff68331580626b95a0c65ba005732d2a4d7d8b64e31b60a5451f49',4,false,'{}'::jsonb,'{}'::text[],array['n = int(input())','print(n * 2)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025685033',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000004','posn-py2568-q33','{"en":"POSN camp 1 test 2568 · Question 33: what does it print?","th":"ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 33: โปรแกรมพิมพ์อะไร"}',401,'trace',50,'posn-2026-09-v1','["posn-py2568-q33:0","posn-py2568-q33:1"]') on conflict do nothing;
 if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000004') <> 7 then
  raise exception 'Lessons not loaded' using errcode = '55000'; end if;
end $pyc$;
