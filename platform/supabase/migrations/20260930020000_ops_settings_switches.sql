-- Ops settings and switches (Relief R6, docs/MIGRATION_PLAN.md 7.1-7.3; contract K18, K21).
--   A public.ops_settings: one row per school (cutover line, imports and pay-lock switches, real-data marker), read by
--     that school's admins, written only by definer code (set_ops_settings) and owner SQL (imports_enabled and the
--     marker are owner SQL only). With NO row (the demo DB, every existing test) every function below behaves exactly
--     as before.
--   B Cutover line: save, submit and unscheduled creation refuse a meeting that starts before cutover_at
--     (create_unscheduled_class_session calls create_unscheduled_session, so it is covered).
--   C Pay locks: lock_pay_period refuses while the school's row has pay_locks_enabled false.
--   D Imports: begin_import_upload refuses while the school's row has imports_enabled false.
--   E Evidence: an algonova class has no activity here, so its logs skip the two activity flags (external_platform).
--   F K18 session generation from classes.weekly_pattern (K4), for service_role, plus the admin wrapper.
-- Error contract (K21): every RAISE has a fixed message and SQLSTATE and never carries a row value.
-- The replaced functions keep their bodies (only the marked lines are new) and, through CREATE OR REPLACE, their grants.

-- A. Settings.
create table public.ops_settings (
 org_id uuid primary key references public.orgs(id),
 cutover_at timestamptz,
 imports_enabled boolean not null default false,
 pay_locks_enabled boolean not null default false,
 real_data_marker text check (real_data_marker in ('real-data','production')),
 updated_by uuid,
 updated_at timestamptz not null default now()
);
alter table public.ops_settings enable row level security;
create policy ops_settings_admin_read on public.ops_settings for select to authenticated
 using (org_id=public.current_org() and public.has_role('admin',org_id));
revoke all on public.ops_settings from public, anon, authenticated, service_role;
grant select on public.ops_settings to authenticated;   -- writes only through set_ops_settings and owner SQL

-- Private: the school's cutover, or NULL (no row, or no cutover set).
create function public.ops_cutover_at(p_org uuid) returns timestamptz
language sql stable security definer set search_path=pg_catalog as $$
 select s.cutover_at from public.ops_settings s where s.org_id=p_org
$$;
-- Private: history before the cutover stays in the old system. A meeting at the cutover instant is allowed.
create function public.require_after_cutover(p_org uuid,p_at timestamptz) returns void
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if p_at<public.ops_cutover_at(p_org) then raise exception 'Meeting before cutover' using errcode='22023'; end if;
end $$;
revoke all on function public.ops_cutover_at(uuid), public.require_after_cutover(uuid,timestamptz)
 from public, anon, authenticated, service_role;

-- Admin: sets the cutover (NULL clears it) and the pay-lock switch of the admin's own school, creating the row on first
-- use. imports_enabled and real_data_marker are never touched here. Audited with the two values only.
create function public.set_ops_settings(p_cutover_at timestamptz,p_pay_locks_enabled boolean) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=public.current_org(); s public.ops_settings;
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_pay_locks_enabled is null then raise exception 'Invalid settings' using errcode='22023'; end if;
 insert into public.ops_settings(org_id,cutover_at,pay_locks_enabled,updated_by,updated_at)
 values(v_org,p_cutover_at,p_pay_locks_enabled,auth.uid(),now())
 on conflict(org_id) do update set cutover_at=excluded.cutover_at,pay_locks_enabled=excluded.pay_locks_enabled,
  updated_by=excluded.updated_by,updated_at=excluded.updated_at
 returning * into s;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
 values(v_org,auth.uid(),'ops.settings_changed','ops_settings',v_org::text,
  jsonb_build_object('cutover_at',s.cutover_at,'pay_locks_enabled',s.pay_locks_enabled));
 return to_jsonb(s);
