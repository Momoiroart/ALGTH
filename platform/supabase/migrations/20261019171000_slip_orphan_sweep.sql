-- Rule 39 / rule 31 (Owner 19 Oct: erasure wins for purges): a purge that cascades to slip_private.slips leaves the
-- slip's file in the private bucket. The payment-slip edge function's admin-only "sweep-orphans" action lists the
-- bucket folder of the admin's school and removes every file no slip row names. Two service-role steps; no trigger.

-- Step 1: the school whose folder the actor may sweep (an active admin only, 42501 otherwise). Not audited: nothing is read.
create function public.payment_slip_sweep_org(p_actor uuid) returns uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.ops_admin_org(p_actor);
begin
 if org is null then raise exception 'Admin required' using errcode='42501'; end if;
 return org;
end $$;
revoke all on function public.payment_slip_sweep_org(uuid) from public,anon,authenticated,service_role;
grant execute on function public.payment_slip_sweep_org(uuid) to service_role;

-- Step 2: of the listed paths, those in the actor's school folder that no slip row names (the files to remove).
-- Paths outside the folder are never returned. Audited with the count only.
create function public.payment_slip_orphan_paths(p_actor uuid, p_paths text[]) returns text[]
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.ops_admin_org(p_actor); result text[];
begin
 if org is null then raise exception 'Admin required' using errcode='42501'; end if;
 select coalesce(array_agg(distinct p order by p),'{}') into result from unnest(coalesce(p_paths,'{}')) p
  where starts_with(p,org::text||'/') and not exists(select 1 from slip_private.slips x where x.object_path=p);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,p_actor,'payment_slip.orphans_swept','payment_slips',org::text,jsonb_build_object('count',cardinality(result)));
 return result;
end $$;
revoke all on function public.payment_slip_orphan_paths(uuid,text[]) from public,anon,authenticated,service_role;
grant execute on function public.payment_slip_orphan_paths(uuid,text[]) to service_role;
