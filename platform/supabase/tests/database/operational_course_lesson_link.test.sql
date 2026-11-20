begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- T1 P4·C prep (GPT, 20261120090000_operational_course_lesson_link.sql): a sold (operational) course names the lesson
-- course it teaches. Checks the column and its key, that the link stays inside one school, that a linked lesson course
-- cannot be deleted from under it, who reads the link, and the seeded made-up test course. Synthetic rows only (c4c…);
-- all of it rolls back.

-- 1. Shape.
select has_column('public','operational_courses','lesson_course_id','operational_courses has lesson_course_id');
select col_type_is('public','operational_courses','lesson_course_id','uuid','lesson_course_id is a uuid');
select col_is_null('public','operational_courses','lesson_course_id','lesson_course_id may be empty (older catalog rows)');
select ok(exists(select 1 from pg_constraint where conname='operational_course_lesson_course_fk' and contype='f'
  and confrelid='public.courses'::regclass and confdeltype='r'),
  'the link is a same-school key to public.courses that restricts deletes');
select has_index('public','operational_courses','operational_courses_lesson_course','the link has an index');

-- 2. The seeded test course (seed 30): active, local, teachers restricted, regular coding-knight pay, linked to the
--    published HKICO Python lesson course that has lessons.
select is((select lesson_course_id from public.operational_courses where id='0c100000-0000-4000-8000-000000000001'),
  'd1000000-0000-4000-8000-000000000005'::uuid,'the test course teaches HKICO Python');
select ok((select c.published from public.courses c where c.id='d1000000-0000-4000-8000-000000000005'),
  'the linked lesson course is published');
select ok((select count(*) from public.lessons l where l.course_id='d1000000-0000-4000-8000-000000000005')>0,
  'the linked lesson course has lessons');
select is((select (status,kind,restrict_teachers,default_pay_kind,default_course_levels)::text from public.operational_courses
  where id='0c100000-0000-4000-8000-000000000001'),'(active,local,t,regular,{coding-knight})',
  'the test course is active, local, teacher-restricted and on the regular coding-knight pay');
select ok(exists(select 1 from public.pay_rates where org_id='11111111-1111-4111-8111-111111111111' and pay_kind='regular'
  and course_level='coding-knight'),'its pay level has a confirmed SalaryRevision rate (no new rate)');
select is((select array_agg(p.display_name order by p.display_name) from public.operational_course_teachers t
  join public.profiles p on p.id=t.teacher_id where t.course_id='0c100000-0000-4000-8000-000000000001'),
  array['Demo Teacher A','Demo Teacher First'],'only Demo Teacher A and Demo Teacher First may teach it');

-- 3. The link stays inside one school: a School A sold course cannot point at a School B lesson course.
--    A fresh synthetic lesson course with nothing else pointing at it, so a refused delete below can only be this key.
insert into public.courses(id,org_id,slug,title,published) values
 ('c4c00000-0000-4000-8000-0000000000c1','11111111-1111-4111-8111-111111111111','c4c-synthetic','{"en":"C4C lesson course","th":"C4C lesson course"}',true);
insert into public.operational_courses(id,org_id,name,kind) values
 ('c4c00000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','C4C synthetic course','custom');
select throws_ok($$update public.operational_courses set lesson_course_id='d2000000-0000-4000-8000-000000000001'
  where id='c4c00000-0000-4000-8000-000000000001'$$,'23503',null,'a link to another school''s lesson course is refused');
select lives_ok($$update public.operational_courses set lesson_course_id='c4c00000-0000-4000-8000-0000000000c1'
  where id='c4c00000-0000-4000-8000-000000000001'$$,'a link to the same school''s lesson course is kept');

-- 4. A linked lesson course cannot be deleted from under the sold course; once unlinked it can.
select throws_ok($$delete from public.courses where id='c4c00000-0000-4000-8000-0000000000c1'$$,'23503',null,
  'deleting a lesson course that a sold course teaches is refused');
update public.operational_courses set lesson_course_id=null where id='c4c00000-0000-4000-8000-000000000001';
select lives_ok($$delete from public.courses where id='c4c00000-0000-4000-8000-0000000000c1'$$,
  'an unlinked lesson course can be deleted (the refusal above was the link)');

-- 5. Reads: the existing row policy covers the new column. School A admin sees the link; School B admin sees nothing
--    of School A; a teacher who teaches no class of the test course does not see it.
create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((select lesson_course_id from public.operational_courses where id='0c100000-0000-4000-8000-000000000001'),
  'd1000000-0000-4000-8000-000000000005'::uuid,'School A admin reads the link');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select is((select count(*) from public.operational_courses where org_id='11111111-1111-4111-8111-111111111111'),0::bigint,
  'School B admin reads no School A course');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000003');
select is((select count(*) from public.operational_courses where id='0c100000-0000-4000-8000-000000000001'),0::bigint,
  'a teacher with no class of the course does not read it');
reset role;

-- 6. Writes stay with the audited RPCs: a signed-in admin cannot set the column directly.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$update public.operational_courses set lesson_course_id=null where id='0c100000-0000-4000-8000-000000000001'$$,
  '42501',null,'no direct write to the link');
reset role;

select * from finish();
rollback;
