-- O35 part 1: each family's tick is kept on the server: parent (email digest key, never the address), children, notice version, admin, time.
-- A parent link is refused unless that family's tick names that exact child.
create table public.class_setup_family_consents (
 org_id uuid not null, request_id uuid not null, parent_key text not null check(parent_key like 'parent:%' and length(parent_key)<=100),
 row_ids uuid[] not null check(cardinality(row_ids) between 1 and 25), consent_version text not null check(length(consent_version) between 1 and 100),
 actor_id uuid not null references public.profiles(id), confirmed_at timestamptz not null default now(),
 primary key(org_id,request_id,parent_key), foreign key(org_id,request_id) references public.class_setup_requests(org_id,request_id)
);
alter table public.class_setup_family_consents enable row level security;
revoke all on public.class_setup_family_consents from public,anon,authenticated,service_role;

-- Called under the live setup lease. Replays must carry the same ticks; the request hash already binds them.
create function public.record_class_setup_consents(p_actor uuid,p_request uuid,p_lease uuid,p_version text,p_consents jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare r public.class_setup_requests; c jsonb; ids uuid[]; existing public.class_setup_family_consents;
begin
 r:=public.require_class_setup(p_actor,p_request,p_lease);
 if jsonb_typeof(p_consents) is distinct from 'array' or jsonb_array_length(p_consents)>25 then raise exception 'Invalid consent' using errcode='22023'; end if;
 if jsonb_array_length(p_consents)>0 and (p_version is null or length(p_version) not between 1 and 100) then raise exception 'Invalid consent' using errcode='22023'; end if;
 for c in select value from jsonb_array_elements(p_consents) loop
  if jsonb_typeof(c) is distinct from 'object' or coalesce(c->>'parent_key','') not like 'parent:%' or length(c->>'parent_key')>100
   or jsonb_typeof(c->'row_ids') is distinct from 'array' or jsonb_array_length(c->'row_ids') not between 1 and 25 then
   raise exception 'Invalid consent' using errcode='22023'; end if;
  select array_agg(distinct x::uuid order by x::uuid) into ids from jsonb_array_elements_text(c->'row_ids') x;
  if cardinality(ids)<>jsonb_array_length(c->'row_ids') then raise exception 'Invalid consent' using errcode='22023'; end if;
  select * into existing from public.class_setup_family_consents where org_id=r.org_id and request_id=p_request and parent_key=c->>'parent_key';
  if existing.parent_key is null then
   insert into public.class_setup_family_consents(org_id,request_id,parent_key,row_ids,consent_version,actor_id)
    values(r.org_id,p_request,c->>'parent_key',ids,p_version,p_actor);
  elsif existing.row_ids is distinct from ids or existing.consent_version is distinct from p_version then
   raise exception 'Setup changed' using errcode='40001';
  end if;
 end loop;
end $$;
revoke all on function public.record_class_setup_consents(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.record_class_setup_consents(uuid,uuid,uuid,text,jsonb) to service_role;

-- Unchanged from 20261016100000 except the family-tick check before a parent is linked.
create or replace function public.finish_class_setup_row(p_actor uuid,p_request uuid,p_lease uuid,p_row uuid,p_student uuid,p_name text,p_username text,p_parent uuid,p_parent_key text,p_consent text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.class_setup_requests; c public.classes; result public.class_setup_rows; a auth.users; parent_created boolean:=false; ref text; uid uuid; person uuid;
begin
 r:=public.require_class_setup(p_actor,p_request,p_lease);
 select * into result from public.class_setup_rows where org_id=r.org_id and request_id=p_request and row_id=p_row;
 if result.row_id is not null then return jsonb_build_object('row_id',result.row_id,'student_id',result.student_id,'status','complete',
  'parent_status',case when result.parent_id is null then 'none' when result.parent_created then 'created' else 'existing' end); end if;
 if (select count(*) from public.class_setup_rows where org_id=r.org_id and request_id=p_request)>=r.expected_rows then raise exception 'Setup row limit' using errcode='22023'; end if;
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
  if not exists(select 1 from public.class_setup_family_consents f where f.org_id=r.org_id and f.request_id=p_request
   and f.parent_key=p_parent_key and p_row=any(f.row_ids) and f.consent_version=p_consent) then
   raise exception 'Consent required' using errcode='22023'; end if;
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
