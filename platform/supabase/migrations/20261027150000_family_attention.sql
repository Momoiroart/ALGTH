-- Admin step 7 (Owner "all just go", 27 October 2026): the Families page shows "N families need you", oldest first.
-- One size-limited read instead of downloading every invite and link: an invite still open, a child in a class with
-- no parent, a parent with no child, and a link not checked yet. No new table and no stored data change.
-- Admin only: anyone else is refused (42501). Names leave; emails, tokens and invite addresses do not.
create function public.family_attention(p_limit integer default 20)
returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.current_org();
 v_limit integer:=least(greatest(coalesce(p_limit,20),1),50);
 v_out jsonb;
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 with parents as (
  select p.id,p.display_name,p.created_at from public.profiles p
  join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='parent'
  where p.org_id=v_org and p.status='active'
 ), open_invites as (
  select distinct on (i.student_id) i.student_id,i.created_at from public.parent_invites i
  where i.org_id=v_org and i.accepted_at is null and i.expires_at>now()
  order by i.student_id,i.created_at
 ), issues as (
  select 'invite'::text kind,o.created_at since,null::uuid parent_id,o.student_id from open_invites o
  union all
  select 'no_parent',min(m.joined_at),null,m.student_id from public.class_members m
  join public.classes c on c.org_id=m.org_id and c.id=m.class_id and c.status<>'archived'
  join public.profiles s on s.org_id=m.org_id and s.id=m.student_id and s.status in ('active','roster_only')
  where m.org_id=v_org
   and not exists(select 1 from public.guardian_links g where g.org_id=v_org and g.student_id=m.student_id)
   and not exists(select 1 from open_invites o where o.student_id=m.student_id)
  group by m.student_id
  union all
  select 'no_child',p.created_at,p.id,null from parents p
  where not exists(select 1 from public.guardian_links g where g.org_id=v_org and g.guardian_id=p.id)
  union all
  select 'unchecked',g.created_at,g.guardian_id,g.student_id from public.guardian_links g
  join parents p on p.id=g.guardian_id
  where g.org_id=v_org and g.verified_at is null
 ), shown as (
  select i.*,pp.display_name parent_name,sp.display_name student_name,k.class_id,k.class_name
  from issues i
  left join public.profiles pp on pp.org_id=v_org and pp.id=i.parent_id
  left join public.profiles sp on sp.org_id=v_org and sp.id=i.student_id
  left join lateral (
   select c.id class_id,c.name class_name from public.class_members m
   join public.classes c on c.org_id=m.org_id and c.id=m.class_id and c.status<>'archived'
   where m.org_id=v_org and m.student_id=i.student_id order by m.joined_at,c.id limit 1
  ) k on true
  order by i.since,i.kind,i.parent_id nulls first,i.student_id nulls first
 )
 select jsonb_build_object(
  'total',(select count(*) from issues),
  'items',coalesce((select jsonb_agg(jsonb_build_object('kind',s.kind,'since',s.since,'parent_id',s.parent_id,'parent_name',s.parent_name,
    'student_id',s.student_id,'student_name',s.student_name,'class_id',s.class_id,'class_name',s.class_name)
    order by s.since,s.kind,s.parent_id nulls first,s.student_id nulls first)
   from (select * from shown limit v_limit) s),'[]'::jsonb),
  -- Bounded by the school's parent accounts, which the admin's operations data already lists.
  'signed_in',coalesce((select jsonb_agg(p.id order by p.id) from parents p
   join auth.users u on u.id=p.id where u.last_sign_in_at is not null),'[]'::jsonb))
 into v_out;
 return v_out;
end $$;
revoke all on function public.family_attention(integer) from public,anon,authenticated,service_role;
grant execute on function public.family_attention(integer) to authenticated;
