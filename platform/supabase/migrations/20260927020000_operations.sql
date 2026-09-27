-- Phase 6 operations: rooms, sessions, teaching logs, attendance, pay and audit.
-- Pay rules follow docs/AUDIT.md section 5.1 (SalaryRevision) and must stay in
-- step with packages/pay. Writes go through the functions below; clients get
-- read access only, filtered by RLS.
create extension if not exists btree_gist with schema extensions;

create table public.rooms (
 id uuid primary key default gen_random_uuid(), org_id uuid not null references public.orgs(id),
 name text not null check(length(btrim(name)) between 1 and 60),
 branch text not null default '' check(length(branch)<=60),
 capacity integer not null default 8 check(capacity between 1 and 200),
 active boolean not null default true,
 unique(org_id,id), unique(org_id,name)
);

create table public.sessions (
 id uuid primary key default gen_random_uuid(), org_id uuid not null,
 class_id uuid not null, room_id uuid, teacher_id uuid not null,
 starts_at timestamptz not null, ends_at timestamptz not null,
 kind text not null default 'weekly' check(kind in ('private','group','weekly','intensive','intro','makeup','catchup')),
 pay_kind text not null default 'regular' check(pay_kind in ('regular','IL','CUD')),
 course_levels text[] not null default '{}' check(cardinality(course_levels)<=4),
 status text not null default 'scheduled' check(status in ('scheduled','cancelled')),
 cancel_reason text check(length(cancel_reason)<=500),
 created_at timestamptz not null default now(),
 unique(org_id,id),
 foreign key(org_id,class_id) references public.classes(org_id,id) on delete cascade,
 foreign key(org_id,room_id) references public.rooms(org_id,id),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id),
 check(ends_at>starts_at and ends_at-starts_at<=interval '8 hours'),
 check(status='cancelled' or cancel_reason is null),
 -- No double-booked rooms or teachers (PLAN, Data model rule 1).
 constraint sessions_room_free exclude using gist(room_id with =, tstzrange(starts_at,ends_at) with &&) where (status<>'cancelled'),
 constraint sessions_teacher_free exclude using gist(teacher_id with =, tstzrange(starts_at,ends_at) with &&) where (status<>'cancelled')
);
create index sessions_class on public.sessions(org_id,class_id,starts_at);
create index sessions_teacher on public.sessions(org_id,teacher_id,starts_at);

create table public.pay_rates (
 id uuid primary key default gen_random_uuid(), org_id uuid not null references public.orgs(id),
 pay_kind text not null check(pay_kind in ('regular','IL','CUD')),
 course_level text not null default '' check(course_level ~ '^[a-z0-9-]*$' and length(course_level)<=40),
 amount numeric(10,2) not null check(amount>0), per_minutes integer not null check(per_minutes in (60,90)),
 valid_from date not null, confirmed_by uuid, confirmed_at timestamptz,
 created_at timestamptz not null default now(),
 unique(org_id,pay_kind,course_level,valid_from),
 check(pay_kind='regular' or course_level=''), check(pay_kind<>'regular' or course_level<>''),
 check((confirmed_by is null)=(confirmed_at is null)),
 foreign key(org_id,confirmed_by) references public.profiles(org_id,id)
);

create table public.pay_periods (
 org_id uuid not null references public.orgs(id), start_date date not null, end_date date not null, payday date not null,
 locked_by uuid, locked_at timestamptz,
 primary key(org_id,start_date), check(extract(day from start_date) in (1,16) and end_date>=start_date),
 foreign key(org_id,locked_by) references public.profiles(org_id,id)
);