end $$;
revoke all on function public.set_ops_settings(timestamptz,boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_ops_settings(timestamptz,boolean) to authenticated;

-- B. Cutover line. Bodies as in 20260928011000, 20260927020000 and 20260928050000; the one new line in each is marked.
-- save_teaching_log also holds the roster rows its attendance names (FOR SHARE) until the save commits (Claude 30 Sep
-- 06:12 N1): an admin's removal of such a membership waits for the save, so E7's undo cannot purge the pupil between
-- the membership check and the attendance insert; once the save commits, the attendance row makes the undo refuse.
create or replace function public.save_teaching_log(p_session uuid,p_lessons text[],p_attendance jsonb,p_guests integer,p_note text,p_english boolean,p_is_ta boolean)
returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare s public.sessions; l public.teaching_logs; roster integer; present_count integer;
begin
 select * into s from public.sessions where id=p_session and org_id=public.current_org() for share;
 if s.id is null or not public.has_role('teacher') or not (s.teacher_id=auth.uid() or (p_is_ta and public.teaches_class(s.class_id))) then raise exception 'Session access denied' using errcode='42501'; end if;
 perform public.require_open_pay_period(s.org_id,s.starts_at);
 perform public.require_after_cutover(s.org_id,s.starts_at);   -- new (R6)
 if s.status<>'scheduled' then raise exception 'Session was cancelled' using errcode='22023'; end if;
 if s.starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_attendance is null or jsonb_typeof(p_attendance)<>'array' or jsonb_array_length(p_attendance)>200 or p_guests is null or p_guests not between 0 and 50
  or p_note is null or length(p_note)>4000 or p_english is null or p_is_ta is null or p_lessons is null or cardinality(p_lessons)>20
  or exists(select 1 from unnest(p_lessons) x where length(x) not between 1 and 80) then raise exception 'Invalid log' using errcode='22023'; end if;
 perform 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id
  and m.student_id::text in (select a->>'student_id' from jsonb_array_elements(p_attendance) a) for share;   -- new (Claude 06:12 N1)
 if exists(select 1 from jsonb_array_elements(p_attendance) a where jsonb_typeof(a->'present') is distinct from 'boolean'
  or not exists(select 1 from public.class_members m where m.org_id=s.org_id and m.class_id=s.class_id and m.joined_at<=s.ends_at and m.student_id::text=a->>'student_id')) then raise exception 'Attendance must list class members' using errcode='22023'; end if;
 select * into l from public.teaching_logs where session_id=s.id and author_id=auth.uid() for update;
 if l.id is not null and l.status not in ('draft','rejected') then raise exception 'Log is locked' using errcode='42501'; end if;
 select count(*) into roster from public.class_members where org_id=s.org_id and class_id=s.class_id and joined_at<=s.ends_at;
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

create or replace function public.submit_teaching_log(p_log uuid) returns public.teaching_logs language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions;
begin
 select * into l from public.teaching_logs where id=p_log and author_id=auth.uid() and org_id=public.current_org() and status='draft' and public.has_role('teacher') for update;
 if l.id is null then raise exception 'Only your own draft can be submitted' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id for share;
 perform public.require_open_pay_period(l.org_id,s.starts_at);
 perform public.require_after_cutover(l.org_id,s.starts_at);   -- new (R6)
 if s.status<>'scheduled' or s.starts_at>now() then raise exception 'Session unavailable for submission' using errcode='22023'; end if;
 update public.teaching_logs set status='submitted',submitted_at=now(),review_reason=null,updated_at=now()
 where id=p_log and author_id=auth.uid() and org_id=public.current_org() and status='draft' and public.has_role('teacher') returning * into l;
 if l.id is null then raise exception 'Only your own draft can be submitted' using errcode='42501'; end if;
 return l;
end $$;

create or replace function public.create_unscheduled_session(p_class uuid,p_starts_at timestamptz,p_minutes integer,p_room uuid default null)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes; tpl public.sessions; s public.sessions;
begin
 if me is null or org is null or not public.has_role('teacher',org) then raise exception 'Teacher required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status in ('active','paused') for share;
 if c.id is null or c.teacher_id is distinct from me then raise exception 'Class access denied' using errcode='42501'; end if;
 if p_starts_at is null or p_minutes is null or p_minutes not between 15 and 480 then raise exception 'Invalid session' using errcode='22023'; end if;
 if p_starts_at>now() then raise exception 'Session has not started' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=org and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 perform public.require_open_pay_period(org,p_starts_at);
 perform public.require_after_cutover(org,p_starts_at);   -- new (R6)
 if (select count(*) from public.sessions x where x.org_id=org and x.created_by=me and x.unscheduled and x.created_at>now()-interval '1 day')>=20
 then raise exception 'Too many unscheduled sessions today' using errcode='22023'; end if;
 select * into tpl from public.sessions x where x.org_id=org and x.class_id=c.id and not x.unscheduled order by x.starts_at desc limit 1;
 insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,unscheduled,created_by)
 values(org,c.id,p_room,me,p_starts_at,p_starts_at+p_minutes*interval '1 minute',coalesce(tpl.kind,'group'),coalesce(tpl.pay_kind,'regular'),coalesce(tpl.course_levels,'{}'),true,me)
 returning * into s;
 return s;
