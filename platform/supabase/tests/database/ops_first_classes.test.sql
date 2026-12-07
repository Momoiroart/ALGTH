begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(118);

-- Ops-first migration, C1 (contract K1-K8) and K16's DB part (docs/MIGRATION_PLAN.md section 6, K2 per the
-- Owner-approved D4 default; docs/MIGRATION_CORE_DESIGN.md r2 sections 2.1, 4 and 6). Written from the contract,
-- not from the migration. Where the contract fixes no message, only the SQLSTATE is asserted.
-- Seed people: 1 admin A (+teacher), 2 teacher of class A, 3 teacher of other class, 4 and 5 pupils,
-- 6 parent A, 7 frozen admin, 8 admin B (+teacher). Synthetic fixtures use ...09xx ids. Everything rolls back.
create function pg_temp.affected(statement text) returns bigint language plpgsql as $t$
declare n bigint; begin execute statement; get diagnostics n = row_count; return n; end $t$;

-- K1-K5: new columns, defaults and checks.
select is((select count(*)::integer from public.classes where learning_platform<>'ours'),0,
 'every class that existed before the migration learns on our platform (K1 default)');
select is((select jsonb_object_agg(column_name,data_type||'|'||is_nullable) from information_schema.columns
 where table_schema='public' and table_name='classes'
  and column_name in ('learning_platform','code','branch','weekly_pattern','starts_on','ends_on','source_ref')),
 '{"learning_platform":"text|NO","code":"text|YES","branch":"text|NO","weekly_pattern":"jsonb|NO","starts_on":"date|YES","ends_on":"date|YES","source_ref":"text|YES"}'::jsonb,
 'the seven class columns have the agreed types and nullability');
select lives_ok($$insert into public.classes(id,org_id,name,teacher_id) values('c0000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111','Test Class 901','00000000-0000-4000-8000-000000000002')$$,
 'an insert without the new columns still works (ClassesTab, seed and fixture shape)');
select is((select row(learning_platform,code,branch,weekly_pattern,starts_on,ends_on,source_ref)::text from public.classes where id='c0000000-0000-4000-8000-000000000901'),
 row('ours',null::text,'','[]'::jsonb,null::date,null::date,null::text)::text,
 'defaults: ours, no code, empty branch, no weekly slots, no dates, no source_ref');

-- K1 learning_platform.
select throws_ok($$insert into public.classes(org_id,name,teacher_id,learning_platform) values('11111111-1111-4111-8111-111111111111','Test Class Bad Platform','00000000-0000-4000-8000-000000000002','moodle')$$,
 '23514',null,'learning_platform accepts only ours or algonova');
select lives_ok($$insert into public.classes(id,org_id,name,teacher_id,learning_platform) values
 ('c0000000-0000-4000-8000-000000000902','11111111-1111-4111-8111-111111111111','Test Class 902','00000000-0000-4000-8000-000000000002','algonova'),
 ('c0000000-0000-4000-8000-000000000903','11111111-1111-4111-8111-111111111111','Test Class 903','00000000-0000-4000-8000-000000000003','algonova')$$,
 'an algonova class can be created');

-- K2 code: trimmed, 1-60, no control characters, lowercase, unique per school where set (D4 default).
select lives_ok($$update public.classes set code='tc901' where id='c0000000-0000-4000-8000-000000000901'$$,'a lowercase code is accepted');
select throws_ok(format($$update public.classes set code=%L where id='c0000000-0000-4000-8000-000000000902'$$,v),'23514',null,'code rejects '||label)
 from (values ('uppercase letters','TC902'),('surrounding spaces',' tc902'),('an empty value',''),
  ('61 characters',repeat('a',61)),('a control character','tc'||chr(9)||'902')) t(label,v);
select lives_ok($$update public.classes set code=repeat('b',60) where id='c0000000-0000-4000-8000-000000000903'$$,'a 60-character code is accepted');
select throws_ok($$update public.classes set code='tc901' where id='c0000000-0000-4000-8000-000000000902'$$,'23505',null,
 'a code is unique within a school');
