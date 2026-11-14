-- O35 part 3: a guided class setup saves a draft at every step, for the admin who started it only. A draft holds the
-- class fields, the schedule, the step and the pupil rows; never a password and never a consent tick. It is deleted at
-- Create, by its admin, or 14 days after its last save. No API role reads the table; only the functions below do.
create table registration_private.class_setup_drafts (
 id uuid primary key,
 org_id uuid not null references public.orgs(id),
 created_by uuid not null,
 step smallint not null check (step between 0 and 3),
 payload jsonb not null check (jsonb_typeof(payload)='object' and pg_column_size(payload)<=65536),
 updated_at timestamptz not null default now()
);
create index class_setup_drafts_owner on registration_private.class_setup_drafts(org_id, created_by, updated_at desc);
create index class_setup_drafts_expiry on registration_private.class_setup_drafts(updated_at);
alter table registration_private.class_setup_drafts enable row level security;
revoke all on registration_private.class_setup_drafts from public, anon, authenticated, service_role;

-- True when any object key at any depth names a password, so a draft can never carry one even if the page sent it.
create function registration_private.has_password_key(p jsonb) returns boolean language sql immutable set search_path=pg_catalog as $$
 select exists(select 1 from jsonb_path_query(p, 'strict $.**') v
  where jsonb_typeof(v)='object' and exists(select 1 from jsonb_object_keys(v) k where k ilike '%password%'))
$$;
revoke all on function registration_private.has_password_key(jsonb) from public,anon,authenticated,service_role;

create function public.save_class_setup_draft(p_id uuid, p_step int, p_payload jsonb) returns timestamptz
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); me uuid:=auth.uid(); saved timestamptz;
begin
 if p_id is null or p_step is null or p_step not between 0 and 3 or p_payload is null or jsonb_typeof(p_payload)<>'object'
  or pg_column_size(p_payload)>65536 or registration_private.has_password_key(p_payload) then
  raise exception 'Invalid draft' using errcode='22023';
 end if;
 delete from registration_private.class_setup_drafts where updated_at<now()-interval '14 days';
 if exists(select 1 from registration_private.class_setup_drafts d where d.id=p_id and (d.org_id<>org or d.created_by<>me)) then
  raise exception 'Draft not found' using errcode='42501';
 end if;
 if not exists(select 1 from registration_private.class_setup_drafts d where d.id=p_id)
  and (select count(*) from registration_private.class_setup_drafts d where d.org_id=org and d.created_by=me)>=10 then
  raise exception 'Too many drafts' using errcode='22023';
 end if;
 insert into registration_private.class_setup_drafts(id, org_id, created_by, step, payload) values(p_id, org, me, p_step, p_payload)
 on conflict (id) do update set step=excluded.step, payload=excluded.payload, updated_at=now()
  where class_setup_drafts.org_id=org and class_setup_drafts.created_by=me
 returning updated_at into saved;
 if saved is null then raise exception 'Draft not found' using errcode='42501'; end if;
 return saved;
end $$;

-- The admin's own unfinished setups, newest first. Expired drafts of every admin are removed on the way.
create function public.class_setup_drafts() returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); result jsonb;
begin
 delete from registration_private.class_setup_drafts where updated_at<now()-interval '14 days';
 select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'step',d.step,'saved_at',d.updated_at,'payload',d.payload) order by d.updated_at desc),'[]')
  into result from registration_private.class_setup_drafts d where d.org_id=org and d.created_by=auth.uid();
 return result;
end $$;

-- Deletes one of the admin's own drafts; another admin's draft reads as not there.
create function public.delete_class_setup_draft(p_id uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org();
begin
 delete from registration_private.class_setup_drafts d where d.id=p_id and d.org_id=org and d.created_by=auth.uid();
 return found;
end $$;

revoke all on function public.save_class_setup_draft(uuid,int,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.class_setup_drafts() from public,anon,authenticated,service_role;
revoke all on function public.delete_class_setup_draft(uuid) from public,anon,authenticated,service_role;
grant execute on function public.save_class_setup_draft(uuid,int,jsonb) to authenticated;
grant execute on function public.class_setup_drafts() to authenticated;
grant execute on function public.delete_class_setup_draft(uuid) to authenticated;
