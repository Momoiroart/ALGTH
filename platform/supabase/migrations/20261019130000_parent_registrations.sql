-- Rule 38 (adopted 19 Oct 2026): the public parent registration form. A parent asks for a place; nothing here creates a
-- login, a pupil or a parent. Entries live in a private schema no API role can read; contact name and phone sit in their
-- own table and leave it only through an audited reveal. Matching is a suggestion an admin confirms (rule 20).
create schema registration_private;
revoke all on schema registration_private from public, anon, authenticated, service_role;

create table registration_private.requests (
 org_id uuid not null references public.orgs(id),
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 status text not null default 'new' check (status in ('new','in_review','linked','declined','spam')),
 parent_email text not null check (parent_email=lower(btrim(parent_email)) and length(parent_email) between 3 and 254
  and parent_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
 course_id uuid,
 weekdays smallint[] not null default '{}' check (weekdays <@ array[1,2,3,4,5,6,7]::smallint[] and cardinality(weekdays)<=7),
 time_band text not null default 'any' check (time_band in ('morning','afternoon','evening','any')),
 consent_version text not null check (length(consent_version) between 1 and 100),
 consent_at timestamptz not null default now(),
 delete_after timestamptz not null default now()+interval '180 days',
 reviewed_by uuid, reviewed_at timestamptz,
 linked_parent_id uuid, linked_at timestamptz,
 unique (org_id, id),
 foreign key (org_id, course_id) references public.operational_courses(org_id, id),
 constraint requests_linked check ((status='linked')=(linked_parent_id is not null and linked_at is not null))
);
create index requests_email on registration_private.requests(org_id, parent_email);
create index requests_expiry on registration_private.requests(delete_after);

-- 38d: kept apart and read only through public.reveal_parent_registration_contact. phone_key is a keyed hash (rule 23),
-- made by the edge function, so a phone can be compared with earlier entries without reading the number.
create table registration_private.contacts (
 request_id uuid primary key references registration_private.requests(id) on delete cascade,
 contact_name text not null check (char_length(contact_name) between 1 and 80 and contact_name is nfc normalized
  and contact_name !~ '[[:cntrl:]\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u2064\ufeff]' and contact_name !~ '^ | $|  '),
 phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
 phone_key text not null check (phone_key ~ '^[0-9a-f]{64}$')
);
create index contacts_phone_key on registration_private.contacts(phone_key);

-- 38b: a nickname and a birth year only, at most 4 children per entry.
create table registration_private.children (
 request_id uuid not null references registration_private.requests(id) on delete cascade,
 position smallint not null check (position between 1 and 4),
 nickname text not null check (char_length(nickname) between 1 and 40 and nickname is nfc normalized
  and nickname !~ '[[:cntrl:]\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u2064\ufeff]' and nickname !~ '^ | $|  '),
 birth_year smallint not null check (birth_year between 2000 and 2100),
 linked_student_id uuid,
 primary key (request_id, position)
);

-- 38f: rate-limit hits keyed by a keyed hash of the network address or of the email; kept one day.
create table registration_private.rate_hits (
 key text not null check (key ~ '^(ip|email):[0-9a-f]{64}$'),
 hit_at timestamptz not null default now()
);
create index rate_hits_key on registration_private.rate_hits(key, hit_at);

-- The edge function's only entry (service role). Answers 'ok' or 'limited'; any bad input raises 22023 with no detail,
-- and the function's caller answers the parent the same way either way (38f).
create function public.submit_parent_registration(p_org uuid, p_entry jsonb, p_ip_key text, p_email_key text, p_phone_key text)
returns text language plpgsql security definer set search_path=pg_catalog as $$
declare rid uuid; e text; kids jsonb; k jsonb; n int:=0; y int:=extract(year from (now() at time zone 'Asia/Bangkok'))::int;
 days smallint[]; band text; course uuid;
begin
 if p_org is null or not exists(select 1 from public.orgs where orgs.id=p_org) then raise exception 'Bad entry' using errcode='22023'; end if;
 if p_ip_key !~ '^[0-9a-f]{64}$' or p_email_key !~ '^[0-9a-f]{64}$' or p_phone_key !~ '^[0-9a-f]{64}$'
  or jsonb_typeof(p_entry)<>'object' then raise exception 'Bad entry' using errcode='22023'; end if;
 delete from registration_private.rate_hits where hit_at<now()-interval '1 day';
 if (select count(*) from registration_private.rate_hits where key='ip:'||p_ip_key and hit_at>now()-interval '1 hour')>=5
  or (select count(*) from registration_private.rate_hits where key='email:'||p_email_key and hit_at>now()-interval '1 day')>=3 then
  return 'limited';
 end if;
 insert into registration_private.rate_hits(key) values('ip:'||p_ip_key),('email:'||p_email_key);
 e:=lower(btrim(p_entry->>'email')); kids:=p_entry->'children';
 if jsonb_typeof(kids)<>'array' or jsonb_array_length(kids) not between 1 and 4 then raise exception 'Bad entry' using errcode='22023'; end if;
 if jsonb_typeof(p_entry->'weekdays')='array' then
  select coalesce(array_agg(distinct v::smallint order by v::smallint),'{}') into days from jsonb_array_elements_text(p_entry->'weekdays') v
   where v ~ '^[1-7]$';
  if cardinality(days)<>jsonb_array_length(p_entry->'weekdays') then raise exception 'Bad entry' using errcode='22023'; end if;
 else days:='{}'; end if;
 band:=coalesce(p_entry->>'time_band','any');
 if p_entry ? 'course_id' and p_entry->>'course_id' is not null then
  select c.id into course from public.operational_courses c where c.org_id=p_org and c.status='active' and c.id::text=p_entry->>'course_id';
  if course is null then raise exception 'Bad entry' using errcode='22023'; end if;
 end if;
 insert into registration_private.requests(org_id,parent_email,course_id,weekdays,time_band,consent_version)
  values(p_org,e,course,days,band,p_entry->>'consent_version') returning requests.id into rid;
 insert into registration_private.contacts(request_id,contact_name,phone,phone_key)
  values(rid,normalize(btrim(p_entry->>'contact_name'),nfc),p_entry->>'phone',p_phone_key);
 for k in select value from jsonb_array_elements(kids) loop
  n:=n+1;
  -- A child of 2 to 20 this year (38b: a birth year only).
  if jsonb_typeof(k)<>'object' or (k->>'birth_year') !~ '^[0-9]{4}$' or (k->>'birth_year')::int not between y-20 and y-2 then
   raise exception 'Bad entry' using errcode='22023'; end if;
  insert into registration_private.children(request_id,position,nickname,birth_year)
   values(rid,n,normalize(btrim(k->>'nickname'),nfc),(k->>'birth_year')::smallint);
 end loop;
 return 'ok';
exception when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
 raise exception 'Bad entry' using errcode='22023';
end $$;
revoke all on function public.submit_parent_registration(uuid,jsonb,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.submit_parent_registration(uuid,jsonb,text,text,text) to service_role;

-- 38g: entries past their date go, with their contact and children (cascade). Runs at the start of every admin read.
create function registration_private.purge(p_org uuid) returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare gone integer;
begin
 delete from registration_private.requests where org_id=p_org and delete_after<now();
 get diagnostics gone=row_count;
 if gone>0 then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
   values(p_org,auth.uid(),'registration.expired','registrations',p_org::text,jsonb_build_object('count',gone));
 end if;
 return gone;
end $$;
revoke all on function registration_private.purge(uuid) from public,anon,authenticated,service_role;

create function registration_private.admin_org() returns uuid language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org();
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 return org;
end $$;
revoke all on function registration_private.admin_org() from public,anon,authenticated,service_role;

-- The inbox: no contact name or phone (38d). Each entry says whether its email is already a parent of the school.
create function public.list_parent_registrations(p_status text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); result jsonb;
begin
 if p_status is not null and p_status not in ('new','in_review','linked','declined','spam') then raise exception 'Bad status' using errcode='22023'; end if;
 perform registration_private.purge(org);
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',r.id,'created_at',r.created_at,'status',r.status,'email',r.parent_email,'course_id',r.course_id,'course',c.name,
   'weekdays',to_jsonb(r.weekdays),'time_band',r.time_band,'delete_after',r.delete_after,'linked_parent_id',r.linked_parent_id,
   'known_parent',exists(select 1 from auth.users u join public.user_roles v on v.user_id=u.id and v.org_id=org and v.role='parent'
     where lower(u.email)=r.parent_email),
   'children',(select coalesce(jsonb_agg(jsonb_build_object('position',k.position,'nickname',k.nickname,'birth_year',k.birth_year,
     'linked_student_id',k.linked_student_id) order by k.position),'[]') from registration_private.children k where k.request_id=r.id))
  order by r.created_at desc),'[]') into result
 from registration_private.requests r left join public.operational_courses c on c.org_id=r.org_id and c.id=r.course_id
 where r.org_id=org and (p_status is null or r.status=p_status);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'registration.listed','registrations',org::text,jsonb_build_object('status',p_status,'count',jsonb_array_length(result)));
 return result;
