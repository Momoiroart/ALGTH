-- O35 part 2: before Create, tell the admin which parent emails are already a family of this school, with the children count only.
-- Same eligibility as preflight_class_setup; any other account (other school, staff, pupil, unconfirmed, banned) reads as no match.
create function public.class_setup_family_matches(p_emails text[]) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); emails text[]; result jsonb;
begin
 if p_emails is null or cardinality(p_emails)>25 then raise exception 'Invalid emails' using errcode='22023'; end if;
 select coalesce(array_agg(distinct e),'{}') into emails from (select lower(btrim(x)) e from unnest(p_emails) x) s where e is not null and e<>'';
 if exists(select 1 from unnest(emails) e where length(e)>254) then raise exception 'Invalid emails' using errcode='22023'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('email',lower(u.email),'children',
   (select count(*) from public.guardian_links g where g.org_id=org and g.guardian_id=u.id)) order by lower(u.email)),'[]') into result
 from auth.users u
 where lower(u.email)=any(emails) and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
  and exists(select 1 from public.profiles p where p.id=u.id and p.org_id=org and p.status='active')
  and exists(select 1 from public.user_roles v where v.user_id=u.id and v.org_id=org and v.role='parent')
  and not exists(select 1 from public.user_roles v where v.user_id=u.id and v.role in ('student','teacher','admin'));
 return result;
end $$;
revoke all on function public.class_setup_family_matches(text[]) from public,anon,authenticated,service_role;
grant execute on function public.class_setup_family_matches(text[]) to authenticated;
