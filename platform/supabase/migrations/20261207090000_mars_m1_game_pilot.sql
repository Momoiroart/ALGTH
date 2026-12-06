-- Mars Academy M1 v2 (Owner #11811 "ก": the game lessons replace the e8bffe4a pack, which never reached Tester; Owner
-- #10114/#10118). The scoped open access below is the one QA passed on e8bffe4a (pgTAP 38/38, Director 13:05/13:19,
-- #88748), carried over unchanged.
-- A lesson may open to signed-in students of its own org without a class, only while lessons.open_to_org_version equals
-- its content_version and its course is published. Only the Mars M1 lessons carry the flag (mars-m1l1 in this pilot). The same predicate
-- gates reading (can_view_lesson / can_view_course), the map (get_my_course_map) and learning writes
-- (require_learning_lesson: drafts, runs, completion). Identity, org, onboarding and owner checks are unchanged.
-- Director 13:19: this includes pupils whose only classes are on Algonova (their class lessons stay as before).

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

create or replace function public.require_learning_lesson(p_lesson_id uuid) returns public.lessons language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.lessons; begin
 if not public.has_role('student') or not exists(select 1 from public.student_profiles where user_id=auth.uid() and not must_change_password and onboarding_complete) or not (exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes c on c.id=a.class_id where a.lesson_id=p_lesson_id and a.org_id=public.current_org() and m.student_id=auth.uid() and c.status in ('active','paused') and a.state='open' and (a.open_at is null or a.open_at<=now())) or public.lesson_open_to_org(p_lesson_id)) then raise exception 'Lesson unavailable' using errcode='42501'; end if;
 select * into l from public.lessons where id=p_lesson_id and org_id=public.current_org();
 if not found then raise exception 'Lesson unavailable' using errcode='42501'; end if;
 return l; end $$;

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

-- Content: the Mars course, module 1 and the pilot lesson M1L1 "Linear algorithm" (kind mars, v2). One check per mission
-- (posn/src/mars/m1l1.ts marsCheckIds), so complete_lesson only awards after a recorded run that passed all five.
-- Idempotent; first org, like the other course seeds. mars-m1l2..l5 come with their own checkpoints.
do $$
declare
  v_org uuid;
  v_course uuid := 'd1000000-0000-4000-8000-000000000030';
  v_module uuid := 'e3000000-0000-4000-8000-000000000001';
begin
  select id into v_org from public.orgs order by created_at limit 1;
  if v_org is null then return; end if;
  insert into public.courses(id, org_id, slug, title, published)
  values(v_course, v_org, 'mars', '{"en":"Mars Academy","th":"Mars Academy"}', true)
  on conflict (id) do update set title = excluded.title, published = excluded.published;
  insert into public.modules(id, org_id, course_id, slug, title, sort_order)
  values(v_module, v_org, v_course, 'mars-m1', '{"en":"Module 1 · Introduction","th":"โมดูล 1 · เริ่มต้น"}', 1)
  on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order;
  insert into public.lessons(id, org_id, course_id, module_id, slug, title, sort_order, kind, xp_reward, content_version, check_ids, completion_enabled, open_to_org_version)
  values
   ('f3000000-0000-4000-8000-000000000001', v_org, v_course, v_module, 'mars-m1l1', '{"en":"Linear algorithm: Deliver the Battery","th":"อัลกอริทึมเชิงเส้น: ส่งแบตเตอรี่เข้าฐาน"}', 1, 'mars', 50, 'mars-m1-2026-12-v2',
    '["straight","turn","zigzag","fix","build"]', true, 'mars-m1-2026-12-v2')
  on conflict (id) do update set title = excluded.title, kind = excluded.kind, content_version = excluded.content_version, check_ids = excluded.check_ids,
    completion_enabled = excluded.completion_enabled, open_to_org_version = excluded.open_to_org_version;
end $$;
