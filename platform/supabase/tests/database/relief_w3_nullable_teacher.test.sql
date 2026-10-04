begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W3 companion (Claude c7d7e594, 20261004115900_nullable_class_teacher.sql): classes.teacher_id may be NULL for
-- an admin-managed, name-only class. NULL grants nothing; booking from the class default refuses with nothing
-- inserted; a teacher set later passes every existing guard. Synthetic rows (a30…); everything rolls back.
-- N1 ca000a30-…01: created name-only by the admin through RLS. N2 …02: teacher A, cleared to NULL by the admin.
-- D …03: a declined class. R …04: an open class used for the preflight gate.

-- 1. Schema: only the NOT NULL changes.
select is((select is_nullable from information_schema.columns where table_schema='public' and table_name='classes' and column_name='teacher_id'),'YES','classes.teacher_id is nullable');
select is((select is_nullable from information_schema.columns where table_schema='public' and table_name='sessions' and column_name='teacher_id'),'NO','sessions.teacher_id stays NOT NULL');
select is((select pg_get_constraintdef(oid) from pg_constraint where conname='classes_org_id_teacher_id_fkey' and conrelid='public.classes'::regclass),
 'FOREIGN KEY (org_id, teacher_id) REFERENCES profiles(org_id, id)','the school key on (org_id, teacher_id) is unchanged');
select is((select indexdef from pg_indexes where schemaname='public' and indexname='classes_teacher'),
 'CREATE INDEX classes_teacher ON public.classes USING btree (org_id, teacher_id)','the (org_id, teacher_id) index is unchanged');
select results_eq($$select id::text, teacher_id::text from public.classes where id::text like 'c_000000-0000-4000-8000-00000000000_' order by id$$,
 $$select * from (values ('c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'),
  ('c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003'),
  ('c2000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000008')) v$$,'the seed classes keep their teachers');

create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;

-- Fixtures (as postgres): a restricted catalog course listing teacher A; N2 with teacher A; a declined class D.
insert into public.operational_courses(id,org_id,name,kind,restrict_teachers) values
 ('c0000a30-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','A30 restricted course','custom',true);
insert into public.operational_course_teachers(org_id,course_id,teacher_id) values
 ('11111111-1111-4111-8111-111111111111','c0000a30-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000a30-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','A30 class two','00000000-0000-4000-8000-000000000002','active');
insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review,declined_at,declined_by,decline_reason) values
 ('ca000a30-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','A30 declined','00000000-0000-4000-8000-000000000002','archived',true,now(),'00000000-0000-4000-8000-000000000001','a30 test');

-- 2. The admin creates a name-only class through RLS; clears and re-clears a teacher.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$insert into public.classes(id,org_id,name) values('ca000a30-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','A30 name only')$$,
 'an admin saves a class with its name only');
select is((select teacher_id from public.classes where id='ca000a30-0000-4000-8000-000000000001'),null::uuid,'the name-only class has no teacher');
select lives_ok($$update public.classes set teacher_id=null where id='ca000a30-0000-4000-8000-000000000002'$$,'an admin clears a class teacher (X to NULL)');
select lives_ok($$update public.classes set teacher_id=null, name='A30 class two (no teacher)' where id='ca000a30-0000-4000-8000-000000000002'$$,'NULL to NULL with another change is allowed');
select throws_ok($$update public.classes set teacher_id=null where id='ca000a30-0000-4000-8000-000000000003'$$,'55000',null,'a declined class still refuses changes');
reset role;
select is((select teacher_id from public.classes where id='ca000a30-0000-4000-8000-000000000002'),null::uuid,'class two now has no teacher');
select is((select teacher_id::text from public.classes where id='ca000a30-0000-4000-8000-000000000003'),'00000000-0000-4000-8000-000000000002','the declined class kept its teacher');
-- Class details, a course link and a catalog course on N1 (as postgres), so every class table has a row to hide.
insert into public.class_courses(org_id,class_id,course_id,version_id) values
 ('11111111-1111-4111-8111-111111111111','ca000a30-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001');
