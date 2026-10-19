-- Rule 39 (adopted 19 Oct 2026): payment slips. A parent uploads the bank-transfer slip for one session of a class
-- their linked pupil is in; an admin accepts or rejects it. Owner decisions (19 Oct): only active same-school admins and
-- the uploading parent see a slip, never a teacher (a teacher who is also a parent sees only the slips they uploaded);
-- a parent may remove their own slip until an admin reviews it; no retention is set (kept until the Owner sets one,
-- 39f); the feature is OFF until go-live (39g).
-- Files live in a private bucket with NO storage.objects policies: only the payment-slip edge function (service role)
-- touches them, after the checks below, and hands out short-lived signed links (39d). Nothing is read out of a file
-- and there is no free-text field (39b). Every read or change of a slip is audited with IDs only (rule 23).
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('payment-slips','payment-slips',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create schema slip_private;
revoke all on schema slip_private from public, anon, authenticated, service_role;

-- 39g: the school's switch, owner SQL only. No row, or enabled false: the upload control is hidden and every upload is
-- refused. A table of this feature's own (ops_settings is another builder's table).
--   enable:  insert into slip_private.settings(org_id,enabled) values('<school>',true)
--             on conflict(org_id) do update set enabled=true, updated_at=now();
--   disable: update slip_private.settings set enabled=false, updated_at=now() where org_id='<school>';
create table slip_private.settings (
 org_id uuid primary key references public.orgs(id),
 enabled boolean not null default false,
 updated_at timestamptz not null default now()
);

