-- GPT's admin queue (TEAM_CHAT 23 Oct 10:10; signatures agreed 12:41 and 12:42): the slips still waiting across the
-- school in one call, and linking a registration plus adding its pupils to classes in one transaction.

-- Browser, admin: submitted slips across the school, or only in p_classes, oldest upload first. Rows carry the
-- list_payment_slips fields plus class_id; at most 200, with the full count in 'total'.
create function public.list_pending_payment_slips(p_classes uuid[] default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=slip_private.admin_org(); result jsonb; n integer;
begin
 select count(*) into n from slip_private.slips x join public.sessions s on s.org_id=x.org_id and s.id=x.session_id
  where x.org_id=org and x.status='submitted' and x.uploaded_at is not null and (p_classes is null or s.class_id=any(p_classes));
 select coalesce(jsonb_agg(t.j order by t.uploaded_at,t.id),'[]') into result from (
  select x.id,x.uploaded_at,jsonb_build_object('id',x.id,'session_id',x.session_id,'class_id',s.class_id,'starts_at',s.starts_at,
    'student_id',x.student_id,'student_name',sp.display_name,'parent_id',x.parent_id,'parent_name',pp.display_name,'mime',x.mime,
    'size_bytes',x.size_bytes,'status',x.status,'uploaded_at',x.uploaded_at,'reviewed_at',x.reviewed_at,
    'check',case when c.slip_id is null then null else jsonb_build_object('verdict',c.verdict,'reason',c.reason,'amount',c.amount,
     'transferred_at',c.transferred_at,'amount_match',c.amount_match,'receiver_match',c.receiver_match,'processor',c.processor,
     'checked_at',c.checked_at,'reused_of',c.reused_of) end) j
  from slip_private.slips x
  join public.sessions s on s.org_id=x.org_id and s.id=x.session_id
  join public.profiles sp on sp.org_id=x.org_id and sp.id=x.student_id
  join public.profiles pp on pp.org_id=x.org_id and pp.id=x.parent_id
  left join slip_private.slip_checks c on c.slip_id=x.id
  where x.org_id=org and x.status='submitted' and x.uploaded_at is not null and (p_classes is null or s.class_id=any(p_classes))
  order by x.uploaded_at,x.id limit 200) t;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'payment_slip.listed','payment_slips',org::text,
   jsonb_build_object('pending',true,'class_ids',to_jsonb(p_classes),'count',jsonb_array_length(result),'total',n));
 return jsonb_build_object('rows',result,'total',n);
end $$;
revoke all on function public.list_pending_payment_slips(uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.list_pending_payment_slips(uuid[]) to authenticated;

-- Browser, admin: link_parent_registration, then add each child that has a class_id to that class (same school, active
-- or paused); a child already in the class is skipped. An entry already linked to p_parent skips the link step, so the
-- queue's "linked, not in a class yet" list uses this too. Any error undoes the whole call.
create function public.enrol_parent_registration(p_id uuid, p_parent uuid, p_children jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=registration_private.admin_org(); was text; linked_to uuid; k jsonb; pupil uuid; cls uuid;
 added jsonb:='[]'; skipped jsonb:='[]';
begin
 select status,linked_parent_id into was,linked_to from registration_private.requests where org_id=org and id=p_id for update;
 if was is null then raise exception 'Not found' using errcode='P0002'; end if;
 if jsonb_typeof(coalesce(p_children,'[]'))<>'array' then raise exception 'Bad children' using errcode='22023'; end if;
 if was<>'linked' then perform public.link_parent_registration(p_id,p_parent,p_children);
 elsif linked_to is distinct from p_parent then raise exception 'Linked to another parent' using errcode='40001'; end if;
 for k in select value from jsonb_array_elements(coalesce(p_children,'[]')) loop
  continue when k->>'class_id' is null;
  pupil:=(k->>'student_id')::uuid; cls:=(k->>'class_id')::uuid;
  -- The link step checked the guardian link; on the already-linked path this keeps the pupil to the entry's own children.
  if not exists(select 1 from registration_private.children where request_id=p_id and linked_student_id=pupil) then
   raise exception 'Pupil not in this registration' using errcode='22023'; end if;
  if not exists(select 1 from public.classes where org_id=org and id=cls and status in ('active','paused')) then
   raise exception 'Class not found' using errcode='22023'; end if;
  insert into public.class_members(org_id,class_id,student_id) values(org,cls,pupil) on conflict do nothing;
  if found then added:=added||jsonb_build_object('student_id',pupil,'class_id',cls);
  else skipped:=skipped||jsonb_build_object('student_id',pupil,'class_id',cls); end if;
 end loop;
 return jsonb_build_object('added',added,'skipped',skipped);
end $$;
revoke all on function public.enrol_parent_registration(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.enrol_parent_registration(uuid,uuid,jsonb) to authenticated;
