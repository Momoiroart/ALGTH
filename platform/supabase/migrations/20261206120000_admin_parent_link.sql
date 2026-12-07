-- Owner #10775 / #11777 (Admin Q1-Q7, "go" #11786): an admin makes a parent account and links it to the chosen pupil in
-- one step, without an invite code. Additive only: two new tables and three new service-only functions. Nothing existing
-- is altered or dropped; parent_invites, invite-parent and accept_parent_token stay as history (Q3 a).
--
-- - parent_contacts (Q7 b, rule 16 as amended on this branch): the parent's name, phone and LINE ID that the admin typed.
--   Admin read in the same school; written only by admin_link_parent / admin_save_parent_contact.
-- - parent_link_consents (rule 35, Q1 a): one row per link request, with the consent version the admin ticked.
-- - admin_parent_lookup: is there an account for this email that this request may use? (null, the request's own new
--   account, or an eligible parent of the same school; anything else is refused with one generic error).
-- - admin_link_parent: the atomic part: profile + parent role + verified guardian link + consent + contact + audit.
--   The parent account is a fixed account: must_change_password stays false (Owner #11777 "less effort ... just login").
-- - admin_save_parent_contact: the admin corrects the contact later (Families page).

create table public.parent_contacts (
 org_id uuid not null,
 parent_id uuid not null,
 display_name text check(display_name is null or (length(btrim(display_name)) between 1 and 100 and display_name !~ '[[:cntrl:]]')),
 phone text check(phone is null or phone ~ '^[0-9+() -]{6,30}$'),
 line_id text check(line_id is null or line_id ~ '^[A-Za-z0-9._@-]{1,50}$'),
 updated_by uuid,
 updated_at timestamptz not null default now(),
 primary key(org_id,parent_id),
 foreign key(org_id,parent_id) references public.profiles(org_id,id) on delete cascade
);
alter table public.parent_contacts enable row level security;
create policy parent_contact_admin_read on public.parent_contacts for select to authenticated
 using(org_id=public.current_org() and public.has_role('admin'));
revoke all on public.parent_contacts from public,anon,authenticated,service_role;
grant select on public.parent_contacts to authenticated;
grant all on public.parent_contacts to service_role;

create table public.parent_link_consents (
 id bigint generated always as identity primary key,
 org_id uuid not null references public.orgs(id),
 request_id uuid not null,
 student_id uuid not null,
 parent_id uuid not null,
 consent_version text not null check(length(consent_version) between 1 and 100),
 actor_id uuid not null,
 created_at timestamptz not null default now(),
 unique(org_id,request_id)
);
alter table public.parent_link_consents enable row level security;
create policy parent_link_consent_admin_read on public.parent_link_consents for select to authenticated
 using(org_id=public.current_org() and public.has_role('admin'));
revoke all on public.parent_link_consents from public,anon,authenticated,service_role;
grant select on public.parent_link_consents to authenticated;
grant select,insert on public.parent_link_consents to service_role;
revoke all on sequence public.parent_link_consents_id_seq from public,anon,authenticated,service_role;
grant usage,select on sequence public.parent_link_consents_id_seq to service_role;

-- The account an admin's link request may use for this email: null (none yet), the account this request created
-- (a retry after a lost reply), or an active parent-only account of the admin's school. Anything else (staff, pupil,
-- another school, paused, unconfirmed) is one refusal, so the reply never says which.
create function public.admin_parent_lookup(p_actor uuid,p_email text,p_request uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.ops_admin_org(p_actor); u auth.users;
begin
 if v_org is null then raise exception 'Admin required' using errcode='42501'; end if;
 if p_email is null or p_request is null then raise exception 'Invalid request' using errcode='22023'; end if;
 select * into u from auth.users where lower(email)=lower(btrim(p_email));
 if u.id is null then return null; end if;
 if coalesce(u.raw_app_meta_data @> jsonb_build_object('parent_link_request',p_request::text,'parent_link_actor',p_actor::text,'parent_link_org',v_org::text),false)
  and not exists(select 1 from public.profiles p where p.id=u.id and p.org_id<>v_org) then
  return jsonb_build_object('user_id',u.id,'created',true);
 end if;
 if u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
  and exists(select 1 from public.profiles p where p.id=u.id and p.org_id=v_org and p.status='active')
  and exists(select 1 from public.user_roles r where r.user_id=u.id and r.org_id=v_org and r.role='parent')
  and not exists(select 1 from public.user_roles r where r.user_id=u.id and r.role in ('student','teacher','admin')) then
  return jsonb_build_object('user_id',u.id,'created',false);
 end if;
 raise exception 'Account not eligible' using errcode='42501';
end $$;

create function public.admin_link_parent(p_actor uuid,p_request uuid,p_student uuid,p_parent uuid,p_name text,p_phone text,p_line text,p_consent text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.ops_admin_org(p_actor); a auth.users; owned boolean; uid uuid; had_link boolean; consent_id bigint;
 v_name text:=nullif(btrim(p_name),''); v_phone text:=nullif(btrim(p_phone),''); v_line text:=nullif(btrim(p_line),'');
begin
 if v_org is null then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null or p_student is null or p_parent is null or p_student=p_parent then raise exception 'Invalid request' using errcode='22023'; end if;
 if p_consent is null or length(p_consent) not between 1 and 100 then raise exception 'Consent required' using errcode='22023'; end if;
 if v_name is not null and (length(v_name)>100 or v_name ~ '[[:cntrl:]]') then raise exception 'Invalid contact' using errcode='22023'; end if;
 if v_phone is not null and v_phone !~ '^[0-9+() -]{6,30}$' then raise exception 'Invalid contact' using errcode='22023'; end if;
 if v_line is not null and v_line !~ '^[A-Za-z0-9._@-]{1,50}$' then raise exception 'Invalid contact' using errcode='22023'; end if;
 -- Account locks in id order (the same order as finish_class_setup_row), then the profiles.
 for uid in select x from unnest(array[p_student,p_parent]) x order by x loop perform public.lock_account_roles(uid); end loop;
 -- The pupil: same school, active, with a login (a no-login pupil is delivery 3: the guardian trigger refuses it).
 if not exists(select 1 from public.profiles p join public.student_profiles s on s.user_id=p.id and s.org_id=p.org_id
   join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id and r.role='student'
   where p.id=p_student and p.org_id=v_org and p.status='active') then
  raise exception 'Student unavailable' using errcode='42501'; end if;
 select * into a from auth.users where id=p_parent;
 if a.id is null or a.email_confirmed_at is null or (a.banned_until is not null and a.banned_until>now()) then
  raise exception 'Parent not eligible' using errcode='42501'; end if;
 owned:=coalesce(a.raw_app_meta_data @> jsonb_build_object('parent_link_request',p_request::text,'parent_link_actor',p_actor::text,'parent_link_org',v_org::text),false);
 if exists(select 1 from public.user_roles where user_id=p_parent and role in ('student','teacher','admin')) then
  raise exception 'Parent not eligible' using errcode='42501'; end if;
 if exists(select 1 from public.profiles where id=p_parent and (org_id<>v_org or status<>'active')) then
  raise exception 'Parent not eligible' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=p_parent) then
  if not owned then raise exception 'Setup account required' using errcode='42501'; end if;
  insert into public.profiles(id,org_id,display_name,must_change_password) values(p_parent,v_org,coalesce(v_name,'Parent'),false);
 elsif not owned and not exists(select 1 from public.user_roles where user_id=p_parent and org_id=v_org and role='parent') then
  raise exception 'Parent not eligible' using errcode='42501';
 end if;
 insert into public.user_roles(user_id,org_id,role) values(p_parent,v_org,'parent') on conflict do nothing;
 -- A new name replaces the placeholder 'Parent' (or an older name) only when the admin typed one.
 if v_name is not null then update public.profiles set display_name=v_name where id=p_parent and org_id=v_org and display_name is distinct from v_name; end if;
 had_link:=exists(select 1 from public.guardian_links where org_id=v_org and guardian_id=p_parent and student_id=p_student and verified_at is not null);
 insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(v_org,p_parent,p_student,now())
  on conflict(org_id,guardian_id,student_id) do update set verified_at=coalesce(public.guardian_links.verified_at,excluded.verified_at);
 insert into public.parent_link_consents(org_id,request_id,student_id,parent_id,consent_version,actor_id)
  values(v_org,p_request,p_student,p_parent,p_consent,p_actor) on conflict(org_id,request_id) do nothing returning id into consent_id;
 if v_name is not null or v_phone is not null or v_line is not null then
  insert into public.parent_contacts(org_id,parent_id,display_name,phone,line_id,updated_by)
   values(v_org,p_parent,v_name,v_phone,v_line,p_actor)
   on conflict(org_id,parent_id) do update set display_name=coalesce(excluded.display_name,public.parent_contacts.display_name),
    phone=coalesce(excluded.phone,public.parent_contacts.phone),line_id=coalesce(excluded.line_id,public.parent_contacts.line_id),
    updated_by=excluded.updated_by,updated_at=now();
 end if;
 -- One audit row per request (a retry of the same request writes none). No email, name, phone or password in it.
 if consent_id is not null then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(v_org,p_actor,'parent.direct_linked','guardian_links',p_student::text,
   jsonb_build_object('guardian_id',p_parent,'student_id',p_student,'request_id',p_request,'consent_version',p_consent,'source','admin_link','created',owned));
 end if;
 return jsonb_build_object('parent_id',p_parent,'created',owned,'already_linked',had_link);
end $$;

create function public.admin_save_parent_contact(p_actor uuid,p_parent uuid,p_name text,p_phone text,p_line text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.ops_admin_org(p_actor);
 v_name text:=nullif(btrim(p_name),''); v_phone text:=nullif(btrim(p_phone),''); v_line text:=nullif(btrim(p_line),'');
begin
 if v_org is null then raise exception 'Admin required' using errcode='42501'; end if;
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id and p.org_id=r.org_id
   where r.user_id=p_parent and r.org_id=v_org and r.role='parent') then
  raise exception 'Parent unavailable' using errcode='42501'; end if;
 insert into public.parent_contacts(org_id,parent_id,display_name,phone,line_id,updated_by) values(v_org,p_parent,v_name,v_phone,v_line,p_actor)
  on conflict(org_id,parent_id) do update set display_name=excluded.display_name,phone=excluded.phone,line_id=excluded.line_id,updated_by=excluded.updated_by,updated_at=now();
 if v_name is not null then update public.profiles set display_name=v_name where id=p_parent and org_id=v_org; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(v_org,p_actor,'parent.contact_saved','parent_contacts',p_parent::text,'{}'::jsonb);
end $$;

revoke all on function public.admin_parent_lookup(uuid,text,uuid),public.admin_link_parent(uuid,uuid,uuid,uuid,text,text,text,text),
 public.admin_save_parent_contact(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_parent_lookup(uuid,text,uuid),public.admin_link_parent(uuid,uuid,uuid,uuid,text,text,text,text),
 public.admin_save_parent_contact(uuid,uuid,text,text,text) to service_role;
