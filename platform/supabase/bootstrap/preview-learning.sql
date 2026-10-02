-- Learning access for the boss preview's demo class (B2; Owner: Claude, TEAM_SETUP section 2; Relief reviews).
-- After content.sql, and after the admin created the demo class in the app (learning platform: ours, the default).
-- Pins the published Luau and POSN versions to that class and writes an access row for EVERY lesson: the student's
-- course map shows only lessons that have one (get_my_course_map joins class_lesson_access), so without this an
-- admin would need 38 separate Saves in Lesson access. Luau Module 1 (lessons 1-5) open, Luau 6-18 locked (shown as
-- coming up), all 20 POSN lessons open. An admin can change any lesson afterwards in Classes > Lesson access.
-- Synthetic preview only: refuses a database marked real-data or production, or a school without settings (it could
-- not show such a mark, as content.sql and admin.sql also refuse), and runs only with the typed preview confirmation
-- (the TEST project is unmarked too). Touches no account, membership, progress or personal data. Run as
-- the database owner in ONE run that first confirms the target and sets the class code:
--   select set_config('algth.preview_target', 'preview', true), set_config('algth.class_code', 'preview01', true);
-- Errors are fixed text; nothing is printed. Safe to run again (it re-pins and rewrites the same rows).
do $preview$
declare
 v_code text := btrim(coalesce(current_setting('algth.class_code', true), ''));
 v_org uuid;
 v_class uuid;
 v_luau uuid;
 v_posn uuid;
begin
 if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then
  raise exception 'Not confirmed for the preview' using errcode = '22023'; end if;
 if (select count(*) from public.orgs) <> 1 then
  raise exception 'Expected one school' using errcode = '55000'; end if;
 select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id;
 if v_org is null then
  raise exception 'The school has no settings' using errcode = '55000'; end if;
 if exists (select 1 from public.ops_settings s where s.org_id = v_org and s.real_data_marker is not null) then
  raise exception 'Not a preview database' using errcode = '55000'; end if;
 if v_code = '' then
  raise exception 'Invalid class code' using errcode = '22023'; end if;
 select c.id into v_class from public.classes c
  where c.org_id = v_org and c.code = lower(v_code) and c.learning_platform = 'ours' and c.status in ('active', 'paused');
 if v_class is null then
  raise exception 'No such class on this platform' using errcode = '22023'; end if;
 select v.id into v_luau from public.course_versions v join public.courses c on c.id = v.course_id and c.org_id = v.org_id
  where v.org_id = v_org and c.slug = 'luau' and v.version = 'luau-2026-09-v1' and v.published and c.published;
 select v.id into v_posn from public.course_versions v join public.courses c on c.id = v.course_id and c.org_id = v.org_id
  where v.org_id = v_org and c.slug = 'posn' and v.version = 'posn-2026-09-v1' and v.published and c.published;
 if v_luau is null or v_posn is null then
  raise exception 'Content not loaded' using errcode = '55000'; end if;

 insert into public.class_courses(org_id, class_id, course_id, version_id)
 select v_org, v_class, v.course_id, v.id from public.course_versions v where v.id in (v_luau, v_posn)
 on conflict (org_id, class_id, course_id) do update set version_id = excluded.version_id;

 insert into public.class_lesson_access(org_id, class_id, course_id, lesson_id, state, open_at)
 select v_org, v_class, l.course_id, l.id,
  case when c.slug = 'posn' then 'open' when l.sort_order between 1 and 5 then 'open' else 'locked' end, null
 from public.lessons l join public.courses c on c.id = l.course_id and c.org_id = l.org_id
 where l.org_id = v_org and c.slug in ('luau', 'posn')
  and l.content_version in ('luau-2026-09-v1', 'posn-2026-09-v1')
 on conflict (org_id, class_id, lesson_id) do update set state = excluded.state, open_at = null;
end $preview$;