select lives_ok($$update public.classes set code='tc901' where id='c2000000-0000-4000-8000-000000000001'$$,
 'the same code may exist in another school');

-- K3 branch: not null, trimmed, at most 60.
select lives_ok($$update public.classes set branch='Online' where id='c0000000-0000-4000-8000-000000000901'$$,'a canonical branch is accepted');
select throws_ok(format($$update public.classes set branch=%L where id='c0000000-0000-4000-8000-000000000901'$$,v),'23514',null,'branch rejects '||label)
 from (values ('61 characters',repeat('b',61)),('surrounding spaces',' Online')) t(label,v);
select throws_ok($$update public.classes set branch=null where id='c0000000-0000-4000-8000-000000000901'$$,'23502',null,'branch is never null');

-- K5 dates (Bangkok dates, nullable, ends_on >= starts_on).
select throws_ok($$update public.classes set starts_on='2026-10-06',ends_on='2026-10-05' where id='c0000000-0000-4000-8000-000000000901'$$,
 '23514',null,'ends_on before starts_on is rejected');
select lives_ok($$update public.classes set starts_on='2026-10-06',ends_on='2026-10-06' where id='c0000000-0000-4000-8000-000000000901'$$,'a class may start and end on one day');
select lives_ok($$update public.classes set starts_on='2026-10-06',ends_on=null where id='c0000000-0000-4000-8000-000000000901'$$,'a class may be open-ended');

-- K4 weekly_pattern: at most 7 slots {"day":1-7,"start":"HH:MM","minutes":15-480,"room_id"?:uuid}, no repeated
-- (day,start), no other keys. The CHECK cannot see rooms, so any well-formed uuid passes here.
select lives_ok($$update public.classes set weekly_pattern='[{"day":6,"start":"09:00","minutes":90,"room_id":"e0000000-0000-4000-8000-000000000901"},{"day":6,"start":"13:30","minutes":60}]' where id='c0000000-0000-4000-8000-000000000901'$$,
 'two slots on one day, with and without a room, are accepted');
select lives_ok($$update public.classes set weekly_pattern='[{"day":1,"start":"00:00","minutes":15},{"day":2,"start":"23:59","minutes":480},{"day":3,"start":"10:00","minutes":60},{"day":4,"start":"10:00","minutes":60},{"day":5,"start":"10:00","minutes":60},{"day":6,"start":"10:00","minutes":60},{"day":7,"start":"10:00","minutes":60}]' where id='c0000000-0000-4000-8000-000000000901'$$,
 'seven slots at the limits (days 1 and 7, 00:00 and 23:59, 15 and 480 minutes) are accepted');
select throws_ok(format($$update public.classes set weekly_pattern=%L::jsonb where id='c0000000-0000-4000-8000-000000000901'$$,p),'23514',null,'weekly_pattern rejects '||label)
 from (values
  ('an object instead of an array','{"day":1,"start":"09:00","minutes":60}'),
  ('a JSON null','null'),
  ('eight slots','[{"day":1,"start":"09:00","minutes":60},{"day":2,"start":"09:00","minutes":60},{"day":3,"start":"09:00","minutes":60},{"day":4,"start":"09:00","minutes":60},{"day":5,"start":"09:00","minutes":60},{"day":6,"start":"09:00","minutes":60},{"day":7,"start":"09:00","minutes":60},{"day":1,"start":"13:00","minutes":60}]'),
  ('a repeated day and start','[{"day":2,"start":"09:00","minutes":60},{"day":2,"start":"09:00","minutes":90}]'),
  ('day 0','[{"day":0,"start":"09:00","minutes":60}]'),
  ('day 8','[{"day":8,"start":"09:00","minutes":60}]'),
  ('a day given as text','[{"day":"1","start":"09:00","minutes":60}]'),
  ('a fractional day','[{"day":1.5,"start":"09:00","minutes":60}]'),
  ('start 24:00','[{"day":1,"start":"24:00","minutes":60}]'),
  ('start 9:00 without the leading zero','[{"day":1,"start":"9:00","minutes":60}]'),
  ('start 09:60','[{"day":1,"start":"09:60","minutes":60}]'),
  ('a start with seconds','[{"day":1,"start":"09:00:00","minutes":60}]'),
  ('14 minutes','[{"day":1,"start":"09:00","minutes":14}]'),
  ('481 minutes','[{"day":1,"start":"09:00","minutes":481}]'),
  ('minutes given as text','[{"day":1,"start":"09:00","minutes":"60"}]'),
  ('an unknown key','[{"day":1,"start":"09:00","minutes":60,"note":"x"}]'),
  ('a missing key','[{"day":1,"start":"09:00"}]'),
  ('a room_id that is not a uuid','[{"day":1,"start":"09:00","minutes":60,"room_id":"room-1"}]'),
  ('a room_id that is a number','[{"day":1,"start":"09:00","minutes":60,"room_id":901}]'),
  ('a slot that is not an object','[1]')) t(label,p);
