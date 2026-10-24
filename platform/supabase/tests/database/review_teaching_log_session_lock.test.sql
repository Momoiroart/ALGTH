begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(4);

-- Claude 06:21 R-T P3 #3: review_teaching_log holds the meeting FOR SHARE, so an approval racing a type change prices
-- the committed pay kind. Seed people: 1 admin A, 2 teacher A. A synthetic class, meeting and submitted report of
-- teacher A; the admin approves it. Rolls back.
insert into public.classes(id,org_id,name,teacher_id,status)
values('00000000-0000-4000-8000-000000000e12','11111111-1111-4111-8111-111111111111','Test Class E12','00000000-0000-4000-8000-000000000002','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
values('00000000-0000-4000-8000-000000000e31','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e12',
 '00000000-0000-4000-8000-000000000002',now()-interval '3 hours',now()-interval '2 hours');
insert into public.teaching_logs(id,org_id,session_id,author_id,status,submitted_at)
values('00000000-0000-4000-8000-000000000e41','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000e31',
 '00000000-0000-4000-8000-000000000002','submitted',now());
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log('00000000-0000-4000-8000-000000000e41',true)$$,'the admin approves the report');
reset role;
-- A body-text pin: the fixture's report insert already holds a table-level row-share lock on sessions (its foreign-key
-- check), so pg_locks cannot tell the approval's FOR SHARE apart in one transaction.
select ok((select p.prosrc from pg_catalog.pg_proc p where p.oid='public.review_teaching_log(uuid,boolean,text)'::regprocedure)
  ~ 'public.review_teaching_log_before_mixed', 'public approval delegates to the locked implementation');
select ok(not has_function_privilege('authenticated','public.review_teaching_log_before_mixed(uuid,boolean,text)','execute'),
 'callers cannot bypass mixed allocation through the inner implementation');
select ok((select p.prosrc from pg_catalog.pg_proc p where p.oid='public.review_teaching_log_before_mixed(uuid,boolean,text)'::regprocedure)
  ~ 'select \* into s from public\.sessions where id=l\.session_id for share;','the approval reads its meeting FOR SHARE');

select * from finish();
rollback;
