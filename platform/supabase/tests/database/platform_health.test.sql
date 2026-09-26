begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;

select plan(9);
select is(public.platform_health(),
  '{"service":"algorithmics-thailand","status":"ok","phase":0}'::jsonb,
  'health payload is exact and contains no environment or personal information');
select ok(not (select prosecdef from pg_proc where oid = 'public.platform_health()'::regprocedure),
  'health function executes with caller privileges');
select ok((select provolatile = 's' and proconfig @> array['search_path=pg_catalog']
  from pg_proc where oid = 'public.platform_health()'::regprocedure),
  'health function is STABLE and pins its search path');
select ok(has_function_privilege('anon', 'public.platform_health()', 'EXECUTE'),
  'anonymous API role may execute the probe');
select ok(has_function_privilege('authenticated', 'public.platform_health()', 'EXECUTE'),
  'authenticated API role may execute the probe');
select ok(has_function_privilege('service_role', 'public.platform_health()', 'EXECUTE'),
  'service role may execute the probe');
select ok(not exists (
  select 1 from pg_proc p,
    lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
  where p.oid = 'public.platform_health()'::regprocedure
    and a.grantee = 0 and a.privilege_type = 'EXECUTE'
), 'PUBLIC has no execute grant');

set local role anon;
select is(public.platform_health(),
  '{"service":"algorithmics-thailand","status":"ok","phase":0}'::jsonb,
  'anonymous caller receives the exact health payload');
reset role;
set local role authenticated;
select is(public.platform_health(),
  '{"service":"algorithmics-thailand","status":"ok","phase":0}'::jsonb,
  'authenticated caller receives the exact health payload');
reset role;

select * from finish();
rollback;
