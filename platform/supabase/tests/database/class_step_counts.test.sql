begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- GPT for Relief, 10 Nov 2026: 20261110080000_class_step_counts (14a; the Owner 10 Nov 07:00, 27a and 28a). Written by the
-- builder, not run by the builder (Relief runs pgTAP). Seed people: 1 admin A (+teacher, teaches no fixture class),
-- 2 teacher A, 3 teacher Other, 4 a demo pupil, 6 parent A. Synthetic: a module, a step lesson, a class taught by 2 with
-- four roster-only pupils, one meeting, an admin-only account; the rollback undoes all.
insert into public.modules(id,org_id,course_id,slug,title,sort_order)
 values('a14a0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','test-14a','{"en":"Test 14a","th":"ทดสอบ 14a"}',999);
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind)
 values('a14a0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000001','a14a0000-0000-4000-8000-000000000001',
  'test-14a-steps','{"en":"Test step lesson","th":"บทเรียนทดสอบ"}',999,'trace');
insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,input) values
 ('a14a0000-0000-4000-8000-000000000002','pick',encode(sha256(convert_to('b','UTF8')),'hex'),1,false,null),
 ('a14a0000-0000-4000-8000-000000000002','code:case-1',encode(sha256(convert_to('1','UTF8')),'hex'),0,true,'1'),
 ('a14a0000-0000-4000-8000-000000000002','code:case-2',encode(sha256(convert_to('2','UTF8')),'hex'),0,true,'2'),
 ('a14a0000-0000-4000-8000-000000000002','code:how',encode(sha256(convert_to('x','UTF8')),'hex'),2,false,null);
insert into public.classes(id,org_id,name,teacher_id,status)
 values('a14a0000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Test Class 14a','00000000-0000-4000-8000-000000000002','active');
insert into public.class_courses(org_id,class_id,course_id,version_id)
 values('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000003','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001');
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state,open_at)
 values('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000003','d1000000-0000-4000-8000-000000000001','a14a0000-0000-4000-8000-000000000002','open',null);
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at)
 select '00000000-0000-0000-0000-000000000000',('a14a0000-0000-4000-8000-00000000001'||n)::uuid,'authenticated','authenticated','a14a000'||n||'@nologin.algorithmics.invalid',now(),now() from generate_series(1,4) n;
insert into public.profiles(id,org_id,display_name,status)
 select ('a14a0000-0000-4000-8000-00000000001'||n)::uuid,'11111111-1111-4111-8111-111111111111','Test Pupil 14a-'||n,'roster_only' from generate_series(1,4) n;
insert into public.student_profiles(user_id,org_id,username)
 select ('a14a0000-0000-4000-8000-00000000001'||n)::uuid,'11111111-1111-4111-8111-111111111111',null from generate_series(1,4) n;
insert into public.user_roles(user_id,org_id,role)
 select ('a14a0000-0000-4000-8000-00000000001'||n)::uuid,'11111111-1111-4111-8111-111111111111','student' from generate_series(1,4) n;
insert into public.class_members(org_id,class_id,student_id)
 select '11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000003',('a14a0000-0000-4000-8000-00000000001'||n)::uuid from generate_series(1,4) n;
-- pick: pupils 1 and 2 right, 3 wrong. code: 2 has both cases, 3 was shown (:how), 4 has only one case.
insert into public.lesson_step_answers(org_id,student_id,lesson_id,step,correct) values
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000011','a14a0000-0000-4000-8000-000000000002','pick',true),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000012','a14a0000-0000-4000-8000-000000000002','pick',true),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000012','a14a0000-0000-4000-8000-000000000002','code:case-1',true),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000012','a14a0000-0000-4000-8000-000000000002','code:case-2',true),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000013','a14a0000-0000-4000-8000-000000000002','pick',false),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000013','a14a0000-0000-4000-8000-000000000002','code:how',true),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000014','a14a0000-0000-4000-8000-000000000002','code:case-1',true),
 ('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000014','a14a0000-0000-4000-8000-000000000002','code:case-2',false);
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('a14a0000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','2031-03-03T03:00:00Z','2031-03-03T04:30:00Z'),
 ('a14a0000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','2031-03-03T03:00:00Z','2031-03-03T04:30:00Z');
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at)
 values('00000000-0000-0000-0000-000000000000','a14a0000-0000-4000-8000-000000000020','authenticated','authenticated','a14a0020@nologin.algorithmics.invalid',now(),now());