insert into public.class_operational_courses(org_id,class_id,course_id) values
 ('11111111-1111-4111-8111-111111111111','ca000a30-0000-4000-8000-000000000001','c0000a30-0000-4000-8000-000000000001');
insert into public.class_operations_details(org_id,class_id,current_round) values
 ('11111111-1111-4111-8111-111111111111','ca000a30-0000-4000-8000-000000000001',1);

-- 3. Non-admins cannot create or edit classes.
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select throws_ok($$insert into public.classes(id,org_id,name) values('ca000a30-0000-4000-8000-000000000009','11111111-1111-4111-8111-111111111111','A30 teacher made')$$,
 '42501',null,'a teacher cannot create a class');
update public.classes set teacher_id='00000000-0000-4000-8000-000000000002' where id='ca000a30-0000-4000-8000-000000000001';
reset role;
select is((select teacher_id from public.classes where id='ca000a30-0000-4000-8000-000000000001'),null::uuid,'a teacher cannot claim a teacherless class (RLS hides it)');

-- 4. The NULL-teacher class is invisible to everyone but admins (classes, class_courses, catalog link, details).
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select is(concat_ws(',',(select count(*) from public.classes where id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_courses where class_id='ca000a30-0000-4000-8000-000000000001'),
 (select count(*) from public.class_operational_courses where class_id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_operations_details where class_id='ca000a30-0000-4000-8000-000000000001')),'0,0,0,0','teacher A sees none of it');
select is(concat_ws(',',public.teaches_class('ca000a30-0000-4000-8000-000000000001'),public.can_view_class('ca000a30-0000-4000-8000-000000000001'),
 public.teacher_manages_roster('ca000a30-0000-4000-8000-000000000001'),public.can_read_operational_class('ca000a30-0000-4000-8000-000000000001')),'f,f,f,f','teacher A: every access predicate is false');
select ok(public.get_teaching_context()::text not like '%ca000a30-0000-4000-8000-00000000000%','teacher A''s teaching context leaves out both teacherless classes');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000003');
select is(concat_ws(',',(select count(*) from public.classes where id::text like 'ca000a30-0000-4000-8000-00000000000_' and declined_at is null),(select count(*) from public.class_courses where class_id='ca000a30-0000-4000-8000-000000000001'),
 (select count(*) from public.class_operational_courses where class_id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_operations_details where class_id='ca000a30-0000-4000-8000-000000000001')),'0,0,0,0','another teacher sees none of it');
select is(concat_ws(',',public.teaches_class('ca000a30-0000-4000-8000-000000000002'),public.can_view_class('ca000a30-0000-4000-8000-000000000002'),
 public.teacher_manages_roster('ca000a30-0000-4000-8000-000000000002'),public.can_read_operational_class('ca000a30-0000-4000-8000-000000000002')),'f,f,f,f','another teacher: every predicate false on the cleared class');
select ok(public.get_teaching_context()::text not like '%ca000a30-0000-4000-8000-00000000000%','another teacher''s context leaves them out');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select is(concat_ws(',',public.teaches_class('ca000a30-0000-4000-8000-000000000002'),public.can_view_class('ca000a30-0000-4000-8000-000000000002'),
 public.teacher_manages_roster('ca000a30-0000-4000-8000-000000000002'),public.can_read_operational_class('ca000a30-0000-4000-8000-000000000002')),'f,f,f,f','the former teacher of the cleared class loses access');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000007');
select is(concat_ws(',',(select count(*) from public.classes where id::text like 'ca000a30-0000-4000-8000-00000000000_' and declined_at is null),(select count(*) from public.class_courses where class_id='ca000a30-0000-4000-8000-000000000001'),
 (select count(*) from public.class_operational_courses where class_id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_operations_details where class_id='ca000a30-0000-4000-8000-000000000001')),'0,0,0,0','the frozen account sees none of it');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000004');
select is(concat_ws(',',(select count(*) from public.classes where id::text like 'ca000a30-0000-4000-8000-00000000000_'),(select count(*) from public.class_courses where class_id='ca000a30-0000-4000-8000-000000000001'),
 (select count(*) from public.class_operational_courses where class_id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_operations_details where class_id='ca000a30-0000-4000-8000-000000000001')),'0,0,0,0','a pupil sees none of it');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000006');
