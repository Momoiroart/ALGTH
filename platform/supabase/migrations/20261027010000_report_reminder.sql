-- Card 13 (Owner deck answer, 26 October 2026): Copy reminder. An admin copies a reminder for one teacher whose reports
-- are not written and pastes it by hand into their own chat with that teacher; the app sends nothing. Only the facts in
-- the proposed DATA_RULES 5a leave: the count and, for the oldest 20, the class code and the meeting's start. No names
-- (a class name can hold a pupil's), no comments. Each call is audited with the counts only, never the text.
-- Off by default: ops_settings.report_reminder_enabled is owner SQL only, like imports_enabled.
--   enable:  update public.ops_settings set report_reminder_enabled = true, updated_at = now() where org_id = '<school>';
--   disable: update public.ops_settings set report_reminder_enabled = false, updated_at = now() where org_id = '<school>';
alter table public.ops_settings add column report_reminder_enabled boolean not null default false;

-- Admin: the teacher's started, scheduled meetings with no report beyond a plain draft (the Reports "Not written" rule),
-- oldest first. Refuses anyone but an admin of the school (42501), everyone while the switch is off (55000), and a
-- teacher outside the admin's school (22023).
create function public.report_reminder(p_teacher uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); n integer; v_lines jsonb;
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if not exists(select 1 from public.ops_settings where org_id=v_org and report_reminder_enabled) then
  raise exception 'Reminder off' using errcode='55000'; end if;
 if p_teacher is null or not exists(select 1 from public.profiles where org_id=v_org and id=p_teacher) then
  raise exception 'Invalid teacher' using errcode='22023'; end if;
 with m as (
  select s.id,s.starts_at,c.code from public.sessions s join public.classes c on c.org_id=s.org_id and c.id=s.class_id
  where s.org_id=v_org and s.teacher_id=p_teacher and s.status='scheduled' and s.starts_at<=now()
   and not exists(select 1 from public.teaching_logs l where l.org_id=s.org_id and l.session_id=s.id and l.author_id=s.teacher_id
    and (l.status<>'draft' or l.review_reason is not null)))
 select (select count(*)::integer from m),
  coalesce((select jsonb_agg(jsonb_build_object('code',t.code,'starts_at',t.starts_at) order by t.starts_at,t.id)
   from (select * from m order by starts_at,id limit 20) t),'[]')
 into n,v_lines;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'report_reminder.copied','profiles',p_teacher::text,
   jsonb_build_object('count',n,'lines',jsonb_array_length(v_lines)));
 return jsonb_build_object('total',n,'lines',v_lines);
end $$;
revoke all on function public.report_reminder(uuid) from public,anon,authenticated,service_role;
grant execute on function public.report_reminder(uuid) to authenticated;
