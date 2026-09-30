-- The school's first admin (Relief R2 and R11; MIGRATION_PLAN 8.1): makes an existing Auth user the admin of the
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
