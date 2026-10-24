-- Repair 18 Oct 2026 (Relief): the 17 Oct release pasted the POSN Python course SQL with broken Thai text
-- (Windows PowerShell read the file in the wrong encoding). Run ONCE in the PREVIEW SQL editor, as one query.
-- 1) put the right titles back on the course, its modules and lessons; 2) re-run the course file so the answer keys are rewritten.
select set_config('algth.preview_target', 'preview', true);
update public.courses set title='{"en":"POSN Python","th":"สอวน. Python"}'::jsonb where id='d1000000-0000-4000-8000-000000000004';
update public.modules set title='{"en":"POSN Python · Variables, input/output and operators","th":"สอวน. Python · ตัวแปร การรับส่งข้อมูล และตัวดำเนินการ"}'::jsonb where id='e1400000-0000-4000-8000-000000000001';
update public.modules set title='{"en":"POSN Python · Loops","th":"สอวน. Python · ลูป"}'::jsonb where id='e1400000-0000-4000-8000-000000000004';
update public.lessons set title='{"en":"Boxes, text and the input surprise","th":"กล่อง ข้อความ และเรื่องแปลกของ input"}'::jsonb where id='f1310000-0000-4000-8000-000000000101';
update public.lessons set title='{"en":"Numbers: /, //, % and int()","th":"ตัวเลข: /, //, % และ int()"}'::jsonb where id='f1310000-0000-4000-8000-000000000102';
update public.lessons set title='{"en":"Order of operations and **","th":"ลำดับการคำนวณและ **"}'::jsonb where id='f1310000-0000-4000-8000-000000000103';
update public.lessons set title='{"en":"True and false: comparisons, and, or, not","th":"จริงและเท็จ: การเปรียบเทียบ and, or, not"}'::jsonb where id='f1310000-0000-4000-8000-000000000104';
update public.lessons set title='{"en":"Workshop: the pocket calculator","th":"เวิร์กช็อป: เครื่องคิดเลขพกพา"}'::jsonb where id='f1310000-0000-4000-8000-000000000105';
update public.lessons set title='{"en":"Module 1 final challenge","th":"โจทย์ท้าทายท้ายบทที่ 1"}'::jsonb where id='f1310000-0000-4000-8000-000000000106';
update public.lessons set title='{"en":"POSN camp 1 test 2568 · Question 33: what does it print?","th":"ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 33: โปรแกรมพิมพ์อะไร"}'::jsonb where id='f1300000-0000-4000-8000-000025685033';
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
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000101'::uuid and step not in ('predict','boxes','repeat','int-boxes','tile','name','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000101'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"57\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'boxes','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'repeat','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',2,false,'{}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'int-boxes','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'tile','6da88c34ba124c41f977db66a4fc5c1a951708d285c81bb0d47c3206f4c27ca8',2,false,'{"str":{"out":"","error":"TypeError: unsupported operand type(s) for +: ''int'' and ''str''"},"int":{"out":"12\n","error":null},"len":{"out":"6\n","error":null},"print":{"out":"7\n","error":"TypeError: unsupported operand type(s) for +: ''int'' and ''NoneType''"}}'::jsonb,array['int'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'name','6df8464ba2b5b42f6773d3719348cd3a864e04c132bc2992e9195eceb2e5f05f',3,false,'{}'::jsonb,'{}'::text[],array['WunWun','3','Wun!']),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'challenge','51d6d441f8dd87ff7857931088d9a0fa74c2f8cf9c60aa248344ea224d3d28a8',5,true,'{}'::jsonb,'{}'::text[],array['80 2','802','222'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1310000-0000-4000-8000-000000000101'::uuid,'fix:case-1','543a5ad75fecbc2b426fabcab08b11053dbd234806b128c0a86b52230eb04ef5',1,true,'{}'::jsonb,'{}'::text[],array['20','15'],E'12\n8',true),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'fix:case-2','2851798caebffb2d19e96224b7a13482873cd2ca030c727660ee02235963210d',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'5\n0',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'fix:case-3','c3eee41e3cc1c8159ee5f235e4936570ad2fede1e4d871c233617633cb0f8ab6',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'30\n45',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'fix:case-4','a2474726e411bf5cb0a765990845762e12829d7ec613b2ec8c63b05018a02f35',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n3',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'fix:case-5','de182ff9b919c25c99dbfb5dc5fb56c0d8a92a62c4e23c43639004593efe3466',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'100\n1',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'fix:how','21f3e3fa799281c840c8b1ad4ec2e7e5bab541a3a2b39a9d75969087435fddde',5,false,'{}'::jsonb,'{}'::text[],array['# input() gives text, so coins + gift cannot add.','# Line 1 must turn the text into a number:','coins = int(input())','# Lines 2 to 5 stay as they are.'],null,false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'write:case-1','c0852665ee2701f34b9b606683e0e762e07381838eedd5cb436d29b8d3b713ad',1,true,'{}'::jsonb,'{}'::text[],array['12','14'],E'4\n3',true),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'write:case-2','b7021bdfa9d9691656e16e96dcfbe2ffb4dc5342d0d11bc6b28a5d7da9e03b9e',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n7',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'write:case-3','6fe7f60ff219b3910c0670e3033d48a00c93c2ae95ff19b5f8444f029801c9d7',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1\n1',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'write:case-4','6e611e731a80b7d8ea7ea23d1eff1926f29be94c4def2ca364b58c1ff3570c87',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'25\n4',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'write:case-5','3a23343ea594dcb44c96fa72bde6172d4ff09e2cc8db98760cad0f0a8eb358e3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'9\n12',false),
 ('f1310000-0000-4000-8000-000000000101'::uuid,'write:how','81c27b16d591a184e127e9ac414158e52d4b12afd29412b107e666598727f9e4',5,false,'{}'::jsonb,'{}'::text[],array['# 1. Read the length, then the width (whole numbers)','length = int(input())','width = int(input())','# 2. Work out the area and the perimeter','area = length * width','perimeter = 2 * (length + width)','# 3. Print the area, then the perimeter','print(area)','print(perimeter)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000102',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l2','{"en":"Numbers: /, //, % and int()","th":"ตัวเลข: /, //, % และ int()"}',102,'trace',50,'posn-2026-09-v1','["posn-py1-l2:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000102'::uuid and step not in ('predict','three','even','negative','tile','mix','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000102'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"3.5\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'three','1eb7c54d52831bbfe8942af0b1c56b7409523a59ed6ca99c1174fef7eb32c1b5',2,false,'{}'::jsonb,array['a','b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'even','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',2,false,'{}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'negative','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'tile','a3e1f4935b0919b346c2caf4da18078a1ebaf6451eb7f7b5dc79c11629b6368c',2,false,'{"div":{"out":"3.4\n","error":null},"mod":{"out":"2\n","error":null},"floor":{"out":"3\n","error":null},"mul":{"out":"85\n","error":null}}'::jsonb,array['floor'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'mix','9020a50651ce4010f9ffef24c4e9ed53dc64497e2801b068bd0f7b8af0f2da2f',3,false,'{}'::jsonb,'{}'::text[],array['3 2','4.25','-4']),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'challenge','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',5,true,'{}'::jsonb,array['c'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1310000-0000-4000-8000-000000000102'::uuid,'fix:case-1','5bbe4d1413098c65d79980ab31a8a4ec62bbb6c7b4ecadecf4ac095744768422',1,true,'{}'::jsonb,'{}'::text[],array['3','2'],E'17\n5',true),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'fix:case-2','4e72c6a5f1fbff65179ded2ef5bcfb349c35da4dde3211901d5207078cfadec5',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'20\n5',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'fix:case-3','7de97b8be12910b86e606a445454461f6200cba935703033ae2f1f985eeb6496',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'3\n5',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'fix:case-4','758008efb9c8566d26b4ae6683afde9ae00feb61c1d2dbd7cb8c09bda30d2627',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0\n4',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'fix:case-5','e538a821608aaa8041097b4119eedf506e9d3894c3c7eb75a6cc4e5ffdc1521d',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'100\n7',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'fix:how','5379e1805b84591c02f5cd5317ae1065fc221e279806aa8ebfb1fd8635aeba8a',5,false,'{}'::jsonb,'{}'::text[],array['# line 1: input() gives text, so turn it into a whole number first','lanterns = int(input())','size = int(input())','# line 3: / gives a decimal; whole packs need the sign that rounds down','# lines 4 to 6 are fine: left = lanterns - packs * size, then print both'],null,false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'write:case-1','1bf779d349708b908004d305b1238039b48396e4627f14ff11ed6f77ecc82694',1,true,'{}'::jsonb,'{}'::text[],array['1 1 1 1'],E'90061',true),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'write:case-2','f7a6c106dd2f1b3f0931bc9333e6d8772a1b7399f07ccd8b030952c1341aab16',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'write:case-3','ffa6fc817661469f23b2ac5a9cee3b2c52c2af607b9fd809dc11b956c5e14259',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'86399',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'write:case-4','cb6f053eb949fd0d848e488125d9f60c6695d0f60416530582a88cd3cfd819a4',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'86400',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'write:case-5','7da053462debd7fd8419297d215c94164949c9890fa8269d3f0855920d6e47dc',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1000000000',false),
 ('f1310000-0000-4000-8000-000000000102'::uuid,'write:how','0f4f0134ff4d5810a31c6e21551c68553d5d5d3dd41f8154457cb291ef1dc7b9',5,false,'{}'::jsonb,'{}'::text[],array['# Plan: take the biggest unit out first with //, keep what is left with %.','# 1 day = 86400 seconds, 1 hour = 3600 seconds, 1 minute = 60 seconds','n = int(input())','days = n // 86400','n = n % 86400','# Now do the same 2 steps for the hours (3600), then for the minutes (60).','# What is left at the end is the seconds.','print(days, hours, minutes, seconds)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000103',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l3','{"en":"Order of operations and **","th":"ลำดับการคำนวณและ **"}',103,'trace',50,'posn-2026-09-v1','["posn-py1-l3:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000103'::uuid and step not in ('predict','order','power','tile','brackets','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000103'::uuid,'predict','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',0,false,'{"*":{"out":"14\n","error":null}}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'order','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'power','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'tile','fa185786758c47a8bb2289a9d913b4f5402e7a5880eb3de925e752f9a636a791',2,false,'{"plain":{"out":"14\n","error":null},"paren":{"out":"20\n","error":null},"pow":{"out":"11\n","error":null}}'::jsonb,array['paren'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'brackets','3946ca64ff78d93ca61090a437cbb6b3d2ca0d488f5f9ccf3059608368b27693',3,false,'{"p1":{"out":"31\n","error":null},"p2":{"out":"35\n","error":null},"p3":{"out":"7\n","error":null},"p4":{"out":"0\n","error":null}}'::jsonb,array['p2'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'challenge','870c6fe29d9d53e4589e8ac57d96534b6c48e2598773b38344bb9c4a97868e44',5,true,'{}'::jsonb,'{}'::text[],array['59.0','57.0'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1310000-0000-4000-8000-000000000103'::uuid,'fix:case-1','9f14025af0065b30e47e23ebb3b491d39ae8ed17d33739e5ff3827ffb3634953',1,true,'{}'::jsonb,'{}'::text[],array['35'],E'5\n3',true),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'fix:case-2','4ec9599fc203d176a301536c2e091a19bc852759b255bd6818810a42c5fed14a',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'2\n4',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'fix:case-3','4a44dc15364204a80fe80e9039455cc1608281820fe2b24f1e5233ade6af1dd5',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10\n0',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'fix:case-4','4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1\n1',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'fix:case-5','1d28c120568c10e19b9d8abe8b66d0983fa3d2e11ee7751aca50f83c6f4a43aa',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n10',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'fix:how','501039b85ca07ca3cb330da76d4cc2450ca3ca7c3e9093752edf94bfaad3e448',5,false,'{}'::jsonb,'{}'::text[],array['# lines 1, 2 and 4 are fine','# line 3: 2*i+1 is one number, so brackets go round all of it','ans = ans * (2*i+1)'],null,false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'write:case-1','1c4eb70fba7160ff6f29675326fb39ef3f3132d669e51fda159c4c2b358dff2b',1,true,'{}'::jsonb,'{}'::text[],array['27','54'],E'3',true),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'write:case-2','06d136252184b5ff94a341a90d4b1aa439fcaeaa47d79f2dcd44c71e25951813',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'write:case-3','f408cdd79f3a00b84c96577e5ced056b0968452068d0978b499abe6d5cce2d27',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'write:case-4','758008efb9c8566d26b4ae6683afde9ae00feb61c1d2dbd7cb8c09bda30d2627',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'write:case-5','f44cea5f62740251082373922823a4918fcf5ba0286cccd9a85aed2f0221f030',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'12',false),
 ('f1310000-0000-4000-8000-000000000103'::uuid,'write:how','992afe004db169fc27e3d1aed370d1f84a0e788982e8ea4241843bbcda660254',5,false,'{}'::jsonb,'{}'::text[],array['# 1. read s with int(input())','# 2. the volume: s × s × s is s to the power 3','print(s ** 3)','# 3. the 6 faces: 6 times s squared, printed on its own line (** goes before *)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000104',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l4','{"en":"True and false: comparisons, and, or, not","th":"จริงและเท็จ: การเปรียบเทียบ and, or, not"}',104,'trace',50,'posn-2026-09-v1','["posn-py1-l4:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000104'::uuid and step not in ('predict','compare','logic','and','tile','age','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000104'::uuid,'predict','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',0,false,'{"*":{"out":"False\n","error":null}}'::jsonb,array['c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'compare','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'logic','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'and','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'tile','7175517a370b5cd2e664e3fd29c4ea9db5ce17058eb9772fe090a5485e49dad6',2,false,'{"and":{"out":"False\n","error":null},"eq":{"out":"False\n","error":null},"or":{"out":"True\n","error":null}}'::jsonb,array['or'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'age','6a4d5205360a20030fa8acb5ea06a21156c4a95f7eb1d96d8449a4889151cf67',3,false,'{}'::jsonb,'{}'::text[],array['True','True','True False']),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'challenge','c992d15fa3470fae1da5dd76d3118b0f20948bec9478e627a4623119f1e0877e',5,true,'{}'::jsonb,'{}'::text[],array['6 7','True','False','False'])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1310000-0000-4000-8000-000000000104'::uuid,'fix:case-1','dde2296978ed2bbb87eb72b3fc2d3d64ea93a58fe4ddf8604c969817d48fc6d1',1,true,'{}'::jsonb,'{}'::text[],array['False','False','True'],E'15',true),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'fix:case-2','66d2ebe03dd038e7dbf647e1d009ee3fde5310e81a3d7066153868df10681be3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'fix:case-3','68425ecd17d7ecdfbba14ceaeccd4f4811e07c9202972ac7f4cddb74c8bcce3a',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'12',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'fix:case-4','66d2ebe03dd038e7dbf647e1d009ee3fde5310e81a3d7066153868df10681be3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'14',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'fix:case-5','dde2296978ed2bbb87eb72b3fc2d3d64ea93a58fe4ddf8604c969817d48fc6d1',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'8',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'fix:how','a261f4b02125a5c0df639de1f4e654aba6bc7f9df6c17bbce358c5151f10cad1',5,false,'{}'::jsonb,'{}'::text[],array['age = int(input())','# Line 2: the age must pass both checks, so join them with and','print(age >= 10 and age <= 14)','# Line 3: = puts a value in a box; asking "equal?" needs ==','# Line 4: not is done after the comparisons and before and,','#         so put brackets round the whole range check, then not'],null,false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'write:case-1','521af9a36e1768251ab9309352a7bc6b3365fbf1e5aa508afd434de63babbc2d',1,true,'{}'::jsonb,'{}'::text[],array['False','True','False'],E'3\n5',true),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'write:case-2','6731bb7456237dbc4e626d343399057f92b2735bc7aa9021068392c390acce91',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'6\n6',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'write:case-3','66d2ebe03dd038e7dbf647e1d009ee3fde5310e81a3d7066153868df10681be3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'2\n2',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'write:case-4','dde2296978ed2bbb87eb72b3fc2d3d64ea93a58fe4ddf8604c969817d48fc6d1',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'6\n1',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'write:case-5','68425ecd17d7ecdfbba14ceaeccd4f4811e07c9202972ac7f4cddb74c8bcce3a',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'4\n4',false),
 ('f1310000-0000-4000-8000-000000000104'::uuid,'write:how','a0a80a829ad3e3aba0623471f50e39ae1b3e76c6ddaab874b3ecf73adc49721a',5,false,'{}'::jsonb,'{}'::text[],array['a = int(input())','b = int(input())','print(a == b)','# Total more than 7: add a and b first, then compare with >','# At least one 6: ask a == 6, ask b == 6, join them with or'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000105',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-l5','{"en":"Workshop: the pocket calculator","th":"เวิร์กช็อป: เครื่องคิดเลขพกพา"}',105,'trace',50,'posn-2026-09-v1','["posn-py1-l5:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000105'::uuid and step not in ('predict','sum','tile','q32','roots','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000105'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"4.5\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'sum','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'tile','fa185786758c47a8bb2289a9d913b4f5402e7a5880eb3de925e752f9a636a791',2,false,'{"plain":{"out":"4.5\n","error":null},"two":{"out":"81\n","error":null},"paren":{"out":"3.0\n","error":null},"floor":{"out":"1\n","error":null}}'::jsonb,array['paren'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'q32','ec38063c881f0a5edfef6a5233925fe7e555746ebdc0865af3eb13c4e1805f46',3,false,'{"odd":{"out":"False\n","error":null},"zero":{"out":"False\n","error":null},"negeven":{"out":"False\n","error":null},"even":{"out":"True\n","error":null}}'::jsonb,array['even'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'roots','a3796de967e0be7cd3503e78741eba8b06dcca85b4d7e3e259403288314fa6a4',3,false,'{}'::jsonb,'{}'::text[],array['4.0','8.0','14.0']),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'challenge','43bb00d0ce7790a53b91256b370c887b24791a5539a6fbfb70c5870e8c91ae5d',5,true,'{"p1":{"out":"Enter n: 7.692960704471083\n","error":null},"p2":{"out":"Enter n: 4.931803700044684\n","error":null},"p3":{"out":"Enter n: 3.1406380562059946\n","error":null},"p4":{"out":"Enter n: 3e-06\n","error":null}}'::jsonb,array['p3'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1310000-0000-4000-8000-000000000105'::uuid,'fix:case-1','8ab31b5afaea56114427e1f01b81d001b079a0f59539f6db3f099816ca794055',1,true,'{}'::jsonb,'{}'::text[],array['6.0'],E'6',true),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'fix:case-2','77c52f3feed5acdd119b1f8449d5ccc2d39be94bd0314d5b7302f36e20b6cea9',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'24',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'fix:case-3','0f79a746f150d2b2d516236a9f2ee327da6a13145c9b51931de6113b86a54335',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'fix:case-4','26c9a96ce053a14dd88a71a4830c9cbed7e1fed7e3f3f8a0b0b6a58f3f0f02e6',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'150',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'fix:how','625d509a3a3cbcc16a99600ce15d22ea6cdf29bbce65464be4695e6ee04493bc',4,false,'{}'::jsonb,'{}'::text[],array['# line 1 is fine: s is a whole number','# line 2: brackets round 1/2 make the whole 1/2 the power','pi = (6*s)**(1/2)','# line 3 is fine: print(pi)'],null,false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'write:case-1','698cff482f000834ecefbb0051f7ae600e2065680032b8e65a0ac42c527b8921',1,true,'{}'::jsonb,'{}'::text[],array['4.0','8.0'],E'16',true),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'write:case-2','c7563d68d13576a42a334871917895d3a2d41355fe9bae43abb0351c75e6df2c',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'81',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'write:case-3','211e8da42026fe9a6613fa0f0d623653cee8aa1312b6ab1540864b877d0afb6a',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'2',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'write:case-4','4363b0dad075079c762709fd63b5e42c1e7f555d536dbfb45ad86811da6b4450',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'100',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'write:case-5','f2baef0857538a0f07ea416b095c0dccedb60d587727f644b0d985c4d1db7f05',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'49',false),
 ('f1310000-0000-4000-8000-000000000105'::uuid,'write:how','297fddfc96d20b3c506b0c6b14dbbf46de77aefe171a93d3414f699c69ed96c7',5,false,'{}'::jsonb,'{}'::text[],array['# 1. read n with int(input())','# 2. the square root: a power of one half, in brackets','print(n ** (1/2))','# 3. half of n: divide by 2, printed on its own line'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000106',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-py1-final','{"en":"Module 1 final challenge","th":"โจทย์ท้าทายท้ายบทที่ 1"}',106,'trace',50,'posn-2026-09-v1','["posn-py1-final:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1310000-0000-4000-8000-000000000106'::uuid and step not in ('predict','learn','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1310000-0000-4000-8000-000000000106'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000106'::uuid,'learn','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1310000-0000-4000-8000-000000000106'::uuid,'challenge','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',5,true,'{}'::jsonb,array['b'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025685033',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000004','posn-py2568-q33','{"en":"POSN camp 1 test 2568 · Question 33: what does it print?","th":"ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 33: โปรแกรมพิมพ์อะไร"}',401,'trace',50,'posn-2026-09-v1','["posn-py2568-q33:0","posn-py2568-q33:1"]') on conflict do nothing;
 if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000004') <> 7 then
  raise exception 'Lessons not loaded' using errcode = '55000'; end if;
end $pyc$;
