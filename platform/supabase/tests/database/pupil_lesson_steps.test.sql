-- T2 P7 part 4 (20261114023000_pupil_lesson_steps.sql): where each pupil on today's list is in their lesson now.
-- Needs Claude's 20261114021500_lesson_steps_for.sql first. Synthetic people made inside this transaction in the seed
-- Demo Schools A and B, one synthetic lesson on the seed course (the lesson_steps_for.test.sql fixture pattern).
-- Written by GPT, not run by GPT (Relief runs pgTAP). The rollback undoes all.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(12);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('c1a55800-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create function pg_temp.hint_of(q text) returns text language plpgsql as $$
declare h text;
begin
 execute q; return 'none';
exception when others then get stacked diagnostics h=pg_exception_hint; return coalesce(nullif(h,''),'no hint: '||sqlerrm);
end $$;

-- School A (seed 1111...): k(2) teacher of class A, k(3) admin, k(4) teacher of class B, k(5) and k(8) pupils of class A,
-- k(6) joined class A after the meeting, k(7) a pupil of class B who came to class A as a make-up visitor,
-- k(9) a pupil of class B who did not come. School B (seed 2222...): k(10) admin.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','roster-steps-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,9,10]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),'11111111-1111-4111-8111-111111111111','Synthetic roster teacher A','active'),
 (pg_temp.k(3),'11111111-1111-4111-8111-111111111111','Synthetic roster admin','active'),
 (pg_temp.k(4),'11111111-1111-4111-8111-111111111111','Synthetic roster teacher B','active'),
 (pg_temp.k(5),'11111111-1111-4111-8111-111111111111','Synthetic roster pupil A','active'),
 (pg_temp.k(6),'11111111-1111-4111-8111-111111111111','Synthetic roster pupil late joiner','active'),
 (pg_temp.k(7),'11111111-1111-4111-8111-111111111111','Synthetic roster pupil visitor','active'),
 (pg_temp.k(8),'11111111-1111-4111-8111-111111111111','Synthetic roster pupil not started','active'),
 (pg_temp.k(9),'11111111-1111-4111-8111-111111111111','Synthetic roster pupil other class','active'),
 (pg_temp.k(10),'22222222-2222-4222-8222-222222222222','Synthetic roster other admin','active');
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),'11111111-1111-4111-8111-111111111111','teacher'),(pg_temp.k(3),'11111111-1111-4111-8111-111111111111','admin'),
 (pg_temp.k(4),'11111111-1111-4111-8111-111111111111','teacher'),(pg_temp.k(5),'11111111-1111-4111-8111-111111111111','student'),
 (pg_temp.k(6),'11111111-1111-4111-8111-111111111111','student'),(pg_temp.k(7),'11111111-1111-4111-8111-111111111111','student'),
 (pg_temp.k(8),'11111111-1111-4111-8111-111111111111','student'),(pg_temp.k(9),'11111111-1111-4111-8111-111111111111','student'),
 (pg_temp.k(10),'22222222-2222-4222-8222-222222222222','admin');
-- class_members needs a student_profiles row for each pupil (class_members_org_id_student_id_fkey).
insert into public.student_profiles(user_id,org_id,username)
 select pg_temp.k(n),'11111111-1111-4111-8111-111111111111','synthetic.roster.'||n from unnest(array[5,6,7,8,9]) n;
insert into public.classes(id,org_id,name,teacher_id,status) values
 (pg_temp.k(20),'11111111-1111-4111-8111-111111111111','Synthetic roster class A',pg_temp.k(2),'active'),
 (pg_temp.k(21),'11111111-1111-4111-8111-111111111111','Synthetic roster class B',pg_temp.k(4),'active');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111',pg_temp.k(20),pg_temp.k(5),'2026-01-01T00:00:00Z'),
 ('11111111-1111-4111-8111-111111111111',pg_temp.k(20),pg_temp.k(8),'2026-01-01T00:00:00Z'),
 ('11111111-1111-4111-8111-111111111111',pg_temp.k(20),pg_temp.k(6),now()),
 ('11111111-1111-4111-8111-111111111111',pg_temp.k(21),pg_temp.k(7),'2026-01-01T00:00:00Z'),
 ('11111111-1111-4111-8111-111111111111',pg_temp.k(21),pg_temp.k(9),'2026-01-01T00:00:00Z');
-- k(30) held 3 hours ago with teacher A's report k(40) and the visitor k(7); k(31) held 6 hours ago, no report yet.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status) values
 (pg_temp.k(30),'11111111-1111-4111-8111-111111111111',pg_temp.k(20),pg_temp.k(2),now()-interval '3 hours',now()-interval '2 hours','scheduled'),
 (pg_temp.k(31),'11111111-1111-4111-8111-111111111111',pg_temp.k(20),pg_temp.k(2),now()-interval '6 hours',now()-interval '5 hours','scheduled');
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total)
 values(pg_temp.k(40),'11111111-1111-4111-8111-111111111111',pg_temp.k(30),pg_temp.k(2),'draft',1,3);
