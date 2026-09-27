begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Who may call it: the service role only (the Edge handler), never a browser session.
select ok(not has_function_privilege('anon','public.provision_teacher_record(uuid,uuid,text)','EXECUTE'),'anonymous cannot provision teachers');
select ok(not has_function_privilege('authenticated','public.provision_teacher_record(uuid,uuid,text)','EXECUTE'),'signed-in users cannot provision teachers directly');
select ok(has_function_privilege('service_role','public.provision_teacher_record(uuid,uuid,text)','EXECUTE'),'service can provision teachers');
-- Two fresh Auth users, as the Edge handler would create them.
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000901','authenticated','authenticated','new.teacher@example.test',now(),now()),
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000902','authenticated','authenticated','other.teacher@example.test',now(),now());
-- Callers that are not an active admin of the school.
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000901','New Teacher')$$,'42501',null,'a teacher cannot create teachers');
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000901','New Teacher')$$,'42501',null,'a frozen admin cannot create teachers');
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000901','New Teacher')$$,'42501',null,'a parent cannot create teachers');
-- Bad input.
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000901','   ')$$,'22023',null,'blank name rejected');
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000999','Ghost')$$,'22023',null,'unknown Auth account rejected');
-- The happy path: profile and teacher role in the admin's own school.
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000901','  New Teacher  ')$$,'active admin creates a teacher');
select is((select org_id::text||'|'||display_name||'|'||status from public.profiles where id='00000000-0000-4000-8000-000000000901'),'11111111-1111-4111-8111-111111111111|New Teacher|active','profile in the admin''s school, name trimmed');
select is((select array_agg(role order by role) from public.user_roles where user_id='00000000-0000-4000-8000-000000000901'),array['teacher'],'only the teacher role is granted');
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000901','New Teacher')$$,'repeating the call is harmless');
-- Existing accounts: an adult of the same school may also teach; other schools, frozen accounts and children may not.
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000006','Ignored Name')$$,'a parent of the same school can also become a teacher');
select is((select display_name from public.profiles where id='00000000-0000-4000-8000-000000000006'),'Demo Parent A','existing profile name is kept');
select ok(exists(select 1 from public.user_roles where user_id='00000000-0000-4000-8000-000000000006' and role='parent'),'existing parent role is kept');
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000010','Other School')$$,'42501',null,'an account from another school cannot be taken over');
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','Child')$$,'42501',null,'a student login never becomes staff');
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000003';
select throws_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','Frozen')$$,'42501',null,'a frozen account is not reactivated this way');
-- The other school's admin creates in their own school only.
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000902','Other Teacher')$$,'admin B creates a teacher');
select is((select org_id::text from public.profiles where id='00000000-0000-4000-8000-000000000902'),'22222222-2222-4222-8222-222222222222','teacher lands in admin B''s school');
select * from finish();
rollback;
