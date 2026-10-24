-- Owner 10 Oct: a crossing overlap can be converted to highest pay, case by case.
-- This separate audited action never moves a meeting or changes a rate/report approval.
alter table public.session_overlap_permits add column target_group uuid;
create table public.highest_overlap_cases(
 id uuid primary key, org_id uuid not null references public.orgs(id),
 actor_id uuid not null, reason text not null check(length(btrim(reason)) between 1 and 500),
 preview jsonb not null, created_at timestamptz not null default now()
);
alter table public.highest_overlap_cases enable row level security;
revoke all on public.highest_overlap_cases from public,anon,authenticated,service_role;
grant select on public.highest_overlap_cases to authenticated;
create policy highest_overlap_case_admin_read on public.highest_overlap_cases for select to authenticated
 using(org_id=(select public.current_org()) and (select public.has_role('admin',org_id)));

create function public.is_case_highest_member(p_org uuid,p_group uuid,p_id uuid,p_class uuid,p_teacher uuid,p_room uuid,p_start timestamptz,p_end timestamptz) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.highest_overlap_cases c,jsonb_array_elements(c.preview->'meetings') m
  where c.org_id=p_org and c.id=p_group and (m->>'id')::uuid=p_id and (m->>'class_id')::uuid=p_class
   and (m->>'teacher_id')::uuid=p_teacher and (m->>'room_id')::uuid is not distinct from p_room
   and (m->>'starts_at')::timestamptz=p_start and (m->>'ends_at')::timestamptz=p_end)
$$;
revoke all on function public.is_case_highest_member(uuid,uuid,uuid,uuid,uuid,uuid,timestamptz,timestamptz) from public,anon,authenticated,service_role;

create or replace function public.guard_teacher_overlap() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare case_group boolean;
begin
 perform public.lock_room_schedule(new.org_id);
 if tg_op='UPDATE' and ((new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at)
  is distinct from (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at)
  or (old.status='cancelled' and new.status<>'cancelled')) then new.teacher_overlap_ok:=false; end if;
 case_group:=exists(select 1 from public.highest_overlap_cases where id=new.mixed_group_id and org_id=new.org_id);
 if case_group and not public.is_case_highest_member(new.org_id,new.mixed_group_id,new.id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at) then
  raise exception 'Audited group coordinates changed' using errcode='40001'; end if;
 -- Old scheduling RPCs and direct service writes cannot borrow an existing
 -- flagged meeting's approval for a new/moved ordinary meeting. A checked case
 -- may include flagged peers that this same transaction is about to convert.
 if not new.teacher_overlap_ok and new.status<>'cancelled'
  and not exists(select 1 from public.session_overlap_permits p where p.org_id=new.org_id and p.session_id=new.id
   and p.transaction_id=txid_current() and p.actor_id=auth.uid() and p.target_group is null
   and p.teacher_id=new.teacher_id and p.starts_at=new.starts_at and p.ends_at=new.ends_at and p.room_id is not distinct from new.room_id)
  and (tg_op='INSERT'
  or (new.org_id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at,old.status='cancelled',old.teacher_overlap_ok)
   is distinct from (old.org_id,old.class_id,old.teacher_id,old.room_id,old.starts_at,old.ends_at,false,false)) then
  if exists(select 1 from public.sessions x where x.org_id=new.org_id and x.id<>new.id and x.teacher_id=new.teacher_id
   and x.teacher_overlap_ok and x.status<>'cancelled' and tstzrange(x.starts_at,x.ends_at) && tstzrange(new.starts_at,new.ends_at)
   and not(case_group and public.is_case_highest_member(new.org_id,new.mixed_group_id,x.id,x.class_id,x.teacher_id,x.room_id,x.starts_at,x.ends_at))) then
   raise exception 'Fresh teacher overlap approval required' using errcode='23P01'; end if;
 end if;
 if (new.teacher_overlap_ok and (tg_op='INSERT' or not old.teacher_overlap_ok))
  or (case_group and (tg_op='INSERT' or new.mixed_group_id is distinct from old.mixed_group_id)) then
  if auth.role() is distinct from 'authenticated' or new.org_id is distinct from public.current_org() or not public.has_role('admin',new.org_id) then
   raise exception 'Admin required' using errcode='42501'; end if;
  delete from public.session_overlap_permits p where p.org_id=new.org_id and p.transaction_id=pg_catalog.txid_current()
   and p.session_id=new.id and p.actor_id=auth.uid() and p.teacher_id=new.teacher_id
   and p.starts_at=new.starts_at and p.ends_at=new.ends_at and p.room_id is not distinct from new.room_id
   and p.target_group is not distinct from case when case_group then new.mixed_group_id end;
  if not found then raise exception 'Checked overlap approval required' using errcode='42501'; end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_teacher_overlap() from public,anon,authenticated,service_role;

