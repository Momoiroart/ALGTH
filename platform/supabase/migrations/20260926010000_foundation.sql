-- Phase 1 foundation. Account provisioning and account flags are server-only.
-- Content rows hold metadata; lesson package content arrives in Phase 2.
create table public.orgs (
 id uuid primary key default gen_random_uuid(), name text not null check(length(btrim(name)) between 1 and 120),
 created_at timestamptz not null default now()
);
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 org_id uuid not null references public.orgs(id),
 display_name text not null check(length(btrim(display_name)) between 1 and 100),
 locale text not null default 'th' check(locale in ('th','en')),
 status text not null default 'active' check(status in ('active','frozen')),
 created_at timestamptz not null default now(), unique(org_id,id)
);
create table public.user_roles (
 user_id uuid not null, org_id uuid not null,
 role text not null check(role in ('student','parent','teacher','admin')),
 primary key(user_id,org_id,role),
 foreign key(org_id,user_id) references public.profiles(org_id,id) on delete cascade
);
create table public.student_profiles (
 user_id uuid primary key, org_id uuid not null,
 username text not null unique check(username = lower(btrim(username)) and username ~ '^[a-z0-9][a-z0-9._-]{2,39}$'),
 must_change_password boolean not null default true, onboarding_complete boolean not null default false,
 avatar jsonb not null default '{}'::jsonb check(jsonb_typeof(avatar)='object' and octet_length(avatar::text)<=8192),
 theme_color text not null default '#7652C8' check(theme_color ~ '^#[0-9A-Fa-f]{6}$'),
 theme_mode text not null default 'system' check(theme_mode in ('light','dark','system')),
 world_name text not null default '' check(length(world_name)<=80),
 unique(org_id,user_id), foreign key(org_id,user_id) references public.profiles(org_id,id) on delete cascade,
 check(not onboarding_complete or not must_change_password)
);
create table public.courses (
 id uuid primary key default gen_random_uuid(), org_id uuid not null references public.orgs(id),
 slug text not null check(slug ~ '^[a-z0-9-]+$'), title jsonb not null check(jsonb_typeof(title)='object'),
 description jsonb not null default '{}'::jsonb, published boolean not null default false,
 unique(org_id,id), unique(org_id,slug)
);
create table public.course_versions (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, course_id uuid not null,
 version text not null check(length(version) between 1 and 60), published boolean not null default false,
 created_at timestamptz not null default now(), unique(org_id,course_id,id), unique(org_id,course_id,version),
 foreign key(org_id,course_id) references public.courses(org_id,id) on delete cascade
);
create table public.modules (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, course_id uuid not null,
 slug text not null, title jsonb not null check(jsonb_typeof(title)='object'), sort_order integer not null check(sort_order>=0),
 unique(org_id,course_id,id), unique(org_id,course_id,slug),
 foreign key(org_id,course_id) references public.courses(org_id,id) on delete cascade
);
create table public.lessons (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, course_id uuid not null, module_id uuid not null,
 slug text not null, title jsonb not null check(jsonb_typeof(title)='object'),
 kind text not null default 'experiment', sort_order integer not null check(sort_order>=0),
 xp_reward integer not null default 0 check(xp_reward between 0 and 10000),
 unique(org_id,course_id,id), unique(org_id,course_id,slug),
 foreign key(org_id,course_id,module_id) references public.modules(org_id,course_id,id) on delete cascade
);
create table public.classes (
 id uuid primary key default gen_random_uuid(), org_id uuid not null references public.orgs(id),
 name text not null check(length(btrim(name)) between 1 and 120), teacher_id uuid not null,
 status text not null default 'active' check(status in ('active','archived')),
 created_at timestamptz not null default now(), unique(org_id,id),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id)
);
create table public.class_courses (
 org_id uuid not null, class_id uuid not null, course_id uuid not null, version_id uuid not null,
 primary key(org_id,class_id,course_id),
 foreign key(org_id,class_id) references public.classes(org_id,id) on delete cascade,
 foreign key(org_id,course_id,version_id) references public.course_versions(org_id,course_id,id)
);
create table public.class_members (
 org_id uuid not null, class_id uuid not null, student_id uuid not null,
 joined_at timestamptz not null default now(), primary key(org_id,class_id,student_id),
 foreign key(org_id,class_id) references public.classes(org_id,id) on delete cascade,
 foreign key(org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade
);
create table public.class_lesson_access (
 org_id uuid not null, class_id uuid not null, course_id uuid not null, lesson_id uuid not null,
 state text not null default 'locked' check(state in ('hidden','locked','open')), open_at timestamptz,
 primary key(org_id,class_id,lesson_id),
 foreign key(org_id,class_id,course_id) references public.class_courses(org_id,class_id,course_id) on delete cascade,
 foreign key(org_id,course_id,lesson_id) references public.lessons(org_id,course_id,id) on delete cascade
);
create table public.guardian_links (
 org_id uuid not null, guardian_id uuid not null, student_id uuid not null,
 verified_at timestamptz, created_at timestamptz not null default now(),
 primary key(org_id,guardian_id,student_id),
 foreign key(org_id,guardian_id) references public.profiles(org_id,id) on delete cascade,
 foreign key(org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade
);
create table public.parent_invites (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, student_id uuid not null, created_by uuid not null,
 token_hash text not null unique check(length(token_hash)=64), expires_at timestamptz not null,
 accepted_at timestamptz, created_at timestamptz not null default now(),
 foreign key(org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade,
 foreign key(org_id,created_by) references public.profiles(org_id,id), check(expires_at>created_at)
);

create index class_members_student on public.class_members(org_id,student_id);
create index classes_teacher on public.classes(org_id,teacher_id);
create index guardian_links_student on public.guardian_links(org_id,student_id);
create index class_access_lesson on public.class_lesson_access(org_id,lesson_id);

-- Helpers execute as migration owner to avoid recursive policies. Each derives
-- the actor from auth.uid(), never a caller-supplied acting-user identifier.
create function public.current_org() returns uuid language sql stable security definer set search_path=pg_catalog as $$
 select p.org_id from public.profiles p where p.id=auth.uid() and p.status='active'
$$;
create function public.has_role(p_role text, p_org uuid default public.current_org()) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(p_org=public.current_org() and exists(select 1 from public.user_roles r where r.user_id=auth.uid() and r.org_id=p_org and r.role=p_role),false)
$$;
create function public.teaches_class(p_class uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('teacher') and exists(select 1 from public.classes c where c.id=p_class and c.org_id=public.current_org() and c.teacher_id=auth.uid() and c.status='active')
$$;
create function public.is_guardian_of(p_student uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('parent') and exists(select 1 from public.guardian_links g where g.guardian_id=auth.uid() and g.student_id=p_student and g.org_id=public.current_org() and g.verified_at is not null)
$$;
create function public.can_view_student(p_student uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.student_profiles s where s.user_id=p_student and s.org_id=public.current_org()) and
 (p_student=auth.uid() or public.has_role('admin') or public.is_guardian_of(p_student) or exists(select 1 from public.class_members m where m.student_id=p_student and m.org_id=public.current_org() and public.teaches_class(m.class_id)))
$$;
create function public.can_view_class(p_class uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.classes c where c.id=p_class and c.org_id=public.current_org()) and
 (public.has_role('admin') or public.teaches_class(p_class) or exists(select 1 from public.class_members m join public.classes c on c.id=m.class_id where m.class_id=p_class and m.org_id=public.current_org() and c.status='active' and ((public.has_role('student') and m.student_id=auth.uid()) or public.is_guardian_of(m.student_id))))
$$;
create function public.can_view_course(p_course uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.courses c where c.id=p_course and c.org_id=public.current_org()) and
 (public.has_role('admin') or exists(select 1 from public.class_courses cc join public.courses c on c.id=cc.course_id join public.course_versions v on v.id=cc.version_id where cc.course_id=p_course and cc.org_id=public.current_org() and public.can_view_class(cc.class_id) and (public.teaches_class(cc.class_id) or (c.published and v.published))))
$$;
create function public.can_view_lesson(p_lesson uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.lessons l where l.id=p_lesson and l.org_id=public.current_org() and
 (public.has_role('admin') or exists(select 1 from public.class_courses cc where cc.course_id=l.course_id and cc.org_id=l.org_id and public.teaches_class(cc.class_id)) or
 exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes c on c.id=a.class_id
 where a.lesson_id=l.id and a.org_id=l.org_id and c.status='active' and a.state='open' and (a.open_at is null or a.open_at<=now()) and ((public.has_role('student') and m.student_id=auth.uid()) or public.is_guardian_of(m.student_id)))))
$$;

alter table public.orgs enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_versions enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.classes enable row level security;
alter table public.class_courses enable row level security;
alter table public.class_members enable row level security;
alter table public.class_lesson_access enable row level security;
alter table public.guardian_links enable row level security;
alter table public.parent_invites enable row level security;

create policy org_read on public.orgs for select to authenticated using(id=public.current_org());
create policy profile_read on public.profiles for select to authenticated using(org_id=public.current_org() and (id=auth.uid() or public.has_role('admin') or public.can_view_student(id)));
create policy role_read on public.user_roles for select to authenticated using(org_id=public.current_org() and (user_id=auth.uid() or public.has_role('admin')));
create policy student_read on public.student_profiles for select to authenticated using(org_id=public.current_org() and public.can_view_student(user_id));
create policy course_read on public.courses for select to authenticated using(org_id=public.current_org() and public.can_view_course(id));
create policy course_admin on public.courses for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy version_read on public.course_versions for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or exists(select 1 from public.class_courses cc where cc.version_id=course_versions.id and public.can_view_class(cc.class_id) and (public.teaches_class(cc.class_id) or course_versions.published))));
create policy version_admin on public.course_versions for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy module_read on public.modules for select to authenticated using(org_id=public.current_org() and public.can_view_course(course_id));
create policy module_admin on public.modules for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy lesson_read on public.lessons for select to authenticated using(org_id=public.current_org() and public.can_view_lesson(id));
create policy lesson_admin on public.lessons for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy class_read on public.classes for select to authenticated using(org_id=public.current_org() and public.can_view_class(id));
create policy class_admin on public.classes for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy class_course_read on public.class_courses for select to authenticated using(org_id=public.current_org() and public.can_view_class(class_id));
create policy class_course_admin on public.class_courses for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy member_read on public.class_members for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or public.teaches_class(class_id) or student_id=auth.uid() or public.is_guardian_of(student_id)));
create policy member_manage on public.class_members for all to authenticated using(org_id=public.current_org() and (public.has_role('admin') or public.teaches_class(class_id))) with check(org_id=public.current_org() and (public.has_role('admin') or public.teaches_class(class_id)));
create policy access_read on public.class_lesson_access for select to authenticated using(org_id=public.current_org() and public.can_view_class(class_id) and (state<>'hidden' or public.has_role('admin') or public.teaches_class(class_id)));
create policy access_manage on public.class_lesson_access for all to authenticated using(org_id=public.current_org() and (public.has_role('admin') or public.teaches_class(class_id))) with check(org_id=public.current_org() and (public.has_role('admin') or public.teaches_class(class_id)));
create policy guardian_read on public.guardian_links for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or (guardian_id=auth.uid() and public.has_role('parent') and verified_at is not null) or student_id=auth.uid()));
create policy invite_read on public.parent_invites for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or (created_by=auth.uid() and public.has_role('teacher') and public.can_view_student(student_id))));

