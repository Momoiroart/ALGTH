-- Which meetings may share "pay only the highest" (Owner, 8 Oct 22:52-22:54 in Relief's session; Relief's fix P).
-- "Same time": two meetings of one teacher with exactly the same start and end, or one wholly inside the other.
-- 1. A highest-pay group holds only same-time meetings: every pair of members is same-time. Otherwise the plan gives
--    the issue 'mix-not-same-time', and the admin books them as "pay each separately".
-- 2. No chains, in either pay mode: every member of a group overlaps every other member. A meeting that overlaps one
--    member of a group but not another gives the issue 'mix-chain' (book it at another time, or separately grouped).
-- 3. Unchanged: one teacher, one branch, different classes, one pay choice, one pay period; nothing regroups once a
--    meeting involved has a report.
-- Both planners follow it: prepare_mixed_meeting (new bookings, and edits of an ordinary meeting) and
-- plan_mixed_regroup (moving a meeting that is already grouped). A grouped meeting that moves now joins only the
-- meetings it overlaps at its new place, with their whole groups; what is left of its old group stays a group when two
-- or more remain (they still all overlap), otherwise the one left becomes ordinary.
-- Ordering: after 20261009090000. Replaces two functions; no table, grant or data change. Groups saved before this
-- keep their rows; a later edit of one of their meetings is planned by these rules.

create or replace function public.prepare_mixed_meeting(p_org uuid,p_class uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz,p_mode text,p_exclude uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare branch text; ids uuid[]; groups uuid[]; group_id uuid; members jsonb; item record;
begin
 if p_org is distinct from public.current_org() or not public.has_role('admin',p_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_mode not in ('highest','separate') or p_mode is null then raise exception 'Invalid mixed pay choice' using errcode='22023'; end if;
 if p_mode='highest' and pg_catalog.to_regprocedure('public.mixed_pay_for_log(uuid,jsonb)') is null then
  raise exception 'Mixed pay unavailable' using errcode='55000'; end if;
 perform public.lock_room_schedule(p_org);
 select public.schedule_branch(r.branch) into branch from public.rooms r where r.id=p_room and r.org_id=p_org and r.active;
 if coalesce(branch,'')='' then return pg_catalog.jsonb_build_object('issue','mix-branch'); end if;
 select array_agg(s.id order by s.id),array_agg(distinct s.mixed_group_id) filter(where s.mixed_group_id is not null)
 into ids,groups from public.sessions s where s.org_id=p_org and s.teacher_id=p_teacher and s.status<>'cancelled'
  and (p_exclude is null or s.id<>p_exclude) and pg_catalog.tstzrange(s.starts_at,s.ends_at) && pg_catalog.tstzrange(p_start,p_end);
 if ids is null then return pg_catalog.jsonb_build_object('group_id',null,'members','[]'::pg_catalog.jsonb); end if;
 -- Include entire existing groups so a new overlap cannot split their pay; never the edited meeting itself.
 for item in select s.*,public.schedule_branch(r.branch) as room_branch from public.sessions s
  left join public.rooms r on r.id=s.room_id and r.org_id=p_org
  where s.org_id=p_org and s.status<>'cancelled' and (p_exclude is null or s.id<>p_exclude) and (s.id=any(ids) or s.mixed_group_id=any(groups))
  order by s.id for update of s nowait loop
  if item.room_branch is distinct from branch or item.teacher_id<>p_teacher then return pg_catalog.jsonb_build_object('issue','mix-branch'); end if;
  if item.class_id=p_class then return pg_catalog.jsonb_build_object('issue','mix-same-class'); end if;
  if item.mixed_pay_mode is not null and item.mixed_pay_mode<>p_mode then return pg_catalog.jsonb_build_object('issue','mix-pay-choice'); end if;
  if exists(select 1 from public.teaching_logs l where l.org_id=p_org and l.session_id=item.id) then return pg_catalog.jsonb_build_object('issue','mix-reported'); end if;
  if (select start_date from public.pay_period_for(public.bangkok_date(item.starts_at)))<>
     (select start_date from public.pay_period_for(public.bangkok_date(p_start))) then return pg_catalog.jsonb_build_object('issue','mix-period'); end if;
  perform public.require_open_pay_period(p_org,item.starts_at);
  -- Rule 2 against the new meeting: every member overlaps it. Rule 1: in a highest group, same time as it.
  if not (item.starts_at<p_end and p_start<item.ends_at) then return pg_catalog.jsonb_build_object('issue','mix-chain'); end if;
  if p_mode='highest' and not ((item.starts_at<=p_start and item.ends_at>=p_end) or (p_start<=item.starts_at and p_end>=item.ends_at)) then
   return pg_catalog.jsonb_build_object('issue','mix-not-same-time'); end if;
 end loop;
 -- Rules 1 and 2 between the members themselves (an overlapping meeting outside any group, and other groups).
 if exists(select 1 from public.sessions a join public.sessions b on b.org_id=a.org_id and b.id>a.id
  where a.org_id=p_org and a.status<>'cancelled' and b.status<>'cancelled'
   and (p_exclude is null or a.id<>p_exclude) and (a.id=any(ids) or a.mixed_group_id=any(groups)) and (p_exclude is null or b.id<>p_exclude) and (b.id=any(ids) or b.mixed_group_id=any(groups))
   and not (a.starts_at<b.ends_at and b.starts_at<a.ends_at)) then
  return pg_catalog.jsonb_build_object('issue','mix-chain'); end if;
 if p_mode='highest' and exists(select 1 from public.sessions a join public.sessions b on b.org_id=a.org_id and b.id>a.id
  where a.org_id=p_org and a.status<>'cancelled' and b.status<>'cancelled'
   and (p_exclude is null or a.id<>p_exclude) and (a.id=any(ids) or a.mixed_group_id=any(groups)) and (p_exclude is null or b.id<>p_exclude) and (b.id=any(ids) or b.mixed_group_id=any(groups))
   and not ((a.starts_at<=b.starts_at and a.ends_at>=b.ends_at) or (b.starts_at<=a.starts_at and b.ends_at>=a.ends_at))) then
  return pg_catalog.jsonb_build_object('issue','mix-not-same-time'); end if;
 select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',s.id,'class_id',s.class_id,'starts_at',s.starts_at,'ends_at',s.ends_at,
  'teacher_id',s.teacher_id,'room_id',s.room_id,'group_id',s.mixed_group_id,'pay_mode',s.mixed_pay_mode) order by s.id),
  (min(coalesce(s.mixed_group_id,s.id)::text))::uuid into members,group_id
 from public.sessions s where s.org_id=p_org and s.status<>'cancelled' and (p_exclude is null or s.id<>p_exclude) and (s.id=any(ids) or s.mixed_group_id=any(groups));
 return pg_catalog.jsonb_build_object('group_id',group_id,'pay_mode',p_mode,'members',members);
