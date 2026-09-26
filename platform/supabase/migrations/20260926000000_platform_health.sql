-- Phase 0 connectivity probe. No tables, personal data, or elevated privileges.
create or replace function public.platform_health()
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog
as $function$
  select '{"service":"algorithmics-thailand","status":"ok","phase":0}'::jsonb;
$function$;

-- Functions otherwise inherit EXECUTE for PUBLIC by default.
revoke all on function public.platform_health() from public;
grant execute on function public.platform_health() to anon, authenticated, service_role;