select is(concat_ws(',',(select count(*) from public.classes where id::text like 'ca000a30-0000-4000-8000-00000000000_'),(select count(*) from public.class_courses where class_id='ca000a30-0000-4000-8000-000000000001'),
 (select count(*) from public.class_operational_courses where class_id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_operations_details where class_id='ca000a30-0000-4000-8000-000000000001')),'0,0,0,0','a parent sees none of it');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000008');
select is((select count(*) from public.classes where id::text like 'ca000a30-0000-4000-8000-00000000000_')::int,0,'another school''s admin sees none of it');
reset role;
set local role anon;
select throws_ok($$select count(*) from public.classes$$,'42501',null,'anon cannot read classes');
select throws_ok($$select count(*) from public.class_operations_details$$,'42501',null,'anon cannot read class details');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is(concat_ws(',',(select count(*) from public.classes where id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_courses where class_id='ca000a30-0000-4000-8000-000000000001'),
 (select count(*) from public.class_operational_courses where class_id='ca000a30-0000-4000-8000-000000000001'),(select count(*) from public.class_operations_details where class_id='ca000a30-0000-4000-8000-000000000001')),'1,1,1,1','the admin sees all of it');

-- 5. Booking from the class default refuses; nothing is inserted.
select throws_ok($$select public.schedule_sessions('ca000a30-0000-4000-8000-000000000001',null,null,'2028-03-06 03:00Z',60,2)$$,'22023','Teacher unavailable','weekly scheduling from the class default refuses a teacherless class');
select throws_ok($$select public.preview_session_batch('ca000a30-0000-4000-8000-000000000001',null,'[{"starts_at":"2028-03-07T03:00:00Z","minutes":60,"teacher_id":null,"room_id":null}]','weekly',null,'{}')$$,
 '22023','Invalid batch row','a batch row with no teacher is refused');
select throws_ok($$select public.book_session_batch('5ba0a300-0000-4000-8000-000000000001','ca000a30-0000-4000-8000-000000000001',null,'[{"starts_at":"2028-03-07T03:00:00Z","minutes":60,"teacher_id":null,"room_id":null}]','weekly',null,'{}','{}')$$,
 '22023','Invalid batch row','booking a batch row with no teacher is refused');
reset role;
select throws_ok($$select public.generate_class_sessions_record('00000000-0000-4000-8000-000000000001','ca000a30-0000-4000-8000-000000000001','2028-03-01','2028-03-31','weekly',null,'{}','{}',false)$$,
 '22023','Teacher unavailable','generating meetings from the class pattern refuses a teacherless class');
select is((select count(*) from public.sessions where class_id::text like 'ca000a30-%')::int,0,'no meeting was inserted by any refused path');
select is((select count(*) from public.session_booking_batches where payload->>'class' like 'ca000a30-%')::int,0,'no batch receipt was written');
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select throws_ok($$select public.create_unscheduled_session('ca000a30-0000-4000-8000-000000000001','2026-04-06 03:00Z',60,null)$$,'42501','Class access denied','a teacher cannot report an extra in a teacherless class');
select throws_ok($$select public.schedule_extra_session('ca000a30-0000-4000-8000-000000000001',clock_timestamp()+interval '30 minutes',60,null)$$,'42501','Class access denied','a teacher cannot plan an extra in a teacherless class');
reset role;

