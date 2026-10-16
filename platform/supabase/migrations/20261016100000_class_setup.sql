-- P4 service-only setup receipts. Passwords and pupil/parent names are never stored in receipts.
create table public.class_setup_requests (
 org_id uuid not null references public.orgs(id), request_id uuid not null, actor_id uuid not null references public.profiles(id),
 class_id uuid not null references public.classes(id), payload_hash text not null check(payload_hash ~ '^[0-9a-f]{64}$'),
 lease_id uuid, lease_until timestamptz, created_at timestamptz not null default now(), primary key(org_id,request_id)
);
-- Historical IDs deliberately have no pupil/parent FK: purge remains possible and a replay cannot recreate deleted people.
create table public.class_setup_rows (
 org_id uuid not null, request_id uuid not null, row_id uuid not null, student_id uuid not null,
 parent_id uuid, parent_created boolean not null default false, consent_version text,
 primary key(org_id,request_id,row_id), foreign key(org_id,request_id) references public.class_setup_requests(org_id,request_id),
 check(parent_id is null or length(consent_version) between 1 and 100)
);
alter table public.class_setup_requests enable row level security;
alter table public.class_setup_rows enable row level security;
revoke all on public.class_setup_requests,public.class_setup_rows from public,anon,authenticated;
grant all on public.class_setup_requests,public.class_setup_rows to service_role;

