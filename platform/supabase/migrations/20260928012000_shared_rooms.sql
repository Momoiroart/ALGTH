-- Owner-approved room sharing: an admin can approve simultaneous classes in a
-- room, but one teacher can never teach overlapping sessions. Sharing is a
-- booking authorization snapshot; completed history is not rewritten when a
-- room becomes private. Only ongoing/future reservations are revalidated.
alter table public.rooms add column allow_shared boolean not null default false;
alter table public.sessions add column room_shared boolean not null default false;
alter table public.sessions drop constraint sessions_room_free;
alter table public.sessions add constraint sessions_room_free exclude using gist
 (room_id with =, tstzrange(starts_at,ends_at) with &&)
 where (status<>'cancelled' and not room_shared);
-- sessions_teacher_free is deliberately unchanged.
create index sessions_org_start on public.sessions(org_id,starts_at);

-- Public scheduling RPCs take this lock BEFORE row locks. It serializes writes
-- within one organization, not reads or another school's scheduling. Trigger
-- coverage also protects trusted maintenance writes; PostgreSQL can abort a
-- competing direct maintenance transaction on a deadlock rather than accepting
-- an inconsistent booking. Clients cannot call this internal helper directly.
create function public.lock_room_schedule(p_org uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if p_org is null then raise exception 'Organization required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('algorithmics:room-schedule:'||p_org::text,0));
end $$;
revoke all on function public.lock_room_schedule(uuid) from public,anon,authenticated,service_role;

create function public.derive_session_room_sharing() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare sharing boolean;
begin
 perform public.lock_room_schedule(new.org_id);
 -- Status-only changes preserve a finished booking's historical approval.
 -- Forging the flag, moving rooms or changing times always derives it again.
 if tg_op='INSERT' or new.org_id is distinct from old.org_id
  or new.room_id is distinct from old.room_id
  or new.starts_at is distinct from old.starts_at
  or new.ends_at is distinct from old.ends_at
  or new.room_shared is distinct from old.room_shared then
  if new.room_id is null then new.room_shared:=false;
  else
   select r.allow_shared into sharing from public.rooms r where r.id=new.room_id and r.org_id=new.org_id;
   if not found then raise exception 'Room does not belong to this organization' using errcode='23503'; end if;
   new.room_shared:=sharing;
  end if;
 end if;
 return new;
end $$;
revoke all on function public.derive_session_room_sharing() from public,anon,authenticated,service_role;
create trigger derive_session_room_sharing before insert or update on public.sessions
 for each row execute function public.derive_session_room_sharing();

create function public.lock_room_write() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_room_schedule(new.org_id);
 return new;
end $$;
revoke all on function public.lock_room_write() from public,anon,authenticated,service_role;
create trigger lock_room_write before insert or update on public.rooms
 for each row execute function public.lock_room_write();

create function public.sync_room_sharing() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_room_schedule(new.org_id);
 update public.sessions s set room_shared=new.allow_shared
 where s.org_id=new.org_id and s.room_id=new.id and s.status<>'cancelled'
  and s.ends_at>transaction_timestamp() and s.room_shared is distinct from new.allow_shared;
 -- A private room's remaining overlaps raise 23P01 in sessions_room_free.
 -- The room change, all flag changes and their audit rows then roll back.
 return new;
end $$;
revoke all on function public.sync_room_sharing() from public,anon,authenticated,service_role;
create trigger sync_room_sharing after update of allow_shared on public.rooms
 for each row when (old.allow_shared is distinct from new.allow_shared)
 execute function public.sync_room_sharing();

-- Room SELECT/RLS policies remain unchanged for every role. Admin writes use
-- this RPC so the lock is acquired before updating an existing room row.
revoke insert,update on public.rooms from authenticated;
create function public.save_room(p_id uuid,p_name text,p_branch text,p_capacity integer,p_allow_shared boolean)
returns public.rooms language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); r public.rooms; previous jsonb;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if p_name is null or length(btrim(p_name)) not between 1 and 60
  or p_branch is null or length(p_branch)>60 or p_capacity is null
  or p_capacity not between 1 and 200 or p_allow_shared is null then
  raise exception 'Invalid room' using errcode='22023';
 end if;
 if p_id is null then
  insert into public.rooms(org_id,name,branch,capacity,allow_shared)
  values(org,btrim(p_name),p_branch,p_capacity,p_allow_shared) returning * into r;
 else
  select * into r from public.rooms where id=p_id and org_id=org for update;
  if r.id is null then raise exception 'Room unavailable' using errcode='42501'; end if;
  previous:=jsonb_build_object('name',r.name,'branch',r.branch,'capacity',r.capacity,'allow_shared',r.allow_shared);
  update public.rooms set name=btrim(p_name),branch=p_branch,capacity=p_capacity,allow_shared=p_allow_shared
  where id=p_id and org_id=org returning * into r;
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(org,auth.uid(),case when p_id is null then 'room.created' else 'room.updated' end,'rooms',r.id::text,
  jsonb_build_object('before',previous,'after',jsonb_build_object('name',r.name,'branch',r.branch,'capacity',r.capacity,'allow_shared',r.allow_shared)));
 return r;
end $$;
revoke all on function public.save_room(uuid,text,text,integer,boolean) from public,anon;
grant execute on function public.save_room(uuid,text,text,integer,boolean) to authenticated,service_role;

-- The three existing RPC implementations below retain every permission, room,
-- teacher, paused-class, submitted-log and pay-period guard and signature.
-- Only the common scheduling lock is added; CREATE OR REPLACE retains grants.

create or replace function public.schedule_sessions(p_class uuid,p_room uuid,p_teacher uuid,p_first_start timestamptz,p_minutes integer,p_weeks integer,
 p_kind text default 'weekly',p_pay_kind text default 'regular',p_course_levels text[] default '{}')
returns setof public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare c public.classes; t uuid:=coalesce(p_teacher,(select teacher_id from public.classes where id=p_class));
begin
 select * into c from public.classes where id=p_class and org_id=public.current_org() and status='active';
 if c.id is null or not public.has_role('admin') then raise exception 'Class access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(c.org_id);
 if p_first_start is null or p_minutes is null or p_minutes not between 15 and 480 or p_weeks is null or p_weeks not between 1 and 52 then raise exception 'Invalid schedule' using errcode='22023'; end if;
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 return query insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
 select c.org_id,c.id,p_room,t,p_first_start+(w*interval '7 days'),p_first_start+(w*interval '7 days')+(p_minutes*interval '1 minute'),p_kind,p_pay_kind,coalesce(p_course_levels,'{}')
 from generate_series(0,p_weeks-1) w returning *;
end $$;

create or replace function public.update_session(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,coalesce(p_starts_at,s.starts_at));
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id and p.org_id=r.org_id
 where r.user_id=coalesce(p_teacher,s.teacher_id) and r.org_id=s.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=s.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 update public.sessions set starts_at=coalesce(p_starts_at,starts_at),ends_at=coalesce(p_ends_at,ends_at),room_id=p_room,teacher_id=coalesce(p_teacher,teacher_id)
 where id=p_id and org_id=public.current_org() returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 return s;
end $$;

create or replace function public.cancel_session(p_id uuid,p_reason text) returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(public.current_org());
 if p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Reason required' using errcode='22023'; end if;
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 update public.sessions set status='cancelled',cancel_reason=btrim(p_reason) where id=p_id and org_id=public.current_org() and status='scheduled' returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 return s;
end $$;
