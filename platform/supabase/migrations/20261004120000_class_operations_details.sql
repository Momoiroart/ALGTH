-- W3 operations-only class preferences. Core name/teacher/code/platform/branch
-- and start/end dates remain on classes; nullable teacher is Claude's companion.
create table public.class_operations_details (
 org_id uuid not null,
 class_id uuid not null,
 default_room_id uuid,
 current_round integer check(current_round between 1 and 9999),
 colour text check(colour ~ '^#[0-9a-f]{6}$'),
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(org_id,class_id),
 foreign key(org_id,class_id) references public.classes(org_id,id) on delete cascade,
 foreign key(org_id,default_room_id) references public.rooms(org_id,id)
);
alter table public.class_operations_details enable row level security;
create policy class_operations_details_read on public.class_operations_details for select to authenticated
 using(org_id=public.current_org() and public.can_read_operational_class(class_id));
revoke all on public.class_operations_details from public,anon,authenticated,service_role;
grant select on public.class_operations_details to authenticated;

create function public.set_class_operations_details(p_class uuid,p_revision bigint,p_room uuid,p_round integer,p_colour text)
returns public.class_operations_details language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.class_operations_details; saved public.class_operations_details;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_revision is null or p_revision<0 or (p_round is not null and p_round not between 1 and 9999)
  or (p_colour is not null and p_colour !~ '^#[0-9a-fA-F]{6}$') then
  raise exception 'Invalid class details' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if not exists(select 1 from public.classes where id=p_class and org_id=org and declined_at is null) then
  raise exception 'Class unavailable' using errcode='42501'; end if;
 select * into old from public.class_operations_details where org_id=org and class_id=p_class for update;
 if old.class_id is not null and old.default_room_id is not distinct from p_room and old.current_round is not distinct from p_round
  and old.colour is not distinct from lower(p_colour) then return old; end if;
 if (old.class_id is null and p_revision<>0) or (old.class_id is not null and old.revision<>p_revision) then
  raise exception 'Class details changed' using errcode='40001'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where org_id=org and id=p_room
   and (active or p_room is not distinct from old.default_room_id)) then raise exception 'Room unavailable' using errcode='22023'; end if;
 insert into public.class_operations_details(org_id,class_id,default_room_id,current_round,colour)
  values(org,p_class,p_room,p_round,lower(p_colour))
 on conflict(org_id,class_id) do update set default_room_id=excluded.default_room_id,current_round=excluded.current_round,
  colour=excluded.colour,revision=class_operations_details.revision+1,updated_at=now() returning * into saved;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),'class.operations_details_changed','classes',p_class::text,
  jsonb_build_object('revision',saved.revision,'room_id',p_room,'round',p_round,'colour',lower(p_colour)));
 return saved;
end $$;
revoke all on function public.set_class_operations_details(uuid,bigint,uuid,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.set_class_operations_details(uuid,bigint,uuid,integer,text) to authenticated;

-- Explicit round/meeting identity for NEW meetings. Old history remains null;
-- moving a meeting later never silently renumbers the round.
alter table public.sessions add column round_number integer check(round_number between 1 and 9999),
 add column round_meeting_number integer check(round_meeting_number>0),
 add constraint session_round_shape check((round_number is null and round_meeting_number is null)
  or (round_number is not null and round_meeting_number is not null));
create unique index session_round_number_unique on public.sessions(org_id,class_id,round_number,round_meeting_number)
 where round_number is not null;
create function public.number_new_class_meeting() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_room_schedule(new.org_id);
 -- Callers cannot invent a sequence number. The next slice may pass an explicit
 -- round for multi-date booking; otherwise use the class's optional current round.
 if new.round_number is null then
  select current_round into new.round_number from public.class_operations_details where org_id=new.org_id and class_id=new.class_id;
 end if;
 new.round_meeting_number:=null;
 if new.round_number is not null then
  select coalesce(max(s.round_meeting_number),0)+1 into new.round_meeting_number from public.sessions s
   where s.org_id=new.org_id and s.class_id=new.class_id and s.round_number=new.round_number;
 end if;
 return new;
end $$;
revoke all on function public.number_new_class_meeting() from public,anon,authenticated,service_role;
create trigger ab_number_new_class_meeting before insert on public.sessions for each row execute function public.number_new_class_meeting();
