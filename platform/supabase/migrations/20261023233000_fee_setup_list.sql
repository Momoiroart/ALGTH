-- Rule 41 fee screens (Phase B): the Owner's code lists, notice versions and discount code names for a finance admin's
-- pickers, so no code is typed. Names only: no price, discount value or other amount (41g). Same access as the lists.
create function public.list_fee_setup() returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object(
  'method',(select coalesce(jsonb_agg(c.code order by c.code),'[]') from fee_private.codes c where c.org_id=o.org and c.kind='method' and c.active),
  'reversal',(select coalesce(jsonb_agg(c.code order by c.code),'[]') from fee_private.codes c where c.org_id=o.org and c.kind='reversal' and c.active),
  'differs',(select coalesce(jsonb_agg(c.code order by c.code),'[]') from fee_private.codes c where c.org_id=o.org and c.kind='differs' and c.active),
  'notices',(select coalesce(jsonb_agg(v.version order by v.created_at desc,v.version),'[]') from fee_private.notice_versions v where v.org_id=o.org),
  'discounts',(select coalesce(jsonb_agg(distinct d.code),'[]') from fee_private.discounts d where d.org_id=o.org))
 from (select fee_private.finance_org(false) org) o
$$;
revoke all on function public.list_fee_setup() from public, anon, authenticated, service_role;
grant execute on function public.list_fee_setup() to authenticated;