create table public.teaching_logs (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, session_id uuid, author_id uuid not null,
 lessons text[] not null default '{}' check(cardinality(lessons)<=20),
 guests integer not null default 0 check(guests between 0 and 50),
 present integer not null default 0 check(present between 0 and 200), total integer not null default 0 check(total between 0 and 200),
 english boolean not null default false, is_ta boolean not null default false,
 note text not null default '' check(length(note)<=4000),
 status text not null default 'draft' check(status in ('draft','submitted','approved','rejected','imported')),
 review_reason text check(length(review_reason)<=1000),
 submitted_at timestamptz, reviewed_by uuid, reviewed_at timestamptz,
 payable boolean not null default false, pay_amount numeric(10,2), pay_detail jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(org_id,id), unique(session_id,author_id),
 foreign key(org_id,session_id) references public.sessions(org_id,id),
 foreign key(org_id,author_id) references public.profiles(org_id,id),
 foreign key(org_id,reviewed_by) references public.profiles(org_id,id),
 check(present<=total or total=0),
 -- History imported from the feedback form is never paid again.
 check(status<>'imported' or not payable),
 check(status='imported' or session_id is not null),
 check(not payable or status='approved')
);
create index teaching_logs_status on public.teaching_logs(org_id,status);

create table public.attendance (
 org_id uuid not null, log_id uuid not null, student_id uuid not null,
 present boolean not null, comment text not null default '' check(length(comment)<=1000),
 primary key(log_id,student_id),
 foreign key(org_id,log_id) references public.teaching_logs(org_id,id) on delete cascade,
 foreign key(org_id,student_id) references public.student_profiles(org_id,user_id) on delete cascade
);

create table public.payouts (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, period_start date not null, teacher_id uuid not null,
 amount numeric(12,2) not null check(amount>=0), log_count integer not null check(log_count>=0),
 created_at timestamptz not null default now(), unique(org_id,period_start,teacher_id),
 foreign key(org_id,period_start) references public.pay_periods(org_id,start_date),
 foreign key(org_id,teacher_id) references public.profiles(org_id,id)
);

-- Pay rules. Keep in step with packages/pay/src/index.ts.
create function public.bangkok_date(p_at timestamptz) returns date language sql immutable set search_path=pg_catalog as $$
 select (p_at at time zone 'Asia/Bangkok')::date
$$;
create function public.pay_period_for(p_date date) returns table(start_date date,end_date date,payday date) language sql immutable set search_path=pg_catalog as $$
 select case when extract(day from p_date)<=15 then date_trunc('month',p_date)::date else (date_trunc('month',p_date)+interval '15 days')::date end,
 case when extract(day from p_date)<=15 then (date_trunc('month',p_date)+interval '14 days')::date else (date_trunc('month',p_date)+interval '1 month - 1 day')::date end,
 case when extract(day from p_date)<=15 then (date_trunc('month',p_date)+interval '15 days')::date else (date_trunc('month',p_date)+interval '1 month')::date end
$$;
create function public.compute_session_pay(p_org uuid,p_pay_kind text,p_levels text[],p_minutes integer,p_present integer,p_english boolean,p_ta boolean,p_status text,p_date date,p_today date)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare reasons text[]:=array[]::text[]; rate record; bonuses numeric; amount numeric:=0;
begin
 if p_status='imported' then reasons:=array_append(reasons,'imported-history'); elsif p_status='review' then reasons:=array_append(reasons,'needs-review'); elsif p_status<>'taught' then reasons:=array_append(reasons,'not-taught'); end if;
 if p_status='taught' and p_date>p_today then reasons:=array_append(reasons,'future-date'); end if;
 if coalesce(p_present,0)<=0 then reasons:=array_append(reasons,'no-attendance'); end if;
 if p_pay_kind='IL' and p_minutes<>60 then reasons:=array_append(reasons,'il-duration'); end if;
 if p_minutes is null or p_minutes<=0 then reasons:=array_append(reasons,'invalid-duration'); end if;
 -- Highest confirmed rate in effect on the teaching date; mixed courses do not add up.
 select r.amount,r.per_minutes,r.id into rate from public.pay_rates r
 where r.org_id=p_org and r.pay_kind=p_pay_kind and r.confirmed_at is not null and r.valid_from<=p_date
 and (p_pay_kind<>'regular' or r.course_level=any(p_levels))
 and r.valid_from=(select max(x.valid_from) from public.pay_rates x where x.org_id=r.org_id and x.pay_kind=r.pay_kind and x.course_level=r.course_level and x.confirmed_at is not null and x.valid_from<=p_date)
 order by r.amount desc limit 1;
 if rate.amount is null then reasons:=array_append(reasons,'no-rate'); end if;
 if rate.amount is not null and p_minutes>0 then
  bonuses:=case when p_pay_kind='CUD' then 0 else (case when p_present>=3 then 100 else 0 end)+(case when p_english then 100 else 0 end) end;
  amount:=round((rate.amount+bonuses)*p_minutes/rate.per_minutes*(case when p_ta then 0.5 else 1 end),2);
 end if;
 return jsonb_build_object('amount',amount,'eligible',cardinality(reasons)=0,'reasons',to_jsonb(reasons),'rate_id',rate.id,'rate',rate.amount,'per_minutes',rate.per_minutes);
