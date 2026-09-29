-- School bootstrap (Relief R2 and R11; MIGRATION_PLAN 7.8 and 8.1; DATA_RULES rule 3).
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
