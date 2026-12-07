-- Owner #10775 / #11777: admin makes and links a parent in one step (20261206120000), with the teacher status read
-- (20261207050000). Synthetic rows only; all rolls back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('10775000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic link school'),(pg_temp.k(2),'Synthetic other school');
-- 3 admin, 4 teacher, 5 existing parent, 6 pupil, 7 paused parent, 8 other-school parent, 9 other-school admin,
-- 10 paused pupil, 11 other-school pupil, 12 new parent made by request 40 (Auth only), 13 Auth user with no profile.
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','link-'||n||'@example.test',now(),'{}','{}',now(),now() from generate_series(3,11) n;
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
 (pg_temp.k(12),'authenticated','authenticated','link-new@example.test',now(),
  jsonb_build_object('parent_link_request',pg_temp.k(40)::text,'parent_link_actor',pg_temp.k(3)::text,'parent_link_org',pg_temp.k(1)::text),'{}',now(),now()),
 (pg_temp.k(13),'authenticated','authenticated','link-stray@example.test',now(),'{}','{}',now(),now()),
 (pg_temp.k(14),'authenticated','authenticated','link-teacher2@example.test',now(),'{}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),case when n in (8,9,11) then pg_temp.k(2) else pg_temp.k(1) end,'Synthetic person '||n,case when n in (7,10) then 'frozen' else 'active' end
 from generate_series(3,11) n;
insert into public.profiles(id,org_id,display_name,status) values(pg_temp.k(14),pg_temp.k(1),'Synthetic person 14','active');
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(14),pg_temp.k(1),'teacher'),
 (pg_temp.k(3),pg_temp.k(1),'admin'),(pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'parent'),
 (pg_temp.k(6),pg_temp.k(1),'student'),(pg_temp.k(7),pg_temp.k(1),'parent'),(pg_temp.k(8),pg_temp.k(2),'parent'),
 (pg_temp.k(9),pg_temp.k(2),'admin'),(pg_temp.k(10),pg_temp.k(1),'student'),(pg_temp.k(11),pg_temp.k(2),'student');
insert into public.student_profiles(user_id,org_id,username) values
 (pg_temp.k(6),pg_temp.k(1),'link.pupil'),(pg_temp.k(10),pg_temp.k(1),'link.paused'),(pg_temp.k(11),pg_temp.k(2),'link.other');
insert into public.classes(id,org_id,name,teacher_id) values
 (pg_temp.k(30),pg_temp.k(1),'Synthetic teacher class',pg_temp.k(4)),(pg_temp.k(31),pg_temp.k(1),'Synthetic other class',pg_temp.k(14));
insert into public.class_members(org_id,class_id,student_id) values
 (pg_temp.k(1),pg_temp.k(30),pg_temp.k(6)),(pg_temp.k(1),pg_temp.k(31),pg_temp.k(10));

-- Grants: the browser reads, only the Edge function (service role) writes.
select ok(not has_function_privilege('authenticated','public.admin_link_parent(uuid,uuid,uuid,uuid,text,text,text,text)','execute'),'browser cannot link a parent');
select ok(not has_function_privilege('anon','public.admin_parent_lookup(uuid,text,uuid)','execute'),'anonymous lookup forbidden');
select ok(not has_function_privilege('authenticated','public.admin_save_parent_contact(uuid,uuid,text,text,text)','execute'),'browser cannot write a contact');
select ok(has_function_privilege('service_role','public.admin_link_parent(uuid,uuid,uuid,uuid,text,text,text,text)','execute'),'service role links');
select ok(not has_table_privilege('authenticated','public.parent_contacts','insert'),'browser cannot insert contacts');
select ok(not has_table_privilege('authenticated','public.parent_link_consents','insert'),'browser cannot insert consents');
select ok((select relrowsecurity from pg_class where oid='public.parent_contacts'::regclass),'contacts have RLS');
select ok((select relrowsecurity from pg_class where oid='public.parent_link_consents'::regclass),'consents have RLS');