end $$;

-- Audit trail for access, accounts, rates, schedules and approvals.
create function public.write_audit() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare r jsonb:=to_jsonb(coalesce(new,old)); o jsonb:=case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
begin
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values((r->>'org_id')::uuid,auth.uid(),lower(tg_op),tg_table_name,coalesce(r->>'id',r->>'lesson_id',r->>'start_date',r->>'user_id',''),
  jsonb_strip_nulls(jsonb_build_object('before',case when tg_table_name='profiles' then o->'status' when tg_table_name='teaching_logs' then o->'status' when tg_table_name='class_lesson_access' then o->'state' end,
  'after',case when tg_op='DELETE' then null when tg_table_name='profiles' then r->'status' when tg_table_name='teaching_logs' then r->'status' when tg_table_name='class_lesson_access' then r->'state' when tg_table_name='pay_rates' then jsonb_build_object('amount',r->'amount','confirmed',r->'confirmed_at') when tg_table_name='sessions' then jsonb_build_object('status',r->'status','starts_at',r->'starts_at','room_id',r->'room_id') end)));
 return null;
end $$;
create trigger audit_rates after insert or update or delete on public.pay_rates for each row execute function public.write_audit();
create trigger audit_sessions after insert or update or delete on public.sessions for each row execute function public.write_audit();
create trigger audit_log_status after update of status on public.teaching_logs for each row when (old.status is distinct from new.status) execute function public.write_audit();
create trigger audit_periods after update of locked_at on public.pay_periods for each row execute function public.write_audit();

-- Row level security: read-only for clients.
alter table public.rooms enable row level security;
alter table public.sessions enable row level security;
alter table public.pay_rates enable row level security;
alter table public.pay_periods enable row level security;
alter table public.teaching_logs enable row level security;
alter table public.attendance enable row level security;
alter table public.payouts enable row level security;

create policy room_read on public.rooms for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or public.has_role('teacher') or exists(select 1 from public.sessions s where s.room_id=rooms.id and public.can_view_class(s.class_id))));
create policy room_admin on public.rooms for all to authenticated using(public.has_role('admin',org_id)) with check(public.has_role('admin',org_id));
create policy session_read on public.sessions for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or teacher_id=auth.uid() or public.can_view_class(class_id)));
create policy rate_read on public.pay_rates for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or public.has_role('teacher')));
create policy period_read on public.pay_periods for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or public.has_role('teacher')));
create policy log_read on public.teaching_logs for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or (author_id=auth.uid() and public.has_role('teacher'))));
create policy attendance_read on public.attendance for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or exists(select 1 from public.teaching_logs l where l.id=attendance.log_id and l.author_id=auth.uid() and public.has_role('teacher'))));
create policy payout_read on public.payouts for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or (teacher_id=auth.uid() and public.has_role('teacher'))));

