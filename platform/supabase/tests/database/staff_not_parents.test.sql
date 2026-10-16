begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;

-- A fresh test-owned invitation; calendar time and demo acceptance must not affect this test.
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a9100000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002',repeat('91',32),'demo.parent.a@example.test',now()+interval '1 day');

select no_plan();

-- 080000 (Owner decision): a teacher or admin account is never a parent; invitations need a still-authorised issuer.
-- 081000: teachers set lesson access only in their own classes that are not waiting for admin review.
-- Seed people: 1 admin A (+teacher), 2 teacher of class A (pupil 4), 3 teacher of other class (pupil 5),
-- 6 parent A (verified for 4, unverified for 5). Everything rolls back.
select has_trigger('public','user_roles','guard_staff_parent_roles','role guard exists');
select has_trigger('public','guardian_links','guard_staff_guardian_links','guardian-link guard exists');
select ok(not has_function_privilege('authenticated','public.lock_account_roles(uuid)','execute'),'account lock helper is private');
select ok(not has_function_privilege('service_role','public.guard_staff_parent_roles()','execute'),'role guard function is private');
select ok(has_function_privilege('service_role','public.accept_parent_token(uuid,text)','execute')
 and not has_function_privilege('authenticated','public.accept_parent_token(uuid,text)','execute'),'invite acceptance keeps its service-only grant');
select is((select count(*)::integer from (select user_id from public.user_roles group by user_id
 having bool_or(role='parent') and bool_or(role in ('teacher','admin'))) x),0,'no account holds a parent and a staff role');
select ok(not has_function_privilege('service_role','public.staff_parent_conflicts()','execute')
 and not has_function_privilege('service_role','public.assert_no_staff_parent_conflicts()','execute'),'the upgrade preflight is private');
select is((select count(*)::integer from public.staff_parent_conflicts()),0,'the preflight finds no conflicting account today');
select lives_ok($$select public.assert_no_staff_parent_conflicts()$$,'the preflight passes on clean data');

-- Upgrade preflight with legacy rows written before 080000 (triggers bypassed only to build the fixture):
-- it stops the migration and changes nothing.
set local session_replication_role = replica;
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','parent');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005',now());
set local session_replication_role = origin;
select is((select array_agg(x order by x)::text from public.staff_parent_conflicts() x),
 '{00000000-0000-4000-8000-000000000002,00000000-0000-4000-8000-000000000003}','the preflight lists a legacy staff+parent role and a legacy staff guardian link');
select throws_ok($$select public.assert_no_staff_parent_conflicts()$$,'55000','Upgrade stopped: 2 account(s) are both staff and parent','the upgrade stops, fail closed');
select is((select count(*)::integer from public.user_roles where user_id='00000000-0000-4000-8000-000000000002' and role='parent'),1,'the preflight deletes nothing');
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000002' and role='parent';
delete from public.guardian_links where guardian_id='00000000-0000-4000-8000-000000000003';

-- Roles: parent and staff never meet on one account, whichever comes first, on any path.
select throws_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','parent')$$,
 '42501','Staff accounts cannot be parents','a teacher cannot also get the parent role');
select throws_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','parent')$$,
 '42501','Staff accounts cannot be parents','an admin cannot also get the parent role');
select throws_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','teacher')$$,
 '42501','Parent accounts cannot be staff','a parent cannot also get the teacher role');
select throws_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','admin')$$,
 '42501','Parent accounts cannot be staff','a parent cannot also get the admin role');
select throws_ok($$update public.user_roles set role='admin' where user_id='00000000-0000-4000-8000-000000000006' and role='parent'$$,
 '42501','Parent accounts cannot be staff','a parent role cannot be turned into a staff role');
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000006','Ignored Name')$$,
 '42501','Parent accounts cannot be staff','the teacher-account function refuses an existing parent');
select throws_ok($$insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000005',now())$$,
 '42501','Staff accounts cannot be parents','a staff account cannot be linked as a guardian');
select lives_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','admin')$$,
 'staff roles still combine (a teacher can also be an admin)');
select lives_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','parent') on conflict do nothing$$,
 'repeating an existing parent role is harmless');

