-- Restricted delivery v1. No content or class is granted by this migration.
-- The Owner provisions exact private scopes/resources after the independent gate.
-- Existing catalog/learning access functions and legacy policies are unchanged.
create table public.restricted_lesson_scopes (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null,
 class_id uuid not null,
 course_id uuid not null,
 course_version_id uuid not null,
 lesson_id uuid not null,
 content_version text not null check(content_version ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
 enabled boolean not null default false,
 unique(org_id,class_id,course_version_id,lesson_id),
 foreign key(org_id,class_id) references public.classes(org_id,id) on delete cascade,
 foreign key(org_id,course_id,course_version_id) references public.course_versions(org_id,course_id,id) on delete cascade,
 foreign key(org_id,course_id,lesson_id) references public.lessons(org_id,course_id,id) on delete cascade
);
create table public.restricted_lesson_resources (
 scope_id uuid not null references public.restricted_lesson_scopes(id) on delete cascade,
 resource text not null check(resource in ('lesson','media')),
 media_id text not null default '',
 object_path text not null,
 content_type text not null,
 primary key(scope_id,resource,media_id),
 check((resource='lesson' and media_id='' and content_type='application/json'
        and object_path ~ '^payload/[a-f0-9]{64}\.json$')
    or (resource='media' and media_id ~ '^[a-z0-9][a-z0-9-]{0,79}$' and content_type='image/webp'
        and object_path ~ '^media/[a-f0-9]{64}\.webp$'))
);
alter table public.restricted_lesson_scopes enable row level security;
alter table public.restricted_lesson_resources enable row level security;
-- No client policies: even metadata and object locations are service-only.
revoke all on public.restricted_lesson_scopes,public.restricted_lesson_resources from public,anon,authenticated;
grant all on public.restricted_lesson_scopes,public.restricted_lesson_resources to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('restricted-lessons','restricted-lessons',false,5242880,array['application/json','image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- No storage.objects client policy or signed-link RPC is added.

-- RL-V1-CAMEL transport. Only the verified Edge handler can supply p_actor.
create function public.authorize_restricted_lesson(
 p_actor uuid,p_class_id uuid,p_course_version_id uuid,p_lesson_id uuid,
 p_resource text,p_media_id text default null
) returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('bucket','restricted-lessons','object_path',r.object_path,'content_type',r.content_type)
 from public.restricted_lesson_scopes s
 join public.restricted_lesson_resources r on r.scope_id=s.id
 join public.profiles p on p.org_id=s.org_id and p.id=p_actor and p.status='active'
 join public.student_profiles sp on sp.org_id=p.org_id and sp.user_id=p.id
   and not sp.must_change_password and sp.onboarding_complete
 join public.classes c on c.org_id=s.org_id and c.id=s.class_id and c.status in ('active','paused')
 join public.class_members m on m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_actor
   and m.joined_at<=now()
 join public.class_courses cc on cc.org_id=s.org_id and cc.class_id=s.class_id
   and cc.course_id=s.course_id and cc.version_id=s.course_version_id
 join public.course_versions v on v.org_id=s.org_id and v.course_id=s.course_id and v.id=s.course_version_id
 join public.lessons l on l.org_id=s.org_id and l.course_id=s.course_id and l.id=s.lesson_id
   and l.content_version=s.content_version and l.completion_enabled=false
 join public.class_lesson_access a on a.org_id=s.org_id and a.class_id=s.class_id
   and a.course_id=s.course_id and a.lesson_id=s.lesson_id
   and a.state='open' and (a.open_at is null or a.open_at<=now())
 where s.enabled and s.class_id=p_class_id and s.course_version_id=p_course_version_id and s.lesson_id=p_lesson_id
   and exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p_actor and ur.role='student')
   and not exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p_actor and ur.role<>'student')
   and r.resource=p_resource
   and ((p_resource='lesson' and p_media_id is null and r.media_id='')
     or (p_resource='media' and p_media_id ~ '^[a-z0-9][a-z0-9-]{0,79}$' and r.media_id=p_media_id))
$$;
revoke all on function public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text) to service_role;