-- Explicit grants: no direct authenticated account/role/guardian writes.
revoke all on public.orgs,public.profiles,public.user_roles,public.student_profiles,public.courses,public.course_versions,public.modules,public.lessons,public.classes,public.class_courses,public.class_members,public.class_lesson_access,public.guardian_links,public.parent_invites from anon,authenticated;
grant select on public.orgs,public.profiles,public.user_roles,public.student_profiles,public.courses,public.course_versions,public.modules,public.lessons,public.classes,public.class_courses,public.class_members,public.class_lesson_access,public.guardian_links to authenticated;
grant select(id,org_id,student_id,created_by,expires_at,accepted_at,created_at) on public.parent_invites to authenticated;
grant insert,update,delete on public.courses,public.course_versions,public.modules,public.lessons,public.classes,public.class_courses,public.class_members,public.class_lesson_access to authenticated;
grant all on public.orgs,public.profiles,public.user_roles,public.student_profiles,public.courses,public.course_versions,public.modules,public.lessons,public.classes,public.class_courses,public.class_members,public.class_lesson_access,public.guardian_links,public.parent_invites to service_role;

create function public.update_my_preferences(p_locale text default null,p_theme_color text default null,p_theme_mode text default null)
 returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
 if public.current_org() is null then raise exception 'Active account required' using errcode='42501'; end if;
 if p_locale is not null and p_locale not in ('th','en') then raise exception 'Invalid locale' using errcode='22023'; end if;
 if p_theme_color is not null and p_theme_color !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Invalid color' using errcode='22023'; end if;
 if p_theme_mode is not null and p_theme_mode not in ('light','dark','system') then raise exception 'Invalid theme mode' using errcode='22023'; end if;
 if (p_theme_color is not null or p_theme_mode is not null) and not public.has_role('student') then raise exception 'Student preferences required' using errcode='42501'; end if;
 update public.profiles set locale=coalesce(p_locale,locale) where id=auth.uid();
 update public.student_profiles set theme_color=coalesce(p_theme_color,theme_color),theme_mode=coalesce(p_theme_mode,theme_mode) where user_id=auth.uid() and org_id=public.current_org();