-- Private plan: serialized, complete peer/group union; no chain, duplicate class,
-- cross-branch/teacher/period, self-review, closed period or payout can pass.
create function public.plan_highest_overlap_case(p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); s public.sessions; item record; ids uuid[]; groups uuid[];
 branch text; period date; meetings jsonb; reports jsonb; after_reports jsonb:='[]'; snapshot jsonb;
 case_id uuid; l jsonb; base jsonb; pay jsonb; winner uuid; pending boolean;
begin
 if auth.role() is distinct from 'authenticated' or org is null or not public.has_role('admin',org) then
  raise exception 'Admin required' using errcode='42501'; end if;
 perform public.lock_room_schedule(org);
 if org is distinct from public.current_org() or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 select * into s from public.sessions where org_id=org and id=p_id and status<>'cancelled' for update;
 if s.id is null then raise exception 'Meeting unavailable' using errcode='42501'; end if;
 select public.schedule_branch(r.branch) into branch from public.rooms r where r.org_id=org and r.id=s.room_id and r.active;
 if coalesce(branch,'')='' then raise exception 'Same known branch required' using errcode='22023'; end if;
 select start_date into period from public.pay_period_for(public.bangkok_date(s.starts_at));
 select array_agg(x.id order by x.id),array_agg(distinct x.mixed_group_id) filter(where x.mixed_group_id is not null)
 into ids,groups from public.sessions x where x.org_id=org and x.teacher_id=s.teacher_id and x.status<>'cancelled'
  and tstzrange(x.starts_at,x.ends_at) && tstzrange(s.starts_at,s.ends_at);
 select array_agg(x.id order by x.id) into ids from public.sessions x where x.org_id=org and x.status<>'cancelled'
  and (x.id=any(ids) or x.mixed_group_id=any(groups));
 if cardinality(ids)<2 then raise exception 'No overlapping meetings' using errcode='22023'; end if;
 if exists(select 1 from public.sessions a join public.sessions b on b.org_id=a.org_id and b.id>a.id
  where a.org_id=org and a.id=any(ids) and b.id=any(ids)
   and (a.class_id=b.class_id or not(a.starts_at<b.ends_at and b.starts_at<a.ends_at))) then
  raise exception 'Every pair must overlap and use distinct classes' using errcode='22023'; end if;
 -- An outside peer of any included member would survive conversion as an
 -- unapproved overlap. Reject the chain now, instead of offering an unsavable case.
 if exists(select 1 from public.sessions x where x.org_id=org and x.teacher_id=s.teacher_id
  and x.status<>'cancelled' and not(x.id=any(ids)) and exists(
   select 1 from public.sessions member where member.org_id=org and member.id=any(ids)
    and tstzrange(member.starts_at,member.ends_at) && tstzrange(x.starts_at,x.ends_at))) then
  raise exception 'Every pair must overlap and use distinct classes' using errcode='22023'; end if;
 for item in select x.*,public.schedule_branch(r.branch) as room_branch from public.sessions x
  left join public.rooms r on r.id=x.room_id and r.org_id=x.org_id
  where x.org_id=org and x.id=any(ids) order by x.id for update of x nowait loop
  if item.teacher_id<>s.teacher_id or item.room_branch is distinct from branch then raise exception 'Same teacher and branch required' using errcode='22023'; end if;
  if (select start_date from public.pay_period_for(public.bangkok_date(item.starts_at)))<>period then raise exception 'Same pay period required' using errcode='22023'; end if;
  perform public.require_open_pay_period(org,item.starts_at);
 end loop;
 for item in select l.* from public.teaching_logs l where l.org_id=org and l.session_id=any(ids) order by l.id for update nowait loop
  if item.author_id=auth.uid() then raise exception 'You cannot change your own report pay' using errcode='42501'; end if;
  if exists(select 1 from public.payouts p where p.org_id=org and p.period_start=period and p.teacher_id=item.author_id) then
   raise exception 'Report already paid' using errcode='55000'; end if;
 end loop;
 select jsonb_agg(jsonb_build_object('id',x.id,'class_id',x.class_id,'teacher_id',x.teacher_id,'room_id',x.room_id,
  'starts_at',x.starts_at,'ends_at',x.ends_at,'status',x.status,'mixed_group_id',x.mixed_group_id,'mixed_pay_mode',x.mixed_pay_mode,
  'teacher_overlap_ok',x.teacher_overlap_ok,'pay_kind',x.pay_kind,'course_levels',x.course_levels) order by x.id)
 into meetings from public.sessions x where x.org_id=org and x.id=any(ids);
 select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'session_id',l.session_id,'author_id',l.author_id,'status',l.status,
  'pay_detail',l.pay_detail,'pay_amount',l.pay_amount,'payable',l.payable,'updated_at',l.updated_at,'reviewed_at',l.reviewed_at) order by l.id),'[]')
 into reports from public.teaching_logs l where l.org_id=org and l.session_id=any(ids);
 snapshot:=jsonb_build_object('anchor',p_id,'meetings',meetings,'reports',reports,'period_start',period);
 case_id:=md5(snapshot::text)::uuid;
 if exists(select 1 from public.sessions x where x.org_id=org and x.id=any(ids) and x.mixed_group_id is distinct from s.mixed_group_id)
  or s.mixed_group_id is null or s.mixed_pay_mode is distinct from 'highest' then null;
 else raise exception 'Meetings already pay highest together' using errcode='22023'; end if;
 pending:=exists(select 1 from public.sessions x where x.org_id=org and x.id=any(ids) and not exists(
  select 1 from public.teaching_logs l where l.org_id=org and l.session_id=x.id and l.author_id=x.teacher_id and l.status='approved'))
  or exists(select 1 from jsonb_array_elements(reports) r where r->>'status'='approved' and coalesce(public.mixed_original_pay(r->'pay_detail')->'reasons','[]') ? 'no-rate');
 for l in select value from jsonb_array_elements(reports) where value->>'status'='approved' loop
  base:=public.mixed_original_pay(l->'pay_detail');
  select (r->>'id')::uuid into winner from jsonb_array_elements(reports) r
   where r->>'status'='approved' and r->>'author_id'=l->>'author_id'
    and coalesce((public.mixed_original_pay(r->'pay_detail')->>'eligible')::boolean,false)
   order by (public.mixed_original_pay(r->'pay_detail')->>'amount')::numeric desc,r->>'id' limit 1;
  pay:=base||jsonb_build_object('mixed_original',base,'mixed_group_id',case_id,'mixed_pay_mode','highest','mixed_winner',winner);
  if coalesce((base->>'eligible')::boolean,false) then
   if pending then pay:=pay||jsonb_build_object('amount',0,'eligible',false,'reasons',jsonb_build_array('mixed-pending'));
   elsif winner is distinct from (l->>'id')::uuid then pay:=pay||jsonb_build_object('amount',0,'eligible',false,'reasons',jsonb_build_array('mixed-covered')); end if;
  end if;
  after_reports:=after_reports||jsonb_build_array(jsonb_build_object('id',l->>'id','session_id',l->>'session_id','author_id',l->>'author_id',
   'before',jsonb_build_object('amount',l->'pay_amount','payable',l->'payable','detail',l->'pay_detail'),
   'after',jsonb_build_object('amount',pay->'amount','payable',pay->'eligible','detail',pay)));
 end loop;
 return snapshot||jsonb_build_object('case_id',case_id,'pending',pending,'pay_changes',after_reports,'scheduling_version',3);