-- One row per uploaded file. uploaded_at stays null until the edge function has checked the stored file (its size and
-- its first bytes match what was announced); rows without it are never listed, viewed or reviewed.
-- The foreign keys have no cascade on purpose: deleting a session or a person with slips is refused rather than leaving
-- a file in the bucket that no row names.
create table slip_private.slips (
 org_id uuid not null references public.orgs(id),
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null,
 student_id uuid not null,
 parent_id uuid not null,
 object_path text not null unique check (object_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'),
 mime text not null check (mime in ('image/jpeg','image/png','image/webp','application/pdf')),
 size_bytes integer not null check (size_bytes between 1 and 5242880),
 status text not null default 'submitted' check (status in ('submitted','accepted','rejected')),
 created_at timestamptz not null default now(),
 uploaded_at timestamptz,
 reviewed_by uuid, reviewed_at timestamptz,
 foreign key (org_id, session_id) references public.sessions(org_id, id),
 foreign key (org_id, student_id) references public.profiles(org_id, id),
 foreign key (org_id, parent_id) references public.profiles(org_id, id),
 foreign key (org_id, reviewed_by) references public.profiles(org_id, id),
 constraint slips_reviewed check ((status='submitted')=(reviewed_at is null) and (reviewed_at is null)=(reviewed_by is null)),
 constraint slips_review_after_upload check (status='submitted' or uploaded_at is not null)
);
create index slips_session on slip_private.slips(org_id, session_id);
create index slips_parent on slip_private.slips(parent_id, created_at);

-- The school of p_actor when p_actor is an active parent with a verified link to p_student, else null.
create function slip_private.linked_parent_org(p_actor uuid, p_student uuid) returns uuid
language sql stable security definer set search_path=pg_catalog as $$
 select p.org_id from public.profiles p
  join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='parent'
  join public.guardian_links g on g.org_id=p.org_id and g.guardian_id=p.id and g.student_id=p_student and g.verified_at is not null
 where p.id=p_actor and p.status='active'
$$;
revoke all on function slip_private.linked_parent_org(uuid,uuid) from public,anon,authenticated,service_role;

-- 39d: who may see a slip. An active admin of the slip's school, or the uploader while still an active parent linked to
-- the slip's pupil. A teacher role never counts, so a teacher-and-parent sees only their own uploads.
create function slip_private.can_view(p_actor uuid, p_org uuid, p_parent uuid, p_student uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(public.ops_admin_org(p_actor)=p_org,false)
  or (p_parent=p_actor and coalesce(slip_private.linked_parent_org(p_actor,p_student)=p_org,false))
$$;
revoke all on function slip_private.can_view(uuid,uuid,uuid,uuid) from public,anon,authenticated,service_role;

create function slip_private.enabled(p_org uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((select s.enabled from slip_private.settings s where s.org_id=p_org),false)
$$;
revoke all on function slip_private.enabled(uuid) from public,anon,authenticated,service_role;

create function slip_private.admin_org() returns uuid language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org();
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 return org;
end $$;
revoke all on function slip_private.admin_org() from public,anon,authenticated,service_role;

-- Edge (service role), step 1 of an upload. Refuses while the switch is off (55000), when the actor is not an active
-- parent linked to the pupil or the pupil is not a member of the session's class (42501, one message for both), and a
-- bad file announcement (22023). At most 20 upload starts per parent per day (53400). Returns the slip id and the path
-- the signed upload link is made for.
create function public.prepare_payment_slip(p_actor uuid, p_session uuid, p_student uuid, p_mime text, p_size integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid; s public.sessions; sid uuid:=gen_random_uuid(); path text;
begin
 if not slip_private.enabled((select p.org_id from public.profiles p where p.id=p_actor)) then
  raise exception 'Payment slips are off' using errcode='55000'; end if;
 if p_mime is null or p_mime not in ('image/jpeg','image/png','image/webp','application/pdf') or p_size is null
  or p_size not between 1 and 5242880 then raise exception 'Bad file' using errcode='22023'; end if;
 org:=slip_private.linked_parent_org(p_actor,p_student);
 if org is null then raise exception 'Slip access denied' using errcode='42501'; end if;
 select * into s from public.sessions where id=p_session and org_id=org and status='scheduled';
 if s.id is null or not exists(select 1 from public.class_members m where m.org_id=org and m.class_id=s.class_id and m.student_id=p_student)
  then raise exception 'Slip access denied' using errcode='42501'; end if;
 if (select count(*) from slip_private.slips x where x.parent_id=p_actor and x.created_at>now()-interval '1 day')>=20 then
  raise exception 'Too many slips today' using errcode='53400'; end if;
 path:=org::text||'/'||sid::text||case p_mime when 'image/jpeg' then '.jpg' when 'image/png' then '.png' when 'image/webp' then '.webp' else '.pdf' end;
 insert into slip_private.slips(org_id,id,session_id,student_id,parent_id,object_path,mime,size_bytes)
  values(org,sid,s.id,p_student,p_actor,path,p_mime,p_size);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,p_actor,'payment_slip.prepared','payment_slips',sid::text,jsonb_build_object('session_id',s.id,'student_id',p_student));
 return jsonb_build_object('id',sid,'path',path);
end $$;
revoke all on function public.prepare_payment_slip(uuid,uuid,uuid,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.prepare_payment_slip(uuid,uuid,uuid,text,integer) to service_role;

-- Edge, step 2: the path of the actor's own slip that is still waiting for its check, so the function can read the stored
-- file. Same refusals as step 1 (the switch, the link). Audited: the file is read.
create function public.payment_slip_upload_path(p_actor uuid, p_slip uuid) returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare r record;
begin
 select x.org_id,x.object_path,x.student_id into r from slip_private.slips x where x.id=p_slip and x.parent_id=p_actor and x.uploaded_at is null;
 if r.org_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if not slip_private.enabled(r.org_id) then raise exception 'Payment slips are off' using errcode='55000'; end if;
 if slip_private.linked_parent_org(p_actor,r.student_id) is distinct from r.org_id then raise exception 'Slip access denied' using errcode='42501'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,p_actor,'payment_slip.upload_checked','payment_slips',p_slip::text,'{}'::jsonb);
 return r.object_path;
end $$;
revoke all on function public.payment_slip_upload_path(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.payment_slip_upload_path(uuid,uuid) to service_role;

-- Edge, step 3: p_mime is what the stored file's first bytes show (null when none of the four), p_size its byte count.
-- Both match the announcement: the slip is submitted (true). Otherwise the row goes (false) and the edge removes the file.
create function public.finish_payment_slip_upload(p_actor uuid, p_slip uuid, p_mime text, p_size integer) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare r record; good boolean;
begin
 select x.org_id,x.mime,x.size_bytes,x.student_id into r from slip_private.slips x
  where x.id=p_slip and x.parent_id=p_actor and x.uploaded_at is null for update;
 if r.org_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if not slip_private.enabled(r.org_id) then raise exception 'Payment slips are off' using errcode='55000'; end if;
 if slip_private.linked_parent_org(p_actor,r.student_id) is distinct from r.org_id then raise exception 'Slip access denied' using errcode='42501'; end if;
 good:=p_mime is not distinct from r.mime and p_size is not distinct from r.size_bytes;
 if good then update slip_private.slips set uploaded_at=now() where id=p_slip;
 else delete from slip_private.slips where id=p_slip; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,p_actor,case when good then 'payment_slip.uploaded' else 'payment_slip.upload_refused' end,'payment_slips',p_slip::text,'{}'::jsonb);
 return good;
end $$;
revoke all on function public.finish_payment_slip_upload(uuid,uuid,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.finish_payment_slip_upload(uuid,uuid,text,integer) to service_role;

-- Edge, view: the path for a 60-second signed link, after can_view. A missing slip and a refused one answer alike.
create function public.payment_slip_view_path(p_actor uuid, p_slip uuid) returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare r record;
begin
 select x.org_id,x.object_path,x.parent_id,x.student_id into r from slip_private.slips x where x.id=p_slip and x.uploaded_at is not null;
 if r.org_id is null or not slip_private.can_view(p_actor,r.org_id,r.parent_id,r.student_id) then
  raise exception 'Slip access denied' using errcode='42501'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,p_actor,'payment_slip.viewed','payment_slips',p_slip::text,'{}'::jsonb);
 return r.object_path;
end $$;
revoke all on function public.payment_slip_view_path(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.payment_slip_view_path(uuid,uuid) to service_role;

-- Edge, remove (39e): an active admin of the school removes any slip; the uploader, while still linked, removes their own
-- until it is reviewed (40001 after). The row goes here and the edge then removes the file at the returned path. Removal
-- goes through the edge because only the service role may delete storage objects.
create function public.remove_payment_slip_record(p_actor uuid, p_slip uuid) returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare r record; admin boolean;
begin
 select x.org_id,x.object_path,x.parent_id,x.student_id,x.status into r from slip_private.slips x where x.id=p_slip for update;
 if r.org_id is null or not slip_private.can_view(p_actor,r.org_id,r.parent_id,r.student_id) then
  raise exception 'Slip access denied' using errcode='42501'; end if;
 admin:=coalesce(public.ops_admin_org(p_actor)=r.org_id,false);
 if not admin and r.status<>'submitted' then raise exception 'Slip already reviewed' using errcode='40001'; end if;
 delete from slip_private.slips where id=p_slip;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,p_actor,'payment_slip.removed','payment_slips',p_slip::text,
   jsonb_build_object('by',case when admin then 'admin' else 'parent' end,'status',r.status));
 return r.object_path;
end $$;
revoke all on function public.remove_payment_slip_record(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.remove_payment_slip_record(uuid,uuid) to service_role;

-- Browser: whether the signed-in person's school has the switch on. Not slip data, so not audited.
create function public.payment_slips_enabled() returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.current_org() is not null and slip_private.enabled(public.current_org())
$$;
revoke all on function public.payment_slips_enabled() from public,anon,authenticated,service_role;
grant execute on function public.payment_slips_enabled() to authenticated;

-- Browser, parent: the slips the caller uploaded (for one session, or all), for pupils still linked to the caller.
-- Never anyone else's slip, whatever other roles the caller has.
create function public.list_my_payment_slips(p_session uuid default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); org uuid:=public.current_org(); result jsonb;
begin
 if me is null or org is null or not public.has_role('parent',org) then raise exception 'Parent required' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'session_id',x.session_id,'student_id',x.student_id,'mime',x.mime,
   'size_bytes',x.size_bytes,'status',x.status,'uploaded_at',x.uploaded_at,'reviewed_at',x.reviewed_at) order by x.uploaded_at desc),'[]')
  into result from slip_private.slips x
 where x.org_id=org and x.parent_id=me and x.uploaded_at is not null and (p_session is null or x.session_id=p_session)
  and slip_private.linked_parent_org(me,x.student_id)=org;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,me,'payment_slip.listed_own','payment_slips',coalesce(p_session,me)::text,
   jsonb_build_object('session_id',p_session,'count',jsonb_array_length(result)));
 return result;