end $$;
create function public.complete_student_onboarding(p_avatar jsonb,p_world_name text,p_theme_color text,p_theme_mode text)
 returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
 if not public.has_role('student') or not exists(select 1 from public.student_profiles s where s.user_id=auth.uid() and s.org_id=public.current_org() and not s.must_change_password) then raise exception 'Password change required first' using errcode='42501'; end if;
 if p_avatar is null or jsonb_typeof(p_avatar)<>'object' or octet_length(p_avatar::text)>8192 or p_world_name is null or length(btrim(p_world_name)) not between 1 and 80 or p_theme_color is null or p_theme_color !~ '^#[0-9A-Fa-f]{6}$' or p_theme_mode is null or p_theme_mode not in ('light','dark','system') then raise exception 'Invalid onboarding preferences' using errcode='22023'; end if;
 update public.student_profiles set avatar=p_avatar,world_name=btrim(p_world_name),theme_color=p_theme_color,theme_mode=p_theme_mode,onboarding_complete=true where user_id=auth.uid() and org_id=public.current_org();
end $$;

revoke all on function public.current_org(),public.has_role(text,uuid),public.teaches_class(uuid),public.is_guardian_of(uuid),public.can_view_student(uuid),public.can_view_class(uuid),public.can_view_course(uuid),public.can_view_lesson(uuid),public.update_my_preferences(text,text,text),public.complete_student_onboarding(jsonb,text,text,text) from public,anon;
grant execute on function public.current_org(),public.has_role(text,uuid),public.teaches_class(uuid),public.is_guardian_of(uuid),public.can_view_student(uuid),public.can_view_class(uuid),public.can_view_course(uuid),public.can_view_lesson(uuid),public.update_my_preferences(text,text,text),public.complete_student_onboarding(jsonb,text,text,text) to authenticated,service_role;

