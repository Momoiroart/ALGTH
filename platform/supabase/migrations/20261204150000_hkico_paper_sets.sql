-- 0. Schema prerequisites for the class-free org branch, byte-identical to Mars 20261207090000_mars_m1_game_pilot.sql
-- (Admin-Engineer migration-order audit 2026-12-07): this migration may apply without Mars, so it carries its own
-- copy of lessons.open_to_org_version, lesson_open_to_org() and the classless get_my_course_map(). Definitions must
-- stay byte-identical to the Mars file so either apply order converges and the later create-or-replace is a no-op.
alter table public.lessons add column if not exists open_to_org_version text;
comment on column public.lessons.open_to_org_version is 'Content version that is open to same-org signed-in students without a class (null = class access only).';

create or replace function public.lesson_open_to_org(p_lesson uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('student') and exists(select 1 from public.lessons l join public.courses c on c.id=l.course_id and c.org_id=l.org_id
  where l.id=p_lesson and l.org_id=public.current_org() and c.published and l.open_to_org_version is not null and l.open_to_org_version=l.content_version)
$$;
revoke all on function public.lesson_open_to_org(uuid) from public;
grant execute on function public.lesson_open_to_org(uuid) to authenticated;
create or replace function public.can_view_lesson(p_lesson uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.lessons l where l.id=p_lesson and l.org_id=public.current_org() and
 (public.has_role('admin') or exists(select 1 from public.class_courses cc where cc.course_id=l.course_id and cc.org_id=l.org_id and public.teaches_class(cc.class_id)) or
 exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes c on c.id=a.class_id
 where a.lesson_id=l.id and a.org_id=l.org_id and c.status in ('active','paused') and a.state='open' and (a.open_at is null or a.open_at<=now()) and ((public.has_role('student') and m.student_id=auth.uid()) or public.is_guardian_of(m.student_id)))
 or public.lesson_open_to_org(l.id)))
$$;

create or replace function public.can_view_course(p_course uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.courses c where c.id=p_course and c.org_id=public.current_org()) and
 (public.has_role('admin') or exists(select 1 from public.class_courses cc join public.courses c on c.id=cc.course_id join public.course_versions v on v.id=cc.version_id where cc.course_id=p_course and cc.org_id=public.current_org() and public.can_view_class(cc.class_id) and (public.teaches_class(cc.class_id) or (c.published and v.published)))
 or exists(select 1 from public.lessons l where l.course_id=p_course and l.org_id=public.current_org() and public.lesson_open_to_org(l.id)))
$$;

-- RLS reading gates (foundation.sql course_read/module_read/lesson_read policies) use these widenings;
-- HKICO must carry them too when it ships before Mars (Lead decision, Admin audit DECIDED section).

-- The map adds a classless open row for each open lesson the student cannot already open through a class; a class row
-- that is locked or opens later keeps its own state beside it (Director 13:19).
create or replace function public.get_my_course_map() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(row_to_json(t) order by t.course_slug,t.sort_order,t.class_id),'[]'::jsonb) from (
 select l.id,l.slug,l.title,l.kind,l.course_id,c.slug course_slug,l.module_id,l.sort_order,l.content_version,l.check_ids,a.class_id,
 case when bool_or(a.state='open' and (a.open_at is null or a.open_at<=now())) then 'open' else 'locked' end access_state
 from public.lessons l join public.courses c on c.id=l.course_id join public.class_lesson_access a on a.lesson_id=l.id and a.org_id=l.org_id join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes cl on cl.id=a.class_id join public.class_courses cc on cc.class_id=a.class_id and cc.course_id=l.course_id join public.course_versions v on v.id=cc.version_id
 where public.has_role('student') and l.org_id=public.current_org() and m.student_id=auth.uid() and cl.status in ('active','paused') and c.published and v.published and a.state<>'hidden'
 group by l.id,c.slug,a.class_id
 union all
 select l.id,l.slug,l.title,l.kind,l.course_id,c.slug,l.module_id,l.sort_order,l.content_version,l.check_ids,null::uuid,'open'
 from public.lessons l join public.courses c on c.id=l.course_id
 where l.org_id=public.current_org() and public.lesson_open_to_org(l.id)
 and not exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes cl on cl.id=a.class_id
  where a.lesson_id=l.id and m.student_id=auth.uid() and cl.status in ('active','paused') and a.state='open' and (a.open_at is null or a.open_at<=now()))
 ) t