-- Lookup.
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(4),'link-5@example.test',pg_temp.k(40))$$,'42501','Admin required','teacher cannot look up');
select is(public.admin_parent_lookup(pg_temp.k(3),'nobody@example.test',pg_temp.k(40)),null,'unknown email: no account yet');
select is(public.admin_parent_lookup(pg_temp.k(3),' LINK-5@example.test ',pg_temp.k(40))->>'created','false','existing same-school parent is reused (case and spaces ignored)');
select is(public.admin_parent_lookup(pg_temp.k(3),'link-new@example.test',pg_temp.k(40))->>'user_id',pg_temp.k(12)::text,'the request''s own new account is found again after a lost reply');
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(3),'link-new@example.test',pg_temp.k(41))$$,'42501','Account not eligible','another request cannot adopt that account');
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(3),'link-4@example.test',pg_temp.k(40))$$,'42501','Account not eligible','staff email refused');
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(3),'link-6@example.test',pg_temp.k(40))$$,'42501','Account not eligible','pupil email refused');
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(3),'link-7@example.test',pg_temp.k(40))$$,'42501','Account not eligible','paused parent refused');
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(3),'link-8@example.test',pg_temp.k(40))$$,'42501','Account not eligible','other-school parent refused with the same error');
select throws_ok($$select public.admin_parent_lookup(pg_temp.k(3),'link-stray@example.test',pg_temp.k(40))$$,'42501','Account not eligible','an unrelated Auth user is never adopted');

-- Refusals of the link itself.
select throws_ok($$select public.admin_link_parent(pg_temp.k(4),pg_temp.k(40),pg_temp.k(6),pg_temp.k(12),null,null,null,'synthetic-tester-v1')$$,'42501','Admin required','teacher cannot link');
select throws_ok($$select public.admin_link_parent(pg_temp.k(9),pg_temp.k(40),pg_temp.k(6),pg_temp.k(12),null,null,null,'synthetic-tester-v1')$$,'42501','Student unavailable','other-school admin cannot link this pupil');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(6),pg_temp.k(12),null,null,null,'')$$,'22023','Consent required','no consent version, no link');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(10),pg_temp.k(12),null,null,null,'synthetic-tester-v1')$$,'42501','Student unavailable','paused pupil refused');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(11),pg_temp.k(12),null,null,null,'synthetic-tester-v1')$$,'42501','Student unavailable','other-school pupil refused');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(6),pg_temp.k(4),null,null,null,'synthetic-tester-v1')$$,'42501','Parent not eligible','staff cannot become a parent');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(6),pg_temp.k(8),null,null,null,'synthetic-tester-v1')$$,'42501','Parent not eligible','other-school parent cannot be linked');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(41),pg_temp.k(6),pg_temp.k(13),null,null,null,'synthetic-tester-v1')$$,'42501','Setup account required','an Auth user this request did not make is never turned into a parent');
select throws_ok($$select public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(6),pg_temp.k(12),null,'not a phone!',null,'synthetic-tester-v1')$$,'22023','Invalid contact','bad phone refused');
select is((select count(*) from public.guardian_links where org_id=pg_temp.k(1)),0::bigint,'no refusal left a link');

-- The new fixed parent account: created, linked, contact kept, no forced password change.
select is(public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(6),pg_temp.k(12),'Khun Synthetic','081-234-5678','synthetic.line','synthetic-tester-v1'),
 jsonb_build_object('parent_id',pg_temp.k(12),'created',true,'already_linked',false),'new parent made and linked in one call');
