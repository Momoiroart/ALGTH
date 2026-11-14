-- GPT step 6 (card a6-audit): the audit_events view behind the new audit page. Entirely synthetic school,
-- transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(16);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b6600-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;

-- k(2) admin, k(3) teacher, k(10) another school's admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic audit school'),(pg_temp.k(9),'Synthetic foreign school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','audit-view-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,10]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(10),pg_temp.k(9),'admin');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id) values
 (pg_temp.k(1),pg_temp.k(2),'teaching_log.approved','teaching_logs','r1'),
 (pg_temp.k(1),pg_temp.k(2),'teaching_log.pay_recalculated','teaching_logs','r1'),
 (pg_temp.k(1),pg_temp.k(2),'update','pay_rates','p1'),
 (pg_temp.k(1),pg_temp.k(2),'session.moved','sessions','s1'),
 (pg_temp.k(1),pg_temp.k(2),'update','profiles','u1'),
 (pg_temp.k(1),pg_temp.k(2),'lesson_access.changed','classes','c1'),
 (pg_temp.k(1),pg_temp.k(2),'payment_slip.listed','payment_slips','l1'),
 (pg_temp.k(1),pg_temp.k(2),'payment_slip.listed_own','payment_slips','l2'),
 (pg_temp.k(1),pg_temp.k(2),'registration.listed','registrations','l3'),
 (pg_temp.k(1),pg_temp.k(2),'fee.charges_listed','fee_charges','l4'),
 (pg_temp.k(1),pg_temp.k(2),'registration.contact_revealed','registrations','v1'),
 (pg_temp.k(1),pg_temp.k(2),'payment_slip.viewed','payment_slips','v2'),
 (pg_temp.k(1),pg_temp.k(2),'migration.run_started','migration_runs','m1'),
 (pg_temp.k(9),pg_temp.k(10),'session.moved','sessions','foreign');

select ok(not has_table_privilege('anon','public.audit_events','select'),'anon cannot read the view');
select ok(has_table_privilege('authenticated','public.audit_events','select'),'signed-in users may read the view (admin rule applies)');
select ok(not has_table_privilege('authenticated','public.audit_events','insert'),'nobody writes through the view');
select ok((select 'security_invoker=true'=any(reloptions) from pg_class where oid='public.audit_events'::regclass),'the view runs with the reader''s rights');

select pg_temp.as_user(pg_temp.k(3));
select is((select count(*)::int from public.audit_events),0,'a teacher sees no audit rows');
select pg_temp.as_user(pg_temp.k(10));
select is((select count(*)::int from public.audit_events where org_id=pg_temp.k(1)),0,'another school''s admin sees none of ours');

select pg_temp.as_user(pg_temp.k(2));
select is((select count(*)::int from public.audit_events),13,'the admin sees every recorded row of their school, list views included');
select is((select subject from public.audit_events where entity_id='r1' and action='teaching_log.approved'),'reports','report approval is Reports');
select is((select subject from public.audit_events where action='teaching_log.pay_recalculated'),'pay','report pay is Rates and pay');
select is((select subject from public.audit_events where entity_id='p1'),'pay','a pay rate change is Rates and pay');
select is((select subject from public.audit_events where entity_id='s1'),'classes','a moved meeting is Classes');
select is((select subject from public.audit_events where entity_id='u1'),'accounts','an account change is Accounts');
select is((select subject from public.audit_events where entity_id='c1'),'lessons','lesson access is Lesson access');
select is((select array_agg(entity_id order by entity_id) from public.audit_events where list_view),array['l1','l2','l3','l4'],'only list views are marked');
select is((select array_agg(subject order by entity_id) from public.audit_events where entity_id in ('v1','v2')),array['families','families'],'contact reveals and slip views are Families and never list views');
select is((select subject from public.audit_events where entity_id='m1'),'other','anything else shows under All only');

select * from finish();
rollback;