end $$;

-- C. Pay-lock switch. Body as in 20260927020000 plus the marked check.
create or replace function public.lock_pay_period(p_date date) returns setof public.payouts language plpgsql security definer set search_path=pg_catalog as $$
declare p record; o uuid:=public.current_org();
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 if exists(select 1 from public.ops_settings x where x.org_id=o and not x.pay_locks_enabled) then raise exception 'Pay locks are off' using errcode='42501'; end if;   -- new (R6)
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

-- D. Imports switch. Body as in 20260929060000 plus the marked check.
create or replace function public.begin_import_upload(p_upload_key uuid,p_source_name text,p_expected_bytes integer,p_source_kind text,
 p_expected_sha256 text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v_org uuid:=import_private.require_admin(); b import_private.import_batches%rowtype;
begin
 if exists(select 1 from public.ops_settings x where x.org_id=v_org and not x.imports_enabled) then   -- new (R6)
  raise exception 'Imports are off' using errcode='42501';
 end if;
 if p_upload_key is null or p_source_kind is distinct from 'teaching_feedback_csv' or p_source_name is null
    or length(p_source_name) not between 1 and 160 or p_expected_bytes is null
    or p_expected_bytes not between 1 and 33554432 or p_expected_sha256 is null
    or p_expected_sha256 !~ '^[0-9a-f]{64}$' then
  raise exception 'Invalid import metadata' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_org::text||':import:'||p_expected_sha256,0));
 insert into import_private.import_batches(org_id,created_by,upload_key,source_kind,source_name,expected_bytes,expected_source_sha256)
 values(v_org,auth.uid(),p_upload_key,p_source_kind,p_source_name,p_expected_bytes,p_expected_sha256)
 on conflict(org_id,upload_key) where status not in ('discarded','purged') do nothing returning * into b;
 if b.id is null then
  select * into b from import_private.import_batches where org_id=v_org and upload_key=p_upload_key
   and status not in ('discarded','purged');
  if b.source_kind<>p_source_kind or b.source_name<>p_source_name or b.expected_bytes<>p_expected_bytes
     or b.expected_source_sha256<>p_expected_sha256 then
   raise exception 'Upload key already used' using errcode='23505';
  end if;
 else
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(v_org,auth.uid(),'import.upload_started','import_batches',b.id::text,
   jsonb_build_object('source_kind',b.source_kind,'expected_bytes',b.expected_bytes,
    'expected_source_sha256',b.expected_source_sha256));
 end if;
 return import_private.batch_json(b.id);
end $$;