insert into public.profiles(id,org_id,display_name,status) values('a14a0000-0000-4000-8000-000000000020','11111111-1111-4111-8111-111111111111','Test Admin Only 14a','active');
insert into public.user_roles(user_id,org_id,role) values('a14a0000-0000-4000-8000-000000000020','11111111-1111-4111-8111-111111111111','admin');

select ok((select prosecdef and proconfig@>array['search_path=pg_catalog'] from pg_proc where oid='public.class_step_counts(uuid)'::regprocedure),'class_step_counts is security definer with search_path pinned');
select ok(not has_function_privilege('anon','public.class_step_counts(uuid)','execute') and has_function_privilege('authenticated','public.class_step_counts(uuid)','execute'),'anon cannot call it; authenticated can');

-- The class's own teacher.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is(public.class_step_counts('a14a0000-0000-4000-8000-000000000004'),
 '{"lesson_id":"a14a0000-0000-4000-8000-000000000002","class_size":4,"hidden":false,"steps":[{"step_id":"code","finished":2},{"step_id":"pick","finished":2}]}'::jsonb,
 'the teacher gets the lesson, the class size and per step how many finished (shown counts as finished; one case is not enough)');
select is((select array_agg(k order by k) from jsonb_object_keys(public.class_step_counts('a14a0000-0000-4000-8000-000000000004')) k),
 array['class_size','hidden','lesson_id','steps'],'the result has only these four keys: no name, pupil id, answer or time');
select is((select array_agg(distinct k order by k) from jsonb_array_elements(public.class_step_counts('a14a0000-0000-4000-8000-000000000004')->'steps') e, jsonb_object_keys(e) k),
 array['finished','step_id'],'a step row holds only step_id and finished');
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-000000000005')$$,'42501','Not allowed','the teacher is refused for another teacher''s class');
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-0000000000ff')$$,'42501','Not allowed','an unknown meeting gets the same refusal');
reset role;

-- Everyone else is refused.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-000000000004')$$,'42501','Not allowed','another teacher is refused');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-000000000004')$$,'42501','Not allowed','an admin who teaches but not this class is refused');
reset role;
select set_config('request.jwt.claim.sub','a14a0000-0000-4000-8000-000000000020',true);
set local role authenticated;
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-000000000004')$$,'42501','Not allowed','an admin-only account is refused');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-000000000004')$$,'42501','Not allowed','a parent is refused');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.class_step_counts('a14a0000-0000-4000-8000-000000000004')$$,'42501','Not allowed','a pupil is refused');
reset role;

-- 28a: a class of 3 is hidden on the server; the lesson and the size still come back.
delete from public.class_members where class_id='a14a0000-0000-4000-8000-000000000003' and student_id='a14a0000-0000-4000-8000-000000000014';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is(public.class_step_counts('a14a0000-0000-4000-8000-000000000004'),
 '{"lesson_id":"a14a0000-0000-4000-8000-000000000002","class_size":3,"hidden":true,"steps":[]}'::jsonb,'under 4 pupils: hidden, no step rows');
reset role;

-- No open lesson: no lesson id and no steps.
insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','a14a0000-0000-4000-8000-000000000003','a14a0000-0000-4000-8000-000000000014');
update public.class_lesson_access set state='locked' where class_id='a14a0000-0000-4000-8000-000000000003';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is(public.class_step_counts('a14a0000-0000-4000-8000-000000000004'),
 '{"lesson_id":null,"class_size":4,"hidden":false,"steps":[]}'::jsonb,'a class with no open lesson gets no lesson and no steps');
reset role;

-- A lesson that opens after the meeting starts is not that meeting's lesson.
update public.class_lesson_access set state='open',open_at='2031-03-03T05:00:00Z' where class_id='a14a0000-0000-4000-8000-000000000003';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is(public.class_step_counts('a14a0000-0000-4000-8000-000000000004')->'lesson_id','null'::jsonb,'a lesson opening after the meeting starts is not its lesson');
reset role;

select * from finish();
rollback;