end $$;
revoke all on function public.list_parent_registrations(text) from public,anon,authenticated,service_role;
grant execute on function public.list_parent_registrations(text) to authenticated;

create function public.reveal_parent_registration_contact(p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); c registration_private.contacts;
begin
 select k.* into c from registration_private.contacts k join registration_private.requests r on r.id=k.request_id
  where r.org_id=org and r.id=p_id;
 if c.request_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'registration.contact_revealed','registrations',p_id::text,'{}'::jsonb);
 return jsonb_build_object('contact_name',c.contact_name,'phone',c.phone);
end $$;
revoke all on function public.reveal_parent_registration_contact(uuid) from public,anon,authenticated,service_role;
grant execute on function public.reveal_parent_registration_contact(uuid) to authenticated;

-- 38e: suggestions only. The parent: a parent account of the school with the entry's email, with each child's classes;
-- "returning" when none of them has an active or paused class, with the last end date from platform and history classes.
-- Children: that parent's children whose display name equals the nickname (case and spaces ignored). Earlier entries:
-- the same email or the same phone key.
create function public.match_parent_registration(p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); r registration_private.requests; parent uuid; kids jsonb; result jsonb;
 today date:=(now() at time zone 'Asia/Bangkok')::date;
begin
 select * into r from registration_private.requests where org_id=org and id=p_id;
 if r.id is null then raise exception 'Not found' using errcode='P0002'; end if;
 select u.id into parent from auth.users u join public.profiles p on p.id=u.id and p.org_id=org
  join public.user_roles v on v.user_id=u.id and v.org_id=org and v.role='parent'
  where lower(u.email)=r.parent_email limit 1;
 select coalesce(jsonb_agg(jsonb_build_object('student_id',s.student_id,'display_name',sp.display_name,
   'active',exists(select 1 from public.class_members m join public.classes c on c.org_id=m.org_id and c.id=m.class_id
     where m.org_id=org and m.student_id=s.student_id and c.status in ('active','paused') and (c.ends_on is null or c.ends_on>=today)),
   'last_class_ended',greatest(
     (select max(c.ends_on) from public.class_members m join public.classes c on c.org_id=m.org_id and c.id=m.class_id
       where m.org_id=org and m.student_id=s.student_id and c.ends_on<today),
     (select max(h.ends_on) from history_private.people hp join history_private.attendance a on a.org_id=hp.org_id and a.person_id=hp.id
       join history_private.reports rp on rp.id=a.report_id join history_private.meetings mt on mt.id=rp.meeting_id
       join history_private.classes h on h.org_id=mt.org_id and h.id=mt.history_class_id
       where hp.org_id=org and hp.profile_id=s.student_id and h.ends_on<today))) order by sp.display_name),'[]')
  into kids
 from public.guardian_links s join public.profiles sp on sp.id=s.student_id and sp.org_id=org
 where parent is not null and s.org_id=org and s.guardian_id=parent;
 result:=jsonb_build_object(
  'parent',case when parent is null then null else jsonb_build_object('id',parent,
    'display_name',(select display_name from public.profiles where id=parent),'status',(select status from public.profiles where id=parent),
    'returning',jsonb_array_length(kids)>0 and not exists(select 1 from jsonb_array_elements(kids) x where (x->>'active')::boolean),
    'last_class_ended',(select max((x->>'last_class_ended')::date) from jsonb_array_elements(kids) x),
    'children',kids) end,
  'children',(select coalesce(jsonb_agg(jsonb_build_object('position',k.position,'candidates',
    (select coalesce(jsonb_agg(x->'student_id'),'[]') from jsonb_array_elements(kids) x
      where lower(regexp_replace(x->>'display_name','\s+','','g'))=lower(regexp_replace(k.nickname,'\s+','','g')))) order by k.position),'[]')
    from registration_private.children k where k.request_id=r.id),
  'earlier_entries',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'created_at',o.created_at,'status',o.status,
    'same_email',o.parent_email=r.parent_email) order by o.created_at desc),'[]')
    from registration_private.requests o where o.org_id=org and o.id<>r.id and (o.parent_email=r.parent_email
     or exists(select 1 from registration_private.contacts a, registration_private.contacts b
       where a.request_id=o.id and b.request_id=r.id and a.phone_key=b.phone_key))));
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'registration.matched','registrations',p_id::text,jsonb_build_object('parent_id',parent));
 return result;
