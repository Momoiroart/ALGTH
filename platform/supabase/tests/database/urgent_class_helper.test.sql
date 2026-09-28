begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Core helper for urgent new classes (migration 060000). Everything rolls back.
select has_function('public','create_urgent_class_for_current_teacher',array['text'],'helper exists');
select is((select prosecdef from pg_proc where oid='public.create_urgent_class_for_current_teacher(text)'::regprocedure),true,'helper is security definer');
select is((select proconfig from pg_proc where oid='public.create_urgent_class_for_current_teacher(text)'::regprocedure),array['search_path=pg_catalog'],'helper has a fixed search_path');
select ok(not has_function_privilege('authenticated','public.create_urgent_class_for_current_teacher(text)','execute'),'authenticated cannot execute the helper');
select ok(not has_function_privilege('anon','public.create_urgent_class_for_current_teacher(text)','execute'),'anon cannot execute the helper');
select ok(not has_function_privilege('service_role','public.create_urgent_class_for_current_teacher(text)','execute'),'service_role cannot execute the helper');
select ok(not exists(select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where p.oid='public.create_urgent_class_for_current_teacher(text)'::regprocedure and a.grantee=0 and a.privilege_type='EXECUTE'),'PUBLIC has no execute');

-- A signed-in client cannot call it, even as an active teacher.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.create_urgent_class_for_current_teacher('Synthetic urgent class')$$,'42501',null,'a client call is refused by privilege');
reset role;

-- The owner-run wrapper path: an active teacher of the demo school gets an active class of their own.
create temp table urgent_ids(label text primary key, id uuid) on commit drop;
insert into urgent_ids values('teacher', public.create_urgent_class_for_current_teacher('   Synthetic urgent class  '));
select is((select row(c.org_id,c.teacher_id,c.name,c.status)::text from public.classes c join urgent_ids u on u.id=c.id where u.label='teacher'),
 row('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000002'::uuid,'Synthetic urgent class','active')::text,
 'class belongs to the caller, their school, trimmed name, active');
select is((select count(*)::integer from public.class_members m join urgent_ids u on u.id=m.class_id),0,'no roster is copied');
select is((select count(*)::integer from public.class_courses cc join urgent_ids u on u.id=cc.class_id),0,'no course is attached');
select is((select count(*)::integer from public.class_lesson_access a join urgent_ids u on u.id=a.class_id),0,'no lesson access rows');

-- The creating teacher can read it through RLS; another teacher cannot.
set local role authenticated;
select is((select count(*)::integer from public.classes where name='Synthetic urgent class'),1,'creator sees the new class');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select is((select count(*)::integer from public.classes where name='Synthetic urgent class'),0,'another teacher does not see it');
reset role;

-- An admin who also teaches (Admin A, same school) may use it; Admin B's class lands in Admin B's own school.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into urgent_ids values('admin-teacher', public.create_urgent_class_for_current_teacher('Synthetic urgent class A'));
select is((select row(org_id,teacher_id)::text from public.classes c join urgent_ids u on u.id=c.id where u.label='admin-teacher'),
 row('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000001'::uuid)::text,'an admin who also teaches gets a class of their own');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
insert into urgent_ids values('other-org', public.create_urgent_class_for_current_teacher('Synthetic urgent class B'));
select is((select org_id from public.classes c join urgent_ids u on u.id=c.id where u.label='other-org'),(select org_id from public.profiles where id='00000000-0000-4000-8000-000000000008'),'class lands in the caller''s own school');
-- An admin without the teacher role is refused.
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000008' and role='teacher';
select throws_ok($$select public.create_urgent_class_for_current_teacher('Synthetic urgent class B2')$$,'42501','Teacher required','an admin who does not teach is refused');

-- Names: trimmed 1-120, no control characters.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select throws_ok($$select public.create_urgent_class_for_current_teacher(null)$$,'22023','Invalid class name','null name refused');
select throws_ok($$select public.create_urgent_class_for_current_teacher('    ')$$,'22023','Invalid class name','blank name refused');
select throws_ok($$select public.create_urgent_class_for_current_teacher(repeat('x',121))$$,'22023','Invalid class name','121 characters refused');
select throws_ok($$select public.create_urgent_class_for_current_teacher(E'Urgent\nclass')$$,'22023','Invalid class name','newline refused');
select throws_ok($$select public.create_urgent_class_for_current_teacher(E'Urgent\tclass')$$,'22023','Invalid class name','tab refused');
select lives_ok($$select public.create_urgent_class_for_current_teacher(repeat('x',120))$$,'120 characters allowed');
select lives_ok($$select public.create_urgent_class_for_current_teacher('ชั้นเรียนด่วน Robotics 1')$$,'Thai and mixed names allowed');

-- Who may create: only an active teacher.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select throws_ok($$select public.create_urgent_class_for_current_teacher('Synthetic urgent class')$$,'42501','Teacher required','a student is refused');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
select throws_ok($$select public.create_urgent_class_for_current_teacher('Synthetic urgent class')$$,'42501','Teacher required','a parent is refused');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
select throws_ok($$select public.create_urgent_class_for_current_teacher('Synthetic urgent class')$$,'42501','Teacher required','a frozen teacher account is refused');
select set_config('request.jwt.claim.sub','',true);
select throws_ok($$select public.create_urgent_class_for_current_teacher('Synthetic urgent class')$$,'42501','Teacher required','no signed-in user is refused');

-- Rollback safety: a failure later in the same transaction removes the class too (what the wrapper relies on).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
create function pg_temp.create_then_fail() returns void language plpgsql as $f$
begin
 perform public.create_urgent_class_for_current_teacher('Synthetic rolled back class');
 raise exception 'later step failed' using errcode='23P01';
end $f$;
select throws_ok($$select pg_temp.create_then_fail()$$,'23P01',null,'a later failure aborts the call');
select is((select count(*)::integer from public.classes where name='Synthetic rolled back class'),0,'the class from the failed call is gone');

select * from finish();
rollback;