$$;

-- HKICO nine paper sets (Director 11:33: Scratch 4/8/9, Blockly 4/5/6, Python 4/5/7) on the restricted-test path, and
-- class-free access for them only (Director 13:56 DIRECTOR-HKICO-OPEN-ACCESS-1355, option A).
-- No content, media, scope, resource or key row is added here: the Owner's private install adds them and sets
-- lessons.open_to_org_version, so a paper never lists before its content exists. SET 6–7 and every other lesson keep
-- class access; a class sent in a request is still checked exactly as before.

-- 1. Rows: one course + version, a module per language, nine trace lessons outside completion and XP.
do $$
declare v_org uuid; v_course uuid := 'd1000000-0000-4000-8000-000000000031'; v_version uuid := 'd1000000-0000-4000-8000-000000000131';
  r record;
begin
  select id into v_org from public.orgs order by created_at limit 1;
  if v_org is null then return; end if;
  insert into public.courses(id, org_id, slug, title, published)
  values(v_course, v_org, 'hkico-papers', '{"en":"HKICO papers","th":"ข้อสอบ HKICO"}', true)
  on conflict (id) do update set title = excluded.title, published = excluded.published;
  insert into public.course_versions(id, org_id, course_id, version, published)
  values(v_version, v_org, v_course, 'hkico-papers-2026-12-v1', true)
  on conflict (id) do update set version = excluded.version, published = excluded.published;
  for r in select * from (values
    (1, 'scratch', 'Scratch'), (2, 'blockly', 'Blockly'), (3, 'python', 'Python')) m(n, language, name)
  loop
    insert into public.modules(id, org_id, course_id, slug, title, sort_order)
    values(('e3100000-0000-4000-8000-00000000000' || r.n)::uuid, v_org, v_course, 'hkico-papers-' || r.language,
      jsonb_build_object('en', r.name || ' papers', 'th', 'ข้อสอบ ' || r.name), r.n)
    on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order;
  end loop;
  for r in select * from (values
    (1, 'scratch', 'Scratch', 4), (1, 'scratch', 'Scratch', 8), (1, 'scratch', 'Scratch', 9),
    (2, 'blockly', 'Blockly', 4), (2, 'blockly', 'Blockly', 5), (2, 'blockly', 'Blockly', 6),
    (3, 'python', 'Python', 4), (3, 'python', 'Python', 5), (3, 'python', 'Python', 7)) p(n, language, name, set_no)
  loop
    insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled)
    values(('f1810000-0000-4000-8000-' || lpad((r.n * 1000 + r.set_no)::text, 12, '0'))::uuid, v_org, v_course,
      ('e3100000-0000-4000-8000-00000000000' || r.n)::uuid, 'hkico-' || r.language || '-set' || r.set_no || '-final',
      jsonb_build_object('en', r.name || ' · Set ' || r.set_no || ' · full test', 'th', r.name || ' · ชุดที่ ' || r.set_no || ' · แบบทดสอบทั้งชุด'),
      r.set_no, 'trace', 0, 'hkico-papers-2026-12-v1', '[]', false)
    on conflict (id) do update set title = excluded.title, content_version = excluded.content_version, completion_enabled = false;
  end loop;
end $$;

-- 2. A scope may be class-free (only usable for a lesson open to its org); one such scope per lesson and version.
alter table public.restricted_lesson_scopes alter column class_id drop not null;
create unique index if not exists restricted_lesson_scopes_org_open
  on public.restricted_lesson_scopes(org_id, course_version_id, lesson_id) where class_id is null;