end $$;
revoke all on function public.match_parent_registration(uuid) from public,anon,authenticated,service_role;
grant execute on function public.match_parent_registration(uuid) to authenticated;

create function public.set_parent_registration_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); was text;
begin
 if p_status not in ('new','in_review','declined','spam') then raise exception 'Bad status' using errcode='22023'; end if;
 select status into was from registration_private.requests where org_id=org and id=p_id for update;
 if was is null then raise exception 'Not found' using errcode='P0002'; end if;
 if was='linked' then raise exception 'Already linked' using errcode='40001'; end if;
 update registration_private.requests set status=p_status,reviewed_by=auth.uid(),reviewed_at=now() where id=p_id;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'registration.status_set','registrations',p_id::text,jsonb_build_object('from',was,'to',p_status));
end $$;
revoke all on function public.set_parent_registration_status(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.set_parent_registration_status(uuid,text) to authenticated;

-- Linking records which existing parent and pupils the entry became (class setup made or found them). Rule 37 is not
-- live, so the contact is deleted at linking (38g).
create function public.link_parent_registration(p_id uuid, p_parent uuid, p_children jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); was text; k jsonb;
begin
 select status into was from registration_private.requests where org_id=org and id=p_id for update;
 if was is null then raise exception 'Not found' using errcode='P0002'; end if;
 if was='linked' then raise exception 'Already linked' using errcode='40001'; end if;
 if not exists(select 1 from public.profiles p join public.user_roles v on v.user_id=p.id and v.org_id=p.org_id and v.role='parent'
  where p.id=p_parent and p.org_id=org) then raise exception 'Parent not found' using errcode='22023'; end if;
 if jsonb_typeof(coalesce(p_children,'[]'))<>'array' then raise exception 'Bad children' using errcode='22023'; end if;
 for k in select value from jsonb_array_elements(coalesce(p_children,'[]')) loop
  if not exists(select 1 from public.guardian_links g where g.org_id=org and g.guardian_id=p_parent and g.student_id::text=k->>'student_id')
   then raise exception 'Pupil not linked to this parent' using errcode='22023'; end if;
  update registration_private.children set linked_student_id=(k->>'student_id')::uuid
   where request_id=p_id and position::text=k->>'position';
  if not found then raise exception 'Bad children' using errcode='22023'; end if;
 end loop;
 update registration_private.requests set status='linked',linked_parent_id=p_parent,linked_at=now(),reviewed_by=auth.uid(),reviewed_at=now()
  where id=p_id;
 delete from registration_private.contacts where request_id=p_id;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'registration.linked','registrations',p_id::text,jsonb_build_object('parent_id',p_parent,
   'student_ids',(select coalesce(jsonb_agg(k2->'student_id'),'[]') from jsonb_array_elements(coalesce(p_children,'[]')) k2)));
end $$;
revoke all on function public.link_parent_registration(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.link_parent_registration(uuid,uuid,jsonb) to authenticated;

create function public.delete_parent_registration(p_id uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org();
begin
 delete from registration_private.requests where org_id=org and id=p_id;
 if not found then raise exception 'Not found' using errcode='P0002'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'registration.deleted','registrations',p_id::text,'{}'::jsonb);
end $$;
revoke all on function public.delete_parent_registration(uuid) from public,anon,authenticated,service_role;
grant execute on function public.delete_parent_registration(uuid) to authenticated;

-- The public page's course list, read by the edge function (service role): names of active courses only.
create function public.registration_courses(p_org uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name) order by lower(c.name)),'[]')
 from public.operational_courses c where c.org_id=p_org and c.status='active';
$$;
revoke all on function public.registration_courses(uuid) from public,anon,authenticated,service_role;
grant execute on function public.registration_courses(uuid) to service_role;