-- Invitations: a staff account cannot accept one, even one addressed to its own verified email.
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a9000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002',repeat('c',64),'demo.teacher.a@example.test',now()+interval '1 day'),
 ('a9000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000001',repeat('d',64),'demo.teacher.other@example.test',now()+interval '1 day'),
 ('a9000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000001',repeat('e',64),'demo.parent.a@example.test',now()+interval '1 day');
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000002',repeat('c',64))$$,
 '42501','Staff accounts cannot be parents','a teacher cannot accept their own invitation');
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000003',repeat('d',64))$$,
 '42501','Staff accounts cannot be parents','a teacher cannot accept an admin''s invitation addressed to them');
select is((select count(*)::integer from public.guardian_links where guardian_id in ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003')),0,'no staff guardian link was made');
select is((select count(*)::integer from public.parent_invites where id in ('a9000000-0000-4000-8000-000000000001','a9000000-0000-4000-8000-000000000002') and accepted_at is not null),0,'refused invitations stay unused');

-- The issuer re-check: the test invitation for pupil 4 was issued by teacher 2 (class A).
delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-000000000004';
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,
 '42501','Invalid invitation','invitation fails once the pupil has left the issuing teacher''s class');
insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004');
update public.classes set needs_admin_review=true where id='c1000000-0000-4000-8000-000000000001';
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,
 '42501','Invalid invitation','invitation fails while the issuing class waits for admin review');
update public.classes set needs_admin_review=false where id='c1000000-0000-4000-8000-000000000001';
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000002';
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,
 '42501','Invalid invitation','invitation fails while the issuing teacher is frozen');
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000002';
update public.classes set teacher_id='00000000-0000-4000-8000-000000000003' where id='c1000000-0000-4000-8000-000000000001';
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,
 '42501','Invalid invitation','invitation fails once the class has another teacher');
update public.classes set teacher_id='00000000-0000-4000-8000-000000000002' where id='c1000000-0000-4000-8000-000000000001';
select is((select accepted_at from public.parent_invites where token_hash=repeat('91',32)),null,'failed attempts leave the invitation unused');
select lives_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,'the parent accepts once the issuer is authorised again');
-- An admin's invitation does not depend on any class.
select lives_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('e',64))$$,'an admin''s invitation is honoured');
select ok(exists(select 1 from public.guardian_links where guardian_id='00000000-0000-4000-8000-000000000006' and student_id='00000000-0000-4000-8000-000000000005' and verified_at is not null),
 'the admin''s invitation verifies the link');

-- 081000: lesson access on a class waiting for review is admin only.
select is((select qual from pg_policies where tablename='class_lesson_access' and policyname='access_manage'),
 '((org_id = current_org()) AND (has_role(''admin''::text) OR teacher_manages_roster(class_id)))','access_manage needs a reviewed class for teachers');
create temp table ids(id uuid) on commit drop;
grant select on ids to authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
insert into ids select public.create_urgent_class_for_current_teacher('Synthetic access review');
insert into public.class_courses(org_id,class_id,course_id,version_id) select '11111111-1111-4111-8111-111111111111',id,'d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001' from ids;
set local role authenticated;
select throws_ok($$insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) select '11111111-1111-4111-8111-111111111111',id,'d1000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','open' from ids$$,
 '42501',null,'teacher cannot open a lesson in a class waiting for review');
create temp table changed(n bigint) on commit drop;
with u as (update public.class_lesson_access set state=state where class_id='c1000000-0000-4000-8000-000000000001' returning 1) insert into changed select count(*) from u;
reset role;
select ok((select n from changed)>0,'teacher still manages lesson access in a confirmed class');
update public.classes set needs_admin_review=false where id=(select id from ids);
set local role authenticated;
select lives_ok($$insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) select '11111111-1111-4111-8111-111111111111',id,'d1000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','open' from ids$$,
 'after admin confirmation the teacher can open lessons');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
update public.classes set needs_admin_review=true where id=(select id from ids);
set local role authenticated;
select lives_ok($$update public.class_lesson_access set state='locked' where class_id=(select id from ids)$$,'admins manage lesson access in any class');
reset role;
select is((select state from public.class_lesson_access where class_id=(select id from ids)),'locked','the admin change applied');

select * from finish();
rollback;
