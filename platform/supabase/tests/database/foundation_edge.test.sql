begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;

-- A fresh test-owned invitation; calendar time and demo acceptance must not affect this test.
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a9100000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002',repeat('91',32),'demo.parent.a@example.test',now()+interval '1 day');

select plan(8);
select ok(not has_function_privilege('authenticated','public.accept_parent_token(uuid,text)','EXECUTE'),'authenticated cannot bypass Edge invite verification');
select ok(not has_function_privilege('anon','public.provision_student_record(uuid,uuid,uuid,text,text)','EXECUTE'),'anonymous cannot provision');
select ok(has_function_privilege('service_role','public.accept_parent_token(uuid,text)','EXECUTE'),'service can consume invitations');
select ok(has_function_privilege('service_role','public.provision_student_record(uuid,uuid,uuid,text,text)','EXECUTE'),'service can provision transactionally');
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000010',repeat('91',32))$$,'42501',null,'wrong verified email cannot consume another child invite');
select lives_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,'intended verified parent can consume invite');
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,'42501',null,'consumed token cannot be replayed');
select ok(exists(select 1 from public.guardian_links where guardian_id='00000000-0000-4000-8000-000000000006' and student_id='00000000-0000-4000-8000-000000000004' and verified_at is not null),'acceptance establishes verified child link');
select * from finish();
rollback;
