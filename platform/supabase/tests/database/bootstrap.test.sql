-- Relief R2/R11: the school, first-admin and pay-rate bootstrap (supabase/bootstrap/*.sql).
-- The functions below hold verbatim copies of those files; scripts/real-data-stack.test.mjs fails when they drift.
-- The demo data is removed inside this rolled-back transaction so the empty-database path can run.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(24);
create function pg_temp.school() returns void language plpgsql as $f$ begin execute $x$-- School bootstrap (Relief R2 and R11; MIGRATION_PLAN 7.8 and 8.1; DATA_RULES rule 3).
-- The first write of an empty real-data DB, production or the TEST project: the school's org row and its ops_settings
-- row, committed together. Imports and pay locks stay off. Run as the database owner, after the reviewed migrations,
-- in ONE transaction that first sets the two values this script reads:
--   select set_config('algth.marker', 'real-data', true), set_config('algth.org_name', 'Algorithmics Thailand', true);
-- The marker is 'real-data' (the local real-data DB), 'production', or 'test' for the TEST project, which stays
-- unmarked (NULL) because the synthetic rehearsal (R17) refuses any marked target. The real-data launcher does this:
-- node scripts/real-data-stack.mjs bootstrap. Errors are fixed text; nothing is printed.
do $bootstrap$
declare
 v_marker text := current_setting('algth.marker', true);
 v_name text := btrim(coalesce(current_setting('algth.org_name', true), ''));
 v_org uuid;
begin
 if v_marker is null or v_marker not in ('real-data', 'production', 'test') then
  raise exception 'Unknown marker' using errcode = '22023'; end if;
 if length(v_name) not between 1 and 120 then
  raise exception 'Invalid school name' using errcode = '22023'; end if;
 if exists (select 1 from public.orgs) or exists (select 1 from public.profiles) or exists (select 1 from public.ops_settings) then
  raise exception 'Not an empty database' using errcode = '55000'; end if;
 insert into public.orgs(name) values (v_name) returning id into v_org;
 insert into public.ops_settings(org_id, real_data_marker, imports_enabled, pay_locks_enabled)
 values (v_org, nullif(v_marker, 'test'), false, false);
end $bootstrap$;
$x$; end $f$;
create function pg_temp.admin() returns void language plpgsql as $f$ begin execute $x$-- The school's first admin (Relief R2 and R11; MIGRATION_PLAN 8.1): makes an existing Auth user the admin of the
-- one school that school.sql created. Run as the database owner in ONE transaction that first sets the two values
-- this script reads:
--   select set_config('algth.admin_user', '<Auth user id>', true), set_config('algth.admin_name', '<display name>', true);
-- The real-data launcher creates the Auth user and runs this (node scripts/real-data-stack.mjs admin, Owner only);
-- on production and the TEST project the Owner adds the user in the dashboard first (docs/runbooks/cloud-setup.md).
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
 -- school.sql ran: the school has its settings row (marked, or unmarked on the TEST project).
 select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id;
 if v_org is null then
  raise exception 'The school has no settings' using errcode = '55000'; end if;
 if exists (select 1 from public.profiles p where p.id = v_user) then
  raise exception 'Account already set up' using errcode = '23505'; end if;
 insert into public.profiles(id, org_id, display_name, status) values (v_user, v_org, v_name, 'active');
 insert into public.user_roles(user_id, org_id, role) values (v_user, v_org, 'admin');
end $admin$;
$x$; end $f$;
create function pg_temp.pay_rates() returns void language plpgsql as $f$ begin execute $x$-- Pay rates bootstrap (Relief R11; MIGRATION_PLAN 8.1 and D9; docs/OPERATIONS-CONTRACT.md): the nine provisional
-- SalaryRevision rates for the one school, UNCONFIRMED. An admin confirms each rate in the app once the Owner has
-- confirmed it (8.4 step 10); until then no report is payable (approval needs a confirmed rate). Idempotent: a rate
-- already there for that kind, level and date is left as it is. Run as the database owner after school.sql.
-- valid_from 2026-10-01 is the first pay period that holds platform reports (1-15 Oct; reports from 6 Oct, D9).
do $pay_rates$
declare v_org uuid;
begin
 if (select count(*) from public.orgs) <> 1 then
  raise exception 'Expected one school' using errcode = '55000'; end if;
 select id into v_org from public.orgs;
 insert into public.pay_rates(org_id, pay_kind, course_level, amount, per_minutes, valid_from)
 select v_org, r.kind, r.level, r.amount, r.minutes, date '2026-10-01'
 from (values
  ('regular', 'coding-knight', 500, 90), ('regular', 'mars-academy', 500, 90), ('regular', 'game-design', 600, 90),
  ('regular', 'unity-game-design', 600, 90), ('regular', 'python-start', 600, 90), ('regular', 'python-pro', 600, 90),
  ('regular', 'front-end', 600, 90), ('IL', '', 300, 60), ('CUD', '', 900, 90)) r(kind, level, amount, minutes)
 on conflict (org_id, pay_kind, course_level, valid_from) do nothing;
end $pay_rates$;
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
select lives_ok('select pg_temp.pay_rates()', 'the pay rates load');
select results_eq($$select count(*)::int, count(*) filter (where confirmed_at is null and confirmed_by is null)::int, min(valid_from), max(valid_from) from public.pay_rates$$, $$values (9, 9, date '2026-10-01', date '2026-10-01')$$, 'nine rates, all unconfirmed, from 1 Oct 2026');
select lives_ok('select pg_temp.pay_rates()', 'loading the pay rates again changes nothing');
select is((select count(*)::int from public.pay_rates), 9, 'still nine rates');
delete from public.ops_settings;
select set_config('algth.admin_user', '00000000-0000-4000-8000-000000000002', true);
select throws_ok('select pg_temp.admin()', '55000', 'The school has no settings', 'a school without its settings row is refused');
insert into public.orgs(name) values ('Second school');
select throws_ok('select pg_temp.admin()', '55000', 'Expected one school', 'two schools are refused');
select throws_ok('select pg_temp.pay_rates()', '55000', 'Expected one school', 'pay rates need exactly one school');
set local client_min_messages = warning;
-- audit_log is append-only; its guard is bypassed only for this rolled-back emptying.
set local session_replication_role = replica;
truncate public.orgs cascade;
set local session_replication_role = origin;
select set_config('algth.marker', 'test', true), set_config('algth.org_name', 'Algorithmics Thailand', true);
select lives_ok('select pg_temp.school()', 'the TEST project bootstrap runs');
select results_eq($$select real_data_marker is null, imports_enabled, pay_locks_enabled from public.ops_settings$$, $$values (true, false, false)$$, 'the TEST project stays unmarked with both switches off');
select * from finish();
rollback;
