begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.affected(statement text) returns bigint language plpgsql as $test$
declare changed bigint;
begin execute statement; get diagnostics changed = row_count; return changed; end $test$;

select ok(c.relrowsecurity, t.name||' has RLS enabled') from (values
 ('orgs'),('profiles'),('user_roles'),('student_profiles'),('courses'),('course_versions'),('modules'),('lessons'),('classes'),('class_courses'),('class_members'),('class_lesson_access'),('guardian_links'),('parent_invites')) t(name)
join pg_class c on c.oid=('public.'||t.name)::regclass;
select ok(p.prosecdef and p.proconfig @> array['search_path=pg_catalog'],p.proname||' pins definer search path') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('current_org','has_role','teaches_class','is_guardian_of','can_view_student','can_view_class','can_view_course','can_view_lesson','update_my_preferences','complete_student_onboarding');
select ok(not exists(select 1 from information_schema.columns where table_schema='public' and table_name in ('profiles','student_profiles') and column_name in ('email','password','encrypted_password')),'client profile rows contain no email/password');

set local role anon;
select throws_ok('select * from public.'||t.name,'42501',null,'anonymous cannot read '||t.name) from (values ('orgs'),('profiles'),('user_roles'),('student_profiles'),('courses'),('course_versions'),('modules'),('lessons'),('classes'),('class_courses'),('class_members'),('class_lesson_access'),('guardian_links'),('parent_invites')) t(name);
select throws_ok('select public.current_org()','42501',null,'anonymous cannot invoke identity helper');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select is(public.current_org(),'11111111-1111-4111-8111-111111111111'::uuid,'student current organization');
select is((select count(*) from public.orgs),1::bigint,'student only own organization');
select is((select count(*) from public.profiles),1::bigint,'student only own profile');
select is((select count(*) from public.user_roles),1::bigint,'student only own role');
select is((select count(*) from public.student_profiles),1::bigint,'student only own student details');
-- Mars Academy M1 (Owner #11811; open access Director 13:05) opens its lesson to every same-org student; the class-assigned counts leave it out.
select is((select count(*) from public.courses c where not exists(select 1 from public.lessons l where l.course_id=c.id and l.open_to_org_version is not null)),2::bigint,'student sees both assigned course families');
select is((select count(*) from public.course_versions),2::bigint,'student sees own course versions');
-- Class A's two courses: 2 foundations modules (10_core) + 5 Luau + 1 Robotics v2 (RB1, all 12 lessons locked).
select is((select count(*) from public.modules m where not exists(select 1 from public.lessons l where l.module_id=m.id and l.open_to_org_version is not null)),8::bigint,'student sees assigned modules');
select is((select count(*) from public.lessons where open_to_org_version is null),2::bigint,'student only open lessons, excludes locked hidden future and foreign');
select is((select count(*) from public.lessons where open_to_org_version is not null),1::bigint,'student also sees the org-open Mars M1L1');
select is((select count(*) from public.lessons where id='f1000000-0000-4000-8000-000000000002'),0::bigint,'locked lesson direct UUID query denied');
select is((select count(*) from public.classes),1::bigint,'student only enrolled class');
select is((select count(*) from public.class_courses),2::bigint,'student class may have two courses');
select is((select count(*) from public.class_members),1::bigint,'student cannot list classmates or other students');
-- 3 of the 4 demo rows (one is hidden) + 18 Luau + 12 Robotics v2 (locked, not hidden).
select is((select count(*) from public.class_lesson_access),33::bigint,'student sees own nonhidden access rows');
select is((select count(*) from public.guardian_links),1::bigint,'student sees own guardian link only');
select is((select count(id) from public.parent_invites),0::bigint,'student cannot see invitations');
select ok(not public.has_role('admin') and not public.has_role('student','22222222-2222-4222-8222-222222222222'),'student cannot claim roles or another tenant');
select throws_ok($$update public.student_profiles set must_change_password=false$$,'42501',null,'student cannot clear first-login flag directly');
select throws_ok($$update public.profiles set status='active',org_id='22222222-2222-4222-8222-222222222222'$$,'42501',null,'student cannot edit status or organization');
select throws_ok($$insert into public.user_roles values(auth.uid(),public.current_org(),'admin')$$,'42501',null,'student cannot grant self admin');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values(public.current_org(),'c1000000-0000-4000-8000-000000000002',auth.uid())$$,'42501',null,'student cannot enroll into another class');
select is(pg_temp.affected($$update public.class_lesson_access set state='open'$$),0::bigint,'student cannot unlock own class');
select throws_ok($$select public.complete_student_onboarding('{}','Demo World','#123456','light')$$,'42501',null,'password gate cannot be bypassed through onboarding');
select lives_ok($$select public.update_my_preferences('en','#123456','dark')$$,'student safely updates own preferences');
select is((select locale from public.profiles where id=auth.uid()),'en','locale persisted through RPC');
select is((select theme_color from public.student_profiles where user_id=auth.uid()),'#123456','theme persisted through RPC');
select throws_ok($$select public.update_my_preferences('xx',null,null)$$,'22023',null,'invalid locale rejected');
select throws_ok($$select public.update_my_preferences(null,'red',null)$$,'22023',null,'invalid color rejected');
select throws_ok($$select token_hash from public.parent_invites$$,'42501',null,'invite hash column is never client-readable');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select is((select count(*) from public.profiles),2::bigint,'parent sees self and verified child only');
select is((select count(*) from public.student_profiles),1::bigint,'parent does not see unverified child or foreign child');
select is((select count(*) from public.classes),1::bigint,'parent sees linked-child class');
select is((select count(*) from public.lessons),2::bigint,'parent sees linked-child open lesson metadata');
select is((select count(*) from public.guardian_links),1::bigint,'unverified guardian link hidden from parent');
select ok(public.is_guardian_of('00000000-0000-4000-8000-000000000004') and not public.is_guardian_of('00000000-0000-4000-8000-000000000005'),'guardian helper requires verification');
select throws_ok($$update public.guardian_links set verified_at=now()$$,'42501',null,'parent cannot verify own link');
select throws_ok($$select public.update_my_preferences(null,'#123456','dark')$$,'42501',null,'parent cannot access student preferences');
select is(pg_temp.affected($$update public.class_members set student_id=student_id$$),0::bigint,'parent cannot alter class roster');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*) from public.profiles),2::bigint,'teacher sees self and assigned students only');
select is((select count(*) from public.student_profiles),1::bigint,'teacher cannot read another class student');
-- Of the seed's three classes, only the assigned one (the shared demo DB may hold more classes; Relief's 1 Oct batch 1).
select is((select count(*) from public.classes where id in ('c1000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000002','c2000000-0000-4000-8000-000000000001')),1::bigint,'teacher only assigned class');
-- And of every class there is, a teacher sees only their own (can_view_class: teaches_class, or a declined class of
-- theirs), so a leak of a class added after the seed still shows (Relief's 23:54 P3 #1).
select ok(not exists(select 1 from public.classes where teacher_id is distinct from auth.uid()),'a teacher sees no class of another teacher');
-- 4 demo + 1 robot-demo (10_core) + 18 Luau + 12 Robotics v2 lessons; access: 4 demo + 18 Luau + 12 Robotics v2.
select is((select count(*) from public.lessons),35::bigint,'teacher sees all assigned-course lesson metadata');
select is((select count(*) from public.class_lesson_access),34::bigint,'teacher may see hidden access in assigned class');
select is((select count(id) from public.parent_invites),1::bigint,'teacher sees own invitation metadata');
select ok(public.teaches_class('c1000000-0000-4000-8000-000000000001') and not public.teaches_class('c1000000-0000-4000-8000-000000000002'),'teacher helper enforces assignment');
select is(pg_temp.affected($$update public.class_lesson_access set state='open' where lesson_id='f1000000-0000-4000-8000-000000000002'$$),1::bigint,'teacher unlocks assigned lesson');
select is(pg_temp.affected($$update public.class_lesson_access set state='locked' where class_id='c1000000-0000-4000-8000-000000000002'$$),0::bigint,'teacher cannot change other class unlocks');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values(public.current_org(),'c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,'42501',null,'teacher cannot add a student even to an assigned class (admin only)');
select is(pg_temp.affected($$delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000001'$$),0::bigint,'teacher cannot remove assigned-class members (admin only)');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values(public.current_org(),'c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004')$$,'42501',null,'teacher cannot add member to other class');
select is(pg_temp.affected($$update public.classes set teacher_id=auth.uid()$$),0::bigint,'teacher cannot reassign classes');
select throws_ok($$insert into public.lessons(org_id,course_id,module_id,slug,title,sort_order) values(public.current_org(),'d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','illicit','{}',10)$$,'42501',null,'teacher cannot create curriculum');
reset role;

-- The admin of school A sees and updates every row of school A and none of school B (every admin policy reads
-- has_role('admin') for the own org). The expected numbers are school A's totals read here as the table owner (no
-- RLS), not the seed's: the shared demo DB is used and never reset (seed teacher 011 can be missing; the Owner adds
-- classes and accounts; Relief's 1 Oct batch 1). School B keeps seed rows in every table, so a leak would add to them.
create function pg_temp.org_a(t text) returns bigint language plpgsql as $test$
declare n bigint;
begin execute format('select count(*) from public.%I where org_id=%L', t, '11111111-1111-4111-8111-111111111111') into n; return n; end $test$;
select set_config('test.org_a_'||t, pg_temp.org_a(t)::text, true) from unnest(array['profiles','user_roles','student_profiles','guardian_links',
 'parent_invites','courses','course_versions','modules','lessons','classes','class_courses','class_members','class_lesson_access']) t;
select ok((select count(*) from public.profiles where org_id='22222222-2222-4222-8222-222222222222')>0
 and (select count(*) from public.classes where org_id='22222222-2222-4222-8222-222222222222')>0,'school B has rows, so the totals below would show a leak');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select ok(public.has_role('admin') and public.has_role('teacher'),'one account may hold multiple roles');
select is((select count(*) from public.profiles),current_setting('test.org_a_profiles')::bigint,'admin sees own org including frozen account, not foreign org');
select ok(exists(select 1 from public.profiles where id='00000000-0000-4000-8000-000000000007'),'the frozen account is among them');
select is((select count(*) from public.user_roles),current_setting('test.org_a_user_roles')::bigint,'admin sees own organization roles');
select is((select count(*) from public.student_profiles),current_setting('test.org_a_student_profiles')::bigint,'admin sees only own organization students');
select is((select count(*) from public.guardian_links),current_setting('test.org_a_guardian_links')::bigint,'admin sees verified and pending links in own org');
select is((select count(id) from public.parent_invites),current_setting('test.org_a_parent_invites')::bigint,'admin sees only own invitation metadata');
select is(pg_temp.affected($$update public.courses set title=title$$),current_setting('test.org_a_courses')::bigint,'course_admin updates own org only');
select is(pg_temp.affected($$update public.course_versions set version=version$$),current_setting('test.org_a_course_versions')::bigint,'version_admin updates own org only');
select is(pg_temp.affected($$update public.modules set title=title$$),current_setting('test.org_a_modules')::bigint,'module_admin updates own org only');
select is(pg_temp.affected($$update public.lessons set title=title$$),current_setting('test.org_a_lessons')::bigint,'lesson_admin updates own org only');
select is(pg_temp.affected($$update public.classes set name=name$$),current_setting('test.org_a_classes')::bigint,'class_admin updates own org only');
select is(pg_temp.affected($$update public.class_courses set version_id=version_id$$),current_setting('test.org_a_class_courses')::bigint,'class_course_admin updates own org only');
select is(pg_temp.affected($$update public.class_members set joined_at=joined_at$$),current_setting('test.org_a_class_members')::bigint,'member_manage admin updates own org only');
select is(pg_temp.affected($$update public.class_lesson_access set state=state$$),current_setting('test.org_a_class_lesson_access')::bigint,'access_manage admin updates own org only');
select throws_ok($$insert into public.courses(org_id,slug,title) values('22222222-2222-4222-8222-222222222222','illicit','{}')$$,'42501',null,'admin cannot insert foreign-tenant course');
select throws_ok($$update public.courses set org_id='22222222-2222-4222-8222-222222222222' where id='d1000000-0000-4000-8000-000000000001'$$,'42501',null,'admin cannot reassign course tenant');
select throws_ok($$update public.profiles set status='active'$$,'42501',null,'even admin uses server account-management boundary');
reset role;

-- Tenant guards must also hold for service-side writes, independent of RLS.
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000009')$$,'23503',null,'cross-org student membership FK rejected');
select throws_ok($$insert into public.class_courses(org_id,class_id,course_id,version_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001','d2000000-0000-4000-8000-000000000001')$$,'23503',null,'cross-org course FK rejected');
select throws_ok($$insert into public.guardian_links(org_id,guardian_id,student_id) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000009')$$,'23503',null,'cross-org guardian FK rejected');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select is(public.current_org(),null::uuid,'frozen account has no active organization');
select ok(not public.has_role('admin') and not public.has_role('teacher'),'frozen account cannot retain privileged roles through JWT');
select is((select count(*) from public.profiles),0::bigint,'frozen account cannot read profiles');
select is((select count(*) from public.classes),0::bigint,'frozen account cannot read classes');
select is((select count(*) from public.lessons),0::bigint,'frozen account cannot read lessons');
select throws_ok($$select public.update_my_preferences('en',null,null)$$,'42501',null,'frozen account cannot use definer write RPC');
select throws_ok($$insert into public.classes(org_id,name,teacher_id) values('11111111-1111-4111-8111-111111111111','Invalid','00000000-0000-4000-8000-000000000007')$$,'42501',null,'frozen admin cannot write');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true);
set local role authenticated;
select is((select count(*) from public.lessons),1::bigint,'second tenant student has own lesson');
select is((select count(*) from public.classes where org_id='11111111-1111-4111-8111-111111111111'),0::bigint,'second tenant cannot see first tenant classes');
select lives_ok($$select public.complete_student_onboarding('{"body":"round"}','My Demo World','#112233','light')$$,'password-ready student completes validated onboarding');
select is((select world_name from public.student_profiles where user_id=auth.uid()),'My Demo World','onboarding writes own world only');
select throws_ok($$select public.complete_student_onboarding('[]','World','#112233','light')$$,'22023',null,'onboarding rejects nonobject avatar');
reset role;

select * from finish();
rollback;