-- E. Evidence. Body as in 20260928040000; an algonova class skips the two activity flags, and the result always says
-- whether the class learns on another platform.
create or replace function public.teaching_log_evidence(p_log uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; flags text[]:=array[]::text[]; active_present integer; marked_present integer; v_external boolean:=false;
begin
 if not public.has_role('admin') then raise exception 'Admin required' using errcode='42501'; end if;
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org();
 if l.id is null then raise exception 'Log unavailable' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id;
 if s.id is null then flags:=array_append(flags,'no-session'); else
  v_external:=exists(select 1 from public.classes c where c.id=s.class_id and c.org_id=s.org_id and c.learning_platform='algonova');   -- new (R6)
  if s.unscheduled then flags:=array_append(flags,'unscheduled-session'); end if;
  if s.status='cancelled' then flags:=array_append(flags,'session-cancelled'); end if;
  if s.teacher_id<>l.author_id and not l.is_ta then flags:=array_append(flags,'teacher-not-assigned'); end if;
  if s.starts_at>now() then flags:=array_append(flags,'future-session'); end if;
  select count(*) into marked_present from public.attendance where log_id=l.id and present;
  select count(*) into active_present from public.attendance a where a.log_id=l.id and a.present and exists(select 1 from public.activity_events e where e.org_id=l.org_id and e.student_id=a.student_id and e.kind in ('run','lesson_completed') and e.created_at between s.starts_at-interval '15 minutes' and s.ends_at+interval '15 minutes');
  if l.present>marked_present then flags:=array_append(flags,'unverified-guests'); end if;
  if not v_external then   -- new (R6): the pupils of an algonova class leave no activity on our platform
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
 end if;
 if l.present=0 then flags:=array_append(flags,'no-attendance'); end if;
 return jsonb_build_object('matches',cardinality(flags)=0,'flags',to_jsonb(flags),'marked_present',coalesce(marked_present,0),'active_present',coalesce(active_present,0),
  'external_platform',v_external);
end $$;

-- F. K18 session generation. For each Bangkok date d of the window and each weekly_pattern slot on that ISO weekday, one
-- meeting at d + start (Bangkok) for the slot's minutes, in the slot's room (or none), taught by the class teacher.
-- Window: from the latest of classes.starts_on, the Bangkok date of the cutover and p_from, to the earliest of
-- classes.ends_on and p_to; a slot that starts before the cutover instant is outside it too (save and submit would
-- refuse it). Skipped dates close their slots (closed_days). Idempotent on (class, start): a meeting of the class at
-- that instant, in any status, is counted as skipped, so a cancelled meeting is never recreated. A slot whose room is
-- not an active room of the school is reported as a 'room_unavailable' clash. Each insert has its own savepoint: a
-- teacher or room double-booking (23P01) is reported as a clash with the code of the other class, and the run goes
-- on. All inserts of a call sit in one outer block; a dry run rolls that block back at the end, so it writes nothing
-- (no sessions, no audit rows) and still sees its own earlier slots exactly as a real run does.
-- Lock order as schedule_sessions: the school's scheduling lock, then the class row FOR SHARE.
create function public.generate_class_sessions_record(p_actor uuid,p_class uuid,p_from date,p_to date,p_kind text,p_pay_kind text,
 p_course_levels text[],p_skip_dates date[],p_dry_run boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.ops_admin_org(p_actor); c public.classes; v_cutover timestamptz; v_from date; v_to date; d date; slot jsonb;
 v_start timestamptz; v_end timestamptz; v_room uuid; v_constraint text; v_type text; v_other text;
 v_created integer:=0; v_skipped integer:=0; v_closed integer:=0; v_clash_count integer:=0; v_clashes jsonb:='[]'::jsonb;
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(v_org);
 select * into c from public.classes where id=p_class and org_id=v_org and status='active' for share;
 if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=c.teacher_id and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366
  or p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or p_pay_kind is null or p_pay_kind not in ('regular','IL','CUD')
  or p_course_levels is null or cardinality(p_course_levels)>4 or array_ndims(p_course_levels)>1
  or exists(select 1 from unnest(p_course_levels) x where x is null or x !~ '^[a-z0-9-]{1,40}$')
  or p_skip_dates is null or p_dry_run is null then raise exception 'Invalid schedule' using errcode='22023'; end if;
 v_cutover:=public.ops_cutover_at(v_org);
 v_from:=greatest(c.starts_on,public.bangkok_date(v_cutover),p_from);
 v_to:=least(c.ends_on,p_to);
 begin
  for i in 0..v_to-v_from loop
   d:=v_from+i;
   for slot in select x.value from jsonb_array_elements(c.weekly_pattern) x
    where (x.value->>'day')::integer=extract(isodow from d)::integer order by x.value->>'start' loop
    v_start:=(d+(slot->>'start')::time) at time zone 'Asia/Bangkok';
    v_end:=v_start+(slot->>'minutes')::integer*interval '1 minute';
    v_room:=(slot->>'room_id')::uuid;
    continue when v_start<v_cutover;
    if d=any(p_skip_dates) then v_closed:=v_closed+1; continue; end if;
    -- A start that holds a meeting, or that is the first planned start of a meeting of this class that was moved
    -- (by its teacher through move_my_session, or an admin through update_session): a second generation of the
    -- window never makes it again, so a moved meeting is not recreated, reported twice and paid twice (Claude 30 Sep
    -- 08:22, K18). Only a meeting's first planned start is skipped (the 'from' of its first move or reschedule): a
    -- start it only passed through, such as a week on and back, or an admin's wrong week corrected, is still made
    -- (Claude 30 Sep 09:59 P3 #1).
    if exists(select 1 from public.sessions x where x.org_id=c.org_id and x.class_id=c.id and x.starts_at=v_start)
       or exists(select 1 from public.sessions x join public.audit_log a on a.org_id=x.org_id and a.entity='sessions'
         and a.entity_id=x.id::text and a.action in ('session.moved','session.rescheduled')
        where x.org_id=c.org_id and x.class_id=c.id and (a.detail->>'from')::timestamptz=v_start
         and not exists(select 1 from public.audit_log b where b.org_id=a.org_id and b.entity='sessions' and b.entity_id=a.entity_id
          and b.action in ('session.moved','session.rescheduled') and b.id<a.id)) then
     v_skipped:=v_skipped+1; continue; end if;
    v_type:=null; v_other:=null;
    if v_room is not null and not exists(select 1 from public.rooms r where r.id=v_room and r.org_id=c.org_id and r.active) then
     v_type:='room_unavailable';
    else
     begin
      insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
      values(c.org_id,c.id,v_room,c.teacher_id,v_start,v_end,p_kind,p_pay_kind,p_course_levels);
     exception when exclusion_violation then
      get stacked diagnostics v_constraint=constraint_name;
      v_type:=case v_constraint when 'sessions_teacher_free' then 'teacher' when 'sessions_room_free' then 'room' end;
      if v_type is null then raise; end if;
     end;
     if v_type is null then v_created:=v_created+1; continue; end if;
     select k.code into v_other from public.sessions x join public.classes k on k.id=x.class_id and k.org_id=x.org_id
      where x.org_id=c.org_id and x.status<>'cancelled' and tstzrange(x.starts_at,x.ends_at) && tstzrange(v_start,v_end)
       and ((v_type='teacher' and x.teacher_id=c.teacher_id) or (v_type='room' and x.room_id=v_room and not x.room_shared))
      order by x.starts_at,x.id limit 1;
    end if;
    v_clash_count:=v_clash_count+1;
    if v_clash_count<=200 then
     v_clashes:=v_clashes||jsonb_build_object('date',to_char(d::timestamp,'YYYY-MM-DD'),'start',slot->>'start','type',v_type,'other_code',v_other);
    end if;
   end loop;
  end loop;
  if p_dry_run then raise exception 'Dry run' using errcode='OPSDR'; end if;   -- private sentinel, caught just below
 exception when sqlstate 'OPSDR' then null;
 end;
 if not p_dry_run and v_created>0 then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(c.org_id,p_actor,'sessions.generated','classes',c.id::text,
   jsonb_build_object('created',v_created,'skipped',v_skipped,'clash_count',v_clash_count,'from',v_from,'to',v_to));
 end if;
 return jsonb_build_object('created',v_created,'skipped',v_skipped,'closed_days',v_closed,'clashes',v_clashes,
  'clash_count',v_clash_count,'dry_run',p_dry_run);
end $$;

-- Admin wrapper for the ops UI and the migration CLI (admin JWT): the actor is always the caller (K15).
create function public.generate_class_sessions(p_class uuid,p_from date,p_to date,p_kind text default 'weekly',p_pay_kind text default 'regular',
 p_course_levels text[] default '{}',p_skip_dates date[] default '{}',p_dry_run boolean default false)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 return public.generate_class_sessions_record(auth.uid(),p_class,p_from,p_to,p_kind,p_pay_kind,p_course_levels,p_skip_dates,p_dry_run);
end $$;

-- G. Grants.
revoke all on function public.generate_class_sessions_record(uuid,uuid,date,date,text,text,text[],date[],boolean)
 from public, anon, authenticated, service_role;
grant execute on function public.generate_class_sessions_record(uuid,uuid,date,date,text,text,text[],date[],boolean) to service_role;
revoke all on function public.generate_class_sessions(uuid,date,date,text,text,text[],date[],boolean)
 from public, anon, authenticated, service_role;
grant execute on function public.generate_class_sessions(uuid,date,date,text,text,text[],date[],boolean) to authenticated;
