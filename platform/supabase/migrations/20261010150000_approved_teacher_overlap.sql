-- R: separately paid approved overlaps, Owner 9 Oct 21:54.
-- Internal, one-use transaction permits bind authorization to the exact final meeting.
-- No role (including service_role) can mint a permit by direct DML or an exposed RPC.
alter table public.sessions add column teacher_overlap_ok boolean not null default false;
alter table public.sessions add constraint approved_overlap_ungrouped check(not teacher_overlap_ok or mixed_group_id is null);
grant select(teacher_overlap_ok) on public.sessions to authenticated;
create table public.session_overlap_permits(
 org_id uuid not null references public.orgs(id), transaction_id bigint not null,
 session_id uuid not null, actor_id uuid not null, teacher_id uuid not null,
 starts_at timestamptz not null, ends_at timestamptz not null, room_id uuid,
 primary key(org_id,transaction_id,session_id)
);
alter table public.session_overlap_permits enable row level security;
revoke all on public.session_overlap_permits from public,anon,authenticated,service_role;

create function public.permit_session_overlap(p_id uuid,p_org uuid,p_teacher uuid,p_start timestamptz,p_end timestamptz,p_room uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if auth.role() is distinct from 'authenticated' or p_org is distinct from public.current_org() or not public.has_role('admin',p_org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 insert into public.session_overlap_permits(org_id,transaction_id,session_id,actor_id,teacher_id,starts_at,ends_at,room_id) values(p_org,pg_catalog.txid_current(),p_id,auth.uid(),p_teacher,p_start,p_end,p_room);
end $$;
revoke all on function public.permit_session_overlap(uuid,uuid,uuid,timestamptz,timestamptz,uuid) from public,anon,authenticated,service_role;

create function public.guard_teacher_overlap() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_room_schedule(new.org_id);
 -- First clear on a move; checked edits re-authorize the FINAL coordinates in a second statement.
 if tg_op='UPDATE' and (new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at)
   is distinct from (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at) then
  new.teacher_overlap_ok:=false;
 end if;
 if new.teacher_overlap_ok and (tg_op='INSERT' or not old.teacher_overlap_ok) then
  if auth.role() is distinct from 'authenticated' or new.org_id is distinct from public.current_org() or not public.has_role('admin',new.org_id) then
   raise exception 'Admin required' using errcode='42501'; end if;
  delete from public.session_overlap_permits p where p.org_id=new.org_id and p.transaction_id=pg_catalog.txid_current()
   and p.session_id=new.id and p.actor_id=auth.uid() and p.teacher_id=new.teacher_id
   and p.starts_at=new.starts_at and p.ends_at=new.ends_at and p.room_id is not distinct from new.room_id;
  if not found then raise exception 'Checked overlap approval required' using errcode='42501'; end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_teacher_overlap() from public,anon,authenticated,service_role;
create trigger guard_teacher_overlap before insert or update on public.sessions for each row execute function public.guard_teacher_overlap();
alter table public.sessions drop constraint sessions_teacher_free;
alter table public.sessions add constraint sessions_teacher_free exclude using gist
 (teacher_id with =,tstzrange(starts_at,ends_at) with &&,(coalesce(mixed_group_id,id)) with <>)
 where(status<>'cancelled' and not teacher_overlap_ok) deferrable initially immediate;


create function public.approved_overlap_warnings(p_mixed jsonb,p_row integer) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(jsonb_build_object('row',p_row,'reason','teacher-overlap','session_id',m->>'id',
  'class_id',m->>'class_id','teacher_id',m->>'teacher_id','starts_at',m->>'starts_at','ends_at',m->>'ends_at') order by m->>'id'),'[]'::jsonb)
 from jsonb_array_elements(coalesce(p_mixed->'members','[]'::jsonb)) m
 where coalesce((p_mixed->>'teacher_overlap_ok')::boolean,false)
$$;
revoke all on function public.approved_overlap_warnings(jsonb,integer) from public,anon,authenticated,service_role;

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
 -- Separate approval changes ONLY the new/edited meeting; do not regroup or reprice its peers.
 if p_mode='separate' then
  for item in select s.*,public.schedule_branch(r.branch) as room_branch from public.sessions s
   left join public.rooms r on r.id=s.room_id and r.org_id=p_org where s.org_id=p_org and s.id=any(ids)
   order by s.id for update of s nowait loop
   if item.room_branch is distinct from branch then return jsonb_build_object('issue','mix-branch'); end if;
   if item.class_id=p_class then return jsonb_build_object('issue','mix-same-class'); end if;
  end loop;
  select jsonb_agg(jsonb_build_object('id',s.id,'class_id',s.class_id,'starts_at',s.starts_at,'ends_at',s.ends_at,
   'teacher_id',s.teacher_id,'room_id',s.room_id,'group_id',s.mixed_group_id,'pay_mode',s.mixed_pay_mode,
   'teacher_overlap_ok',s.teacher_overlap_ok) order by s.id) into members from public.sessions s where s.org_id=p_org and s.id=any(ids);
  return jsonb_build_object('group_id',null,'pay_mode','separate','teacher_overlap_ok',true,'members',members);
 end if;
 -- Ordinary highest booking cannot consume another meeting's separate approval.
 if exists(select 1 from public.sessions s where s.org_id=p_org and s.id=any(ids) and s.teacher_overlap_ok) then
  return jsonb_build_object('issue','mix-pay-choice'); end if;
 -- Highest allocation ignores separately approved meetings entirely. They retain their own full pay.
 select array_agg(s.id order by s.id),array_agg(distinct s.mixed_group_id) filter(where s.mixed_group_id is not null)
 into ids,groups from public.sessions s where s.org_id=p_org and s.teacher_id=p_teacher and s.status<>'cancelled'
  and not s.teacher_overlap_ok and (p_exclude is null or s.id<>p_exclude) and tstzrange(s.starts_at,s.ends_at) && tstzrange(p_start,p_end);
 if ids is null then return jsonb_build_object('group_id',null,'members','[]'::jsonb); end if;
 -- Include entire highest groups so a new overlap cannot split their pay; never the edited meeting itself.
 for item in select s.*,public.schedule_branch(r.branch) as room_branch from public.sessions s
  left join public.rooms r on r.id=s.room_id and r.org_id=p_org
  where s.org_id=p_org and s.status<>'cancelled' and (p_exclude is null or s.id<>p_exclude) and (s.id=any(ids) or s.mixed_group_id=any(groups))
  order by s.id for update of s nowait loop
  if item.room_branch is distinct from branch or item.teacher_id<>p_teacher then return pg_catalog.jsonb_build_object('issue','mix-branch'); end if;
  if item.class_id=p_class then return pg_catalog.jsonb_build_object('issue','mix-same-class'); end if;
  -- R (Relief 23:33): a meeting that crosses a member of a highest group (neither equal to it, nor inside it, nor wholly
  -- containing it) cannot join it in any mode: one issue, whatever the choice. The design for booking it beside the
  -- group with its own pay is the PROPOSAL of 8 Oct 23:37.
  if item.mixed_pay_mode='highest' and not ((item.starts_at<=p_start and item.ends_at>=p_end) or (p_start<=item.starts_at and p_end>=item.ends_at)) then
   return pg_catalog.jsonb_build_object('issue','mix-not-same-time'); end if;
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
 select coalesce(array_agg((m->>'id')::uuid),'{}'::uuid[]) into near from pg_catalog.jsonb_array_elements(mixed->'members') m where p_mode='highest';
 rest:=array(select x from unnest(rest) x where x<>all(near) order by x);
 -- Names: each final group is named after its smallest member other than the moved meeting, so the two never share one.
 own_label:=coalesce((select min(x::text)::uuid from unnest(near) x where x<>p_id and x is distinct from p_old_group),
  case when cardinality(near)>0 then pg_catalog.md5('regroup:'||p_id::text||':'||coalesce(p_old_group::text,''))::uuid end);
 rest_label:=case when cardinality(rest)>=2 then (select min(x::text)::uuid from unnest(rest) x) end;
 select coalesce(pg_catalog.jsonb_agg(m order by m->>'id'),'[]'::pg_catalog.jsonb) into members from pg_catalog.jsonb_array_elements(mixed->'members') m;
 select coalesce(pg_catalog.jsonb_agg(g order by g->>'id'),'[]'::pg_catalog.jsonb) into regroup from (
  select pg_catalog.jsonb_build_object('id',x,'class_id',(select s.class_id from public.sessions s where s.org_id=p_org and s.id=x),
   'group_id',own_label,'pay_mode',p_mode) g from unnest(near) x
  union all
  select pg_catalog.jsonb_build_object('id',x,'class_id',(select s.class_id from public.sessions s where s.org_id=p_org and s.id=x),
   'group_id',rest_label,'pay_mode',case when rest_label is not null then rest_mode end) from unnest(rest) x) t;
 return mixed||pg_catalog.jsonb_build_object('group_id',own_label,'pay_mode',case when p_mode='separate' or own_label is not null then p_mode end,'members',members,'regroup',regroup);
end $$;

create or replace function public.prepare_session_batch(p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); c public.classes; course public.operational_courses;
 d public.class_operations_details; m jsonb; a jsonb; b jsonb; r public.rooms;
 starts timestamptz; ends timestamptz; minutes integer; teacher uuid; room uuid; share_requested boolean; mixed jsonb;
 rows jsonb:='[]'; issues jsonb:='[]'; n integer:=0; other integer; resolved_round integer; warnings jsonb:='[]'; branch text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_meetings is null or jsonb_typeof(p_meetings)<>'array' then raise exception 'Invalid batch' using errcode='22023'; end if;
 if jsonb_array_length(p_meetings) not between 1 and 60 or (p_round is not null and p_round not between 1 and 9999)
  or p_kind is null or p_kind not in ('private','group','weekly','intensive','intro','makeup','catchup')
  or (p_pay_kind is not null and p_pay_kind not in ('regular','IL','CUD')) or p_course_levels is null or cardinality(p_course_levels)>4 then
  raise exception 'Invalid batch' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 -- NOWAIT prevents a direct core class update holding the row while awaiting
 -- the org mutex from deadlocking a booking. The caller can retry safely.
 select * into c from public.classes where id=p_class and org_id=org and status='active' and declined_at is null for share nowait;
 if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;
 select * into d from public.class_operations_details where org_id=org and class_id=p_class;
 resolved_round:=coalesce(p_round,d.current_round);
 select oc.* into course from public.operational_courses oc join public.class_operational_courses cc
  on cc.org_id=oc.org_id and cc.course_id=oc.id where cc.org_id=org and cc.class_id=p_class;
 for m in select value from jsonb_array_elements(p_meetings) loop
  n:=n+1;
  if jsonb_typeof(m)<>'object' or not (m ?& array['starts_at','minutes','teacher_id','room_id'])
   or exists(select 1 from jsonb_object_keys(m) k where k<>all(array['starts_at','minutes','teacher_id','room_id','share_room','mixed_pay']))
   or (m ? 'mixed_pay' and (jsonb_typeof(m->'mixed_pay')<>'string' or m->>'mixed_pay' not in ('highest','separate')))
   or (m ? 'share_room' and jsonb_typeof(m->'share_room')<>'boolean')
   or jsonb_typeof(m->'starts_at')<>'string' or jsonb_typeof(m->'minutes')<>'number'
   or jsonb_typeof(m->'teacher_id')<>'string' or jsonb_typeof(m->'room_id') not in ('string','null')
   or (m->>'minutes') !~ '^[0-9]{1,3}$' then raise exception 'Invalid batch row' using errcode='22023'; end if;
  begin
   starts:=(m->>'starts_at')::timestamptz; minutes:=(m->>'minutes')::integer;
   teacher:=(m->>'teacher_id')::uuid; room:=(m->>'room_id')::uuid;
  exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
   raise exception 'Invalid batch row' using errcode='22023';
  end;
  if not isfinite(starts) or starts<'2000-01-01T00:00:00Z'::timestamptz or starts>='2101-01-01T00:00:00Z'::timestamptz
   or minutes not between 15 and 480 or teacher is null then raise exception 'Invalid batch row' using errcode='22023'; end if;
  ends:=starts+minutes*interval '1 minute';
  share_requested:=coalesce((m->>'share_room')::boolean,false);
  if share_requested and room is null then raise exception 'Room required for sharing' using errcode='22023'; end if;
  if starts<public.ops_cutover_at(org) then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','cutover')); end if;
  if exists(select 1 from public.pay_periods pp where pp.org_id=org and pp.locked_at is not null
   and pp.start_date=(select period.start_date from public.pay_period_for(public.bangkok_date(starts)) period)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','pay-locked')); end if;
  if not exists(select 1 from public.user_roles ur join public.profiles pr on pr.id=ur.user_id and pr.org_id=ur.org_id
   where ur.org_id=org and ur.user_id=teacher and ur.role='teacher' and pr.status='active') then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-unavailable')); end if;
  if course.restrict_teachers and not exists(select 1 from public.operational_course_teachers ct
   where ct.org_id=org and ct.course_id=course.id and ct.teacher_id=teacher) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-ineligible')); end if;
  r:=null;
  if room is not null then
   select * into r from public.rooms where id=room and org_id=org;
   if r.id is null or not r.active then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','room-unavailable')); end if;
  end if;
  mixed:=null;
  if m ? 'mixed_pay' then
   mixed:=public.prepare_mixed_meeting(org,p_class,teacher,room,starts,ends,m->>'mixed_pay');
   if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason',mixed->>'issue')); end if;
  elsif exists(select 1 from public.sessions s where s.org_id=org and s.teacher_id=teacher and s.status<>'cancelled'
   and tstzrange(s.starts_at,s.ends_at) && tstzrange(starts,ends)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','teacher-conflict')); end if;
  if room is not null and not (coalesce(r.allow_shared,false) or share_requested) and exists(select 1 from public.sessions s
   where s.org_id=org and s.room_id=room and s.status<>'cancelled' and not s.room_shared
   and tstzrange(s.starts_at,s.ends_at) && tstzrange(starts,ends)) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',n,'reason','room-conflict')); end if;
  warnings:=warnings||public.approved_overlap_warnings(mixed,n);
  branch:=public.schedule_branch(coalesce(nullif(btrim(r.branch),''),c.branch));
  warnings:=warnings||public.session_travel_warnings(org,teacher,starts,ends,branch,n);
  rows:=rows||jsonb_build_array(jsonb_build_object('row',n,'starts_at',starts,'ends_at',ends,'minutes',minutes,
   'teacher_id',teacher,'room_id',room,'shared',(coalesce(r.allow_shared,false) or share_requested),'share_room',share_requested,'branch',branch,'mixed',mixed));
 end loop;
 -- Two rows of one booking never join one mixed group (Relief 23:33 Q): they are one class, so the group would hold
 -- the class twice. The later row gets 'mix-same-class'.
 for a in select value from jsonb_array_elements(rows) where value#>>'{mixed,group_id}' is not null loop
  for b in select value from jsonb_array_elements(rows) where (value->>'row')::integer>(a->>'row')::integer and value#>>'{mixed,group_id}' is not null loop
   if a#>>'{mixed,group_id}'=b#>>'{mixed,group_id}' or exists(select 1 from jsonb_array_elements(a#>'{mixed,members}') x
    join jsonb_array_elements(b#>'{mixed,members}') y on x->>'id'=y->>'id') then
    issues:=issues||jsonb_build_array(jsonb_build_object('row',b->'row','other_row',a->'row','reason','mix-same-class')); end if;
  end loop;
 end loop;
 for a in select value from jsonb_array_elements(rows) loop
  for b in select value from jsonb_array_elements(rows) where (value->>'row')::integer>(a->>'row')::integer loop
   if tstzrange((a->>'starts_at')::timestamptz,(a->>'ends_at')::timestamptz) && tstzrange((b->>'starts_at')::timestamptz,(b->>'ends_at')::timestamptz) then
    if a->>'teacher_id'=b->>'teacher_id' then issues:=issues||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','batch-teacher')); end if;
    if a->>'room_id' is not null and a->>'room_id'=b->>'room_id' and not ((a->>'shared')::boolean or (b->>'shared')::boolean) then
     issues:=issues||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','batch-room')); end if;
   end if;
   if a->>'teacher_id'=b->>'teacher_id' and a->>'branch'<>b->>'branch'
    and a->>'branch' not in ('','online') and b->>'branch' not in ('','online') then
    if (a->>'ends_at')::timestamptz <= (b->>'starts_at')::timestamptz
      and (b->>'starts_at')::timestamptz-(a->>'ends_at')::timestamptz <= interval '2 hours' then
     warnings:=warnings||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','travel',
      'branch',a->'branch','other_branch',b->'branch','starts_at',b->'starts_at','ends_at',b->'ends_at',
      'gap_minutes',extract(epoch from (b->>'starts_at')::timestamptz-(a->>'ends_at')::timestamptz)/60));
    elsif (b->>'ends_at')::timestamptz <= (a->>'starts_at')::timestamptz
      and (a->>'starts_at')::timestamptz-(b->>'ends_at')::timestamptz <= interval '2 hours' then
     warnings:=warnings||jsonb_build_array(jsonb_build_object('row',a->'row','other_row',b->'row','reason','travel',
      'branch',a->'branch','other_branch',b->'branch','starts_at',b->'starts_at','ends_at',b->'ends_at',
      'gap_minutes',extract(epoch from (a->>'starts_at')::timestamptz-(b->>'ends_at')::timestamptz)/60));
    end if;
   end if;
  end loop;
 end loop;
 return jsonb_build_object('rows',rows,'issues',issues,'warnings',warnings,'scheduling_version',3,'round',resolved_round,'settings',jsonb_build_object(
  'mixed_groups',(select jsonb_agg(value->'mixed' order by (value->>'row')::integer) from jsonb_array_elements(rows)),'travel_warnings',warnings,'details_revision',coalesce(d.revision,0),'course_id',course.id,'course_revision',course.revision));
end $$;

create or replace function public.book_session_batch(p_request uuid,p_class uuid,p_round integer,p_meetings jsonb,p_kind text,p_pay_kind text,p_course_levels text[],p_expected_settings jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); plan jsonb; body jsonb; old public.session_booking_batches; m jsonb; member jsonb; saved uuid; ids uuid[]:='{}';
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 body:=jsonb_build_object('class',p_class,'round',p_round,'meetings',p_meetings,'kind',p_kind,'pay_kind',p_pay_kind,'levels',p_course_levels,'settings',p_expected_settings);
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from body then raise exception 'Request already used' using errcode='40001'; end if;
  return jsonb_build_object('session_ids',old.session_ids,'count',cardinality(old.session_ids));
 end if;
 plan:=public.prepare_session_batch(p_class,p_round,p_meetings,p_kind,p_pay_kind,p_course_levels);
 if plan->'settings' is distinct from p_expected_settings then raise exception 'Booking defaults changed' using errcode='40001'; end if;
 if jsonb_array_length(plan->'issues')>0 then raise exception 'Batch has conflicts' using errcode='23P01'; end if;
 -- Insert in chronological order so newly allocated round numbers follow dates.
 for m in select value from jsonb_array_elements(plan->'rows') order by (value->>'starts_at')::timestamptz,(value->>'row')::integer loop
  perform public.require_after_cutover(org,(m->>'starts_at')::timestamptz);
  perform public.require_open_pay_period(org,(m->>'starts_at')::timestamptz);
  if m#>>'{mixed,group_id}' is not null then
   -- All members move in one statement. The deferrable, initially immediate
   -- exclusion checks the finished statement, not a transient half-moved group.
   update public.sessions set mixed_group_id=(m#>>'{mixed,group_id}')::uuid,mixed_pay_mode=m#>>'{mixed,pay_mode}'
   where org_id=org and id in(select (value->>'id')::uuid from jsonb_array_elements(m#>'{mixed,members}'));
  end if;
  saved:=pg_catalog.gen_random_uuid();
  if coalesce((m#>>'{mixed,teacher_overlap_ok}')::boolean,false) then
   perform public.permit_session_overlap(saved,org,(m->>'teacher_id')::uuid,(m->>'starts_at')::timestamptz,(m->>'ends_at')::timestamptz,(m->>'room_id')::uuid);
  end if;
  insert into public.sessions(id,teacher_overlap_ok,org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,round_number,room_share_requested,mixed_group_id,mixed_pay_mode)
   values(saved,coalesce((m#>>'{mixed,teacher_overlap_ok}')::boolean,false),org,p_class,(m->>'room_id')::uuid,(m->>'teacher_id')::uuid,(m->>'starts_at')::timestamptz,(m->>'ends_at')::timestamptz,
    p_kind,p_pay_kind,p_course_levels,(plan->>'round')::integer,(m->>'share_room')::boolean,(m#>>'{mixed,group_id}')::uuid,case when m#>>'{mixed,group_id}' is not null then m#>>'{mixed,pay_mode}' end) returning id into saved;
  ids:=array_append(ids,saved);
 end loop;
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,body,ids);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'sessions.batch_booked','classes',p_class::text,
  jsonb_build_object('request_id',p_request,'session_ids',ids,'count',cardinality(ids),'booking_choices',p_meetings,'mixed_groups',plan#>'{settings,mixed_groups}','travel_warnings',plan->'warnings'));
 return jsonb_build_object('session_ids',ids,'count',cardinality(ids));
end $$;

create or replace function public.prepare_session_edit(p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; r public.rooms; mixed jsonb; mode text:=p_mode;
 issues jsonb:='[]'; warnings jsonb; snapshot jsonb; room_branch text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where id=p_id and org_id=org for update;
 if s.id is null or s.status<>'scheduled' then raise exception 'Session unavailable' using errcode='42501'; end if;
 if p_starts_at is null or p_ends_at is null or not isfinite(p_starts_at) or not isfinite(p_ends_at) or p_ends_at<=p_starts_at
  or p_teacher is null or p_share is null or (p_mode is not null and p_mode not in ('highest','separate')) then
  raise exception 'Invalid move' using errcode='22023'; end if;
 -- A grouped meeting keeps its pay choice unless the admin picks another, so a plain reschedule needs no extra step.
 if s.mixed_group_id is not null and mode is null then mode:=s.mixed_pay_mode; end if;
 perform public.require_open_pay_period(org,s.starts_at);
 perform public.require_open_pay_period(org,p_starts_at);
 if p_starts_at is distinct from s.starts_at then perform public.require_after_cutover(org,p_starts_at); end if;
 if exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id and status in ('submitted','approved')) then
  raise exception 'Session has a submitted log' using errcode='42501'; end if;
 if not exists(select 1 from public.user_roles ur join public.profiles p on p.id=ur.user_id and p.org_id=ur.org_id
  where ur.org_id=org and ur.user_id=p_teacher and ur.role='teacher' and p.status='active') then
  raise exception 'Teacher unavailable' using errcode='22023'; end if;
 if p_room is not null then
  select * into r from public.rooms where id=p_room and org_id=org and active;
  if r.id is null then raise exception 'Room unavailable' using errcode='22023'; end if;
 end if;
 if p_share and p_room is null then raise exception 'Room required for sharing' using errcode='22023'; end if;
 if s.mixed_group_id is not null then
  if exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','mix-reported'));
  else
   mixed:=public.plan_mixed_regroup(org,p_id,s.class_id,s.mixed_group_id,p_teacher,p_room,p_starts_at,p_ends_at,mode);
   if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason',mixed->>'issue')); end if;
  end if;
 elsif mode is not null then
  mixed:=public.prepare_mixed_meeting(org,s.class_id,p_teacher,p_room,p_starts_at,p_ends_at,mode,p_id);
  if mixed ? 'issue' then issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason',mixed->>'issue')); end if;
  if mixed->>'group_id' is not null and exists(select 1 from public.teaching_logs where org_id=org and session_id=p_id) then
   issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','mix-reported')); end if;
 end if;
 if mode is null and exists(select 1 from public.sessions x where x.org_id=org and x.id<>p_id and x.teacher_id=p_teacher
  and x.status<>'cancelled' and tstzrange(x.starts_at,x.ends_at) && tstzrange(p_starts_at,p_ends_at)) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','teacher-conflict')); end if;
 if p_room is not null and not (r.allow_shared or p_share) and exists(select 1 from public.sessions x where x.org_id=org
  and x.id<>p_id and x.room_id=p_room and x.status<>'cancelled' and not x.room_shared
  and tstzrange(x.starts_at,x.ends_at) && tstzrange(p_starts_at,p_ends_at)) then
  issues:=issues||jsonb_build_array(jsonb_build_object('row',1,'reason','room-conflict')); end if;
 select public.schedule_branch(coalesce(nullif(btrim(r.branch),''),c.branch)) into room_branch from public.classes c where c.id=s.class_id and c.org_id=org;
 select coalesce(jsonb_agg(value),'[]'::jsonb) into warnings from jsonb_array_elements(public.session_travel_warnings(org,p_teacher,p_starts_at,p_ends_at,coalesce(room_branch,''),1))
  where value->>'session_id' is distinct from p_id::text;
 warnings:=warnings||public.approved_overlap_warnings(mixed,1);
 snapshot:=jsonb_build_object('version',1,'session',to_jsonb(s),'room',to_jsonb(r),'teacher',p_teacher,'start',p_starts_at,'end',p_ends_at,
  'share',p_share,'mode',mode,'mixed',mixed,'warnings',warnings,
  -- Only each report's id, status and update time: enough to notice a change between preview and save, and no
  -- report text ever reaches a booking receipt (Relief 22:46 O).
  'reports',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'status',l.status,'updated_at',l.updated_at) order by l.id),'[]'::jsonb)
   from public.teaching_logs l where l.org_id=org and l.session_id=p_id));
 return jsonb_build_object('scheduling_version',3,'settings',snapshot,'issues',issues,'warnings',warnings,
  'rows',jsonb_build_array(jsonb_build_object('row',1,'starts_at',p_starts_at,'ends_at',p_ends_at,'teacher_id',p_teacher,'room_id',p_room,
   'share_room',p_share,'shared',coalesce(r.allow_shared,false) or p_share,'mixed',mixed)));
end $$;

create or replace function public.save_session_edit(p_request uuid,p_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_room uuid,p_teacher uuid,p_share boolean,p_mode text,p_expected_settings jsonb,p_acknowledge boolean)
returns public.sessions language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); old public.session_booking_batches; payload jsonb; plan jsonb; s public.sessions; original timestamptz; group_id uuid; mode text; regroup jsonb;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_request is null then raise exception 'Request required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 -- The receipt keeps a hash of the previewed settings, never the snapshot (Relief 23:33 P3 6); the single edit and
 -- every meeting of a date-range edit save through here.
 payload:=jsonb_build_object('operation','edit','session',p_id,'start',p_starts_at,'end',p_ends_at,'room',p_room,'teacher',p_teacher,'share',p_share,
  'mode',p_mode,'settings_md5',pg_catalog.md5(coalesce(p_expected_settings::text,'')),'acknowledged',p_acknowledge);
 select * into old from public.session_booking_batches where org_id=org and request_id=p_request;
 if old.request_id is not null then
  if old.payload is distinct from payload then raise exception 'Request already used' using errcode='40001'; end if;
  select * into s from public.sessions where id=p_id and org_id=org;
  return s;
 end if;
 plan:=public.prepare_session_edit(p_id,p_starts_at,p_ends_at,p_room,p_teacher,p_share,p_mode);
 if plan->'settings' is distinct from p_expected_settings then raise exception 'Session edit changed' using errcode='40001'; end if;
 if jsonb_array_length(plan->'issues')>0 then raise exception 'Batch has conflicts' using errcode='23P01'; end if;
 if jsonb_array_length(plan->'warnings')>0 and p_acknowledge is distinct from true then raise exception 'Travel acknowledgment required' using errcode='22023'; end if;
 original:=(plan#>>'{settings,session,starts_at}')::timestamptz;
 group_id:=(plan#>>'{rows,0,mixed,group_id}')::uuid;
 mode:=plan#>>'{settings,mode}';
 regroup:=plan#>'{rows,0,mixed,regroup}';
 -- The final teacher and room constraints are checked before returning. Both
 -- remain initially immediate for every other caller, including direct writes.
 set constraints public.sessions_teacher_free,public.sessions_room_free deferred;
 if regroup is not null then
  -- A grouped meeting moves: first settle every other meeting it touches, then the meeting itself.
  perform set_config('algth.mixed_regroup','checked-edit',true);
  update public.sessions x set mixed_group_id=g.group_id,mixed_pay_mode=g.pay_mode
   from jsonb_to_recordset(regroup) as g(id uuid,group_id uuid,pay_mode text)
   where x.org_id=org and x.id=g.id and (x.mixed_group_id,x.mixed_pay_mode) is distinct from (g.group_id,g.pay_mode);
 elsif group_id is not null then
  update public.sessions set mixed_group_id=group_id,mixed_pay_mode=mode where org_id=org
   and id in(select (value->>'id')::uuid from jsonb_array_elements(plan#>'{rows,0,mixed,members}'));
 end if;
 if coalesce((plan#>>'{rows,0,mixed,teacher_overlap_ok}')::boolean,false) then
  perform public.permit_session_overlap(p_id,org,p_teacher,p_starts_at,p_ends_at,p_room);
 end if;
 update public.sessions set starts_at=p_starts_at,ends_at=p_ends_at,room_id=p_room,teacher_id=p_teacher,
  mixed_group_id=group_id,mixed_pay_mode=case when group_id is not null then mode end,
  teacher_overlap_ok=false,room_share_requested=false where id=p_id and org_id=org;
 -- The existing move trigger clears prior sharing. Re-authorize only this
 -- freshly previewed final room/time; no room-wide policy or peer is changed.

 update public.sessions set room_share_requested=p_share,
  teacher_overlap_ok=coalesce((plan#>>'{rows,0,mixed,teacher_overlap_ok}')::boolean,false) where id=p_id and org_id=org returning * into s;
 perform set_config('algth.mixed_regroup','',true);
 set constraints public.sessions_teacher_free,public.sessions_room_free immediate;
 if s.starts_at is distinct from original then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.rescheduled','sessions',s.id::text,
   jsonb_build_object('from',original,'to',s.starts_at));
 end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'session.edited','sessions',s.id::text,
  jsonb_build_object('request_id',p_request,'from',plan#>'{settings,session}','to',to_jsonb(s),'mixed',plan#>'{rows,0,mixed}','travel_warnings',plan->'warnings'));
 insert into public.session_booking_batches(org_id,request_id,payload,session_ids) values(org,p_request,payload,array[p_id]);
 return s;
end $$;

create or replace function public.mixed_pay_for_log(p_log uuid,p_override jsonb default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; s public.sessions; base jsonb; pending boolean; winner uuid; result jsonb;
begin
 select * into l from public.teaching_logs where id=p_log and org_id=public.current_org();
 if l.id is null or not public.has_role('admin',l.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where id=l.session_id and org_id=l.org_id;
 base:=public.mixed_original_pay(coalesce(p_override,l.pay_detail));
 if s.teacher_overlap_ok or s.mixed_pay_mode is distinct from 'highest' then return base; end if;
 -- Wait for every scheduled class's assigned teacher report. Optional TA
 -- reports are grouped separately by author, retaining their half-rate input.
 pending:=exists(select 1 from public.sessions member where member.org_id=l.org_id and member.mixed_group_id=s.mixed_group_id
  and member.status<>'cancelled' and not exists(select 1 from public.teaching_logs report
   where report.org_id=l.org_id and report.session_id=member.id and report.author_id=member.teacher_id and report.status='approved'))
  or exists(select 1 from public.teaching_logs report join public.sessions member on member.id=report.session_id and member.org_id=report.org_id
   where member.org_id=l.org_id and member.mixed_group_id=s.mixed_group_id and member.status<>'cancelled' and report.status='approved'
    and coalesce(case when report.id=p_log then base else public.mixed_original_pay(report.pay_detail) end->'reasons','[]') ? 'no-rate');
 select report.id into winner from public.teaching_logs report join public.sessions member on member.id=report.session_id and member.org_id=report.org_id
 where member.org_id=l.org_id and member.mixed_group_id=s.mixed_group_id and member.status<>'cancelled'
  and report.author_id=l.author_id and report.status='approved'
  and coalesce((case when report.id=p_log then base else public.mixed_original_pay(report.pay_detail) end->>'eligible')::boolean,false)
 order by (case when report.id=p_log then base else public.mixed_original_pay(report.pay_detail) end->>'amount')::numeric desc,report.id limit 1;
 result:=base||jsonb_build_object('mixed_original',base,'mixed_group_id',s.mixed_group_id,'mixed_pay_mode','highest','mixed_winner',winner);
 if coalesce((base->>'eligible')::boolean,false) then
  if pending then result:=result||jsonb_build_object('amount',0,'eligible',false,'reasons',jsonb_build_array('mixed-pending'));
  elsif winner is distinct from l.id then result:=result||jsonb_build_object('amount',0,'eligible',false,'reasons',jsonb_build_array('mixed-covered'));
  end if;
 end if;
 return result;
end $$;

create or replace function public.refresh_mixed_pay(p_group uuid) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); l record; pay jsonb;
begin
 if p_group is null then return; end if;
 if not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 for l in select report.*,member.starts_at from public.teaching_logs report join public.sessions member on member.id=report.session_id and member.org_id=report.org_id
  where member.org_id=org and member.mixed_group_id=p_group and member.mixed_pay_mode='highest' and not member.teacher_overlap_ok and report.status='approved'
  order by report.id for update of report loop
  perform public.require_open_pay_period(org,l.starts_at);
  pay:=public.mixed_pay_for_log(l.id);
  if pay is distinct from l.pay_detail then
   update public.teaching_logs set pay_detail=pay,pay_amount=(pay->>'amount')::numeric,payable=(pay->>'eligible')::boolean,updated_at=now() where id=l.id and org_id=org;
   insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values(org,auth.uid(),'teaching_log.mixed_pay_allocated','teaching_logs',l.id::text,
    jsonb_build_object('group_id',p_group,'before',l.pay_detail,'after',pay));
  end if;
 end loop;
end $$;

create or replace function public.guard_mixed_booking() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare booking_branch text; regroup boolean:=coalesce(current_setting('algth.mixed_regroup',true),'')='checked-edit';
begin
 perform public.lock_room_schedule(new.org_id);
 if tg_op='UPDATE' and old.mixed_group_id is not null and
  ((new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at) is distinct from
   (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at) or new.mixed_group_id is null) then
  if not regroup or (new.org_id,new.class_id) is distinct from (old.org_id,old.class_id) then
   raise exception 'Mixed meetings must be cancelled and rebooked together' using errcode='55000'; end if;
  if not public.has_role('admin',new.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
  if exists(select 1 from public.teaching_logs where org_id=old.org_id and session_id=old.id)
   and not (old.mixed_pay_mode='separate' and new.mixed_group_id is null and new.teacher_overlap_ok
    and (new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at) is not distinct from
        (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at)
    and exists(select 1 from public.session_overlap_permits p where p.org_id=new.org_id and p.session_id=new.id
     and p.transaction_id=pg_catalog.txid_current() and p.actor_id=auth.uid())) then
   raise exception 'Reported meetings cannot be regrouped' using errcode='55000'; end if;
 end if;
 if new.mixed_group_id is null then return new; end if;
 -- The group rules at row level (Relief 8 Oct 23:33 Q): never two meetings of one class; every member overlaps every
 -- other; in a highest group every pair is same-time (equal, or one wholly inside the other). Checked whenever a row
 -- enters a group, a grouped row's time changes or a cancelled grouped row is scheduled again (Relief 9 Oct 00:24 P3 3),
 -- against the group's other live members as they stand.
 if new.status<>'cancelled' and (tg_op='INSERT' or (new.mixed_group_id,new.mixed_pay_mode,new.starts_at,new.ends_at,old.status='cancelled')
   is distinct from (old.mixed_group_id,old.mixed_pay_mode,old.starts_at,old.ends_at,false)) then
  if exists(select 1 from public.sessions s where s.org_id=new.org_id and s.mixed_group_id=new.mixed_group_id and s.id<>new.id
   and s.status<>'cancelled' and (s.class_id=new.class_id or not (s.starts_at<new.ends_at and new.starts_at<s.ends_at)
    or ((new.mixed_pay_mode='highest' or s.mixed_pay_mode='highest') and not ((s.starts_at<=new.starts_at and s.ends_at>=new.ends_at)
     or (new.starts_at<=s.starts_at and new.ends_at>=s.ends_at))))) then
   raise exception 'Mixed group rule' using errcode='23P01'; end if;
 end if;
 -- Also when a cancelled grouped meeting is scheduled again (Relief 9 Oct 01:02 P3 b): it rejoins the group as it stands.
 if tg_op='INSERT' or (new.mixed_group_id,new.mixed_pay_mode,old.status='cancelled' and new.status<>'cancelled')
   is distinct from (old.mixed_group_id,old.mixed_pay_mode,false) then
  if not public.has_role('admin',new.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
  if tg_op='UPDATE' and exists(select 1 from public.teaching_logs where org_id=old.org_id and session_id=old.id) then
   raise exception 'Reported meetings cannot be regrouped' using errcode='55000'; end if;
  select public.schedule_branch(r.branch) into booking_branch from public.rooms r where r.id=new.room_id and r.org_id=new.org_id and r.active;
  if coalesce(booking_branch,'')='' then raise exception 'Mixed meetings need a room with a branch' using errcode='22023'; end if;
  if exists(select 1 from public.sessions s left join public.rooms r on r.id=s.room_id and r.org_id=s.org_id
   where s.org_id=new.org_id and s.mixed_group_id=new.mixed_group_id and s.id<>new.id and s.status<>'cancelled'
    and (s.teacher_id<>new.teacher_id or public.schedule_branch(r.branch)<>booking_branch or s.mixed_pay_mode<>new.mixed_pay_mode
     or (select start_date from public.pay_period_for(public.bangkok_date(s.starts_at)))<>
        (select start_date from public.pay_period_for(public.bangkok_date(new.starts_at))))) then
   raise exception 'Mixed group changed' using errcode='40001'; end if;
 end if;
 return new;
end $$;

create or replace function public.plan_session_range_edit(p_class uuid,p_ids uuid[],p_changes jsonb,p_request uuid,p_commit boolean,p_expected jsonb,p_ack boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; plan jsonb; plans jsonb:='[]'; issues jsonb:='[]'; warnings jsonb:='[]';
 result jsonb; n integer:=0; child uuid; teacher uuid; room uuid; share boolean; mode text;
begin
 if org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if p_class is null or p_ids is null or cardinality(p_ids) not between 1 and 60 or array_position(p_ids,null) is not null
  or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x)
  or jsonb_typeof(p_changes) is distinct from 'object' or p_changes='{}'::jsonb
  or exists(select 1 from jsonb_object_keys(p_changes) k where k not in ('teacher','room','share','mode')) then
  raise exception 'Invalid range edit' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 if (select count(*) from public.sessions where org_id=org and class_id=p_class and id=any(p_ids))<>cardinality(p_ids) then
  raise exception 'Meeting selection unavailable' using errcode='42501'; end if;
 -- Preview executes the exact ordered edits in a subtransaction, then rolls all
 -- writes back. Later plans therefore see earlier changes, including mixed-group
 -- unions and travel warnings. No audit, receipt or session write survives preview.
 begin
  for s in select * from public.sessions where org_id=org and class_id=p_class and id=any(p_ids) order by starts_at,id for update loop
   teacher:=case when p_changes ? 'teacher' then (p_changes->>'teacher')::uuid else s.teacher_id end;
   room:=case when p_changes ? 'room' then (p_changes->>'room')::uuid else s.room_id end;
   -- A new room never inherits the old room's sharing permission (Relief 8 Oct 22:46 M): unless sharing is chosen,
   -- a meeting that changes room is not shared there.
   share:=case when p_changes ? 'share' then (p_changes->>'share')::boolean
    when room is distinct from s.room_id then false else s.room_share_requested end;
   mode:=case when p_changes ? 'mode' then p_changes->>'mode'
    when s.teacher_overlap_ok and teacher=s.teacher_id and room is not distinct from s.room_id then 'separate'
    else null end;
   begin
    plan:=public.prepare_session_edit(s.id,s.starts_at,s.ends_at,room,teacher,share,mode);
   exception when sqlstate '42501' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-protected')),'warnings','[]'::jsonb);
    when sqlstate '55000' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-grouped')),'warnings','[]'::jsonb);
    when sqlstate '22023' then plan:=jsonb_build_object('issues',jsonb_build_array(jsonb_build_object('reason','edit-invalid')),'warnings','[]'::jsonb);
   end;
   plans:=plans||jsonb_build_array(jsonb_build_object('id',s.id,'before',jsonb_build_object('starts_at',s.starts_at,'ends_at',s.ends_at,'teacher',s.teacher_id,'room',s.room_id,'share',s.room_share_requested,
    'group',s.mixed_group_id,'mode',s.mixed_pay_mode,'teacher_overlap_ok',s.teacher_overlap_ok),'preview',plan));
   issues:=issues||(select coalesce(jsonb_agg(value||jsonb_build_object('id',s.id)),'[]'::jsonb) from jsonb_array_elements(plan->'issues'));
   warnings:=warnings||(select coalesce(jsonb_agg(value||jsonb_build_object('id',s.id)),'[]'::jsonb) from jsonb_array_elements(plan->'warnings'));
   if jsonb_array_length(plan->'issues')=0 then
    if p_commit and (p_expected#>array['plans',n::text,'preview','settings']) is distinct from plan->'settings' then
     raise exception 'Range edit changed' using errcode='40001'; end if;
    child:=md5(p_request::text||':'||s.id::text)::uuid;
    perform public.save_session_edit(child,s.id,s.starts_at,s.ends_at,room,teacher,share,mode,plan->'settings',case when p_commit then p_ack else true end);
   end if;
   n:=n+1;
  end loop;
  result:=jsonb_build_object('plans',plans,'issues',issues,'warnings',warnings,'count',n);
  if p_commit then
   if jsonb_array_length(issues)>0 then raise exception 'Range has conflicts' using errcode='23P01'; end if;
   if n is distinct from (p_expected->>'count')::integer then raise exception 'Range edit changed' using errcode='40001'; end if;
  else raise exception 'Preview rollback' using errcode='PT001'; end if;
 exception when sqlstate 'PT001' then null;
 end;
 return result;
end $$;

-- Count first: no school rows change when this preview is called.
create function public.preview_legacy_separate_conversion() returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); result jsonb;
begin
 if auth.role() is distinct from 'authenticated' or org is null or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 select jsonb_build_object('groups',count(distinct s.mixed_group_id),'meetings',count(*),
  'fingerprint',md5(coalesce(jsonb_agg(jsonb_build_object('id',s.id,'group',s.mixed_group_id,'teacher',s.teacher_id,
   'room',s.room_id,'start',s.starts_at,'end',s.ends_at,'status',s.status) order by s.id)::text,'[]')),
  'reports',(select count(*) from public.teaching_logs l join public.sessions x on x.org_id=l.org_id and x.id=l.session_id
    where x.org_id=org and x.mixed_pay_mode='separate')) into result
 from public.sessions s where s.org_id=org and s.mixed_pay_mode='separate';
 return result;
end $$;
revoke all on function public.preview_legacy_separate_conversion() from public,anon,authenticated,service_role;
grant execute on function public.preview_legacy_separate_conversion() to authenticated;

create function public.convert_legacy_separate_groups(p_expected jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); snapshot jsonb; s public.sessions;
begin
 if auth.role() is distinct from 'authenticated' or org is null or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if exists(select 1 from public.audit_log where org_id=org and action='sessions.separate_groups_converted') then
  raise exception 'Separate groups already converted' using errcode='55000'; end if;
 snapshot:=public.preview_legacy_separate_conversion();
 if p_expected is null or snapshot is distinct from p_expected then raise exception 'Conversion count changed' using errcode='40001'; end if;
 set constraints public.sessions_teacher_free deferred;
 perform set_config('algth.mixed_regroup','checked-edit',true);
 for s in select * from public.sessions where org_id=org and mixed_pay_mode='separate' order by id for update nowait loop
  perform public.permit_session_overlap(s.id,org,s.teacher_id,s.starts_at,s.ends_at,s.room_id);
  update public.sessions set mixed_group_id=null,mixed_pay_mode=null,teacher_overlap_ok=true where id=s.id and org_id=org;
 end loop;
 perform set_config('algth.mixed_regroup','',true);
 set constraints public.sessions_teacher_free immediate;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'sessions.separate_groups_converted','sessions',org::text,snapshot);
 -- No reports, amounts, rates or periods are rewritten, even for historical/cancelled meetings.
 return snapshot;
end $$;
revoke all on function public.convert_legacy_separate_groups(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.convert_legacy_separate_groups(jsonb) to authenticated;

