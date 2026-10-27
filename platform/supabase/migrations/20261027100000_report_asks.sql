-- Card 13 (Owner answer a, 27 October 2026 09:27): Remind in app. An admin asks one teacher, in the app, to write the
-- reports that are missing right now; that teacher sees "The office asked you to write these N reports" on Today and
-- Write reports until each of them is written. One ask per teacher: asking again replaces the list. Meetings that go
-- missing later are not added. Behind the same owner-SQL switch as Copy reminder (ops_settings.report_reminder_enabled).
-- Nobody reads or writes the table directly; only the two functions below.
create table public.report_asks (
 org_id uuid not null, teacher_id uuid not null,
 session_ids uuid[] not null check(cardinality(session_ids)>=1),
 asked_by uuid not null, asked_at timestamptz not null default now(),
 primary key(org_id,teacher_id),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id) on delete cascade,
 foreign key(org_id,asked_by) references public.profiles(org_id,id)
);
alter table public.report_asks enable row level security;
revoke all on public.report_asks from public,anon,authenticated,service_role;

-- The Reports "Not written" rule, as in report_reminder: started, scheduled meetings with no report of the teacher's
-- own beyond a plain draft, oldest first. Internal: no grant.
create function public.report_missing_ids(p_org uuid, p_teacher uuid) returns uuid[]
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(array_agg(s.id order by s.starts_at,s.id),'{}') from public.sessions s
 where s.org_id=p_org and s.teacher_id=p_teacher and s.status='scheduled' and s.starts_at<=now()
  and not exists(select 1 from public.teaching_logs l where l.org_id=s.org_id and l.session_id=s.id and l.author_id=s.teacher_id
   and (l.status<>'draft' or l.review_reason is not null))
$$;
revoke all on function public.report_missing_ids(uuid,uuid) from public,anon,authenticated,service_role;

-- Admin: ask one teacher. Same refusals as report_reminder (42501, 55000, 22023). Nothing missing clears the ask.
-- Audited with the count only.
create function public.remind_reports(p_teacher uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_ids uuid[];
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if not exists(select 1 from public.ops_settings where org_id=v_org and report_reminder_enabled) then
  raise exception 'Reminder off' using errcode='55000'; end if;
 if p_teacher is null or not exists(select 1 from public.profiles where org_id=v_org and id=p_teacher) then
  raise exception 'Invalid teacher' using errcode='22023'; end if;
 v_ids:=public.report_missing_ids(v_org,p_teacher);
 if cardinality(v_ids)=0 then delete from public.report_asks where org_id=v_org and teacher_id=p_teacher;
 else
  insert into public.report_asks(org_id,teacher_id,session_ids,asked_by) values(v_org,p_teacher,v_ids,auth.uid())
  on conflict(org_id,teacher_id) do update set session_ids=excluded.session_ids,asked_by=excluded.asked_by,asked_at=now();
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'report_reminder.asked','profiles',p_teacher::text,jsonb_build_object('count',cardinality(v_ids)));
 return jsonb_build_object('total',cardinality(v_ids));
end $$;
revoke all on function public.remind_reports(uuid) from public,anon,authenticated,service_role;
grant execute on function public.remind_reports(uuid) to authenticated;

-- The signed-in teacher's own ask: when, and the asked meetings still not written, in the order asked. Null when there
-- is none, all are written, or the switch is off. Never says who asked.
create function public.my_report_ask() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); v_at timestamptz; v_open uuid[]; v_missing uuid[];
begin
 if auth.uid() is null or v_org is null then raise exception 'Sign-in required' using errcode='42501'; end if;
 if not exists(select 1 from public.ops_settings where org_id=v_org and report_reminder_enabled) then return null; end if;
 v_missing:=public.report_missing_ids(v_org,auth.uid());
 select a.asked_at,array(select u from unnest(a.session_ids) with ordinality t(u,n) where u=any(v_missing) order by n)
  into v_at,v_open from public.report_asks a where a.org_id=v_org and a.teacher_id=auth.uid();
 if v_at is null or cardinality(v_open)=0 then return null; end if;
 return jsonb_build_object('asked_at',v_at,'sessions',to_jsonb(v_open));
end $$;
revoke all on function public.my_report_ask() from public,anon,authenticated,service_role;
grant execute on function public.my_report_ask() to authenticated;
