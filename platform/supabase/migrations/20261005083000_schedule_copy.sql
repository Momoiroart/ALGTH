-- W7. Nothing is enabled by this migration. Owner-only enablement follows
-- exact policy adoption, notices, class destination approval and Relief gates.
-- No destinations, people, contacts or copied text are stored here.
create schema schedule_export_private;
revoke all on schema schedule_export_private from public,anon,authenticated,service_role;
create table schedule_export_private.settings (
 org_id uuid primary key references public.orgs(id),
 enabled boolean not null default false
);
create table schedule_export_private.classes (
 org_id uuid not null, class_id uuid not null,
 code text not null check (length(code) between 1 and 60 and code collate "C" ~ '^[a-z]+[0-9]+$'),
 enabled boolean not null default false,
 primary key(org_id,class_id),
 foreign key(org_id,class_id) references public.classes(org_id,id) on delete cascade
);
create table schedule_export_private.rooms (
 org_id uuid not null, room_id uuid not null,
 name text not null, branch text not null,
 primary key(org_id,room_id),
 foreign key(org_id,room_id) references public.rooms(org_id,id) on delete cascade,
 -- Canonical non-personal labels from the Owner's 5 October room rule and D4.
 -- Other room labels remain unsupported until separately reviewed/approved.
 check ((branch='Samyan' and name collate "C" ~ '^SY[1-4]$')
     or (branch='Pinklao' and name collate "C" ~ '^PK[1-4]$')
     or (branch='Ekkamai' and name collate "C" ~ '^EK[1-3]$')
     or (branch='Online' and name collate "C" ~ '^Z[1-9][0-9]{0,3}$'))
);
alter table schedule_export_private.settings enable row level security;
alter table schedule_export_private.classes enable row level security;
alter table schedule_export_private.rooms enable row level security;
revoke all on all tables in schema schedule_export_private from public,anon,authenticated,service_role;

-- One bounded SQL statement takes the full round, labels, authorization and
-- switches from one MVCC snapshot. No paged calls or teacher-filtered reads.
-- A changed snapshot returns a new preview only; never releases unseen text.
create function public.class_schedule_copy(p_class uuid,p_round integer,p_locale text,
 p_action text default 'preview',p_expected text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid:=public.current_org(); v_code text; v_rows jsonb; v_row jsonb;
 v_allowed boolean; v_labels boolean; v_class_enabled boolean; v_hash text;
 v_text text; v_start timestamp; v_end timestamp; v_release boolean;
 v_snapshot jsonb; v_checked timestamptz; v_days text[];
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
  select bool_and(x.room_id is null or (r.id is not null and approved.room_id is not null)) as labels,
   jsonb_agg(jsonb_build_object('id',x.id,'start',x.starts_at,'end',x.ends_at,
    'room_id',x.room_id,'room',r.name,'branch',r.branch) order by x.starts_at,x.id) as rows
  from (
   select s.id,s.starts_at,s.ends_at,s.room_id from public.sessions s
   where s.org_id=c.org_id and s.class_id=c.id and s.round_number=p_round
    and s.status='scheduled' and not s.unscheduled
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
  -- Audit failure aborts this transaction and returns no text. This event
  -- means authorized release, never proof of a clipboard write or LINE paste.
  insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
   values(v_org,auth.uid(),'schedule.export_released','classes',p_class::text,
    jsonb_build_object('round',p_round,'snapshot',v_hash,'action',p_action));
 end if;
 v_days:=case when p_locale='th' then array['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'] else array['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] end;
 v_text:=v_code||case when p_locale='th' then ' · รอบที่ ' else ' · Round ' end||p_round::text
  ||case when p_locale='th' then ' · เวลาไทย (UTC+7)' else ' · Thailand time (UTC+7)' end;
 for v_row in select value || jsonb_build_object('number',ordinality) from jsonb_array_elements(v_rows) with ordinality loop
  v_start:=(v_row->>'start')::timestamptz at time zone 'Asia/Bangkok';
  v_end:=(v_row->>'end')::timestamptz at time zone 'Asia/Bangkok';
  v_text:=v_text||E'\n'||(v_row->>'number')||'. '||v_days[extract(dow from v_start)::integer+1]
   ||' '||to_char(v_start,'DD/MM/YYYY HH24:MI')||'–'
   ||case when v_start::date<>v_end::date then v_days[extract(dow from v_end)::integer+1]||' '||to_char(v_end,'DD/MM/YYYY ') else '' end
   ||to_char(v_end,'HH24:MI')||' · '
   ||case when v_row->>'room_id' is null then case when p_locale='th' then 'ยังไม่กำหนดห้อง' else 'Room unassigned' end
      else (v_row->>'branch')||' / '||(v_row->>'room') end;
 end loop;
 return jsonb_build_object('text',v_text,'snapshot',v_hash,'checked_at',v_checked,
  'count',jsonb_array_length(v_rows),'released',v_release,'changed',p_action<>'preview' and not v_release);
end $$;
revoke all on function public.class_schedule_copy(uuid,integer,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.class_schedule_copy(uuid,integer,text,text,text) to authenticated;
