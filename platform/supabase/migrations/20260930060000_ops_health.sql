-- Health check (Relief R16, MIGRATION_PLAN r2 section 8.6): the counts an admin reads each morning and evening for
-- the two weeks after the switch, through `node scripts/migration/cli.ts health`. Counts only: no name, address,
-- comment or other row value leaves the function (K21), so the block can go to the team as it is. Keys that end in
-- _must_be_0 are invariants; the others are work for the admin (chase a report, approve, extend a schedule).
-- How the plan's list maps to the keys:
-- - Pending and late reports: reports_waiting, reports_waiting_over_48h, reports_returned.
-- - Failed saves: the server never sees a save that failed in the browser. The nearest count it has is a draft that
--   nobody sent for 48 hours (reports_draft_over_48h), which is also what a failed submit leaves behind.
--   Returned reports and drafts of a cancelled meeting are left out: nobody can clear them (Claude 30 Sep 03:13 P2).
--   So are those of a paused author (Claude 05:07 P3): their meetings still count below until someone reports them.
-- - Sessions unreported after 48 h: scheduled meetings from the cutover line T that ended over 48 h ago without a
--   submitted or approved report. Meetings before T are reported on the old form and never count.
-- - Teachers not yet signed in: teachers_never_signed_in, next to teachers_active.
-- - Open clashes: sessions_room_free and sessions_teacher_free make a double booking impossible, so the count is
--   what a clash leaves behind, an active weekly class that runs through the next 7 days without a meeting in them
--   (often a week the generator skipped). classes_sessions_end_within_14d shows the classes that have started or
--   start within 14 days whose generated weeks run out within 14 days while the class goes on (week 1 generates
--   4 weeks, to Mon 2 Nov), before they do. A class that has ended does not count, and a cancelled meeting still marks
--   how far the weeks were generated (Claude 05:07 P3). Ended classes should be archived. A week skipped for a closure
--   day can still show here.
-- - Orphans: no-login Auth users without a profile after 1 hour (server-wide: an orphan has no school), roster pupils
--   in no class, and no-login accounts that lost their K12 shape (for example unbanned).
-- - Switches still off: pay locks and imports, counted by their effect (no ops_settings row = on), and no migration
--   run left open.

create function public.ops_health() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); v_settings public.ops_settings;
 v_now timestamptz := now(); v_today date := public.bangkok_date(now()); v jsonb;
begin
 select * into v_settings from public.ops_settings s where s.org_id=v_org;
 with logs as (select l.id, l.session_id, l.status, l.submitted_at, l.updated_at, s.status as session_status, a.status as author_status
   from public.teaching_logs l left join public.sessions s on s.id=l.session_id and s.org_id=l.org_id
   left join public.profiles a on a.id=l.author_id and a.org_id=l.org_id where l.org_id=v_org),
  teachers as (select p.id from public.profiles p where p.org_id=v_org and p.status='active'
   and exists(select 1 from public.user_roles r where r.user_id=p.id and r.org_id=p.org_id and r.role='teacher')),
  weekly as (select c.id, c.starts_on, c.ends_on from public.classes c
   where c.org_id=v_org and c.status='active' and c.weekly_pattern<>'[]'::jsonb),
  roster as (select p.id from public.profiles p where p.org_id=v_org and p.status='roster_only')
 select jsonb_build_object(
  'reports_waiting', (select count(*) from logs where logs.status='submitted'),
  'reports_waiting_over_48h', (select count(*) from logs where logs.status='submitted' and logs.submitted_at<v_now-interval '48 hours'),
  'reports_returned', (select count(*) from logs where logs.status='rejected' and logs.session_status is distinct from 'cancelled'
    and logs.author_status is distinct from 'frozen'),
  'reports_draft_over_48h', (select count(*) from logs where logs.status='draft' and logs.updated_at<v_now-interval '48 hours'
    and logs.session_status is distinct from 'cancelled' and logs.author_status is distinct from 'frozen'),
  'sessions_unreported_over_48h', (select count(*) from public.sessions s where s.org_id=v_org and s.status='scheduled'
    and s.ends_at<v_now-interval '48 hours' and (v_settings.cutover_at is null or s.starts_at>=v_settings.cutover_at)
    and not exists(select 1 from logs where logs.session_id=s.id and logs.status in ('submitted','approved'))),
  'teachers_active', (select count(*) from teachers),
  'teachers_never_signed_in', (select count(*) from teachers t join auth.users u on u.id=t.id where u.last_sign_in_at is null),
  'classes_without_session_next_7d', (select count(*) from weekly c
    where (c.starts_on is null or c.starts_on<=v_today) and (c.ends_on is null or c.ends_on>=v_today+6)
    and not exists(select 1 from public.sessions s where s.org_id=v_org and s.class_id=c.id and s.status='scheduled'
     and s.starts_at>=v_now and s.starts_at<v_now+interval '7 days')),
  'classes_sessions_end_within_14d', (select count(*) from weekly c
    cross join lateral (select max(s.starts_at) as last_start from public.sessions s
     where s.org_id=v_org and s.class_id=c.id and s.status in ('scheduled','cancelled')) m
    where (c.starts_on is null or c.starts_on<=v_today+14) and (c.ends_on is null or c.ends_on>=v_today)
    and coalesce(m.last_start,'-infinity'::timestamptz)<v_now+interval '14 days'
    -- The class would meet again after its last generated meeting: that meeting is not in its final week.
    and (c.ends_on is null or c.ends_on>=coalesce(public.bangkok_date(m.last_start),v_today)+7)),
  'roster_pupils_without_class', (select count(*) from roster
    where not exists(select 1 from public.class_members m where m.org_id=v_org and m.student_id=roster.id)),
  'nologin_bad_account_must_be_0', (select count(*) from roster where not public.is_nologin_auth_user(roster.id)),
  'nologin_orphans_must_be_0', (select count(*) from auth.users u
    where right(lower(u.email),length(public.nologin_email_domain())+1)='@'||public.nologin_email_domain()
    and u.created_at<v_now-interval '1 hour' and not exists(select 1 from public.profiles p where p.id=u.id)),
  'migration_runs_open_must_be_0', (select count(*) from import_private.migration_runs r where r.org_id=v_org and r.status='open'),
  'pay_locks_enabled_must_be_0', case when coalesce(v_settings.pay_locks_enabled,true) then 1 else 0 end,
  'imports_enabled_must_be_0', case when coalesce(v_settings.imports_enabled,true) then 1 else 0 end
 ) into v;
 return v;
end $$;

revoke all on function public.ops_health() from public, anon, authenticated, service_role;
grant execute on function public.ops_health() to authenticated;
