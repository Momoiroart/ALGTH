begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Dedicated synthetic fixtures; all setup and assertions roll back.
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca880000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic reassigned report class','00000000-0000-4000-8000-000000000003'),
 ('ca880000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic unrelated class','00000000-0000-4000-8000-000000000003'),
 ('ca880000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Synthetic admin assigned class','00000000-0000-4000-8000-000000000001');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('5e880000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','1999-01-02 03:00Z','1999-01-02 04:00Z'),
 ('5e880000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','1999-02-10 03:00Z','1999-02-10 04:00Z'),
 ('5e880000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','1999-01-02 05:00Z','1999-01-02 06:00Z');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','1999-01-01 00:00Z'),
 ('11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','1999-01-03 00:00Z');

select ok(has_function_privilege('authenticated','public.get_teaching_context()','EXECUTE'),'authenticated may call the guarded RPC');
select ok(not has_function_privilege('anon','public.get_teaching_context()','EXECUTE'),'anon has no execution grant');
select is((select provolatile::text from pg_proc where oid='public.get_teaching_context()'::regprocedure),'s','context function is stable/read-only');
select ok((select prosecdef from pg_proc where oid='public.get_teaching_context()'::regprocedure),'minimal context uses guarded definer reads');
select is((select pronargs::integer from pg_proc where oid='public.get_teaching_context()'::regprocedure),0,'caller cannot provide an actor, org or arbitrary class');
select set_config('request.jwt.claim.sub','',true);
set local role authenticated;
select throws_ok($$select public.get_teaching_context()$$,'42501','Teaching context unavailable','missing authenticated actor denied');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*)::integer from public.classes where id='ca880000-0000-4000-8000-000000000001'),0,'existing class SELECT still hides reassigned class');
select ok(public.get_teaching_context()->'classes' @> '[{"id":"ca880000-0000-4000-8000-000000000001","name":"Synthetic reassigned report class","teacher_id":"00000000-0000-4000-8000-000000000003"}]'::jsonb,'old assigned teacher gets exact class metadata after reassignment');
select ok(not public.get_teaching_context()->'classes' @> '[{"id":"ca880000-0000-4000-8000-000000000002"}]'::jsonb,'same-org unrelated class excluded');
select ok(not public.get_teaching_context()->'classes' @> '[{"org_id":"22222222-2222-4222-8222-222222222222"}]'::jsonb,'foreign-org classes excluded');
select ok(public.get_teaching_context()->'class_members' @> '[{"class_id":"ca880000-0000-4000-8000-000000000001","student_id":"00000000-0000-4000-8000-000000000004"}]'::jsonb,'pre-session current member available for reporting');
select ok(not public.get_teaching_context()->'class_members' @> '[{"class_id":"ca880000-0000-4000-8000-000000000001","student_id":"00000000-0000-4000-8000-000000000005"}]'::jsonb,'later enrollment excluded even with later sessions assigned to another teacher');
select ok(public.get_teaching_context()->'profiles' @> '[{"id":"00000000-0000-4000-8000-000000000004","display_name":"Demo Student A"}]'::jsonb,'eligible roster name returned');
-- Compare profiles against eligible roster IDs, rather than assume pristine seed session counts.
select ok(not exists(select 1 from jsonb_array_elements(public.get_teaching_context()->'profiles') p where not exists(select 1 from jsonb_array_elements(public.get_teaching_context()->'class_members') m where m->>'student_id'=p->>'id')),'no extra profile directory returned');
select ok(not exists(select 1 from jsonb_array_elements(public.get_teaching_context()->'profiles') p where (select count(*) from jsonb_object_keys(p))<>3 or not (p ?& array['id','display_name','status'])),'profile projection includes only id/name/status, no Auth or learning data');
select ok(public.get_teaching_context() ?& array['classes','class_members','profiles'] and (select count(*) from jsonb_object_keys(public.get_teaching_context()))=3,'only three documented context collections returned');
select is(public.teaches_class('ca880000-0000-4000-8000-000000000001'),false,'read context does not grant current class teacher privileges');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000009')$$,'42501',null,'old teacher cannot enroll a student through the new read context');
select throws_ok($$insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('11111111-1111-4111-8111-111111111111','ca880000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','f1000000-0000-4000-8000-000000000001','open')$$,'42501',null,'old teacher cannot unlock lessons through the new read context');
update public.classes set name='Unauthorized edit' where id='ca880000-0000-4000-8000-000000000001';
delete from public.class_members where class_id='ca880000-0000-4000-8000-000000000001';
reset role;
select is((select name from public.classes where id='ca880000-0000-4000-8000-000000000001'),'Synthetic reassigned report class','class update still blocked by existing RLS');
select is((select count(*)::integer from public.class_members where class_id='ca880000-0000-4000-8000-000000000001'),2,'roster delete still blocked by existing RLS');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.get_teaching_context()$$,'42501','Teaching context unavailable','parent denied despite verified guardian relationship');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.get_teaching_context()$$,'42501','Teaching context unavailable','student denied despite class membership');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.get_teaching_context()$$,'42501','Teaching context unavailable','frozen teacher/admin denied');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select ok(not public.get_teaching_context()->'classes' @> '[{"id":"ca880000-0000-4000-8000-000000000001"}]'::jsonb,'foreign-org teacher/admin cannot obtain School A report context');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select ok(public.get_teaching_context()->'classes' @> '[{"id":"ca880000-0000-4000-8000-000000000003"}]'::jsonb,'dual-role admin may read own assigned context');
select ok(not public.get_teaching_context()->'classes' @> '[{"id":"ca880000-0000-4000-8000-000000000001"}]'::jsonb,'admin role does not widen this RPC beyond own assignments');
reset role;
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000001' and role='teacher';
set local role authenticated;
select throws_ok($$select public.get_teaching_context()$$,'42501','Teaching context unavailable','admin without teacher role denied even with assigned sessions');
reset role;
select * from finish();
rollback;