-- K4 says uuid, and uuid text is case-insensitive: an upper-case room_id is accepted from any writer and stored in
-- canonical lower case, so readers can compare it as text.
select ok(public.valid_weekly_pattern('[{"day":1,"start":"09:00","minutes":60,"room_id":"E0000000-0000-4000-8000-00000000090A"}]'),
 'valid_weekly_pattern accepts an upper-case room_id');
select lives_ok($$update public.classes set weekly_pattern='[{"day":6,"start":"09:00","minutes":90,"room_id":"E0000000-0000-4000-8000-00000000090A"},{"day":6,"start":"13:30","minutes":60}]' where id='c0000000-0000-4000-8000-000000000901'$$,
 'a direct write with an upper-case room_id is accepted');
select is((select weekly_pattern from public.classes where id='c0000000-0000-4000-8000-000000000901'),
 '[{"day":6,"start":"09:00","minutes":90,"room_id":"e0000000-0000-4000-8000-00000000090a"},{"day":6,"start":"13:30","minutes":60}]'::jsonb,
 'the room_id is stored in lower case and the slots keep their order');

-- K6 source_ref: opaque, unique per school, set only by owner-level (definer) code. Raw statements here run as
-- postgres, which is what upsert_class_records runs as.
select lives_ok($$insert into public.classes(id,org_id,name,teacher_id,learning_platform,code,source_ref) values('c0000000-0000-4000-8000-000000000904','11111111-1111-4111-8111-111111111111','Test Class 904','00000000-0000-4000-8000-000000000002','algonova','tc904','classdb:tc904')$$,
 'owner-level code sets source_ref');
select throws_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class Same Ref','00000000-0000-4000-8000-000000000003','classdb:tc904')$$,
 '23505',null,'source_ref is unique within a school');
select lives_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('22222222-2222-4222-8222-222222222222','Test Class B Ref','00000000-0000-4000-8000-000000000008','classdb:tc904')$$,
 'the same source_ref may exist in another school');
select throws_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class Bad Ref','00000000-0000-4000-8000-000000000003','classdb:'||chr(10)||'x')$$,
 '23514',null,'source_ref rejects control characters');
-- K6 shape (R15a #6): pupils, parents and teachers read source_ref, so it is 'classdb:<code>' with a lowercase code of
-- 1-60 letters, digits, '.', '_' or '-' that starts with a letter or digit, and nothing else, even from owner-level code.
select throws_ok(format($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class Shape','00000000-0000-4000-8000-000000000003',%L)$$,v),
 '23514',null,'source_ref rejects '||label)
 from (values ('another prefix','reg:0000000000000001'),('an upper-case prefix','CLASSDB:tc905'),('an upper-case code','classdb:TC905'),
  ('an empty code','classdb:'),('a code that starts with punctuation','classdb:-tc905'),('a space in the code','classdb:tc 905'),
  ('a 61-character code','classdb:'||repeat('a',61)),('surrounding spaces',' classdb:tc905'),('free text','Test class 905')) t(label,v);
select lives_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class 60','00000000-0000-4000-8000-000000000003','classdb:9'||repeat('a._-',14)||'xyz')$$,
 'source_ref accepts a 60-character code with digits, dots, underscores and hyphens');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$insert into public.classes(id,org_id,name,teacher_id) values('c0000000-0000-4000-8000-000000000911','11111111-1111-4111-8111-111111111111','Test Class 911','00000000-0000-4000-8000-000000000002')$$,
 'an admin still creates a class without source_ref');
