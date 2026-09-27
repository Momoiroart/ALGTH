-- Class pause (agreed with GPT 28 Sep 01:32). A paused class is a timetable state (holiday, break,
-- waiting for a teacher): students, parents and the teacher keep exactly the access they have when
-- the class is active, so practice at home continues. Only archiving removes a class from learners.
-- Blocking NEW sessions for a paused class is GPT's (sessions); existing sessions are left alone.
-- Each function below is the previous definition with "active" widened to "active or paused".
alter table public.classes drop constraint classes_status_check;
alter table public.classes add constraint classes_status_check check (status in ('active','paused','archived'));

create or replace function public.teaches_class(p_class uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select public.has_role('teacher') and exists(select 1 from public.classes c where c.id=p_class and c.org_id=public.current_org() and c.teacher_id=auth.uid() and c.status in ('active','paused'))
$$;

create or replace function public.can_view_class(p_class uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.classes c where c.id=p_class and c.org_id=public.current_org()) and
 (public.has_role('admin') or public.teaches_class(p_class) or exists(select 1 from public.class_members m join public.classes c on c.id=m.class_id where m.class_id=p_class and m.org_id=public.current_org() and c.status in ('active','paused') and ((public.has_role('student') and m.student_id=auth.uid()) or public.is_guardian_of(m.student_id))))
$$;

create or replace function public.can_view_lesson(p_lesson uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.lessons l where l.id=p_lesson and l.org_id=public.current_org() and
 (public.has_role('admin') or exists(select 1 from public.class_courses cc where cc.course_id=l.course_id and cc.org_id=l.org_id and public.teaches_class(cc.class_id)) or
 exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes c on c.id=a.class_id
 where a.lesson_id=l.id and a.org_id=l.org_id and c.status in ('active','paused') and a.state='open' and (a.open_at is null or a.open_at<=now()) and ((public.has_role('student') and m.student_id=auth.uid()) or public.is_guardian_of(m.student_id)))))
$$;

create or replace function public.provision_student_record(p_actor uuid,p_class uuid,p_user uuid,p_username text,p_name text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid; v_teacher uuid;
begin
 select c.org_id,c.teacher_id into v_org,v_teacher from public.classes c where c.id=p_class and c.status in ('active','paused') for share;
 if v_org is null or not exists(select 1 from public.profiles p join public.user_roles r on r.user_id=p.id and r.org_id=p.org_id
  where p.id=p_actor and p.org_id=v_org and p.status='active' and (r.role='admin' or (r.role='teacher' and v_teacher=p_actor))) then
  raise exception 'Class access denied' using errcode='42501'; end if;
 insert into public.profiles(id,org_id,display_name) values(p_user,v_org,p_name);
 insert into public.student_profiles(user_id,org_id,username) values(p_user,v_org,p_username);
 insert into public.user_roles(user_id,org_id,role) values(p_user,v_org,'student');
 insert into public.class_members(org_id,class_id,student_id) values(v_org,p_class,p_user);
end $$;

create or replace function public.require_learning_lesson(p_lesson_id uuid) returns public.lessons language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.lessons; begin
 if not public.has_role('student') or not exists(select 1 from public.student_profiles where user_id=auth.uid() and not must_change_password and onboarding_complete) or not exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes c on c.id=a.class_id where a.lesson_id=p_lesson_id and a.org_id=public.current_org() and m.student_id=auth.uid() and c.status in ('active','paused') and a.state='open' and (a.open_at is null or a.open_at<=now())) then raise exception 'Lesson unavailable' using errcode='42501'; end if;
 select * into l from public.lessons where id=p_lesson_id and org_id=public.current_org();
 if not found then raise exception 'Lesson unavailable' using errcode='42501'; end if;
 return l; end $$;

create or replace function public.get_my_course_map() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(row_to_json(t) order by t.course_slug,t.sort_order,t.class_id),'[]'::jsonb) from (
 select l.id,l.slug,l.title,l.kind,l.course_id,c.slug course_slug,l.module_id,l.sort_order,l.content_version,l.check_ids,a.class_id,
 case when bool_or(a.state='open' and (a.open_at is null or a.open_at<=now())) then 'open' else 'locked' end access_state
 from public.lessons l join public.courses c on c.id=l.course_id join public.class_lesson_access a on a.lesson_id=l.id and a.org_id=l.org_id join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes cl on cl.id=a.class_id join public.class_courses cc on cc.class_id=a.class_id and cc.course_id=l.course_id join public.course_versions v on v.id=cc.version_id
 where public.has_role('student') and l.org_id=public.current_org() and m.student_id=auth.uid() and cl.status in ('active','paused') and c.published and v.published and a.state<>'hidden'
 group by l.id,c.slug,a.class_id
 ) t
$$;
