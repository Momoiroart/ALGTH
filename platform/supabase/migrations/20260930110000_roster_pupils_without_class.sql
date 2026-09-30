-- Rollback clean-up (Relief; Claude 30 Sep 06:21 R17 P2, runbook section 5). A pupil added in the app with 'Add pupil
-- (no login)' is not a migration run item, so the undo never hands it to E7. After a rollback's undo such pupils are
-- left in no class. This lists them for `cli.ts sweep-classless`, which purges them through E7 with the Owner's
-- deletion-request number. IDs only; the admin's own school; roster_only pupils in no class; a page of 1 to 100.
create function public.roster_pupils_without_class(p_limit integer default 25) returns setof uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid := import_private.require_admin();
begin
 if p_limit is null or p_limit not between 1 and 100 then raise exception 'Invalid page' using errcode='22023'; end if;
 return query select p.id from public.profiles p
  where p.org_id=v_org and p.status='roster_only'
   and not exists(select 1 from public.class_members m where m.org_id=v_org and m.student_id=p.id)
  order by p.id limit p_limit;
end $$;
revoke all on function public.roster_pupils_without_class(integer) from public, anon, authenticated, service_role;
grant execute on function public.roster_pupils_without_class(integer) to authenticated;