select is((select must_change_password from public.profiles where id=pg_temp.k(12)),false,'fixed account: no forced password change');
select is((select display_name from public.profiles where id=pg_temp.k(12)),'Khun Synthetic','typed name becomes the display name');
select ok(exists(select 1 from public.user_roles where user_id=pg_temp.k(12) and org_id=pg_temp.k(1) and role='parent'),'parent role given');
select ok(exists(select 1 from public.guardian_links where guardian_id=pg_temp.k(12) and student_id=pg_temp.k(6) and verified_at is not null),'verified link');
select is((select phone||' '||line_id from public.parent_contacts where parent_id=pg_temp.k(12)),'081-234-5678 synthetic.line','contact kept (rule 16 amendment)');
select is((select consent_version from public.parent_link_consents where request_id=pg_temp.k(40)),'synthetic-tester-v1','consent recorded per request');
select is((select count(*) from public.audit_log where action='parent.direct_linked' and detail->>'request_id'=pg_temp.k(40)::text),1::bigint,'one audit row');
select ok((select not (detail::text ~* 'example.test|081-234|synthetic.line|Khun') from public.audit_log where action='parent.direct_linked' and detail->>'request_id'=pg_temp.k(40)::text),'audit carries no email, name, phone or LINE');

-- A retry of the same request (lost reply) changes nothing and writes no second audit row.
select is(public.admin_link_parent(pg_temp.k(3),pg_temp.k(40),pg_temp.k(6),pg_temp.k(12),'Khun Synthetic','081-234-5678','synthetic.line','synthetic-tester-v1')->>'already_linked','true','retry is idempotent');
select is((select count(*) from public.audit_log where action='parent.direct_linked' and detail->>'request_id'=pg_temp.k(40)::text),1::bigint,'retry writes no second audit row');
select is((select count(*) from public.guardian_links where guardian_id=pg_temp.k(12)),1::bigint,'still one link');

-- An existing same-school parent is linked too, its password untouched (only the link changes).
select is(public.admin_link_parent(pg_temp.k(3),pg_temp.k(42),pg_temp.k(6),pg_temp.k(5),null,null,null,'synthetic-tester-v1')->>'created','false','existing parent linked, not created');
select is((select display_name from public.profiles where id=pg_temp.k(5)),'Synthetic person 5','no typed name keeps the old name');
select ok(not exists(select 1 from public.parent_contacts where parent_id=pg_temp.k(5)),'no contact typed, none stored');

-- Contact edits.
select throws_ok($$select public.admin_save_parent_contact(pg_temp.k(4),pg_temp.k(12),'x',null,null)$$,'42501','Admin required','teacher cannot edit a contact');
select throws_ok($$select public.admin_save_parent_contact(pg_temp.k(3),pg_temp.k(6),'x',null,null)$$,'42501','Parent unavailable','a pupil is not a parent contact');
select lives_ok($$select public.admin_save_parent_contact(pg_temp.k(3),pg_temp.k(12),'Khun Renamed','02-123-4567',null)$$,'admin edits the contact');
select is((select display_name||' '||phone||' '||coalesce(line_id,'-') from public.parent_contacts where parent_id=pg_temp.k(12)),'Khun Renamed 02-123-4567 -','contact replaced');

-- Reads: admin sees contacts of its school; a teacher and the parent itself see none.
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
set local role authenticated;
select is((select count(*) from public.parent_contacts),1::bigint,'admin reads its school''s contacts');
reset role;
select set_config('request.jwt.claim.sub',pg_temp.k(4)::text,true);
set local role authenticated;
select is((select count(*) from public.parent_contacts),0::bigint,'teacher reads no contacts');
select results_eq($$select student_id,linked from public.teacher_parent_link_status(pg_temp.k(30))$$,
  $$values (pg_temp.k(6),true)$$,'teacher sees only linked status for the own class');
select is((select count(*) from public.teacher_parent_link_status(pg_temp.k(31))),0::bigint,'teacher sees no other class');
reset role;
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
set local role authenticated;
select is((select count(*) from public.teacher_parent_link_status(pg_temp.k(30))),0::bigint,'admin does not use the teacher-only status read');
reset role;
select set_config('request.jwt.claim.sub',pg_temp.k(12)::text,true);
set local role authenticated;
select is((select count(*) from public.parent_contacts),0::bigint,'parent reads no contacts');
select ok(public.is_guardian_of(pg_temp.k(6)),'the new parent can see the linked pupil (/family)');
reset role;

select * from finish();
rollback;
