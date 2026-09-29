-- Compose the private foundation helper from 082000 with operations changes.
-- One transaction preserves history and approved pay; no client-side write chain.
create function public.decline_urgent_class(p_class uuid,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 actor uuid:=auth.uid(); org uuid:=public.current_org(); c public.classes; s public.sessions;
 reason text:=btrim(p_reason,E' \t\r\n');
 affected uuid[]; preserved uuid[]; cancelled_count integer; rejected_count integer;
begin
 if actor is null or org is null or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501';
 end if;
 if reason is null or length(reason) not between 1 and 500 then
  raise exception 'Invalid decline reason' using errcode='22023';
 end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org for update;
 if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;
 if c.declined_at is not null then raise exception 'Class already declined' using errcode='55000'; end if;
 if not c.needs_admin_review then raise exception 'Class is not waiting for review' using errcode='55000'; end if;

 -- Lock the entire snapshot before deriving protected and affected records.
 -- Existing save takes session->period->log, while submit takes log->session.
 -- NOWAIT turns that inversion into retryable 55P03 instead of a deadlock.
 perform x.id from public.sessions x where x.org_id=org and x.class_id=c.id
  order by x.id for update nowait;
 perform l.id from public.teaching_logs l
  join public.sessions x on x.id=l.session_id and x.org_id=l.org_id
  where x.org_id=org and x.class_id=c.id order by l.id for update of l nowait;

 select coalesce(array_agg(x.id order by x.id),'{}') into affected
 from public.sessions x where x.org_id=org and x.class_id=c.id and x.status='scheduled'
  and not exists(select 1 from public.teaching_logs l where l.org_id=org and l.session_id=x.id
   and l.status in ('approved','imported'));
 select coalesce(array_agg(x.id order by x.id),'{}') into preserved
 from public.sessions x where x.org_id=org and x.class_id=c.id and x.status='scheduled'
  and exists(select 1 from public.teaching_logs l where l.org_id=org and l.session_id=x.id
   and l.status in ('approved','imported'));

 -- Previously cancelled and protected meetings are untouched, including their
 -- reports. Check every affected period before writing any cancellation.
 for s in select * from public.sessions where org_id=org and id=any(affected) order by starts_at,id loop
  perform public.require_open_pay_period(org,s.starts_at);
 end loop;
 update public.teaching_logs set status='rejected',payable=false,pay_amount=null,pay_detail=null,
  review_reason=reason,reviewed_by=actor,reviewed_at=now(),updated_at=now()
 where org_id=org and session_id=any(affected) and status='submitted';
 get diagnostics rejected_count=row_count;
 update public.sessions set status='cancelled',cancel_reason=reason
 where org_id=org and id=any(affected) and status='scheduled';
 get diagnostics cancelled_count=row_count;

 -- Rechecks current admin authority after waits and records the only class
 -- decline audit. Any helper failure rolls back all operations and trigger audits.
 perform public.decline_urgent_class_for_current_admin(c.id,reason);
 return jsonb_build_object('class_id',c.id,'cancelled_count',cancelled_count,
  'rejected_count',rejected_count,'preserved_count',cardinality(preserved));
end $$;
revoke all on function public.decline_urgent_class(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.decline_urgent_class(uuid,text) to authenticated;

-- A scheduler waiting behind decline must not reuse a previously active class
-- or a stale default teacher. Read both only after acquiring the same mutex.
create or replace function public.schedule_sessions(p_class uuid,p_room uuid,p_teacher uuid,p_first_start timestamptz,p_minutes integer,p_weeks integer,
 p_kind text default 'weekly',p_pay_kind text default 'regular',p_course_levels text[] default '{}')
returns setof public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; t uuid;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 select * into c from public.classes where id=p_class and org_id=org and status='active' for share;
 if c.id is null or not public.has_role('admin',org) then raise exception 'Class access denied' using errcode='42501'; end if;
 t:=coalesce(p_teacher,c.teacher_id);
 if p_first_start is null or p_minutes is null or p_minutes not between 15 and 480 or p_weeks is null or p_weeks not between 1 and 52 then raise exception 'Invalid schedule' using errcode='22023'; end if;
 if not exists(select 1 from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null and not exists(select 1 from public.rooms where id=p_room and org_id=c.org_id and active) then raise exception 'Room unavailable' using errcode='22023'; end if;
 return query insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels)
 select c.org_id,c.id,p_room,t,p_first_start+(w*interval '7 days'),p_first_start+(w*interval '7 days')+(p_minutes*interval '1 minute'),p_kind,p_pay_kind,coalesce(p_course_levels,'{}')
 from generate_series(0,p_weeks-1) w returning *;
end $$;
