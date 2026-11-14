-- O27a: LINE schedule copy - cancelled meeting lines and one-meeting change notice.
-- Step 3: cancelled meeting lines marked "Cancelled" (TH: "งดเรียน") with no number and no reason.
-- Numbering counts only scheduled meetings that happen.
-- Step 4: one-meeting change notice in admin calendar for moved, room-changed or cancelled meetings.
-- Same switches, room label checks, and IDs-only audit release record.

create or replace function public.class_schedule_copy(p_class uuid,p_round integer,p_locale text,
 p_action text default 'preview',p_expected text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.current_org(); v_code text; v_rows jsonb; v_row jsonb;
 v_allowed boolean; v_labels boolean; v_class_enabled boolean; v_hash text;
 v_text text; v_start timestamp; v_end timestamp; v_release boolean;
 v_snapshot jsonb; v_checked timestamptz; v_days text[];
 v_meeting_no integer:=0;
begin
 if v_org is null or auth.uid() is null or not public.has_role('admin',v_org) then
  raise exception 'schedule_export_denied' using errcode='42501'; end if;
 if not exists(select 1 from schedule_export_private.settings where org_id=v_org and enabled) then
  raise exception 'schedule_export_disabled' using errcode='55000'; end if;
 if p_round is null or p_round not between 1 and 9999 or p_locale is null or p_locale not in ('en','th')
  or p_action is null or p_action not in ('preview','copy','select')
  or (p_action<>'preview' and (p_expected is null or p_expected collate "C" !~ '^[0-9a-f]{64}$')) then
  raise exception 'schedule_export_invalid' using errcode='22023'; end if;

 select c.code, coalesce(g.enabled,false) and public.current_org()=v_org and public.has_role('admin',v_org),
  coalesce(a.enabled,false) and a.code=c.code,
  coalesce(q.labels,true),coalesce(q.rows,'[]'::jsonb),statement_timestamp()
 into v_code,v_allowed,v_class_enabled,v_labels,v_rows,v_checked
 from public.classes c
 left join schedule_export_private.settings g on g.org_id=c.org_id
 left join schedule_export_private.classes a on a.org_id=c.org_id and a.class_id=c.id
 left join lateral (
  select bool_and(x.status='cancelled' or x.room_id is null or (r.id is not null and approved.room_id is not null)) as labels,
   jsonb_agg(jsonb_build_object('id',x.id,'status',x.status,'start',x.starts_at,'end',x.ends_at,
    'room_id',x.room_id,'room',r.name,'branch',r.branch) order by x.starts_at,x.id) as rows
  from (
   select s.id,s.status,s.starts_at,s.ends_at,s.room_id from public.sessions s
   where s.org_id=c.org_id and s.class_id=c.id and s.round_number=p_round
    and s.status in ('scheduled','cancelled') and not s.unscheduled
   order by s.starts_at,s.id limit 501
  ) x
  left join public.rooms r on r.org_id=c.org_id and r.id=x.room_id
  left join schedule_export_private.rooms approved on approved.org_id=r.org_id and approved.room_id=r.id
   and approved.name=r.name and approved.branch=r.branch
 ) q on true
 where c.org_id=v_org and c.id=p_class and c.status in ('active','paused') and c.declined_at is null;
 if not found then raise exception 'schedule_export_denied' using errcode='42501'; end if;
 if v_allowed is not true or v_class_enabled is not true then
  raise exception 'schedule_export_disabled' using errcode='55000'; end if;
 if v_code is null or length(v_code) not between 1 and 60 or v_code collate "C" !~ '^[a-z]+[0-9]+$' or v_labels is not true then
  raise exception 'schedule_export_labels' using errcode='22023'; end if;
 if jsonb_array_length(v_rows)>500 then raise exception 'schedule_export_large' using errcode='22023'; end if;
 if jsonb_array_length(v_rows)=0 then raise exception 'schedule_export_empty' using errcode='22023'; end if;

 v_snapshot:=jsonb_build_object('org',v_org,'class',p_class,'code',v_code,'round',p_round,'locale',p_locale,'rows',v_rows);
 v_hash:=encode(sha256(convert_to(v_snapshot::text,'UTF8')),'hex');
 v_release:=p_action<>'preview' and p_expected=v_hash;
 if v_release then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
   values(v_org,auth.uid(),'schedule.export_released','classes',p_class::text,
    jsonb_build_object('round',p_round,'snapshot',v_hash,'action',p_action));
 end if;
 v_days:=case when p_locale='th' then array['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'] else array['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] end;
 v_text:=v_code||case when p_locale='th' then ' · รอบที่ ' else ' · Round ' end||p_round::text
  ||case when p_locale='th' then ' · เวลาไทย (UTC+7)' else ' · Thailand time (UTC+7)' end;
 for v_row in select value from jsonb_array_elements(v_rows) loop
  v_start:=(v_row->>'start')::timestamptz at time zone 'Asia/Bangkok';
  v_end:=(v_row->>'end')::timestamptz at time zone 'Asia/Bangkok';
  if (v_row->>'status')='cancelled' then
   v_text:=v_text||E'\n'||case when p_locale='th' then 'งดเรียน · ' else 'Cancelled · ' end
    ||v_days[extract(dow from v_start)::integer+1]||' '||to_char(v_start,'DD/MM/YYYY HH24:MI')||'–'
    ||case when v_start::date<>v_end::date then v_days[extract(dow from v_end)::integer+1]||' '||to_char(v_end,'DD/MM/YYYY ') else '' end
    ||to_char(v_end,'HH24:MI');
  else
   v_meeting_no:=v_meeting_no+1;
   v_text:=v_text||E'\n'||v_meeting_no::text||'. '||v_days[extract(dow from v_start)::integer+1]
    ||' '||to_char(v_start,'DD/MM/YYYY HH24:MI')||'–'
    ||case when v_start::date<>v_end::date then v_days[extract(dow from v_end)::integer+1]||' '||to_char(v_end,'DD/MM/YYYY ') else '' end
    ||to_char(v_end,'HH24:MI')||' · '
    ||case when v_row->>'room_id' is null then case when p_locale='th' then 'ยังไม่กำหนดห้อง' else 'Room unassigned' end
       else (v_row->>'branch')||' / '||(v_row->>'room') end;
  end if;
 end loop;
 return jsonb_build_object('text',v_text,'snapshot',v_hash,'checked_at',v_checked,
  'count',jsonb_array_length(v_rows),'released',v_release,'changed',p_action<>'preview' and not v_release);
end $$;
revoke all on function public.class_schedule_copy(uuid,integer,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.class_schedule_copy(uuid,integer,text,text,text) to authenticated;

-- Step 4: one-meeting change notice in admin calendar
create or replace function public.session_change_notice(
 p_session uuid,
 p_locale text,
 p_action text default 'preview',
 p_expected text default null
) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.current_org(); v_code text; v_class_id uuid; v_round integer;
 v_session public.sessions; v_hash text; v_text text; v_release boolean;
 v_snapshot jsonb; v_checked timestamptz:=statement_timestamp(); v_days text[];
 v_meeting_no integer:=0; v_kind text;
 v_start timestamptz; v_end timestamptz;
 v_old_start timestamptz; v_old_end timestamptz; v_old_room_id uuid;
 v_old_room_name text; v_old_branch text;
 v_new_room_name text; v_new_branch text;
 v_first_detail jsonb; v_first_action text;
begin
 if v_org is null or auth.uid() is null or not public.has_role('admin',v_org) then
  raise exception 'schedule_export_denied' using errcode='42501'; end if;
 if not exists(select 1 from schedule_export_private.settings where org_id=v_org and enabled) then
  raise exception 'schedule_export_disabled' using errcode='55000'; end if;
 if p_session is null or p_locale is null or p_locale not in ('en','th')
  or p_action is null or p_action not in ('preview','copy','select')
  or (p_action<>'preview' and (p_expected is null or p_expected collate "C" !~ '^[0-9a-f]{64}$')) then
  raise exception 'schedule_export_invalid' using errcode='22023'; end if;

 select * into v_session from public.sessions s where s.id=p_session and s.org_id=v_org;
 if not found then raise exception 'schedule_export_denied' using errcode='42501'; end if;
 select c.code, c.id, s.round_number into v_code, v_class_id, v_round
 from public.sessions s
 join public.classes c on c.id=s.class_id and c.org_id=s.org_id
 where s.id=p_session and s.org_id=v_org and c.status in ('active','paused') and c.declined_at is null;
 if not found then raise exception 'schedule_export_denied' using errcode='42501'; end if;

 if not exists(select 1 from schedule_export_private.classes a where a.org_id=v_org and a.class_id=v_class_id and a.enabled and a.code=v_code) then
  raise exception 'schedule_export_disabled' using errcode='55000'; end if;
 if v_code is null or length(v_code) not between 1 and 60 or v_code collate "C" !~ '^[a-z]+[0-9]+$' then
  raise exception 'schedule_export_labels' using errcode='22023'; end if;
 if v_session.unscheduled or v_round is null then
  raise exception 'schedule_export_invalid' using errcode='22023'; end if;

 v_days:=case when p_locale='th' then array['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'] else array['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] end;

 -- Case A: Meeting was cancelled
 if v_session.status='cancelled' then
  v_start:=v_session.starts_at at time zone 'Asia/Bangkok';
  v_end:=v_session.ends_at at time zone 'Asia/Bangkok';
  v_text:=v_code||case when p_locale='th' then ' · รอบที่ ' else ' · Round ' end||v_round::text
   ||case when p_locale='th' then ' · เวลาไทย (UTC+7)' else ' · Thailand time (UTC+7)' end||E'\n'
   ||case when p_locale='th' then 'งดเรียน: ' else 'Cancelled: ' end
   ||v_days[extract(dow from v_start)::integer+1]||' '||to_char(v_start,'DD/MM/YYYY HH24:MI')||'–'
   ||case when v_start::date<>v_end::date then v_days[extract(dow from v_end)::integer+1]||' '||to_char(v_end,'DD/MM/YYYY ') else '' end
   ||to_char(v_end,'HH24:MI');

 -- Case B: Meeting is scheduled: check for move or room change in audit_log
 else
  select (array_agg(a.detail order by a.created_at, a.id))[1],
         (array_agg(a.action order by a.created_at, a.id))[1]
  into v_first_detail, v_first_action
  from public.audit_log a
  where a.org_id=v_org and a.entity='sessions' and a.entity_id=p_session::text
    and a.action in ('session.edited', 'session.rescheduled', 'session.moved');

  if v_first_action is null then
   raise exception 'schedule_export_empty' using errcode='22023'; end if;

  if v_first_action='session.edited' then
   v_old_start:=(v_first_detail#>>'{from,starts_at}')::timestamptz;
   v_old_end:=(v_first_detail#>>'{from,ends_at}')::timestamptz;
   v_old_room_id:=nullif(v_first_detail#>>'{from,room_id}','')::uuid;
  elsif v_first_action in ('session.rescheduled', 'session.moved') then
   v_old_start:=(v_first_detail->>'from')::timestamptz;
   v_old_end:=v_old_start + (v_session.ends_at - v_session.starts_at);
   v_old_room_id:=v_session.room_id;
  end if;

  if v_old_start is null then
   raise exception 'schedule_export_empty' using errcode='22023'; end if;

  -- A change put back drops off
  if v_old_start=v_session.starts_at and v_old_end=v_session.ends_at and v_old_room_id is not distinct from v_session.room_id then
   raise exception 'schedule_export_empty' using errcode='22023'; end if;

  if v_old_start is distinct from v_session.starts_at or v_old_end is distinct from v_session.ends_at then
   v_kind:='moved';
  else
   v_kind:='room';
  end if;

  -- Verify room label approval for old room if assigned
  if v_old_room_id is not null then
   select r.name, r.branch into v_old_room_name, v_old_branch
   from public.rooms r
   join schedule_export_private.rooms a on a.org_id=r.org_id and a.room_id=r.id and a.name=r.name and a.branch=r.branch
   where r.org_id=v_org and r.id=v_old_room_id;
   if v_old_room_name is null then
    raise exception 'schedule_export_labels' using errcode='22023'; end if;
  end if;

  -- Verify room label approval for current room if assigned
  if v_session.room_id is not null then
   select r.name, r.branch into v_new_room_name, v_new_branch
   from public.rooms r
   join schedule_export_private.rooms a on a.org_id=r.org_id and a.room_id=r.id and a.name=r.name and a.branch=r.branch
   where r.org_id=v_org and r.id=v_session.room_id;
   if v_new_room_name is null then
    raise exception 'schedule_export_labels' using errcode='22023'; end if;
  end if;

  -- Calculate meeting number among scheduled meetings of the round
  select count(*) into v_meeting_no
  from public.sessions m
  where m.org_id=v_org and m.class_id=v_session.class_id and m.round_number=v_session.round_number
    and m.status='scheduled' and not m.unscheduled
    and (m.starts_at < v_session.starts_at or (m.starts_at = v_session.starts_at and m.id <= v_session.id));

  v_start:=v_session.starts_at at time zone 'Asia/Bangkok';
  v_end:=v_session.ends_at at time zone 'Asia/Bangkok';
  v_old_start:=v_old_start at time zone 'Asia/Bangkok';
  v_old_end:=v_old_end at time zone 'Asia/Bangkok';

  v_text:=v_code||case when p_locale='th' then ' · รอบที่ ' else ' · Round ' end||v_round::text
   ||case when p_locale='th' then ' · เวลาไทย (UTC+7)' else ' · Thailand time (UTC+7)' end||E'\n'
   ||case when p_locale='th' then
      case when v_kind='moved' then 'ครั้งที่ '||v_meeting_no::text||' เปลี่ยนเวลา'
           else 'ครั้งที่ '||v_meeting_no::text||' เปลี่ยนห้อง' end
     else
      case when v_kind='moved' then 'Meeting '||v_meeting_no::text||' moved'
           else 'Meeting '||v_meeting_no::text||' room changed' end
     end||E'\n'
   ||case when p_locale='th' then 'จาก: ' else 'From: ' end
   ||v_days[extract(dow from v_old_start)::integer+1]||' '||to_char(v_old_start,'DD/MM/YYYY HH24:MI')||'–'
   ||case when v_old_start::date<>v_old_end::date then v_days[extract(dow from v_old_end)::integer+1]||' '||to_char(v_old_end,'DD/MM/YYYY ') else '' end
   ||to_char(v_old_end,'HH24:MI')||' · '
   ||case when v_old_room_id is null then case when p_locale='th' then 'ยังไม่กำหนดห้อง' else 'Room unassigned' end
      else v_old_branch||' / '||v_old_room_name end||E'\n'
   ||case when p_locale='th' then 'เป็น: ' else 'To: ' end
   ||v_days[extract(dow from v_start)::integer+1]||' '||to_char(v_start,'DD/MM/YYYY HH24:MI')||'–'
   ||case when v_start::date<>v_end::date then v_days[extract(dow from v_end)::integer+1]||' '||to_char(v_end,'DD/MM/YYYY ') else '' end
   ||to_char(v_end,'HH24:MI')||' · '
   ||case when v_session.room_id is null then case when p_locale='th' then 'ยังไม่กำหนดห้อง' else 'Room unassigned' end
      else v_new_branch||' / '||v_new_room_name end;
 end if;

 v_snapshot:=jsonb_build_object('org',v_org,'session',p_session,'class',v_class_id,'round',v_round,'locale',p_locale,'text',v_text);
 v_hash:=encode(sha256(convert_to(v_snapshot::text,'UTF8')),'hex');
 v_release:=p_action<>'preview' and p_expected=v_hash;

 if v_release then
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
   values(v_org,auth.uid(),'schedule.notice_released','sessions',p_session::text,
    jsonb_build_object('class_id',v_class_id,'round',v_round,'snapshot',v_hash,'action',p_action));
 end if;

 return jsonb_build_object('text',v_text,'snapshot',v_hash,'checked_at',v_checked,
  'count',1,'released',v_release,'changed',p_action<>'preview' and not v_release);
end $$;
revoke all on function public.session_change_notice(uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.session_change_notice(uuid,text,text,text) to authenticated;