-- 3. Edge transport: the class branch keeps every class check; the org branch is used only when no class is sent.
create or replace function public.authorize_restricted_lesson(
 p_actor uuid,p_class_id uuid,p_course_version_id uuid,p_lesson_id uuid,
 p_resource text,p_media_id text default null
) returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('bucket','restricted-lessons','object_path',r.object_path,'content_type',r.content_type)
 from public.restricted_lesson_scopes s
 join public.restricted_lesson_resources r on r.scope_id=s.id
 join public.profiles p on p.org_id=s.org_id and p.id=p_actor and p.status='active'
 join public.student_profiles sp on sp.org_id=p.org_id and sp.user_id=p.id
   and not sp.must_change_password and sp.onboarding_complete
 join public.course_versions v on v.org_id=s.org_id and v.course_id=s.course_id and v.id=s.course_version_id
 join public.lessons l on l.org_id=s.org_id and l.course_id=s.course_id and l.id=s.lesson_id
   and l.content_version=s.content_version and l.completion_enabled=false
 where s.enabled and s.course_version_id=p_course_version_id and s.lesson_id=p_lesson_id
   and exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p_actor and ur.role='student')
   and not exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p_actor and ur.role<>'student')
   and r.resource=p_resource
   and ((p_resource='lesson' and p_media_id is null and r.media_id='')
     or (p_resource='media' and p_media_id ~ '^[a-z0-9][a-z0-9-]{0,79}$' and r.media_id=p_media_id))
   and (
    (p_class_id is not null and s.class_id=p_class_id
     and exists(select 1 from public.classes c where c.org_id=s.org_id and c.id=s.class_id and c.status in ('active','paused'))
     and exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p_actor and m.joined_at<=now())
     and exists(select 1 from public.class_courses cc where cc.org_id=s.org_id and cc.class_id=s.class_id and cc.course_id=s.course_id and cc.version_id=s.course_version_id)
     and exists(select 1 from public.class_lesson_access a where a.org_id=s.org_id and a.class_id=s.class_id and a.course_id=s.course_id
       and a.lesson_id=s.lesson_id and a.state='open' and (a.open_at is null or a.open_at<=now())))
    or (p_class_id is null and s.class_id is null and v.published and l.open_to_org_version=l.content_version
     and exists(select 1 from public.courses c where c.org_id=s.org_id and c.id=s.course_id and c.published)))
 limit 1
$$;
revoke all on function public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.authorize_restricted_lesson(uuid,uuid,uuid,uuid,text,text) to service_role;

-- 4. Marking RPCs (get_test_state, check_test_answer, finish/start round) all pass through this scope.
create or replace function public.restricted_test_scope(p_class_id uuid,p_lesson_id uuid)
returns public.restricted_lesson_scopes language sql stable security definer set search_path=pg_catalog as $$
 select s.*
 from public.restricted_lesson_scopes s
 join public.profiles p on p.org_id=s.org_id and p.id=auth.uid() and p.status='active'
 join public.student_profiles sp on sp.org_id=p.org_id and sp.user_id=p.id
   and not sp.must_change_password and sp.onboarding_complete
 join public.course_versions v on v.org_id=s.org_id and v.course_id=s.course_id and v.id=s.course_version_id
 join public.lessons l on l.org_id=s.org_id and l.course_id=s.course_id and l.id=s.lesson_id
   and l.content_version=s.content_version and l.completion_enabled=false
 where s.enabled and s.lesson_id=p_lesson_id
   and exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p.id and ur.role='student')
   and not exists(select 1 from public.user_roles ur where ur.org_id=s.org_id and ur.user_id=p.id and ur.role<>'student')
   and (
    (p_class_id is not null and s.class_id=p_class_id
     and exists(select 1 from public.classes c where c.org_id=s.org_id and c.id=s.class_id and c.status in ('active','paused'))
     and exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.student_id=p.id and m.joined_at<=now())
     and exists(select 1 from public.class_courses cc where cc.org_id=s.org_id and cc.class_id=s.class_id and cc.course_id=s.course_id and cc.version_id=s.course_version_id)
     and exists(select 1 from public.class_lesson_access a where a.org_id=s.org_id and a.class_id=s.class_id and a.course_id=s.course_id
       and a.lesson_id=s.lesson_id and a.state='open' and (a.open_at is null or a.open_at<=now())))
    or (p_class_id is null and s.class_id is null and v.published and l.open_to_org_version=l.content_version
     and exists(select 1 from public.courses c where c.org_id=s.org_id and c.id=s.course_id and c.published)))
 limit 1
$$;
revoke all on function public.restricted_test_scope(uuid,uuid) from public,anon,authenticated;