revoke all on public.rooms,public.sessions,public.pay_rates,public.pay_periods,public.teaching_logs,public.attendance,public.payouts from anon,authenticated;
grant select on public.rooms,public.sessions,public.pay_rates,public.pay_periods,public.teaching_logs,public.attendance,public.payouts to authenticated;
grant insert,update on public.rooms to authenticated;
grant all on public.rooms,public.sessions,public.pay_rates,public.pay_periods,public.teaching_logs,public.attendance,public.payouts to service_role;

-- Serialize all log writes and period closing on the same org/period key.
create function public.require_open_pay_period(p_org uuid,p_at timestamptz) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare period_start date;
begin
 select start_date into period_start from public.pay_period_for(public.bangkok_date(p_at));
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||':'||period_start::text,0));
 if exists(select 1 from public.pay_periods where org_id=p_org and start_date=period_start and locked_at is not null)
 then raise exception 'Pay period is locked' using errcode='42501'; end if;
end $$;
revoke all on function public.require_open_pay_period(uuid,timestamptz) from public,anon,authenticated;

-- Scheduling (admin). A weekly pattern expands to independent rows in one
-- transaction; any overlap rejects the whole batch.
create function public.schedule_sessions(p_class uuid,p_room uuid,p_teacher uuid,p_first_start timestamptz,p_minutes integer,p_weeks integer,
 p_kind text default 'weekly',p_pay_kind text default 'regular',p_course_levels text[] default '{}')
returns setof public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare c public.classes; t uuid:=coalesce(p_teacher,(select teacher_id from public.classes where id=p_class));
begin
 select * into c from public.classes where id=p_class and org_id=public.current_org() and status='active';
 if c.id is null or not public.has_role('admin') then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_first_start is null or p_minutes is null or p_minutes not between 15 and 480 or p_weeks is null or p_weeks not between 1 and 52 then raise exception 'Invalid schedule' using errcode='22023'; end if;
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 return query insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
 select c.org_id,c.id,p_room,t,p_first_start+(w*interval '7 days'),p_first_start+(w*interval '7 days')+(p_minutes*interval '1 minute'),p_kind,p_pay_kind,coalesce(p_course_levels,'{}')
 from generate_series(0,p_weeks-1) w returning *;
end $$;

create function public.update_session(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,coalesce(p_starts_at,s.starts_at));
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id and p.org_id=r.org_id
 where r.user_id=coalesce(p_teacher,s.teacher_id) and r.org_id=s.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=s.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 update public.sessions set starts_at=coalesce(p_starts_at,starts_at),ends_at=coalesce(p_ends_at,ends_at),room_id=p_room,teacher_id=coalesce(p_teacher,teacher_id)
 where id=p_id and org_id=public.current_org() returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 return s;
end $$;

create function public.cancel_session(p_id uuid,p_reason text) returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 if p_reason is null or length(btrim(p_reason)) not between 1 and 500 then raise exception 'Reason required' using errcode='22023'; end if;
 select * into s from public.sessions where id=p_id and org_id=public.current_org() for update;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if exists(select 1 from public.teaching_logs where session_id=p_id and status in ('submitted','approved')) then raise exception 'Session has a submitted log' using errcode='42501'; end if;
 update public.sessions set status='cancelled',cancel_reason=btrim(p_reason) where id=p_id and org_id=public.current_org() and status='scheduled' returning * into s;
 if s.id is null then raise exception 'Session unavailable' using errcode='42501'; end if;
 return s;
end $$;