end $$;
revoke all on function public.plan_highest_overlap_case(uuid) from public,anon,authenticated,service_role;

create function public.preview_highest_overlap_case(p_id uuid) returns jsonb
language sql security definer set search_path=pg_catalog as $$ select public.plan_highest_overlap_case(p_id) $$;
revoke all on function public.preview_highest_overlap_case(uuid) from public,anon,authenticated,service_role;
grant execute on function public.preview_highest_overlap_case(uuid) to authenticated;

create function public.save_highest_overlap_case(p_id uuid,p_reason text,p_expected jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); plan jsonb; m jsonb; case_id uuid; case_reason text:=btrim(p_reason,E' \t\r\n');
begin
 if auth.role() is distinct from 'authenticated' or org is null or not public.has_role('admin',org) then raise exception 'Admin required' using errcode='42501'; end if;
 if case_reason is null or length(case_reason) not between 1 and 500 then raise exception 'A reason is required' using errcode='22023'; end if;
 perform public.lock_room_schedule(org);
 -- Exact retry after a lost reply returns the committed receipt, never repeats the pay write.
 if p_expected->>'anchor'=p_id::text then
  select c.id into case_id from public.highest_overlap_cases c where c.org_id=org and c.id=(p_expected->>'case_id')::uuid
   and c.actor_id=auth.uid() and c.reason=case_reason and c.preview=p_expected;
  if case_id is not null then return jsonb_build_object('case_id',case_id); end if;
 end if;
 plan:=public.plan_highest_overlap_case(p_id);
 if p_expected is distinct from plan then raise exception 'Pay case changed; preview again' using errcode='40001'; end if;
 case_id:=(plan->>'case_id')::uuid;
 insert into public.highest_overlap_cases(id,org_id,actor_id,reason,preview) values(case_id,org,auth.uid(),case_reason,plan);
 set constraints public.sessions_teacher_free deferred;
 perform set_config('algth.mixed_regroup','checked-edit',true);
 for m in select value from jsonb_array_elements(plan->'meetings') loop
  insert into public.session_overlap_permits(org_id,transaction_id,session_id,actor_id,teacher_id,starts_at,ends_at,room_id,target_group)
   values(org,txid_current(),(m->>'id')::uuid,auth.uid(),(m->>'teacher_id')::uuid,(m->>'starts_at')::timestamptz,(m->>'ends_at')::timestamptz,(m->>'room_id')::uuid,case_id);
  update public.sessions set teacher_overlap_ok=false,mixed_group_id=case_id,mixed_pay_mode='highest' where org_id=org and id=(m->>'id')::uuid;
 end loop;
 perform set_config('algth.mixed_regroup','',true);
 set constraints public.sessions_teacher_free immediate;
 perform public.refresh_mixed_pay(case_id);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'sessions.highest_overlap_case','sessions',p_id::text,jsonb_build_object('reason',case_reason,'case_id',case_id,'preview',plan));
 return jsonb_build_object('case_id',case_id);