select throws_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class Forged','00000000-0000-4000-8000-000000000002','classdb:forged')$$,
 '42501',null,'an admin cannot insert a class with a source_ref');
select throws_ok($$update public.classes set source_ref='classdb:forged' where id='c0000000-0000-4000-8000-000000000911'$$,'42501',null,'an admin cannot set a source_ref');
select throws_ok($$update public.classes set source_ref='classdb:other' where id='c0000000-0000-4000-8000-000000000904'$$,'42501',null,'an admin cannot change a source_ref');
select throws_ok($$update public.classes set source_ref=null where id='c0000000-0000-4000-8000-000000000904'$$,'42501',null,'an admin cannot clear a source_ref');
select lives_ok($$update public.classes set name='Test Class 904 renamed',code='tc904a',branch='Online' where id='c0000000-0000-4000-8000-000000000904'$$,
 'an admin still edits the other fields of an imported class');
reset role;
select is((select source_ref from public.classes where id='c0000000-0000-4000-8000-000000000904'),'classdb:tc904','the admin edit kept the source_ref');
select set_config('request.jwt.claim.sub','',true);
set local role service_role;
select throws_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class Service Ref','00000000-0000-4000-8000-000000000002','classdb:service')$$,
 '42501',null,'a plain service-role insert cannot set a source_ref (only definer functions)');
select throws_ok($$update public.classes set source_ref='classdb:service' where id='c0000000-0000-4000-8000-000000000911'$$,'42501',null,'a plain service-role update cannot set a source_ref');
select lives_ok($$update public.classes set weekly_pattern='[{"day":3,"start":"16:00","minutes":60}]',branch='Online' where id='c0000000-0000-4000-8000-000000000911'$$,
 'a plain service-role update of the other new columns still works (the pattern check runs for every writer)');
reset role;
-- A teacher never reaches guard_class_source_ref: RLS (class_admin) refuses every class insert and hides every class
-- row from an UPDATE. These pin that policy; the guard itself is pinned by the admin and service-role cases above.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$insert into public.classes(org_id,name,teacher_id) values('11111111-1111-4111-8111-111111111111','Test Class Teacher Plain','00000000-0000-4000-8000-000000000002')$$,
 '42501',null,'RLS: a teacher cannot insert any class, even without a source_ref');
select throws_ok($$insert into public.classes(org_id,name,teacher_id,source_ref) values('11111111-1111-4111-8111-111111111111','Test Class Teacher Ref','00000000-0000-4000-8000-000000000002','classdb:teacher')$$,
 '42501',null,'RLS: so a teacher cannot insert a class with a source_ref either');
select is(pg_temp.affected($$update public.classes set source_ref='classdb:teacher'$$),0::bigint,'RLS: a teacher''s UPDATE reaches no class row');
reset role;

-- K7: the replaced class_courses FK. An algonova class has no courses, so no lesson access.
select is((select count(*)::integer from pg_constraint where contype='f' and conrelid='public.class_courses'::regclass and confrelid='public.classes'::regclass),1,
 'class_courses has exactly one foreign key to classes (replaced, not added)');
select is((select c.confdeltype::text||'|'||c.confupdtype::text||'|'||(select string_agg(a.attname,',' order by k.n) from unnest(c.conkey) with ordinality k(att,n)
  join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.att)
 from pg_constraint c where c.contype='f' and c.conrelid='public.class_courses'::regclass and c.confrelid='public.classes'::regclass),
 'c|a|org_id,class_id,learning_platform',
 'that key includes the platform, cascades when a class is deleted and blocks a platform change (no action on update)');