end $$;
revoke all on function public.prepare_mixed_meeting(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text,uuid) from public,anon,authenticated,service_role;

create or replace function public.plan_mixed_regroup(p_org uuid,p_id uuid,p_class uuid,p_old_group uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz,p_mode text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare near uuid[]; rest uuid[]; own_label uuid; rest_label uuid; rest_mode text; mixed jsonb; members jsonb; regroup jsonb; item record;
begin
 if p_org is distinct from public.current_org() or not public.has_role('admin',p_org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_mode is null or p_mode not in ('highest','separate') then raise exception 'Invalid mixed pay choice' using errcode='22023'; end if;
 perform public.lock_room_schedule(p_org);
 -- What is left of the old group: its members other than the moved meeting.
 select coalesce(array_agg(m.id order by m.id),'{}'::uuid[]),min(m.mixed_pay_mode) into rest,rest_mode from public.sessions m
  where m.org_id=p_org and m.mixed_group_id=p_old_group and m.status<>'cancelled' and m.id<>p_id;
 for item in select s.id,s.starts_at from public.sessions s where s.org_id=p_org and s.id=any(rest) order by s.id for update of s nowait loop
  if exists(select 1 from public.teaching_logs l where l.org_id=p_org and l.session_id=item.id) then return pg_catalog.jsonb_build_object('issue','mix-reported'); end if;
  perform public.require_open_pay_period(p_org,item.starts_at);
 end loop;
 -- The new place: the same rules as any booking (prepare_mixed_meeting excludes the moved meeting itself). It sees the
 -- moved meeting's old partners too, so one that still overlaps the new place stays with it.
 mixed:=public.prepare_mixed_meeting(p_org,p_class,p_teacher,p_room,p_start,p_end,p_mode,p_id);
 if mixed ? 'issue' then return mixed; end if;
 select coalesce(array_agg((m->>'id')::uuid),'{}'::uuid[]) into near from pg_catalog.jsonb_array_elements(mixed->'members') m;
 rest:=array(select x from unnest(rest) x where x<>all(near) order by x);
 -- Names: each final group is named after its smallest member other than the moved meeting, so the two never share one.
 own_label:=(select min(x::text)::uuid from unnest(near) x);
 rest_label:=case when cardinality(rest)>=2 then (select min(x::text)::uuid from unnest(rest) x) end;
 select coalesce(pg_catalog.jsonb_agg(m order by m->>'id'),'[]'::pg_catalog.jsonb) into members from pg_catalog.jsonb_array_elements(mixed->'members') m;
 select coalesce(pg_catalog.jsonb_agg(g order by g->>'id'),'[]'::pg_catalog.jsonb) into regroup from (
  select pg_catalog.jsonb_build_object('id',x,'group_id',own_label,'pay_mode',p_mode) g from unnest(near) x
  union all
  select pg_catalog.jsonb_build_object('id',x,'group_id',rest_label,'pay_mode',case when rest_label is not null then rest_mode end) from unnest(rest) x) t;
 return pg_catalog.jsonb_build_object('group_id',own_label,'pay_mode',case when own_label is not null then p_mode end,'members',members,'regroup',regroup);
end $$;
revoke all on function public.plan_mixed_regroup(uuid,uuid,uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated,service_role;