insert into public.attendance(org_id,log_id,student_id,present,status,visitor)
 values('11111111-1111-4111-8111-111111111111',pg_temp.k(40),pg_temp.k(7),true,'present',true);

-- One synthetic lesson with two steps (one, challenge). k(5): one right = step 2 of 2. k(7): started, no answer = step 1 of 2.
-- k(6) and k(9) have started too, but they are not on the list of k(30). k(8) has not started.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids) values
 (pg_temp.k(50),'11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000004','e1400000-0000-4000-8000-000000000001',
  'posn-pytest-roster-x','{"en":"Test roster lesson","th":"บทเรียนทดสอบรายชื่อ"}',994,'trace',0,'posn-test-v1','["posn-pytest-roster-x:challenge"]');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate) values
 (pg_temp.k(50),'one',encode(sha256(convert_to('b','UTF8')),'hex'),1,false),
 (pg_temp.k(50),'challenge',encode(sha256(convert_to('b','UTF8')),'hex'),5,true);
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,updated_at)
 select '11111111-1111-4111-8111-111111111111',pg_temp.k(n),pg_temp.k(50),'posn-test-v1','started','2099-01-02 08:00+00' from unnest(array[5,6,7,9]) n;
insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,tries,correct,points,first_correct_at,correct_at,updated_at) values
 ('11111111-1111-4111-8111-111111111111',pg_temp.k(5),pg_temp.k(50),'one',1,true,1,'2099-01-02 08:01+00','2099-01-02 08:01+00','2099-01-02 08:01+00');

-- 1-2 Shape: security definer, stable (it cannot write), search_path pinned; signed-in people only.
select ok((select prosecdef and proconfig@>array['search_path=pg_catalog'] and provolatile='s' from pg_proc where oid='public.pupil_lesson_steps(uuid)'::regprocedure),
  'pupil_lesson_steps is security definer, stable and has its search_path pinned');
select ok(has_function_privilege('authenticated','public.pupil_lesson_steps(uuid)','execute')
  and not has_function_privilege('anon','public.pupil_lesson_steps(uuid)','execute')
  and not exists(select 1 from information_schema.routine_privileges where specific_schema='public' and routine_name='pupil_lesson_steps' and grantee='PUBLIC'),
  'signed-in people may ask; anon and PUBLIC may not');

-- 3-5 The class teacher sees today's list: members by the end of the meeting and the visitor, each once.
select pg_temp.as_user(pg_temp.k(2));
select results_eq($$select student_id,lesson_id,step,steps from public.pupil_lesson_steps(pg_temp.k(30)) order by student_id$$,
  $$values (pg_temp.k(5),pg_temp.k(50),2,2), (pg_temp.k(7),pg_temp.k(50),1,2)$$,
  'pupil A on step 2 of 2, the visitor on step 1 of 2; the late joiner, the pupil of another class and the pupil not started get no row');
select is((select count(distinct student_id)=count(*) from public.pupil_lesson_steps(pg_temp.k(30))),true,'one row per pupil');
select is((select array_agg(student_id) from public.pupil_lesson_steps(pg_temp.k(31))),array[pg_temp.k(5)],
  'a meeting with no report yet lists the members only');

-- 6 An admin of the school sees the teacher's report, so the visitor too.
select pg_temp.as_user(pg_temp.k(3));
select is((select array_agg(student_id order by student_id) from public.pupil_lesson_steps(pg_temp.k(30))),array[pg_temp.k(5),pg_temp.k(7)],
  'an admin sees the same list as the class teacher');

-- 7-10 Nobody else: another teacher, a pupil, an admin of another school, a meeting that does not exist.
select pg_temp.as_user(pg_temp.k(4));
select is(pg_temp.hint_of($$select * from public.pupil_lesson_steps(pg_temp.k(30))$$),'no-access','a teacher of another class is refused');
select pg_temp.as_user(pg_temp.k(5));
select is(pg_temp.hint_of($$select * from public.pupil_lesson_steps(pg_temp.k(30))$$),'no-access','a pupil is refused');
select pg_temp.as_user(pg_temp.k(10));
select is(pg_temp.hint_of($$select * from public.pupil_lesson_steps(pg_temp.k(30))$$),'no-access','an admin of another school is refused');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select * from public.pupil_lesson_steps(pg_temp.k(99))$$),'no-access','a meeting that does not exist is refused');

-- 11-12 It still cannot be reached around the session check, and it wrote nothing.
select is(pg_temp.hint_of(format($$select * from public.lesson_steps_for(%L,array[%L]::uuid[])$$,'11111111-1111-4111-8111-111111111111',pg_temp.k(5))),
  'no hint: permission denied for function lesson_steps_for','a teacher cannot call lesson_steps_for straight');
reset role;
select is((select count(*)::integer from public.lesson_progress where lesson_id=pg_temp.k(50))||':'||(select count(*)::integer from public.lesson_step_answers where lesson_id=pg_temp.k(50)),
  '4:1','reading the steps changed no progress and no answer');

select * from finish();
rollback;
