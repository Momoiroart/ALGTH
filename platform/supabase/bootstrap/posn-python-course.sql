-- POSN Python course for the boss preview (the Owner 16 Oct: POSN Python is its own course, not a section of POSN C;
-- Claude builds, Relief reviews). It replaces posn-python-lessons.sql, which was never run on the preview: it adds the
-- course, its version, its modules and its lessons with their server keys (lesson_step_keys: the step lessons' answers
-- and the coding lessons' cases), exactly as the local seed has them (supabase/seed/20_learning.sql). No class gets the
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
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1400000-0000-4000-8000-000000000001',v_org,'d1000000-0000-4000-8000-000000000004','posn-py-values','{"en":"POSN Python · Variables and input/output","th":"สอวน. Python · ตัวแปรและการรับส่งข้อมูล"}',210) on conflict do nothing;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1400000-0000-4000-8000-000000000002',v_org,'d1000000-0000-4000-8000-000000000004','posn-py-operators','{"en":"POSN Python · Operators and expressions","th":"สอวน. Python · ตัวดำเนินการและนิพจน์"}',220) on conflict do nothing;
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
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1410000-0000-4000-8000-000000000103',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-pyc1-fix1','{"en":"Fix it: the lantern packs","th":"แก้บั๊ก: แพ็กโคมของวุ่น"}',103,'pycode',50,'posn-2026-09-v1','["posn-pyc1-fix1:cases"]') on conflict do nothing;
 -- removed cases lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1410000-0000-4000-8000-000000000103'::uuid and step not in ('code:case-1','code:case-2','code:case-3','code:case-4','code:case-5','code:case-6','code:case-7','code:case-8','code:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-1','5bbe4d1413098c65d79980ab31a8a4ec62bbb6c7b4ecadecf4ac095744768422',2,true,'{}'::jsonb,'{}'::text[],array['3','2'],E'17\n5',true),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-2','4e72c6a5f1fbff65179ded2ef5bcfb349c35da4dde3211901d5207078cfadec5',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'20\n5',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-3','7de97b8be12910b86e606a445454461f6200cba935703033ae2f1f985eeb6496',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'3\n5',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-4','758008efb9c8566d26b4ae6683afde9ae00feb61c1d2dbd7cb8c09bda30d2627',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0\n4',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-5','e538a821608aaa8041097b4119eedf506e9d3894c3c7eb75a6cc4e5ffdc1521d',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'100\n7',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-6','1d335676153e931e96e1bc99852e3ba0528df4fe00b05b247a575263053f2777',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'9\n1',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-7','7171a7aa9ea16b55cbae411cb268897ee98b70221969b25db22440e62d8477c0',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'999\n10',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:case-8','4ea2ed1420659bf15773230715e87b4408625eaf88869b7e8bb51c42889579d6',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'6\n6',false),
 ('f1410000-0000-4000-8000-000000000103'::uuid,'code:how','9ea54081bda1b5eb77b26bf5cb446f75beb7f6470ee24dd9e28ba8797e95f72b',16,false,'{}'::jsonb,'{}'::text[],array['lanterns = int(input())','size = int(input())','packs = lanterns // size','left = lanterns - packs * size','print(packs)','print(left)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1410000-0000-4000-8000-000000000104',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-pyc1-write1','{"en":"Write it: the garden fence","th":"เขียนเอง: รั้วสวนของวุ่น"}',104,'pycode',50,'posn-2026-09-v1','["posn-pyc1-write1:cases"]') on conflict do nothing;
 -- removed cases lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1410000-0000-4000-8000-000000000104'::uuid and step not in ('code:case-1','code:case-2','code:case-3','code:case-4','code:case-5','code:case-6','code:case-7','code:case-8','code:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-1','c0852665ee2701f34b9b606683e0e762e07381838eedd5cb436d29b8d3b713ad',2,true,'{}'::jsonb,'{}'::text[],array['12','14'],E'4\n3',true),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-2','b7021bdfa9d9691656e16e96dcfbe2ffb4dc5342d0d11bc6b28a5d7da9e03b9e',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n7',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-3','6fe7f60ff219b3910c0670e3033d48a00c93c2ae95ff19b5f8444f029801c9d7',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1\n1',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-4','6f8a5eba679caa30ff5f7e2fc675a0c8533a09c1616f0c8e8f1070fff712879a',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10\n0',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-5','6e611e731a80b7d8ea7ea23d1eff1926f29be94c4def2ca364b58c1ff3570c87',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'25\n4',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-6','3a23343ea594dcb44c96fa72bde6172d4ff09e2cc8db98760cad0f0a8eb358e3',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'9\n12',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-7','6ed340abd06b91cbd2ce7ae9b496059f7b35b55225a80236142240ee2e8e7009',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1000\n2000',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:case-8','758008efb9c8566d26b4ae6683afde9ae00feb61c1d2dbd7cb8c09bda30d2627',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0\n0',false),
 ('f1410000-0000-4000-8000-000000000104'::uuid,'code:how','81c27b16d591a184e127e9ac414158e52d4b12afd29412b107e666598727f9e4',16,false,'{}'::jsonb,'{}'::text[],array['# 1. Read the length, then the width (whole numbers)','length = int(input())','width = int(input())','# 2. Work out the area and the perimeter','area = length * width','perimeter = 2 * (length + width)','# 3. Print the area, then the perimeter','print(area)','print(perimeter)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1410000-0000-4000-8000-000000000105',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001','posn-pyc1-challenge','{"en":"Challenge: the festival clock","th":"โจทย์ท้าทาย: นาฬิกางานเทศกาล"}',105,'pycode',50,'posn-2026-09-v1','["posn-pyc1-challenge:cases"]') on conflict do nothing;
 -- removed cases lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1410000-0000-4000-8000-000000000105'::uuid and step not in ('code:case-1','code:case-2','code:case-3','code:case-4','code:case-5','code:case-6','code:case-7','code:case-8','code:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-1','1bf779d349708b908004d305b1238039b48396e4627f14ff11ed6f77ecc82694',2,true,'{}'::jsonb,'{}'::text[],array['1 1 1 1'],E'90061',true),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-2','f7a6c106dd2f1b3f0931bc9333e6d8772a1b7399f07ccd8b030952c1341aab16',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-3','59601fa2c4fe6a091e65f1de44c0af6a93e6edd4d7eaf6ed97d9554235fa3c7b',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'59',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-4','9f2f86d596f09a87813fc12a69ee9ae8cd9c9b781bd0b23ad60fd841838ff671',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'60',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-5','5373217ff066ca937ac75f49d852ba5fb01da73a3e99f45a3325c4c8d5ae657e',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'3600',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-6','ffa6fc817661469f23b2ac5a9cee3b2c52c2af607b9fd809dc11b956c5e14259',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'86399',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-7','cb6f053eb949fd0d848e488125d9f60c6695d0f60416530582a88cd3cfd819a4',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'86400',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:case-8','7da053462debd7fd8419297d215c94164949c9890fa8269d3f0855920d6e47dc',2,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1000000000',false),
 ('f1410000-0000-4000-8000-000000000105'::uuid,'code:how','0f4f0134ff4d5810a31c6e21551c68553d5d5d3dd41f8154457cb291ef1dc7b9',16,false,'{}'::jsonb,'{}'::text[],array['# Plan: take the biggest unit out first with //, keep what is left with %.','# 1 day = 86400 seconds, 1 hour = 3600 seconds, 1 minute = 60 seconds','n = int(input())','days = n // 86400','n = n % 86400','# Now do the same 2 steps for the hours (3600), then for the minutes (60).','# What is left at the end is the seconds.','print(days, hours, minutes, seconds)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000103',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000002','posn-py1-l3','{"en":"Order of operations and **","th":"ลำดับการคำนวณและ **"}',201,'trace',50,'posn-2026-09-v1','["posn-py1-l3:challenge"]') on conflict do nothing;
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
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000104',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000002','posn-py1-l4','{"en":"True and false: comparisons, and, or, not","th":"จริงและเท็จ: การเปรียบเทียบ and, or, not"}',202,'trace',50,'posn-2026-09-v1','["posn-py1-l4:challenge"]') on conflict do nothing;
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
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1310000-0000-4000-8000-000000000105',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000002','posn-py1-l5','{"en":"Workshop: the pocket calculator","th":"เวิร์กช็อป: เครื่องคิดเลขพกพา"}',203,'trace',50,'posn-2026-09-v1','["posn-py1-l5:challenge"]') on conflict do nothing;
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
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1300000-0000-4000-8000-000025685033',v_org,'d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000004','posn-py2568-q33','{"en":"POSN camp 1 test 2568 · Question 33: what does it print?","th":"ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 33: โปรแกรมพิมพ์อะไร"}',401,'trace',50,'posn-2026-09-v1','["posn-py2568-q33:0","posn-py2568-q33:1"]') on conflict do nothing;
 if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000004') <> 9 then
  raise exception 'Lessons not loaded' using errcode = '55000'; end if;
end $pyc$;
