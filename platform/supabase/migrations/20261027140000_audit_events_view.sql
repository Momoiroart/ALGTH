-- Step 6 (Owner deck card a6-audit): the new admin audit page reads this view.
-- It adds a subject for the subject buttons and marks rows where someone only
-- opened a list, so the page hides them in the database read. Nothing about
-- what is recorded changes; audit_log stays the one append-only table.
-- security_invoker keeps audit_log's admin-only, own-school row rule in force.
-- Contact reveals (registration.contact_revealed) and slip views
-- (payment_slip.viewed) are not list views, so they always show.
create view public.audit_events with (security_invoker = true) as
select a.id, a.org_id, a.created_at, a.actor_id, a.action, a.entity, a.entity_id, a.detail,
  case
    when split_part(a.action, '.', 1) = 'lesson_access' or a.action = 'class.lesson_access_bulk_set'
      or a.entity = 'class_lesson_access' then 'lessons'
    when a.action in ('teaching_log.pay_recalculated', 'teaching_log.mixed_pay_allocated',
      'operational_course.pay_defaults_changed', 'session.pay_courses_changed')
      or a.entity in ('pay_rates', 'pay_periods') then 'pay'
    when split_part(a.action, '.', 1) in ('teaching_log', 'report_reminder') or a.entity = 'teaching_logs' then 'reports'
    when split_part(a.action, '.', 1) in ('registration', 'parent', 'fee', 'payment_slip') then 'families'
    when split_part(a.action, '.', 1) in ('account', 'staff', 'person') or a.entity = 'profiles' then 'accounts'
    when split_part(a.action, '.', 1) in ('class', 'class_course', 'class_member', 'class_operational_course',
      'session', 'sessions', 'room', 'algth', 'schedule')
      or a.entity in ('classes', 'sessions', 'rooms') then 'classes'
    else 'other'
  end as subject,
  -- payment_slip.listed(_own), registration.listed, fee.charges_listed, fee.round_listed and any later *_listed.
  a.action ~ '\.([a-z_]+_)?listed(_own)?$' as list_view
from public.audit_log a;

revoke all on public.audit_events from public, anon, authenticated, service_role;
grant select on public.audit_events to authenticated, service_role;
