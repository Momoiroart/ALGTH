-- Teachers set lesson access only in their own classes that are not waiting for admin review, matching the
-- operations UI (lesson access locked on a pending urgent class) and the account functions' reset/invite
-- scope. teacher_manages_roster() (061000) means "teaches this class and it is not waiting for review";
-- since 072000 it no longer grants any roster change. Admins are unchanged; reads (access_read) are unchanged.
drop policy access_manage on public.class_lesson_access;
create policy access_manage on public.class_lesson_access for all to authenticated
 using (org_id=public.current_org() and (public.has_role('admin') or public.teacher_manages_roster(class_id)))
 with check (org_id=public.current_org() and (public.has_role('admin') or public.teacher_manages_roster(class_id)));
