-- Assign Coding Knight course to preview classes with platform 'ours' and open lesson access. Idempotent.
-- A class can only take a course version that exists in its own org, so both statements are guarded by that check.
-- Without the guard the composite course_versions FK raises on any database that has a second org
-- (local Demo Class B sits in org 2222 while the Coding Knight course lives in org 1111).
insert into public.class_courses(org_id, class_id, course_id, version_id, learning_platform)
select c.org_id, c.id, 'd1000000-0000-4000-8000-000000000009'::uuid, 'd1000000-0000-4000-8000-000000000109'::uuid, c.learning_platform
from public.classes c
where c.learning_platform = 'ours'
  and exists (
    select 1 from public.course_versions cv
    where cv.id = 'd1000000-0000-4000-8000-000000000109'::uuid
      and cv.course_id = 'd1000000-0000-4000-8000-000000000009'::uuid
      and cv.org_id = c.org_id
  )
on conflict (org_id, class_id, course_id) do nothing;

insert into public.class_lesson_access(org_id, class_id, course_id, lesson_id, state)
select c.org_id, c.id, l.course_id, l.id, 'open'
from public.classes c
cross join public.lessons l
where c.learning_platform = 'ours'
  and l.course_id = 'd1000000-0000-4000-8000-000000000009'
  and exists (
    select 1 from public.class_courses cc
    where cc.class_id = c.id
      and cc.course_id = l.course_id
      and cc.org_id = c.org_id
  )
on conflict (org_id, class_id, lesson_id) do update set state = 'open';