select throws_ok($$insert into public.class_courses(org_id,class_id,course_id,version_id) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000902','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001')$$,
 '23503',null,'an algonova class cannot get a course');
select throws_ok($$insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000902','d1000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','open')$$,
 '23503',null,'an algonova class cannot get lesson access');
select throws_ok($$update public.classes set learning_platform='algonova' where id='c1000000-0000-4000-8000-000000000001'$$,
 '23503',null,'a class with courses cannot switch to algonova');
select lives_ok($$update public.classes set learning_platform='ours' where id='c0000000-0000-4000-8000-000000000903'$$,'an algonova class without courses may switch to ours');
select lives_ok($$insert into public.class_courses(org_id,class_id,course_id,version_id) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000903','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001')$$,
 'once it learns on our platform it can get a course');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$insert into public.class_courses(org_id,class_id,course_id,version_id) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000904','d1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000002')$$,
 '23503',null,'the admin course panel cannot assign a course to an algonova class either');
-- R15a #1: the class course's own platform is pinned to 'ours'. Without that check, a row that names 'algonova' would
-- match an algonova class through the key and give its pupils a course map.
select throws_ok($$insert into public.class_courses(org_id,class_id,course_id,version_id,learning_platform) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000904','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','algonova')$$,
 '23514',null,'a class course that names learning_platform=''algonova'' is refused, even from the admin course panel');
reset role;
select throws_ok($$insert into public.class_courses(org_id,class_id,course_id,version_id,learning_platform) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000904','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','algonova')$$,
 '23514',null,'and from owner-level code');
select lives_ok($$delete from public.classes where id='c0000000-0000-4000-8000-000000000903'$$,
 'owner-level code deletes a class that has a class course');
select is((select count(*) from public.class_courses where class_id='c0000000-0000-4000-8000-000000000903'),0::bigint,
 'its class courses go with it (the replaced key keeps on delete cascade)');

-- Section 4: the learning side is empty for an algonova class. An active, onboarded pupil whose only class is
-- algonova (a fixture; K16 stops such logins being provisioned).
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000951','authenticated','authenticated','test.pupil.951@students.algorithmics.invalid',now(),now());
insert into public.profiles(id,org_id,display_name) values('00000000-0000-4000-8000-000000000951','11111111-1111-4111-8111-111111111111','Test Pupil 951');
insert into public.student_profiles(user_id,org_id,username,must_change_password,onboarding_complete) values('00000000-0000-4000-8000-000000000951','11111111-1111-4111-8111-111111111111','test.pupil.951',false,true);
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000951','11111111-1111-4111-8111-111111111111','student');
insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000902','00000000-0000-4000-8000-000000000951');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select ok(jsonb_array_length(public.get_my_course_map())>0,'control: a pupil of an ours class has a course map');
select ok((select count(*) from public.course_versions)>0,'control: a pupil of an ours class reads its course version (version_read)');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000951',true);
set local role authenticated;
select ok(public.can_view_class('c0000000-0000-4000-8000-000000000902'),'the pupil is a member of the algonova class');
-- Director 13:19 (Mars): an Algonova-only pupil also opens the org-open Mars lesson; everything from classes stays empty.
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->'class_id'<>'null'::jsonb or x->>'course_slug'<>'mars'),0::bigint,'an algonova-only pupil gets no class lessons in the course map');
select is((select count(*) from jsonb_array_elements(public.get_my_course_map()) x where x->>'course_slug'='mars' and x->'class_id'='null'::jsonb),1::bigint,'an algonova-only pupil lists the org-open Mars M1L1');
select is((select count(*) from public.lessons where open_to_org_version is null)+(select count(*) from public.class_courses)+(select count(*) from public.class_lesson_access),0::bigint,
 'an algonova-only pupil sees no lessons, class courses or lesson access');
select ok(not public.can_view_lesson('f1000000-0000-4000-8000-000000000001') and not public.can_view_course('d1000000-0000-4000-8000-000000000001'),
 'can_view_lesson and can_view_course deny');
