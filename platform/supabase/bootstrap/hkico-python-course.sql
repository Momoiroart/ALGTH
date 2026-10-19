-- HKICO Python course for the boss preview (the Owner 19 Oct: HKICO Python is its own course, built in the POSN package;
-- Claude builds, Relief reviews). It adds the course, its version, its modules and its lessons with their server keys
-- (lesson_step_keys: the step answers and the code steps' cases), exactly as the local seed has them
-- (supabase/seed/20_learning.sql). No class gets the course and no lesson gets an access row: an admin pins the course to a
-- class in Classes and opens its lessons there. Synthetic preview only: refuses a database marked real-data or production or
-- a school without settings, and runs only with the typed preview confirmation. Safe to run again: the inserts skip existing
-- rows and the keys are upserted. Needs migrations 20261016110000 and 20261016130000 first (checked: check_code_cases and
-- lesson_step_keys.input must exist). Run as the database owner, in ONE run that first confirms the target:
--   select set_config('algth.preview_target', 'preview', true);
-- Errors are fixed text; nothing is printed. Every line of the block comes from the seed or the P3 add-on's guards
-- (courses/posn/src/bootstrap-hkico.test.ts); each new HKICO lesson updates it until the Owner has run it.
do $hkc$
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
 if to_regprocedure('public.check_code_cases(uuid,text,text,jsonb)') is null or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = to_regclass('public.lesson_step_keys') and a.attname = 'input' and not a.attisdropped) then
  raise exception 'Needs migrations 20261016110000 and 20261016130000' using errcode = '55000'; end if;
 insert into public.courses(id,org_id,slug,title,published) values('d1000000-0000-4000-8000-000000000005',v_org,'hkico-python','{"en":"HKICO Python","th":"HKICO Python"}',true) on conflict do nothing;
 insert into public.course_versions(id,org_id,course_id,version,published) values('d1000000-0000-4000-8000-000000000105',v_org,'d1000000-0000-4000-8000-000000000005','hkico-py-2026-10-v1',true) on conflict do nothing;
 insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('e1500000-0000-4000-8000-000000000001',v_org,'d1000000-0000-4000-8000-000000000005','hkico-py-operators','{"en":"HKICO Python · Operators and strings","th":"HKICO Python · ตัวดำเนินการและข้อความ"}',310) on conflict do nothing;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1500000-0000-4000-8000-000000000101',v_org,'d1000000-0000-4000-8000-000000000005','e1500000-0000-4000-8000-000000000001','hkico-py1-l1','{"en":"Division, remainder and power","th":"การหาร เศษ และการยกกำลัง"}',101,'trace',50,'posn-2026-09-v1','["hkico-py1-l1:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1500000-0000-4000-8000-000000000101'::uuid and step not in ('predict','groups','order','negative','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1500000-0000-4000-8000-000000000101'::uuid,'predict','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',0,false,'{"*":{"out":"3.5 3 1\n","error":null}}'::jsonb,array['c'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'groups','c4b3419db7621d449539d916fe5fe03f09933ee26d0c76ce0a1b9b5eeb71af2a',2,false,'{}'::jsonb,array['a','c'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'order','3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea',2,false,'{}'::jsonb,array['e'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'negative','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'challenge','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',5,true,'{}'::jsonb,array['a'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1500000-0000-4000-8000-000000000101'::uuid,'fix:case-1','165ce23062f3b069b6bfcae58e9b97d2fac7778cb5f63c59c8394fa12f6428c4',1,true,'{}'::jsonb,'{}'::text[],array['2 15'],E'135',true),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'fix:case-2','376bf7cd0d01350a12b9edd010a8f54e3f3b99abd30808a6357efc533b7e16d9',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'59',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'fix:case-3','1c9338eb9c4746e1c7c03aa4af28451b10f2187952635c0988479d940a05be55',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'120',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'fix:case-4','ebc215a82d6091fed3da309c219fa596f1d0414e98352d0070de487d32f25e0d',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1000',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'fix:case-5','933305f987bcf5fb6c250018e35a6eee1528f06013807a4136ec13622909af97',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'fix:how','5594c679b82da7084d08bb2a8a15aba499d0f3898495e61a90dc588a93cbe951',5,false,'{}'::jsonb,'{}'::text[],array['m = int(input())','# whole hours: // drops the decimal part','h = m // 60','# minutes left over: % keeps the rest','r = m % 60','print(h, r)'],null,false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'write:case-1','3fdba35f04dc8c462986c992bcf875546257113072a909c162f7e470e581e278',1,true,'{}'::jsonb,'{}'::text[],array['13'],E'472',true),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'write:case-2','8527a891e224136950ff32ca212b45bc93f69fbb801c3b1ebedac52775f99e61',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'905',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'write:case-3','2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'8',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'write:case-4','2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'80',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'write:case-5','5f9c4ab08cac7457e9111a30e4664920607ea2c115a1433d7be98e97e64244ca',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'989',false),
 ('f1500000-0000-4000-8000-000000000101'::uuid,'write:how','eb510efe34b1dd1741b54e29a4a96b4357e1db0f48cc188a2a6bfa02168aff94',5,false,'{}'::jsonb,'{}'::text[],array['# 1. Read the number','n = int(input())','# 2. Hundreds: // 100; tens: drop the units, then keep the last digit; units: % 10','a = n // 100','b = n // 10 % 10','c = n % 10','# 3. Their sum','print(a + b + c)'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1500000-0000-4000-8000-000000000102',v_org,'d1000000-0000-4000-8000-000000000005','e1500000-0000-4000-8000-000000000001','hkico-py1-l2','{"en":"True, False and comparisons","th":"จริง เท็จ และการเปรียบเทียบ"}',102,'trace',50,'posn-2026-09-v1','["hkico-py1-l2:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1500000-0000-4000-8000-000000000102'::uuid and step not in ('predict','checks','empty','chain','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1500000-0000-4000-8000-000000000102'::uuid,'predict','18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4',0,false,'{"*":{"out":"True False False\n","error":null}}'::jsonb,array['d'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'checks','d9cfcddb37a0c7da0c00edc6bfa180efe7f40fd1e5494d4c59a2dcaaac84af84',2,false,'{}'::jsonb,array['b','c'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'empty','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',2,false,'{}'::jsonb,array['a'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'chain','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',2,false,'{}'::jsonb,array['c'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'challenge','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',5,true,'{}'::jsonb,array['b'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1500000-0000-4000-8000-000000000102'::uuid,'fix:case-1','3cbc87c7681f34db4617feaa2c8801931bc5e42d8d0f560e756dd4cd92885f18',1,true,'{}'::jsonb,'{}'::text[],array['True'],E'13\n18\n18',true),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'fix:case-2','60a33e6cf5151f2d52eddae9685cfa270426aa89d8dbc7dfb854606f1d1a40fe',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'62\n77\n78',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'fix:case-3','3cbc87c7681f34db4617feaa2c8801931bc5e42d8d0f560e756dd4cd92885f18',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'300\n600\n450',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'fix:case-4','60a33e6cf5151f2d52eddae9685cfa270426aa89d8dbc7dfb854606f1d1a40fe',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'-5\n5\n-6',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'fix:case-5','3cbc87c7681f34db4617feaa2c8801931bc5e42d8d0f560e756dd4cd92885f18',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n7\n7',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'fix:how','782d94c5484e86453bf1b10eb19c1d544ec49144410cf4d8d4e5ca961b324431',5,false,'{}'::jsonb,'{}'::text[],array['# input() gives text, so x must become a number too','x = int(input())','# "both ends included" needs <= on both sides','print(lo <= x <= hi)','# lines 1 and 2 stay as they are'],null,false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'write:case-1','3cbc87c7681f34db4617feaa2c8801931bc5e42d8d0f560e756dd4cd92885f18',1,true,'{}'::jsonb,'{}'::text[],array['True'],E'2024',true),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'write:case-2','60a33e6cf5151f2d52eddae9685cfa270426aa89d8dbc7dfb854606f1d1a40fe',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'1900',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'write:case-3','3cbc87c7681f34db4617feaa2c8801931bc5e42d8d0f560e756dd4cd92885f18',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'2000',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'write:case-4','60a33e6cf5151f2d52eddae9685cfa270426aa89d8dbc7dfb854606f1d1a40fe',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'2023',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'write:case-5','3cbc87c7681f34db4617feaa2c8801931bc5e42d8d0f560e756dd4cd92885f18',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'2400',false),
 ('f1500000-0000-4000-8000-000000000102'::uuid,'write:how','9c1cce16a2a1d0116b15ee7b2a7604bf0f79094b5ad0bb0eff99247eb3f7a4e5',5,false,'{}'::jsonb,'{}'::text[],array['# divisible by 4 and not by 100','(y % 4 == 0 and y % 100 != 0)','# or divisible by 400','y % 400 == 0','# read y with int(input()), then print both parts joined by or'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1500000-0000-4000-8000-000000000103',v_org,'d1000000-0000-4000-8000-000000000005','e1500000-0000-4000-8000-000000000001','hkico-py1-l3','{"en":"Binary, hex and bit operators","th":"เลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต"}',103,'trace',50,'posn-2026-09-v1','["hkico-py1-l3:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1500000-0000-4000-8000-000000000103'::uuid and step not in ('predict','bits','tilde','xor','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1500000-0000-4000-8000-000000000103'::uuid,'predict','3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea',0,false,'{"*":{"out":"5 31\n","error":null}}'::jsonb,array['e'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'bits','e6bc6511e14418594177bd2cbec35961165fd497a528437a4b1481daaa939657',2,false,'{}'::jsonb,array['a','d'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'tilde','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'xor','18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4',2,false,'{}'::jsonb,array['d'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'challenge','18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4',5,true,'{}'::jsonb,array['d'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1500000-0000-4000-8000-000000000103'::uuid,'fix:case-1','52172a4d15d17c3fce04343625145e97d2bb4fdc4d886d0dd27d1364ddf4f5a0',1,true,'{}'::jsonb,'{}'::text[],array['6 8'],E'12\n10',true),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'fix:case-2','60fc7a890e55b4711f3e38a9ee978767d4416887ccbbfd3979735ec95fff37a3',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n7',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'fix:case-3','f288cbfdb4925ebcae045769f881a025240be20ac633cfff0beb4ba92727fb7b',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'5\n0',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'fix:case-4','70af4133f81fcfba0b80c53868658066281af42b083e0ce58eb5ca3bb24c82ad',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'255\n17',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'fix:case-5','cff0e5dd236fe2f1bf2cddae702de881976a189839d64d34cd5da602f18bc3a1',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'9\n6',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'fix:how','5da578d4bfd60cbff5a10f0242b6c40d57eaa8ad47c95407120f9079abb1de5c',5,false,'{}'::jsonb,'{}'::text[],array['# ** is a power and the word and looks at True/False:','# XOR is ^ and AND bit by bit is &','print(a ^ b, a & b)','# lines 1 and 2 stay as they are'],null,false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'write:case-1','ffdc85319575ae5072768e2b2c238c6b0243d1ebad5e1ebdd01775dc058411f8',1,true,'{}'::jsonb,'{}'::text[],array['0b1100'],E'10\n6',true),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'write:case-2','740ea98b86bd0ee2d27f6887f24b612b34d879671e0785476ce25e73526ab09e',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'0\n9',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'write:case-3','62541961bcef8d79dc0dcd29ae40cc244f11fdef20086634c2f017e7f3ab9801',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'7\n7',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'write:case-4','3c78c8486546c7ca611a50af7ef897bd2652ae27fdf5d3dcb56ec20bf5865951',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'255\n1',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'write:case-5','3e0762a14d175cd4e75caf1c0cf232af264ded261a01ef66cf718879a28a5f77',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'32\n3',false),
 ('f1500000-0000-4000-8000-000000000103'::uuid,'write:how','ed63fa940221d91b0a1f23abaea4780e4ad8e8b2a54d908f1d8a3fcffd0d97a1',5,false,'{}'::jsonb,'{}'::text[],array['# a lamp flips where b has a 1: that is XOR','print(bin(a ^ b))','# before it: read a, then b, with int(input())'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1500000-0000-4000-8000-000000000104',v_org,'d1000000-0000-4000-8000-000000000005','e1500000-0000-4000-8000-000000000001','hkico-py1-l4','{"en":"Text: join, repeat and input","th":"ข้อความ: ต่อ ทำซ้ำ และ input"}',104,'trace',50,'posn-2026-09-v1','["hkico-py1-l4:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1500000-0000-4000-8000-000000000104'::uuid and step not in ('predict','repeat','twice','str','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1500000-0000-4000-8000-000000000104'::uuid,'predict','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',0,false,'{"*":{"out":"45 444\n","error":null}}'::jsonb,array['a'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'repeat','82eb852e86de9ba79157ee14766349933a9aead18193e50a4c5fbd720012cf46',2,false,'{}'::jsonb,array['b','d'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'twice','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',2,false,'{}'::jsonb,array['c'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'str','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',2,false,'{}'::jsonb,array['a'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'challenge','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',5,true,'{}'::jsonb,array['b'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1500000-0000-4000-8000-000000000104'::uuid,'fix:case-1','7029ae24c194d634c87d0b4bf5ad03b137d76b72f54e2538cb30c303d40bac9a',1,true,'{}'::jsonb,'{}'::text[],array['hahaha 6'],E'ha\n3',true),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'fix:case-2','3dd278f080817155bf75e153a84ad2f35560ffae4ab9666381aac684e24e84ef',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'dog\n1',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'fix:case-3','fba080d11fcbf035f6bc991146b151221dbc757d56b76f7f892a6fceb5263ddf',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'x\n5',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'fix:case-4','4c5934ffaf0a3a2e4b12d97fb576971593354302b91d89388851c976d5fe3f80',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'Hey\n4',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'fix:case-5','6c9692310d4ccb42e81a3477a44bee2259521ec6b1497484ec073e738d512e11',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'zz\n2',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'fix:how','cd9901b35eb1ba4aa36c0345031aa3a773b7514b8f5de538761391149e0fe152',5,false,'{}'::jsonb,'{}'::text[],array['# input() gives text, so k must become a number to repeat w','k = int(input())','# the length of the repeated text s, not of w','print(s, len(s))','# the other lines stay as they are'],null,false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'write:case-1','a7f188b61f70e81be07da81c28a6976c30f6a25e805e0037ed1e4eed657fefae',1,true,'{}'::jsonb,'{}'::text[],array['LOVELACE, Ada'],E'ada\nlovelace',true),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'write:case-2','b9f291f4afdcb233899c3e442f7e990eb7178f2ced11442e7c9d5062e67291d0',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'GRACE\nhopper',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'write:case-3','06df1354e509f5e4eb1fe333d06ca8d55175fe79281f5cb0901e986e94c2719b',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'alan\nTuring',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'write:case-4','29947e86fafc33b5daf2b058fe5320524d8261a3d9c86623c2b69f05cca68e54',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'x\ny',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'write:case-5','a86b6cff3f752e49a1798b1c9e6c95cf28da4975f86834760bf8cba0354cca5b',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'mARY\nshelley',false),
 ('f1500000-0000-4000-8000-000000000104'::uuid,'write:how','f5609bb00aaa158a0db3fa2f6fa6736efc16e83c6648f04519aa8d2cab6730bd',5,false,'{}'::jsonb,'{}'::text[],array['# 1. Read the first name, then the last name','first = input()','last = input()','# 2-3. upper(): every letter a capital; capitalize(): only the first','print(last.upper() + ", " + first.capitalize())'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1500000-0000-4000-8000-000000000105',v_org,'d1000000-0000-4000-8000-000000000005','e1500000-0000-4000-8000-000000000001','hkico-py1-l5','{"en":"Indexing and slicing","th":"ดัชนีและการตัดข้อความ"}',105,'trace',50,'posn-2026-09-v1','["hkico-py1-l5:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1500000-0000-4000-8000-000000000105'::uuid and step not in ('predict','slices','step','past','challenge','fix:case-1','fix:case-2','fix:case-3','fix:case-4','fix:case-5','fix:how','write:case-1','write:case-2','write:case-3','write:case-4','write:case-5','write:how');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1500000-0000-4000-8000-000000000105'::uuid,'predict','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',0,false,'{"*":{"out":"p n yth\n","error":null}}'::jsonb,array['b'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'slices','1eb7c54d52831bbfe8942af0b1c56b7409523a59ed6ca99c1174fef7eb32c1b5',2,false,'{}'::jsonb,array['a','b'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'step','18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4',2,false,'{}'::jsonb,array['d'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'past','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',2,false,'{}'::jsonb,array['a'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'challenge','2e7d2c03a9507ae265ecf5b5356885a53393a2029d241394997265a1a25aefc6',5,true,'{}'::jsonb,array['c'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values
 ('f1500000-0000-4000-8000-000000000105'::uuid,'fix:case-1','c331320a8cd6d68711b2bf02238144d6c31b14b2393980f10289fadfd775a7e1',1,true,'{}'::jsonb,'{}'::text[],array['ele ant'],E'elephant',true),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'fix:case-2','af81e9520dd7d3db659eac9024c2f3c6864f578dea4d7f8a11e19c399af1eaa2',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'sun',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'fix:case-3','8541d24e22895af615f468f432340029242f22815a904b0d6b2ac214589a69c0',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'planet',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'fix:case-4','3759ec9a22bc0acc2f8e1c91e6b225ab9689ca3c8bc2febeeea85711e2086c14',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'rainbow',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'fix:case-5','108671bf88bff15864703fe93ed4c719abfeea04b17c25801e23e6a2f0ca070a',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'moon',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'fix:how','02c4c7b394a0e37bee82f6e9fe71b8bf4486d52001b8559003f9f04199a59b90',5,false,'{}'::jsonb,'{}'::text[],array['# the first 3 letters sit at 0, 1, 2: w[0:3]','# the last 3 start at -3 and run to the end: leave the end out','print(w[0:3], w[-3:])','# line 1 stays as it is'],null,false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'write:case-1','07b3f1c2eb6c9a7441b227dfddbf0e0dc769107794d9bf93c69471f58c427e1e',1,true,'{}'::jsonb,'{}'::text[],array['level True'],E'level',true),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'write:case-2','347856b6fc548e28f37804fbdbab114b85e76ea7b75e8e7ce0c6d8d8498c0340',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'tide',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'write:case-3','2529906041fd4f8ad3f30aa6ce6b426af2610402561e82d320a46074e5e2078f',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'noon',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'write:case-4','05d6ee999d7c9656f867a51c43907fc5a3566131fe3a80fb86537304e84b7751',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'a',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'write:case-5','174f8d4053409b4c0a5a37f882194ca9cd8456eac0516bb9504f1b50a40e53a7',1,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'island',false),
 ('f1500000-0000-4000-8000-000000000105'::uuid,'write:how','e04d55a576aed8bdc2f4b839838f10ce2347798625559cba024523d844e16b5c',5,false,'{}'::jsonb,'{}'::text[],array['# a step of -1 walks the word backwards','r = w[::-1]','# read w first; then print r, and whether w == r'],null,false)
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;
 insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values('f1500000-0000-4000-8000-000000000106',v_org,'d1000000-0000-4000-8000-000000000005','e1500000-0000-4000-8000-000000000001','hkico-py1-final','{"en":"Module 1 challenge: real HKICO questions","th":"โจทย์ท้าทายท้ายบทที่ 1: ข้อสอบ HKICO จริง"}',106,'trace',50,'posn-2026-09-v1','["hkico-py1-final:challenge"]') on conflict do nothing;
 -- removed steps lose their keys; their answers cascade
 delete from public.lesson_step_keys where lesson_id='f1500000-0000-4000-8000-000000000106'::uuid and step not in ('q1','q2','q3','q4','challenge');
 insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values
 ('f1500000-0000-4000-8000-000000000106'::uuid,'q1','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',2,false,'{}'::jsonb,array['a'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000106'::uuid,'q2','18ac3e7343f016890c510e93f935261169d9e3f565436429830faf0934f4f8e4',2,false,'{}'::jsonb,array['d'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000106'::uuid,'q3','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',2,false,'{}'::jsonb,array['a'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000106'::uuid,'q4','3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d',2,false,'{}'::jsonb,array['b'],'{}'::text[]),
 ('f1500000-0000-4000-8000-000000000106'::uuid,'challenge','ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',5,true,'{}'::jsonb,array['a'],'{}'::text[])
 on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;
 if (select count(*) from public.lessons l where l.org_id = v_org and l.course_id = 'd1000000-0000-4000-8000-000000000005') <> 6 then
  raise exception 'Lessons not loaded' using errcode = '55000'; end if;
end $hkc$;
