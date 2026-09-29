begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- 061000: urgent classes wait for an admin review before any teacher can touch their roster. Everything rolls back.
select has_column('public','classes','needs_admin_review','classes carry the review flag');
select is((select count(*)::integer from public.classes where needs_admin_review and id in ('c1000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000002')),0,'seeded admin-created classes are not waiting for review');
select ok(not has_function_privilege('anon','public.teacher_manages_roster(uuid)','execute'),'anon cannot call teacher_manages_roster');

create temp table ids(label text primary key, id uuid) on commit drop;
grant select on ids to authenticated;

-- Teacher A creates an urgent class through the owner-run path: it is flagged and they cannot write its roster.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
insert into ids values('urgentA', public.create_urgent_class_for_current_teacher('Synthetic urgent review A'));
select is((select needs_admin_review from public.classes where id=(select id from ids where label='urgentA')),true,'urgent class waits for review');
set local role authenticated;
select ok(public.teaches_class((select id from ids where label='urgentA')),'creator teaches the urgent class');
select ok(not public.teacher_manages_roster((select id from ids where label='urgentA')),'creator cannot manage its roster yet');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111',(select id from ids where label='urgentA'),'00000000-0000-4000-8000-000000000005')$$,
 '42501',null,'creator cannot pull an existing pupil into the urgent class');
-- 072000: teachers cannot add pupils to ANY class, including an admin-assigned one.
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,
 '42501',null,'teacher cannot add a pupil to an admin-assigned class either (admin only)');
-- The teacher cannot clear the flag themselves.
update public.classes set needs_admin_review=false where id=(select id from ids where label='urgentA');
reset role;
select is((select needs_admin_review from public.classes where id=(select id from ids where label='urgentA')),true,'teacher cannot clear the review flag');

-- A teacher with no class of their own (their only class archived) gains nothing from an urgent class.
update public.classes set status='archived' where teacher_id='00000000-0000-4000-8000-000000000003';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
insert into ids values('urgentB', public.create_urgent_class_for_current_teacher('Synthetic urgent review B'));
set local role authenticated;
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111',(select id from ids where label='urgentB'),'00000000-0000-4000-8000-000000000004')$$,
 '42501',null,'class-less teacher cannot enroll another teacher''s pupil via an urgent class');
select is(public.can_view_student('00000000-0000-4000-8000-000000000004'),false,'and still cannot see that pupil');
select is((select count(*)::integer from public.student_profiles where user_id='00000000-0000-4000-8000-000000000004'),0,'nor read the pupil''s login name');
reset role;

-- No teacher can create student accounts in an urgent class (the account function's database step).
select throws_ok($$select public.provision_student_record('00000000-0000-4000-8000-000000000003',(select id from ids where label='urgentB'),gen_random_uuid(),'synthetic.urgent.kid','Synthetic Kid')$$,
 '42501','Class access denied','teacher cannot provision students into an urgent class');

-- An admin can manage the urgent class roster, then clear the flag; afterwards the teacher is a normal class teacher.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111',(select id from ids where label='urgentA'),'00000000-0000-4000-8000-000000000004')$$,
 'admin can add a pupil to an urgent class');
update public.classes set needs_admin_review=false where id=(select id from ids where label='urgentA');
reset role;
select is((select needs_admin_review from public.classes where id=(select id from ids where label='urgentA')),false,'admin clears the review flag');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select ok(public.teacher_manages_roster((select id from ids where label='urgentA')),'after review the class counts as reviewed for its teacher');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111',(select id from ids where label='urgentA'),'00000000-0000-4000-8000-000000000005')$$,'42501',null,'but adding pupils stays admin only after review');
reset role;

select * from finish();
rollback;
