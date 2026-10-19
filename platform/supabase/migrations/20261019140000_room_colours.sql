-- Room display metadata only; keep all existing booking and sharing guards.
begin;
alter table public.rooms add column colour text check (colour ~ '^#[0-9A-Fa-f]{6}$');
update public.rooms r set colour=p.colour from (values
('SY1','#2563EB'),
('SY2','#0891B2'),
('SY3','#7C3AED'),
('PK1','#BE123C'),
('PK2','#C2410C'),
('PK3','#A16207'),
('PK4','#DB2777'),
('EK1','#15803D'),
('EK2','#0F766E'),
('EK3','#4D7C0F'),
('Z1','#4338CA'),
('Z2','#A21CAF'),
('Z3','#0369A1'),
('Z4','#B45309'),
('Z5','#7E22CE'),
('Z6','#047857'),
('Z7','#9F1239'),
('Z8','#475569')) p(name,colour) where r.name=p.name;
create function public.save_room_with_colour(p_id uuid,p_name text,p_branch text,p_capacity integer,p_allow_shared boolean,p_active boolean,p_colour text)
returns public.rooms language plpgsql security definer set search_path=pg_catalog as $$
declare r public.rooms; previous text;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 if p_colour is null or p_colour !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Invalid colour' using errcode='22023'; end if;
 -- The existing function checks org ownership, locks the schedule and audits room changes.
 r:=public.save_room(p_id,p_name,p_branch,p_capacity,p_allow_shared,p_active);
 previous:=r.colour;
 update public.rooms set colour=upper(p_colour) where id=r.id and org_id=public.current_org() returning * into r;
 if previous is distinct from r.colour then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,auth.uid(),'room.colour_updated','rooms',r.id::text,jsonb_build_object('before',previous,'after',r.colour));
 end if;
 return r;
end $$;
revoke all on function public.save_room_with_colour(uuid,text,text,integer,boolean,boolean,text) from public,anon;
grant execute on function public.save_room_with_colour(uuid,text,text,integer,boolean,boolean,text) to authenticated,service_role;
commit;
