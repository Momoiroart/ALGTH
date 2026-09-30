-- Relief R2/R11: the school and first-admin bootstrap (supabase/bootstrap/school.sql and admin.sql).
-- The two functions below hold verbatim copies of those files; scripts/real-data-stack.test.mjs fails when they drift.
-- The demo data is removed inside this rolled-back transaction so the empty-database path can run.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(17);
create function pg_temp.school() returns void language plpgsql as $f$ begin execute $x$-- School bootstrap (Relief R2 and R11; MIGRATION_PLAN 7.8 and 8.1; DATA_RULES rule 3).
-- The first write of an empty real-data DB or production: the school's org row and its ops_settings row with the
-- marker, committed together. Imports and pay locks stay off. Run as the database owner, after the reviewed
-- migrations, in ONE transaction that first sets the two values this script reads:
--   select set_config('algth.marker', 'real-data', true), set_config('algth.org_name', 'Algorithmics Thailand', true);
-- (marker 'production' on production). The real-data launcher does this: node scripts/real-data-stack.mjs bootstrap.
-- Errors are fixed text; nothing is printed.
do $bootstrap$
declare
 v_marker text := current_setting('algth.marker', true);
 v_name text := btrim(coalesce(current_setting('algth.org_name', true), ''));
 v_org uuid;
begin
 if v_marker is null or v_marker not in ('real-data', 'production') then
  raise exception 'Unknown marker' using errcode = '22023'; end if;
 if length(v_name) not between 1 and 120 then
  raise exception 'Invalid school name' using errcode = '22023'; end if;
 if exists (select 1 from public.orgs) or exists (select 1 from public.profiles) or exists (select 1 from public.ops_settings) then
  raise exception 'Not an empty database' using errcode = '55000'; end if;
 insert into public.orgs(name) values (v_name) returning id into v_org;
 insert into public.ops_settings(org_id, real_data_marker, imports_enabled, pay_locks_enabled)
 values (v_org, v_marker, false, false);
end $bootstrap$;
$x$; end $f$;
create function pg_temp.admin() returns void language plpgsql as $f$ begin execute $x$-- The school's first admin (Relief R2 and R11; MIGRATION_PLAN 8.1): makes an existing Auth user the admin of the
-- one school that school.sql created. Run as the database owner in ONE transaction that first sets the two values
-- this script reads:
--   select set_config('algth.admin_user', '<Auth user id>', true), set_config('algth.admin_name', '<display name>', true);
-- The real-data launcher creates the Auth user and runs this (node scripts/real-data-stack.mjs admin, Owner only).
-- Errors are fixed text; nothing is printed.
do $admin$
declare
 v_user uuid;
 v_name text := btrim(coalesce(current_setting('algth.admin_name', true), ''));
 v_org uuid;
begin
 begin
  v_user := nullif(current_setting('algth.admin_user', true), '')::uuid;
 exception when others then
  raise exception 'Invalid account' using errcode = '22023';
 end;
 if v_user is null or not exists (select 1 from auth.users u where u.id = v_user) then
  raise exception 'Invalid account' using errcode = '22023'; end if;
 if length(v_name) not between 1 and 80 then
  raise exception 'Invalid display name' using errcode = '22023'; end if;
 if (select count(*) from public.orgs) <> 1 then
  raise exception 'Expected one school' using errcode = '55000'; end if;
 select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id where s.real_data_marker is not null;
 if v_org is null then
  raise exception 'The school has no marker' using errcode = '55000'; end if;
 if exists (select 1 from public.profiles p where p.id = v_user) then
  raise exception 'Account already set up' using errcode = '23505'; end if;
 insert into public.profiles(id, org_id, display_name, status) values (v_user, v_org, v_name, 'active');
 insert into public.user_roles(user_id, org_id, role) values (v_user, v_org, 'admin');
end $admin$;
$x$; end $f$;
select set_config('algth.marker', 'real-data', true), set_config('algth.org_name', 'Algorithmics Thailand', true);
select throws_ok('select pg_temp.school()', '55000', 'Not an empty database', 'a database with rows is refused');
set local client_min_messages = warning;
-- audit_log is append-only; its guard is bypassed only for this rolled-back emptying.
set local session_replication_role = replica;
truncate public.orgs cascade;
set local session_replication_role = origin;
select is((select count(*) from public.orgs), 0::bigint, 'emptied inside this rolled-back test');
select set_config('algth.marker', 'demo', true);
select throws_ok('select pg_temp.school()', '22023', 'Unknown marker', 'an unknown marker is refused');
select set_config('algth.marker', 'real-data', true), set_config('algth.org_name', '   ', true);
select throws_ok('select pg_temp.school()', '22023', 'Invalid school name', 'a blank school name is refused');
select set_config('algth.org_name', 'Algorithmics Thailand', true);
select lives_ok('select pg_temp.school()', 'the bootstrap runs on an empty database');
select is((select count(*) from public.orgs), 1::bigint, 'one school');
select results_eq($$select real_data_marker, imports_enabled, pay_locks_enabled, cutover_at is null from public.ops_settings$$, $$values ('real-data'::text, false, false, true)$$, 'the marker, both switches off, no cutover');
select is((select name from public.orgs), 'Algorithmics Thailand', 'the school name');
select throws_ok('select pg_temp.school()', '55000', 'Not an empty database', 'a second bootstrap is refused');
select set_config('algth.admin_user', 'not-a-uuid', true), set_config('algth.admin_name', 'Owner Test', true);
select throws_ok('select pg_temp.admin()', '22023', 'Invalid account', 'a malformed account id is refused');
select set_config('algth.admin_user', '00000000-0000-4000-8000-00000000abcd', true);
select throws_ok('select pg_temp.admin()', '22023', 'Invalid account', 'an unknown Auth user is refused');
select set_config('algth.admin_user', '00000000-0000-4000-8000-000000000001', true), set_config('algth.admin_name', '   ', true);
select throws_ok('select pg_temp.admin()', '22023', 'Invalid display name', 'a blank display name is refused');
select set_config('algth.admin_name', 'Owner Test', true);
select lives_ok('select pg_temp.admin()', 'an existing Auth user becomes the admin');
select results_eq($$select p.status::text, r.role::text, p.org_id = (select id from public.orgs) from public.profiles p join public.user_roles r on r.user_id = p.id where p.id = '00000000-0000-4000-8000-000000000001'$$, $$values ('active'::text, 'admin'::text, true)$$, 'an active profile in the school with the admin role only');
select throws_ok('select pg_temp.admin()', '23505', 'Account already set up', 'a second run for the same account is refused');
update public.ops_settings set real_data_marker = null;
select set_config('algth.admin_user', '00000000-0000-4000-8000-000000000002', true);
select throws_ok('select pg_temp.admin()', '55000', 'The school has no marker', 'a school without the marker is refused');
update public.ops_settings set real_data_marker = 'real-data';
insert into public.orgs(name) values ('Second school');
select throws_ok('select pg_temp.admin()', '55000', 'Expected one school', 'two schools are refused');
select * from finish();
rollback;