select is((select count(*) from public.course_versions),0::bigint,'an algonova-only pupil reads no course version (version_read)');
select throws_ok($$select public.save_lesson_draft('f1000000-0000-4000-8000-000000000001','print(1)','demo-v1')$$,'42501',null,
 'learning RPCs refuse (require_learning_lesson)');
reset role;
-- access_manage: the class's own teacher passes the policy, and the course rule still refuses lesson access.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000902','d1000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','open')$$,
 '23503',null,'the teacher of an algonova class cannot open a lesson in it (access_manage, then the course rule)');
reset role;
-- The ops side stays visible to the family (design r2 section 4: can_view_class and session_read are unchanged): a
-- verified parent sees the algonova class and its meeting, and still no course or lesson access for it.
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000951',now());
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('5e000000-0000-4000-8000-000000000902','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000902','00000000-0000-4000-8000-000000000002','2099-01-04 20:00Z','2099-01-04 21:00Z'); -- fixed 03:00 Bangkok: seed 30's Saturday 10:30 class of this teacher never clashes
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select is((select count(*) from public.classes where id='c0000000-0000-4000-8000-000000000902')+(select count(*) from public.sessions where class_id='c0000000-0000-4000-8000-000000000902'),2::bigint,
 'a verified parent sees the algonova class and its meeting');
select is((select count(*) from public.class_courses where class_id='c0000000-0000-4000-8000-000000000902')+(select count(*) from public.class_lesson_access where class_id='c0000000-0000-4000-8000-000000000902'),0::bigint,
 'and no class course or lesson access for it');
reset role;

-- K8 guards: guard_class_state (teacher role, not roster_only), audit_class_platform, guard_class_source_ref.
select is((select coalesce(string_agg(f,',' order by f),'') from unnest(array['guard_class_state','audit_class_platform','guard_class_source_ref']) f
 where not exists(select 1 from pg_trigger t join pg_proc p on p.oid=t.tgfoid where t.tgrelid='public.classes'::regclass and f in (t.tgname,p.proname) and not t.tgisinternal)),'',
 'all three class guards are installed on classes (by trigger or function name)');
select is((select coalesce(string_agg(p.proname||'/'||r,',' order by p.proname,r),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 cross join unnest(array['anon','authenticated']) r
 where n.nspname='public' and p.proname in ('guard_class_state','audit_class_platform','guard_class_source_ref','normalize_class_pattern') and has_function_privilege(r,p.oid,'execute')),'',
 'browser roles cannot execute the class guard functions');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$insert into public.classes(org_id,name,teacher_id) values('11111111-1111-4111-8111-111111111111','Test Class Pupil Teacher','00000000-0000-4000-8000-000000000005')$$,
 '42501',null,'a class teacher must hold the teacher role (an admin cannot make a pupil the teacher)');
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000006' where id='c0000000-0000-4000-8000-000000000911'$$,
 '42501',null,'a parent cannot become a class teacher');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000003' where id='c0000000-0000-4000-8000-000000000911'$$,
 'another teacher can take over the class');
reset role;
select throws_ok($$insert into public.classes(org_id,name,teacher_id) values('11111111-1111-4111-8111-111111111111','Test Class Owner Pupil','00000000-0000-4000-8000-000000000004')$$,
 '42501',null,'owner-level code is held to the teacher rule too');
-- A roster_only person holding a teacher role can only exist by bypassing the role guard (legacy fixture).
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000961','authenticated','authenticated','a0000000-0000-4000-8000-000000000961@nologin.algorithmics.invalid',now(),now());
set local session_replication_role = replica;
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000961','11111111-1111-4111-8111-111111111111','Test Teacher 961','roster_only');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000961','11111111-1111-4111-8111-111111111111','teacher');
set local session_replication_role = origin;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000961' where id='c0000000-0000-4000-8000-000000000911'$$,
 '42501',null,'a roster_only person never teaches a class, even with a teacher role');