-- No writes: all ordinary input/account conflicts can be corrected before a setup is started.
create function public.preflight_class_setup(p_actor uuid,p_request uuid,p_hash text,p_class jsonb,p_accounts jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.ops_admin_org(p_actor); r public.class_setup_requests; a jsonb; u auth.users; errors jsonb:='[]'; owned boolean;
begin
 if org is null then raise exception 'Admin required' using errcode='42501'; end if;
 select * into r from public.class_setup_requests where org_id=org and request_id=p_request;
 if found then
  if r.actor_id<>p_actor or r.payload_hash<>p_hash then raise exception 'Setup changed' using errcode='40001'; end if;
  return jsonb_build_object('ok',true);
 end if;
 if p_class->>'teacher_id' is not null and not exists(select 1 from public.profiles p join public.user_roles v on v.user_id=p.id and v.org_id=p.org_id
  where p.id=(p_class->>'teacher_id')::uuid and p.org_id=org and p.status='active' and v.role in ('teacher','admin')) then
  return jsonb_build_object('ok',false,'rows','[]'::jsonb,'code','teacher_unavailable'); end if;
 if exists(select 1 from public.classes where id=(p_class->>'id')::uuid or (org_id=org and code is not null and code=p_class->>'code')) then
  return jsonb_build_object('ok',false,'rows','[]'::jsonb,'code','class_conflict'); end if;
 for a in select value from jsonb_array_elements(p_accounts) loop
  select * into u from auth.users where lower(email)=a->>'email';
  if u.id is null then continue; end if;
  owned:=coalesce(u.raw_app_meta_data @> jsonb_build_object('class_setup_request',p_request::text,'class_setup_actor',p_actor::text,'class_setup_org',org::text,'class_setup_key',a->>'key'),false);
  if owned then continue; end if;
  if (a->>'parent')::boolean and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
   and exists(select 1 from public.profiles p where p.id=u.id and p.org_id=org and p.status='active')
   and exists(select 1 from public.user_roles v where v.user_id=u.id and v.org_id=org and v.role='parent')
   and not exists(select 1 from public.user_roles v where v.user_id=u.id and v.role in ('student','teacher','admin')) then continue; end if;
  errors:=errors||jsonb_build_array(jsonb_build_object('row_id',a->>'row_id','code',case when (a->>'parent')::boolean then 'parent_unavailable' else 'username_unavailable' end));
 end loop;
 return jsonb_build_object('ok',jsonb_array_length(errors)=0,'rows',errors);
end $$;

create function public.begin_class_setup(p_actor uuid,p_request uuid,p_hash text,p_lease uuid,p_class jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.ops_admin_org(p_actor); receipt public.class_setup_requests; cid uuid;
begin
 if org is null then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null or p_lease is null or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid setup' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('class-setup:'||org::text||':'||p_request::text,0));
 select * into receipt from public.class_setup_requests where org_id=org and request_id=p_request for update;
 if found then
  if receipt.actor_id<>p_actor or receipt.payload_hash<>p_hash then raise exception 'Setup changed' using errcode='40001'; end if;
  if receipt.lease_id is not null and receipt.lease_until>clock_timestamp() then raise exception 'Setup busy' using errcode='55P03'; end if;
  cid:=receipt.class_id;
 else
  if jsonb_typeof(p_class) is distinct from 'object' or p_class->>'learning_platform' not in ('ours','algonova') then raise exception 'Invalid setup' using errcode='22023'; end if;
  cid:=(p_class->>'id')::uuid;
  insert into public.classes(id,org_id,name,teacher_id,code,branch,learning_platform,starts_on,ends_on)
   values(cid,org,btrim(p_class->>'name'),nullif(p_class->>'teacher_id','')::uuid,nullif(p_class->>'code',''),coalesce(p_class->>'branch',''),
    p_class->>'learning_platform',nullif(p_class->>'starts_on','')::date,nullif(p_class->>'ends_on','')::date);
  insert into public.class_setup_requests(org_id,request_id,actor_id,class_id,payload_hash) values(org,p_request,p_actor,cid,p_hash);
 end if;
 update public.class_setup_requests set lease_id=p_lease,lease_until=clock_timestamp()+interval '5 minutes' where org_id=org and request_id=p_request;
 return jsonb_build_object('class_id',cid,'rows',coalesce((select jsonb_agg(jsonb_build_object('row_id',r.row_id,'student_id',r.student_id,'status','complete',
  'parent_status',case when r.parent_id is null then 'none' when r.parent_created then 'created' else 'existing' end))
  from public.class_setup_rows r where r.org_id=org and r.request_id=p_request),'[]'::jsonb));
end $$;

-- Every service operation verifies the current lease and actor again. Holding this row lock serializes finalization.
create function public.require_class_setup(p_actor uuid,p_request uuid,p_lease uuid)
returns public.class_setup_requests language plpgsql security definer set search_path=pg_catalog as $$
declare r public.class_setup_requests; org uuid:=public.ops_admin_org(p_actor);
begin
 if org is null then raise exception 'Admin required' using errcode='42501'; end if;
 select * into r from public.class_setup_requests where org_id=org and request_id=p_request for update;
 if r.request_id is null or r.actor_id<>p_actor or r.lease_id is distinct from p_lease or r.lease_until<=clock_timestamp() then
  raise exception 'Setup lease expired' using errcode='40001'; end if;
 perform 1 from public.profiles p join public.user_roles u on u.user_id=p.id and u.org_id=p.org_id
  where p.id=p_actor and p.org_id=org and p.status='active' and u.role='admin' for share of p,u;
 if not found then raise exception 'Admin required' using errcode='42501'; end if;
 update public.class_setup_requests set lease_until=clock_timestamp()+interval '5 minutes' where org_id=org and request_id=p_request;
 return r;
end $$;

-- Lookup is private to Edge: never expose account enumeration or adopt an email identity without ownership.
create function public.class_setup_account(p_actor uuid,p_request uuid,p_lease uuid,p_email text,p_key text,p_parent boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.class_setup_requests; u auth.users; owned boolean;
begin
 r:=public.require_class_setup(p_actor,p_request,p_lease);
 select * into u from auth.users where lower(email)=lower(p_email);
 if u.id is null then return null; end if;
 owned:=u.raw_app_meta_data @> jsonb_build_object('class_setup_request',p_request::text,'class_setup_actor',p_actor::text,'class_setup_org',r.org_id::text,'class_setup_key',p_key);
 if owned then return jsonb_build_object('user_id',u.id,'created',true); end if;
 if p_parent and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
  and exists(select 1 from public.profiles p where p.id=u.id and p.org_id=r.org_id and p.status='active')
  and exists(select 1 from public.user_roles v where v.user_id=u.id and v.org_id=r.org_id and v.role='parent')
  and not exists(select 1 from public.user_roles v where v.user_id=u.id and v.role in ('student','teacher','admin')) then
  return jsonb_build_object('user_id',u.id,'created',false);
 end if;
 raise exception 'Account not eligible' using errcode='42501';
end $$;

create function public.finish_class_setup_row(p_actor uuid,p_request uuid,p_lease uuid,p_row uuid,p_student uuid,p_name text,p_username text,p_parent uuid,p_parent_key text,p_consent text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.class_setup_requests; c public.classes; result public.class_setup_rows; a auth.users; parent_created boolean:=false; ref text; uid uuid; person uuid;
begin
 r:=public.require_class_setup(p_actor,p_request,p_lease);
 select * into result from public.class_setup_rows where org_id=r.org_id and request_id=p_request and row_id=p_row;
 if result.row_id is not null then return jsonb_build_object('row_id',result.row_id,'student_id',result.student_id,'status','complete',
  'parent_status',case when result.parent_id is null then 'none' when result.parent_created then 'created' else 'existing' end); end if;
 select * into c from public.classes where id=r.class_id and org_id=r.org_id and status in ('active','paused') for share;
 if c.id is null or p_row is null or p_name is null or length(btrim(p_name)) not between 1 and 100 then raise exception 'Invalid setup row' using errcode='22023'; end if;
 select * into a from auth.users where id=p_student;
 if a.id is null or not coalesce(a.raw_app_meta_data @> jsonb_build_object('class_setup_request',p_request::text,'class_setup_actor',p_actor::text,'class_setup_org',r.org_id::text,'class_setup_key','pupil:'||p_row::text),false) then
  raise exception 'Setup account required' using errcode='42501'; end if;
 -- Same reference lock order as record_people_without_login, then account locks before profiles.
 ref:='new:'||substr(md5(p_request::text||':'||p_row::text),1,16);
 if c.learning_platform='algonova' then perform pg_advisory_xact_lock(hashtextextended('person-ref:'||r.org_id::text||':'||ref,0)); end if;
 for uid in select distinct x from unnest(array[p_student,p_parent]) x where x is not null order by x loop perform public.lock_account_roles(uid); end loop;
 if c.learning_platform='ours' then
  if p_username is null or lower(a.email) is distinct from lower(p_username||'@'||split_part(a.email,'@',2)) or p_username !~ '^[a-z0-9][a-z0-9._-]{2,39}$' then raise exception 'Invalid username' using errcode='22023'; end if;
  perform public.provision_student_record(p_actor,c.id,p_student,p_username,p_name);
 else
  select person_id into person from public.record_people_without_login(p_actor,jsonb_build_array(jsonb_build_object('user_id',p_student,'kind','student','display_name',p_name,'source_ref',ref)));
  if person is distinct from p_student then raise exception 'Setup reference conflict' using errcode='40001'; end if;
  insert into public.class_members(org_id,class_id,student_id) values(r.org_id,c.id,p_student);
 end if;
 if p_parent is not null then
  if p_consent is null or length(p_consent) not between 1 and 100 then raise exception 'Consent required' using errcode='22023'; end if;
  select * into a from auth.users where id=p_parent;
  if a.id is null or a.email_confirmed_at is null or (a.banned_until is not null and a.banned_until>now()) then raise exception 'Parent not eligible' using errcode='42501'; end if;
  parent_created:=coalesce(a.raw_app_meta_data @> jsonb_build_object('class_setup_request',p_request::text,'class_setup_actor',p_actor::text,'class_setup_org',r.org_id::text,'class_setup_key',p_parent_key),false);
  if exists(select 1 from public.user_roles where user_id=p_parent and role in ('student','teacher','admin')) then raise exception 'Parent not eligible' using errcode='42501'; end if;
  if exists(select 1 from public.profiles where id=p_parent and (org_id<>r.org_id or status<>'active')) then raise exception 'Parent not eligible' using errcode='42501'; end if;
  if not exists(select 1 from public.profiles where id=p_parent) then
   if not parent_created then raise exception 'Setup account required' using errcode='42501'; end if;
   insert into public.profiles(id,org_id,display_name,must_change_password) values(p_parent,r.org_id,'Parent',true);
  elsif not parent_created and not exists(select 1 from public.user_roles where user_id=p_parent and org_id=r.org_id and role='parent') then
   raise exception 'Parent not eligible' using errcode='42501';
  end if;
  insert into public.user_roles(user_id,org_id,role) values(p_parent,r.org_id,'parent') on conflict do nothing;
 end if;
 -- This private, immutable ownership row also authorizes the restricted no-login guardian trigger.
 insert into public.class_setup_rows(org_id,request_id,row_id,student_id,parent_id,parent_created,consent_version)
  values(r.org_id,p_request,p_row,p_student,p_parent,parent_created,case when p_parent is not null then p_consent end);
 if p_parent is not null then
  insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(r.org_id,p_parent,p_student,now()) on conflict do nothing;
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(r.org_id,p_actor,'parent.direct_linked','guardian_links',p_student::text,
   jsonb_build_object('guardian_id',p_parent,'student_id',p_student,'request_id',p_request,'consent_version',p_consent));
 end if;
 return jsonb_build_object('row_id',p_row,'student_id',p_student,'status','complete','parent_status',case when p_parent is null then 'none' when parent_created then 'created' else 'existing' end);
end $$;

create function public.end_class_setup(p_actor uuid,p_request uuid,p_lease uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 update public.class_setup_requests set lease_id=null,lease_until=null where org_id=public.ops_admin_org(p_actor) and request_id=p_request and actor_id=p_actor and lease_id=p_lease;
end $$;

-- Existing invitation rules stay unchanged. A roster-only child is linkable only with a private setup receipt.
create or replace function public.guard_no_login_links() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_account_roles(new.guardian_id);
 perform 1 from public.profiles p where p.id in (new.guardian_id,new.student_id) order by p.id for share;
 if exists(select 1 from public.profiles p where p.id=new.guardian_id and p.status not in ('active','frozen'))
  or exists(select 1 from public.profiles p where p.id=new.student_id and p.status not in ('active','frozen') and not
   (p.status='roster_only' and exists(select 1 from public.class_setup_rows r where r.org_id=new.org_id and r.student_id=new.student_id and r.parent_id=new.guardian_id and r.consent_version is not null))) then
  raise exception 'Login not available' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.guard_no_login_links() from public,anon,authenticated,service_role;
revoke all on function public.begin_class_setup(uuid,uuid,text,uuid,jsonb),public.require_class_setup(uuid,uuid,uuid),public.class_setup_account(uuid,uuid,uuid,text,text,boolean),public.finish_class_setup_row(uuid,uuid,uuid,uuid,uuid,text,text,uuid,text,text),public.end_class_setup(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.begin_class_setup(uuid,uuid,text,uuid,jsonb),public.class_setup_account(uuid,uuid,uuid,text,text,boolean),public.finish_class_setup_row(uuid,uuid,uuid,uuid,uuid,text,text,uuid,text,text),public.end_class_setup(uuid,uuid,uuid) to service_role;

revoke all on function public.preflight_class_setup(uuid,uuid,text,jsonb,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.preflight_class_setup(uuid,uuid,text,jsonb,jsonb) to service_role;

-- Extend only the own-password eligibility helper: current-password checks, rate limits and staff resets stay intact.
create or replace function public.own_password_staff_org(p_user uuid) returns uuid
language sql stable security definer set search_path=pg_catalog as $$
 select p.org_id from public.profiles p where p.id=p_user and p.status='active'
  and exists(select 1 from public.user_roles r where r.user_id=p.id and r.org_id=p.org_id and r.role in ('teacher','admin','parent'))
$$;
revoke all on function public.own_password_staff_org(uuid) from public,anon,authenticated,service_role;