-- Teaching logs (teacher). Editable while draft or rejected.
create function public.save_teaching_log(p_session uuid,p_lessons text[],p_attendance jsonb,p_guests integer,p_note text,p_english boolean,p_is_ta boolean)
returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs; roster integer; present_count integer;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or (p_is_ta and public.teaches_class(s.class_id))) then raise exception 'Session access denied' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 if s.status<>'scheduled' then raise exception 'Session was cancelled' using errcode='22023'; end if;
 if s.starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_attendance is null or jsonb_typeof(p_attendance)<>'array' or jsonb_array_length(p_attendance)>200 or p_guests is null or p_guests not between 0 and 50
  or p_note is null or length(p_note)>4000 or p_english is null or p_is_ta is null or p_lessons is null or cardinality(p_lessons)>20
  or exists(select 1 from unnest(p_lessons) x where length(x) not between 1 and 80) then raise exception 'Invalid log' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_attendance) a where jsonb_typeof(a->'present') is distinct from 'boolean'
  or not exists(select 1 from public.class_members m where m.class_id=s.class_id and m.student_id::text=a->>'student_id')) then raise exception 'Attendance must list class members' using errcode='22023'; end if;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid() for update;
 if l.id is not null and l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501'; end if;
 select count(*) into roster from public.class_members where class_id=s.class_id;
 select count(distinct a->>'student_id') filter (where (a->>'present')::boolean) into present_count from jsonb_array_elements(p_attendance) a;
 insert into public.teaching_logs(org_id,session_id,author_id,lessons,guests,present,total,english,is_ta,note,status)
 values(s.org_id,s.id,auth.uid(),p_lessons,p_guests,present_count+p_guests,roster+p_guests,p_english,p_is_ta,p_note,'draft')
 on conflict(session_id,author_id) do update set lessons=excluded.lessons,guests=excluded.guests,present=excluded.present,total=excluded.total,english=excluded.english,is_ta=excluded.is_ta,note=excluded.note,status='draft',updated_at=now()
 returning * into l;
 delete from public.attendance where log_id=l.id;
 insert into public.attendance(org_id,log_id,student_id,present,comment)
 select distinct on (a->>'student_id') s.org_id,l.id,(a->>'student_id')::uuid,(a->>'present')::boolean,left(coalesce(a->>'comment',''),1000) from jsonb_array_elements(p_attendance) a;
 return l;
end $$;

create function public.submit_teaching_log(p_log uuid) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions;
begin
 select * into l from public.teaching_logs where id=p_log and author_id=auth.uid() and org_id=public.current_org() and status='draft' and public.has_role('teacher') for update;
 if l.id is null then raise exception 'Only your own draft can be submitted' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id for share;
 perform public.require_open_pay_period(l.org_id,s.starts_at);
 if s.status<>'scheduled' or s.starts_at>now() then raise exception 'Session unavailable for submission' using errcode='22023'; end if;
 update public.teaching_logs set status='submitted',submitted_at=now(),review_reason=null,updated_at=now()
 where id=p_log and author_id=auth.uid() and org_id=public.current_org() and status='draft' and public.has_role('teacher') returning * into l;
 if l.id is null then raise exception 'Only your own draft can be submitted' using errcode='42501'; end if;
 return l;
end $$;