end $$;
revoke all on function public.list_my_payment_slips(uuid) from public,anon,authenticated,service_role;
grant execute on function public.list_my_payment_slips(uuid) to authenticated;

-- Browser, admin: the checked slips of one session or of one class (exactly one of the two), with the pupil's and the
-- uploader's display names and the session start.
create function public.list_payment_slips(p_session uuid default null, p_class uuid default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=slip_private.admin_org(); result jsonb;
begin
 if (p_session is null)=(p_class is null) then raise exception 'Choose a session or a class' using errcode='22023'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'session_id',x.session_id,'starts_at',s.starts_at,'student_id',x.student_id,
   'student_name',sp.display_name,'parent_id',x.parent_id,'parent_name',pp.display_name,'mime',x.mime,'size_bytes',x.size_bytes,
   'status',x.status,'uploaded_at',x.uploaded_at,'reviewed_at',x.reviewed_at) order by s.starts_at,x.uploaded_at),'[]')
  into result from slip_private.slips x
  join public.sessions s on s.org_id=x.org_id and s.id=x.session_id
  join public.profiles sp on sp.org_id=x.org_id and sp.id=x.student_id
  join public.profiles pp on pp.org_id=x.org_id and pp.id=x.parent_id
 where x.org_id=org and x.uploaded_at is not null and (p_session is null or x.session_id=p_session) and (p_class is null or s.class_id=p_class);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'payment_slip.listed','payment_slips',coalesce(p_session,p_class)::text,
   jsonb_build_object('session_id',p_session,'class_id',p_class,'count',jsonb_array_length(result)));
 return result;
end $$;
revoke all on function public.list_payment_slips(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.list_payment_slips(uuid,uuid) to authenticated;

-- Browser, admin: accept or reject a checked slip (a second review may change the first).
create function public.review_payment_slip(p_slip uuid, p_status text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=slip_private.admin_org(); was text;
begin
 if p_status is null or p_status not in ('accepted','rejected') then raise exception 'Bad status' using errcode='22023'; end if;
 select x.status into was from slip_private.slips x where x.id=p_slip and x.org_id=org and x.uploaded_at is not null for update;
 if was is null then raise exception 'Not found' using errcode='P0002'; end if;
 update slip_private.slips set status=p_status,reviewed_by=auth.uid(),reviewed_at=now() where id=p_slip;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'payment_slip.reviewed','payment_slips',p_slip::text,jsonb_build_object('from',was,'to',p_status));
end $$;
revoke all on function public.review_payment_slip(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.review_payment_slip(uuid,text) to authenticated;
