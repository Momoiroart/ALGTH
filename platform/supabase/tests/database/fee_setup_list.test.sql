-- Rule 41 fee screens: list_fee_setup gives a finance admin the active code names, notice versions and discount code
-- names of their own school only, and refuses everyone else or while off. Synthetic school, rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(9);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b5400-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;

-- k(2) finance admin, k(3) teacher, k(4) admin without a grant, k(10) another school's finance admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic setup school'),(pg_temp.k(9),'Synthetic foreign setup school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','fee-setup-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,10]) n;
insert into public.profiles(id,org_id,display_name,status) values(pg_temp.k(2),pg_temp.k(1),'Synthetic finance admin','active'),
 (pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),(pg_temp.k(4),pg_temp.k(1),'Synthetic plain admin','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'admin'),(pg_temp.k(10),pg_temp.k(9),'admin');
insert into fee_private.notice_versions(org_id,version) values(pg_temp.k(1),'v1'),(pg_temp.k(9),'foreign-v1');
insert into fee_private.codes(org_id,kind,code,active) values(pg_temp.k(1),'method','transfer',true),(pg_temp.k(1),'method','cash',true),
 (pg_temp.k(1),'method','retired_method',false),(pg_temp.k(1),'reversal','entered_wrong',true),(pg_temp.k(1),'differs','bank_mismatch',true),
 (pg_temp.k(9),'method','foreign_method',true);
insert into fee_private.discounts(org_id,code,kind,value,valid_from) values(pg_temp.k(1),'SIB','percent',10,'2026-01-01'),
 (pg_temp.k(1),'SIB','percent',12,'2026-06-01'),(pg_temp.k(9),'FOREIGN','fixed',100,'2026-01-01');
insert into fee_private.finance_admins(org_id,admin_id,can_correct) values(pg_temp.k(1),pg_temp.k(2),false),(pg_temp.k(9),pg_temp.k(10),true);

select ok(not has_function_privilege('anon','public.list_fee_setup()','execute'),'anon cannot call it');
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.list_fee_setup()$$,'55000',null,'off: refused');
reset role;
insert into fee_private.settings(org_id,enabled) values(pg_temp.k(1),true),(pg_temp.k(9),true);

select pg_temp.as_user(pg_temp.k(2));
select is(public.list_fee_setup()->'method','["cash", "transfer"]'::jsonb,'active method codes of the school only, sorted');
select is(public.list_fee_setup()->'reversal','["entered_wrong"]'::jsonb,'reversal reasons');
select is(public.list_fee_setup()->'differs','["bank_mismatch"]'::jsonb,'differs reasons');
select is(public.list_fee_setup()->'notices','["v1"]'::jsonb,'notice versions of the school only');
select is(public.list_fee_setup()->'discounts','["SIB"]'::jsonb,'each discount code name once, with no value');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_fee_setup()$$,'42501',null,'a teacher is refused');
select pg_temp.as_user(pg_temp.k(4));
select throws_ok($$select public.list_fee_setup()$$,'42501',null,'an admin without a finance grant is refused');
reset role;

select * from finish();
rollback;