-- Evidence check: suggests, the admin decides (PLAN, Operations).
create function public.teaching_log_evidence(p_log uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; flags text[]:=array[]::text[]; active_present integer; marked_present integer;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org();
 if l.id is null then raise exception 'Log unavailable' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id;
 if s.id is null then flags:=array_append(flags,'no-session'); else
  if s.status='cancelled' then flags:=array_append(flags,'session-cancelled'); end if;
  if s.teacher_id<>l.author_id and not l.is_ta then flags:=array_append(flags,'teacher-not-assigned'); end if;
  if s.starts_at>now() then flags:=array_append(flags,'future-session'); end if;
  select count(*) into marked_present from public.attendance where log_id=l.id and present;
  select count(*) into active_present from public.attendance a where a.log_id=l.id and a.present and exists(select 1 from public.activity_events e where e.org_id=l.org_id and e.student_id=a.student_id and e.kind in ('run','lesson_completed') and e.created_at between s.starts_at-interval '15 minutes' and s.ends_at+interval '15 minutes');
  if l.present>marked_present then flags:=array_append(flags,'unverified-guests'); end if;
  if cardinality(l.lessons)=0 or exists(select 1 from unnest(l.lessons) claimed where not exists(
   select 1 from public.activity_events e join public.lessons lesson on lesson.id=e.lesson_id
   join public.class_courses cc on cc.class_id=s.class_id and cc.course_id=lesson.course_id and cc.org_id=l.org_id
   where e.org_id=l.org_id and e.kind in ('run','lesson_completed')
    and (lesson.id::text=claimed or lesson.slug=claimed)
    and exists(select 1 from public.attendance a where a.log_id=l.id and a.student_id=e.student_id and a.present)
    and e.created_at between s.starts_at-interval '15 minutes' and s.ends_at+interval '15 minutes'))
   then flags:=array_append(flags,'lessons-without-activity'); end if;
  if marked_present>0 and active_present<marked_present then flags:=array_append(flags,'present-without-activity'); end if;
 end if;
 if l.present=0 then flags:=array_append(flags,'no-attendance'); end if;
 return jsonb_build_object('matches',cardinality(flags)=0,'flags',to_jsonb(flags),'marked_present',coalesce(marked_present,0),'active_present',coalesce(active_present,0));
end $$;

-- Approval captures the rate and amount at that moment.
create function public.review_teaching_log(p_log uuid,p_approve boolean,p_reason text default null) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; pay jsonb; d date;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org() and status='submitted' for update;
 if l.id is null then raise exception 'Only submitted logs can be reviewed' using errcode='42501'; end if;
 if l.author_id=auth.uid() then raise exception 'You cannot review your own log' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id;
 d:=public.bangkok_date(s.starts_at);
 perform public.require_open_pay_period(l.org_id,s.starts_at);
 if exists(select 1 from public.pay_periods p where p.org_id=l.org_id and d between p.start_date and p.end_date and p.locked_at is not null) then raise exception 'Pay period is locked' using errcode='42501'; end if;
 if p_approve is null or (not p_approve and (p_reason is null or length(btrim(p_reason)) not between 1 and 1000)) then raise exception 'A reason is required to reject' using errcode='22023'; end if;
 if p_approve then
  pay:=public.compute_session_pay(l.org_id,s.pay_kind,s.course_levels,(extract(epoch from s.ends_at-s.starts_at)/60)::integer,l.present,l.english,l.is_ta,
   case when s.status='cancelled' then 'cancelled' else 'taught' end,d,public.bangkok_date(now()));
  update public.teaching_logs set status='approved',payable=(pay->>'eligible')::boolean,pay_amount=(pay->>'amount')::numeric,pay_detail=pay,review_reason=nullif(btrim(coalesce(p_reason,'')),''),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  where id=l.id returning * into l;
 else
  update public.teaching_logs set status='rejected',payable=false,pay_amount=null,pay_detail=null,review_reason=btrim(p_reason),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  where id=l.id returning * into l;
 end if;
 return l;
end $$;

-- Rates: an admin must confirm each effective-dated rate before it is used.
create function public.confirm_pay_rate(p_rate uuid) returns public.pay_rates language plpgsql security definer set search_path=pg_catalog as $$
declare r public.pay_rates;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 update public.pay_rates set confirmed_by=auth.uid(),confirmed_at=now() where id=p_rate and org_id=public.current_org() and confirmed_at is null returning * into r;
 if r.id is null then raise exception 'Rate unavailable' using errcode='42501'; end if;
 return r;
end $$;

-- Locking a period snapshots each teacher's payable total.
create function public.lock_pay_period(p_date date) returns setof public.payouts language plpgsql security definer set search_path=pg_catalog as $$
declare p record; o uuid:=public.current_org();
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into p from public.pay_period_for(p_date);
 perform pg_advisory_xact_lock(hashtextextended(o::text||':'||p.start_date::text,0));
 if p.end_date>=public.bangkok_date(now()) then raise exception 'Period has not ended' using errcode='22023'; end if;
 if exists(select 1 from public.teaching_logs l join public.sessions s on s.id=l.session_id where l.org_id=o and l.status='submitted' and public.bangkok_date(s.starts_at) between p.start_date and p.end_date) then raise exception 'Review all submitted logs first' using errcode='22023'; end if;
 insert into public.pay_periods(org_id,start_date,end_date,payday) values(o,p.start_date,p.end_date,p.payday) on conflict do nothing;
 update public.pay_periods set locked_by=auth.uid(),locked_at=now() where org_id=o and start_date=p.start_date and locked_at is null;
 if not found then raise exception 'Period already locked' using errcode='42501'; end if;
 return query insert into public.payouts(org_id,period_start,teacher_id,amount,log_count)
 select o,p.start_date,l.author_id,sum(l.pay_amount),count(*) from public.teaching_logs l join public.sessions s on s.id=l.session_id
 where l.org_id=o and l.status='approved' and l.payable and public.bangkok_date(s.starts_at) between p.start_date and p.end_date group by l.author_id returning *;
end $$;

-- Teacher and admin pay summary (estimate from submitted, confirmed after approval).
create function public.my_pay_summary(p_date date default null) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare p record; est numeric:=0; confirmed numeric:=0; taught integer; scheduled integer; r record; pay jsonb;
begin
 if not public.has_role('teacher') then raise exception 'Teacher required' using errcode='42501'; end if;
 select * into p from public.pay_period_for(coalesce(p_date,public.bangkok_date(now())));
 for r in select l.status as log_status,l.payable,l.pay_amount,l.present,l.english,l.is_ta,s.* from public.teaching_logs l join public.sessions s on s.id=l.session_id
  where l.author_id=auth.uid() and l.org_id=public.current_org() and l.status in ('submitted','approved') and public.bangkok_date(s.starts_at) between p.start_date and p.end_date loop
  if r.log_status='approved' then
   if r.payable then confirmed:=confirmed+coalesce(r.pay_amount,0); end if;
  else
   pay:=public.compute_session_pay(r.org_id,r.pay_kind,r.course_levels,(extract(epoch from r.ends_at-r.starts_at)/60)::integer,r.present,r.english,r.is_ta,
    case when r.status='cancelled' then 'cancelled' else 'taught' end,public.bangkok_date(r.starts_at),public.bangkok_date(now()));
   if (pay->>'eligible')::boolean then est:=est+coalesce((pay->>'amount')::numeric,0); end if;
  end if;
 end loop;
 select count(*) filter (where exists(select 1 from public.teaching_logs l where l.session_id=s.id and l.author_id=auth.uid() and l.status in ('submitted','approved'))),count(*) into taught,scheduled
 from public.sessions s where s.teacher_id=auth.uid() and s.org_id=public.current_org() and s.status='scheduled' and public.bangkok_date(s.starts_at) between p.start_date and p.end_date;
 return jsonb_build_object('start',p.start_date,'end',p.end_date,'payday',p.payday,'estimated',est,'confirmed',confirmed,'taught',taught,'scheduled',scheduled);
end $$;

revoke all on function public.compute_session_pay(uuid,text,text[],integer,integer,boolean,boolean,text,date,date),public.write_audit() from public,anon,authenticated;
grant execute on function public.compute_session_pay(uuid,text,text[],integer,integer,boolean,boolean,text,date,date) to service_role;
do $$ declare p record; begin
 for p in select oid::regprocedure signature from pg_proc where pronamespace='public'::regnamespace and proname in
  ('bangkok_date','pay_period_for','schedule_sessions','update_session','cancel_session','save_teaching_log','submit_teaching_log','teaching_log_evidence','review_teaching_log','confirm_pay_rate','lock_pay_period','my_pay_summary') loop
  execute format('revoke all on function %s from public,anon',p.signature); execute format('grant execute on function %s to authenticated,service_role',p.signature);
 end loop;
end $$;