end $$;
revoke all on function public.save_highest_overlap_case(uuid,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.save_highest_overlap_case(uuid,text,jsonb) to authenticated;

create function public.guard_approved_overlap_branch() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform public.lock_room_schedule(new.org_id);
 if public.schedule_branch(new.branch) is distinct from public.schedule_branch(old.branch) and exists(
  select 1 from public.sessions s where s.org_id=new.org_id and s.room_id=new.id and
   (s.teacher_overlap_ok or exists(select 1 from public.sessions peer where peer.org_id=s.org_id and peer.id<>s.id
    and peer.teacher_overlap_ok and peer.teacher_id=s.teacher_id and peer.status<>'cancelled' and s.status<>'cancelled'
    and tstzrange(peer.starts_at,peer.ends_at) && tstzrange(s.starts_at,s.ends_at)))) then
  raise exception 'A room with approved overlaps cannot change branch' using errcode='55000'; end if;
 return new;
end $$;
revoke all on function public.guard_approved_overlap_branch() from public,anon,authenticated,service_role;
create trigger guard_approved_overlap_branch before update of branch on public.rooms for each row execute function public.guard_approved_overlap_branch();

-- Audited crossing exception: exact case coordinates and one-use authorization.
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
   and not (exists(select 1 from public.session_overlap_permits p where p.org_id=new.org_id and p.session_id=new.id
     and p.transaction_id=pg_catalog.txid_current() and p.actor_id=auth.uid() and p.target_group=new.mixed_group_id
     and p.teacher_id=new.teacher_id and p.starts_at=new.starts_at and p.ends_at=new.ends_at and p.room_id is not distinct from new.room_id)
    and public.is_case_highest_member(new.org_id,new.mixed_group_id,new.id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at))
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
    or ((new.mixed_pay_mode='highest' or s.mixed_pay_mode='highest') and not public.is_case_highest_member(new.org_id,new.mixed_group_id,new.id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at) and not ((s.starts_at<=new.starts_at and s.ends_at>=new.ends_at)
     or (new.starts_at<=s.starts_at and new.ends_at>=s.ends_at))))) then
   raise exception 'Mixed group rule' using errcode='23P01'; end if;
 end if;
 -- Also when a cancelled grouped meeting is scheduled again (Relief 9 Oct 01:02 P3 b): it rejoins the group as it stands.
 if tg_op='INSERT' or (new.mixed_group_id,new.mixed_pay_mode,old.status='cancelled' and new.status<>'cancelled')
   is distinct from (old.mixed_group_id,old.mixed_pay_mode,false) then
  if not public.has_role('admin',new.org_id) then raise exception 'Admin required' using errcode='42501'; end if;
  if tg_op='UPDATE' and exists(select 1 from public.teaching_logs where org_id=old.org_id and session_id=old.id) and not (exists(select 1 from public.session_overlap_permits p where p.org_id=new.org_id and p.session_id=new.id
     and p.transaction_id=pg_catalog.txid_current() and p.actor_id=auth.uid() and p.target_group=new.mixed_group_id
     and p.teacher_id=new.teacher_id and p.starts_at=new.starts_at and p.ends_at=new.ends_at and p.room_id is not distinct from new.room_id)
    and public.is_case_highest_member(new.org_id,new.mixed_group_id,new.id,new.class_id,new.teacher_id,new.room_id,new.starts_at,new.ends_at)) then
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
revoke all on function public.guard_mixed_booking() from public,anon,authenticated,service_role;