reset role;
-- K8 reopen (R15a #7): a class whose teacher has since lost the teacher role may be archived, never reopened.
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000981','authenticated','authenticated','test.teacher.981@example.test',now(),now());
insert into public.profiles(id,org_id,display_name) values('00000000-0000-4000-8000-000000000981','11111111-1111-4111-8111-111111111111','Test Teacher 981');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000981','11111111-1111-4111-8111-111111111111','teacher');
insert into public.classes(id,org_id,name,teacher_id) values('c0000000-0000-4000-8000-000000000931','11111111-1111-4111-8111-111111111111','Test Class 931','00000000-0000-4000-8000-000000000981');
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000981' and role='teacher';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$update public.classes set status='archived' where id='c0000000-0000-4000-8000-000000000931'$$,
 'an admin archives a class whose teacher lost the teacher role (archiving is always allowed)');
select throws_ok(format($$update public.classes set status=%L where id='c0000000-0000-4000-8000-000000000931'$$,s),'42501',null,
 'the archived class cannot be reopened as '||s||' while its teacher lacks the teacher role') from unnest(array['active','paused']) s;
reset role;
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000981','11111111-1111-4111-8111-111111111111','teacher');
set local role authenticated;
select lives_ok($$update public.classes set status='active' where id='c0000000-0000-4000-8000-000000000931'$$,
 'control: once the teacher holds the role again, the admin reopens the class');
reset role;

-- Preflight assert_class_teachers_valid() (SNP pattern: private, fail closed with 55000, deletes nothing).
select is((select coalesce(string_agg(r,','),'') from unnest(array['anon','authenticated','service_role']) r
 where exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='assert_class_teachers_valid' and has_function_privilege(r,p.oid,'execute'))),'',
 'the class-teacher preflight is private');
select lives_ok($$select public.assert_class_teachers_valid()$$,'the preflight passes on the existing classes');
set local session_replication_role = replica;
insert into public.classes(id,org_id,name,teacher_id) values('c0000000-0000-4000-8000-000000000921','11111111-1111-4111-8111-111111111111','Test Class Legacy','00000000-0000-4000-8000-000000000005');
set local session_replication_role = origin;
select throws_ok($$select public.assert_class_teachers_valid()$$,'55000',null,'the preflight stops the migration when a class teacher lacks the teacher role');
delete from public.classes where id='c0000000-0000-4000-8000-000000000921';

-- audit_class_platform: one 'class.platform_changed' row per real change, with the actor, before and after.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$update public.classes set learning_platform='algonova' where id='c0000000-0000-4000-8000-000000000911'$$,'an admin switches a class without courses to algonova');
select lives_ok($$update public.classes set learning_platform='algonova',name='Test Class 911 again' where id='c0000000-0000-4000-8000-000000000911'$$,
 'repeating the same platform is accepted');
reset role;
select is((select string_agg(concat_ws('|',actor_id,entity,detail->>'before',detail->>'after'),',') from public.audit_log
 where action='class.platform_changed' and entity_id='c0000000-0000-4000-8000-000000000911'),
 '00000000-0000-4000-8000-000000000001|classes|ours|algonova',
 'exactly one class.platform_changed row names the admin and the old and new platform');

-- K16 (DB part): no login accounts are provisioned into an algonova class (D3).
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000971','authenticated','authenticated','test.pupil.971@students.algorithmics.invalid',now(),now()),
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000972','authenticated','authenticated','test.pupil.972@students.algorithmics.invalid',now(),now());
select throws_ok($$select public.provision_student_record('00000000-0000-4000-8000-000000000001','c0000000-0000-4000-8000-000000000902','00000000-0000-4000-8000-000000000971','test.pupil.971','Test Pupil 971')$$,
 '42501','Class learns on another platform','provision_student_record refuses an algonova class with the contract message');
select is((select count(*)::integer from public.profiles where id='00000000-0000-4000-8000-000000000971'),0,'the refused call wrote no profile');
select lives_ok($$select public.provision_student_record('00000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000972','test.pupil.972','Test Pupil 972')$$,
 'accounts in a class that learns on our platform still work');

select * from finish();
rollback;