-- 6. An explicit teacher still books, and the booked-meeting paths work (admin roster, the meeting's teacher).
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((select count(*) from public.schedule_sessions('ca000a30-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000002','2028-03-06 03:00Z',60,2))::int,2,'an explicit listed teacher books two weekly meetings');
select throws_ok($$select public.schedule_sessions('ca000a30-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000003','2028-04-06 03:00Z',60,1)$$,'22023',null,'an explicit teacher off the restricted course list is still refused');
select is((public.preview_session_batch('ca000a30-0000-4000-8000-000000000001',null,'[{"starts_at":"2028-05-07T03:00:00Z","minutes":60,"teacher_id":"00000000-0000-4000-8000-000000000002","room_id":null}]','weekly',null,'{}')->'issues'),'[]'::jsonb,
 'a batch with an explicit teacher previews with no issues');
select is((public.book_session_batch('5ba0a300-0000-4000-8000-000000000002','ca000a30-0000-4000-8000-000000000001',null,'[{"starts_at":"2028-05-07T03:00:00Z","minutes":60,"teacher_id":"00000000-0000-4000-8000-000000000002","room_id":null}]','weekly',null,'{}',
 public.preview_session_batch('ca000a30-0000-4000-8000-000000000001',null,'[{"starts_at":"2028-05-07T03:00:00Z","minutes":60,"teacher_id":"00000000-0000-4000-8000-000000000002","room_id":null}]','weekly',null,'{}')->'settings')->>'count')::int,1,
 'and books it');
select lives_ok($$insert into public.class_members(org_id,class_id,student_id,joined_at) values('11111111-1111-4111-8111-111111111111','ca000a30-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','2028-01-01T00:00:00Z')$$,
 'the admin adds a pupil to the teacherless class');
reset role;
select is((select count(*) from public.sessions where class_id='ca000a30-0000-4000-8000-000000000001' and teacher_id='00000000-0000-4000-8000-000000000002')::int,3,'all three booked meetings carry teacher A');
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select is((select count(*) from public.sessions where class_id='ca000a30-0000-4000-8000-000000000001')::int,3,'teacher A reads the meetings booked for them');
select is(concat_ws(',',public.teaches_class('ca000a30-0000-4000-8000-000000000001'),public.teacher_manages_roster('ca000a30-0000-4000-8000-000000000001'),public.can_read_operational_class('ca000a30-0000-4000-8000-000000000001')),
 'f,f,t','a meeting teacher reads operations of that class but does not teach it or manage its roster');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000005');
select is((select count(*) from public.classes where id='ca000a30-0000-4000-8000-000000000001')::int,1,'the enrolled pupil sees their class (membership path)');
reset role;

-- 7. Setting a teacher later goes through every guard.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000004' where id='ca000a30-0000-4000-8000-000000000001'$$,'42501',null,'a pupil cannot become the class teacher');
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000003' where id='ca000a30-0000-4000-8000-000000000001'$$,'22023','Teacher not eligible for course','a teacher off the restricted course list is refused (W1 guard)');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000003' where id='ca000a30-0000-4000-8000-000000000002'$$,'an active teacher is set on a class with no catalog course');
select lives_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000002' where id='ca000a30-0000-4000-8000-000000000001'$$,'a listed teacher is set on the restricted class');
reset role;
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000008' where id='ca000a30-0000-4000-8000-000000000002'$$,'23503',null,'another school''s teacher is refused by the school key');
select pg_temp.as_user('00000000-0000-4000-8000-000000000002');
select is(concat_ws(',',public.teaches_class('ca000a30-0000-4000-8000-000000000001'),public.teacher_manages_roster('ca000a30-0000-4000-8000-000000000001')),'t,t','once set, the teacher teaches and manages the class');
reset role;

-- 8. The preflight gate: a teacherless open class passes; a set teacher who may not teach still stops it.
update public.classes set teacher_id=null where id='ca000a30-0000-4000-8000-000000000002';
select lives_ok($$select public.assert_class_teachers_valid()$$,'the gate passes with a name-only open class present');
alter table public.classes disable trigger user;
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000a30-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','A30 bad teacher','00000000-0000-4000-8000-000000000004','active');
alter table public.classes enable trigger user;
select throws_ok($$select public.assert_class_teachers_valid()$$,'55000',null,'the gate still stops an open class whose set teacher may not teach');
select ok(not has_function_privilege('authenticated','public.assert_class_teachers_valid()','execute') and not has_function_privilege('anon','public.assert_class_teachers_valid()','execute'),'the gate is not executable by API roles');

select * from finish();
rollback;
