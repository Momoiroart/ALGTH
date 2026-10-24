-- Approved P1: preserve room ids/history; restrict active bookings to the 18 school rooms.
-- No session or class references are deleted or reassigned.
begin;
create function public.school_room_branch(p_name text) returns text
language sql immutable set search_path=pg_catalog as $$
 select branch from (values
 ('SY1','Samyan'),
 ('SY2','Samyan'),
 ('SY3','Samyan'),
 ('PK1','Pinklao'),
 ('PK2','Pinklao'),
 ('PK3','Pinklao'),
 ('PK4','Pinklao'),
 ('EK1','Ekkamai'),
 ('EK2','Ekkamai'),
 ('EK3','Ekkamai'),
 ('Z1','Online'),
 ('Z2','Online'),
 ('Z3','Online'),
 ('Z4','Online'),
 ('Z5','Online'),
 ('Z6','Online'),
 ('Z7','Online'),
 ('Z8','Online')
 ) as catalog(name,branch) where name=p_name;
$$;
revoke all on function public.school_room_branch(text) from public,anon;
grant execute on function public.school_room_branch(text) to authenticated,service_role;

-- Abort ambiguous aliases instead of changing another room's identity/history.
do $$ begin
 if exists(select 1 from public.rooms a join public.rooms b
 on a.org_id=b.org_id and b.name=replace(a.name,'.','') and a.id<>b.id
 where a.name ~ '^(PK\.[1-4]|SY\.[1-3]|EK\.[1-3]|Z\.[1-8])$') then
  raise exception 'Duplicate room aliases require reconciliation before room catalog migration';
 end if;
end $$;
update public.rooms set name=replace(name,'.','')
where name ~ '^(PK\.[1-4]|SY\.[1-3]|EK\.[1-3]|Z\.[1-8])$';
update public.rooms set branch=public.school_room_branch(name)
where public.school_room_branch(name) is not null;
update public.rooms set branch='Ekkamai' where branch='Eakamai';
update public.rooms set active=false where public.school_room_branch(name) is null;
-- Inactive legacy rows remain for historical references; they cannot be reactivated.
alter table public.rooms add constraint rooms_active_catalog check
 (not active or (public.school_room_branch(name) is not null and branch=public.school_room_branch(name)));
insert into public.rooms(org_id,name,branch)
select o.id,c.name,c.branch from public.orgs o cross join (values
 ('SY1','Samyan'),
 ('SY2','Samyan'),
 ('SY3','Samyan'),
 ('PK1','Pinklao'),
 ('PK2','Pinklao'),
 ('PK3','Pinklao'),
 ('PK4','Pinklao'),
 ('EK1','Ekkamai'),
 ('EK2','Ekkamai'),
 ('EK3','Ekkamai'),
 ('Z1','Online'),
 ('Z2','Online'),
 ('Z3','Online'),
 ('Z4','Online'),
 ('Z5','Online'),
 ('Z6','Online'),
 ('Z7','Online'),
 ('Z8','Online')
) c(name,branch) on conflict(org_id,name) do nothing;

create function public.save_room(p_id uuid,p_name text,p_branch text,p_capacity integer,p_allow_shared boolean,p_active boolean)
returns public.rooms language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); r public.rooms; previous jsonb;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if p_id is not null then
  select * into r from public.rooms where id=p_id and org_id=org for update;
  if r.id is null then raise exception 'Room unavailable' using errcode='42501'; end if;
  previous:=to_jsonb(r);
 end if;
 if p_name is null or public.school_room_branch(p_name) is null
  or p_branch is distinct from public.school_room_branch(p_name)
  or p_capacity is null or p_capacity not between 1 and 200
  or p_allow_shared is null or p_active is null then
  raise exception 'Invalid room' using errcode='22023';
 end if;
 -- The fixed catalog permits capacity/sharing/availability changes, not room renaming.
 if p_id is not null and r.name<>p_name then raise exception 'Invalid room' using errcode='22023'; end if;
 if p_id is null then
  insert into public.rooms(org_id,name,branch,capacity,allow_shared,active)
  values(org,p_name,p_branch,p_capacity,p_allow_shared,p_active) returning * into r;
 else
  update public.rooms set capacity=p_capacity,allow_shared=p_allow_shared,active=p_active
  where id=p_id and org_id=org returning * into r;
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),case when p_id is null then 'room.created' else 'room.updated' end,'rooms',r.id::text,
  jsonb_build_object('before',previous,'after',to_jsonb(r)));
 return r;
end $$;
revoke all on function public.save_room(uuid,text,text,integer,boolean,boolean) from public,anon;
grant execute on function public.save_room(uuid,text,text,integer,boolean,boolean) to authenticated,service_role;
-- Old clients keep their five-argument contract without silently reactivating a room.
create or replace function public.save_room(p_id uuid,p_name text,p_branch text,p_capacity integer,p_allow_shared boolean)
returns public.rooms language sql security definer set search_path=pg_catalog as $$
 select public.save_room(p_id,p_name,p_branch,p_capacity,p_allow_shared,
  coalesce((select active from public.rooms where id=p_id and org_id=public.current_org()),true));
$$;
commit;
