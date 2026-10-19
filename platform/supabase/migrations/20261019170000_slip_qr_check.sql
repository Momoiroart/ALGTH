-- Rule 39i (adopted 19 Oct 2026): automatic slip QR check. After a slip is submitted, the payment-slip edge function
-- reads only the verification QR of the stored image in memory and sends only its text to EasySlip. Kept here, per
-- slip: the verdict (valid / invalid / not_found / not_checked with a reason code), the amount, the transfer time,
-- whether the amount and the receiving account matched (yes/no/null), the processor, the check time and a keyed hash
-- (HMAC-SHA256 made by the edge with the Owner's SLIP_QR_HASH_KEY) of bank code plus reference for reused-slip
-- detection. Names, account numbers, references and the processor's reply never reach the database. The check only
-- advises the admin; it never changes the slip's status (39i c). OFF until 39i g, by its own switch below.
-- Fees: no fee per session exists anywhere in the schema, so amount_match stays null ("not compared"); the fee is never
-- sent to the processor.

-- 39i g: the school's QR-check switch, owner SQL only, separate from the slips switch (enabled). The check runs only
-- while BOTH are on (and the edge has its two keys).
--   enable:  update slip_private.settings set qr_check=true, updated_at=now() where org_id='<school>';
--   disable: update slip_private.settings set qr_check=false, updated_at=now() where org_id='<school>';
alter table slip_private.settings add column qr_check boolean not null default false;

-- One row per checked slip, removed with the slip (39i d). qr_hash is held only by the FIRST slip that showed that QR
-- (unique per school); a later slip with the same QR keeps no hash and links to it with reused_of.
-- shortcut: removing the first slip also drops its hash and unlinks the reused ones (set null); a later "Check again"
-- on a reused slip then takes the hash over. Upgrade to a kept hash list if reused slips must survive removals.
create table slip_private.slip_checks (
 slip_id uuid primary key references slip_private.slips(id) on delete cascade,
 org_id uuid not null references public.orgs(id),
 verdict text not null check (verdict in ('valid','invalid','not_found','not_checked')),
 reason text check (reason ~ '^[a-z_]{2,40}$'),
 amount numeric(12,2) check (amount >= 0),
 transferred_at timestamptz,
 amount_match boolean,
 receiver_match boolean,
 processor text not null default 'easyslip' check (processor = 'easyslip'),
 checked_at timestamptz not null default now(),
 qr_hash text check (qr_hash ~ '^[0-9a-f]{64}$'),
 reused_of uuid references slip_private.slips(id) on delete set null,
 constraint slip_checks_not_self check (reused_of is distinct from slip_id),
 constraint slip_checks_hash_or_link check (qr_hash is null or reused_of is null),
 constraint slip_checks_found check (verdict = 'valid' or (amount is null and transferred_at is null and amount_match is null and receiver_match is null))
);
create unique index slip_checks_hash on slip_private.slip_checks(org_id, qr_hash) where qr_hash is not null;
create index slip_checks_reused on slip_private.slip_checks(reused_of) where reused_of is not null;

create function slip_private.qr_enabled(p_org uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce((select s.enabled and s.qr_check from slip_private.settings s where s.org_id=p_org),false)
$$;
revoke all on function slip_private.qr_enabled(uuid) from public,anon,authenticated,service_role;

-- Edge (service role): may this check run, and on which stored file. p_recheck false: the uploader, right after the
-- confirm step, for a submitted slip of a still-linked pupil. p_recheck true: "Check again", an active admin of the
-- slip's school only. Refuses while either switch is off (55000), a missing slip (P0002) and anyone else (42501).
-- Audited with IDs only: the file is read.
create function public.payment_slip_qr_start(p_actor uuid, p_slip uuid, p_recheck boolean) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare r record; admin boolean;
begin
 select x.org_id,x.object_path,x.mime,x.parent_id,x.student_id,x.status into r from slip_private.slips x
  where x.id=p_slip and x.uploaded_at is not null;
 if r.org_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if not slip_private.qr_enabled(r.org_id) then raise exception 'Slip QR check is off' using errcode='55000'; end if;
 admin:=coalesce(public.ops_admin_org(p_actor)=r.org_id,false);
 if (p_recheck and not admin) or (not p_recheck and not (r.parent_id=p_actor and r.status='submitted'
   and coalesce(slip_private.linked_parent_org(p_actor,r.student_id)=r.org_id,false))) then
  raise exception 'Slip access denied' using errcode='42501'; end if;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,p_actor,'payment_slip.qr_started','payment_slips',p_slip::text,
   jsonb_build_object('by',case when p_recheck then 'admin' else 'parent' end));
 return jsonb_build_object('path',r.object_path,'mime',r.mime);
end $$;
revoke all on function public.payment_slip_qr_start(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.payment_slip_qr_start(uuid,uuid,boolean) to service_role;

-- Edge (service role): store one check result (a newer check replaces the older one). The reuse lookup happens here,
-- under a lock per school and hash, so two slips with the same QR checked at once cannot both become the "first".
-- Returns {reused_of} (null when the hash is new or absent). Same rights as the start step; the audit row carries IDs
-- and codes only, never the amount (rule 39c).
create function public.record_payment_slip_qr_check(p_actor uuid, p_slip uuid, p_recheck boolean, p_verdict text,
 p_reason text, p_amount numeric, p_transferred_at timestamptz, p_amount_match boolean, p_receiver_match boolean, p_hash text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r record; admin boolean; first_slip uuid;
begin
 select x.org_id,x.parent_id,x.student_id,x.status into r from slip_private.slips x where x.id=p_slip and x.uploaded_at is not null for update;
 if r.org_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 if not slip_private.qr_enabled(r.org_id) then raise exception 'Slip QR check is off' using errcode='55000'; end if;
 admin:=coalesce(public.ops_admin_org(p_actor)=r.org_id,false);
 if (p_recheck and not admin) or (not p_recheck and not (r.parent_id=p_actor and r.status='submitted'
   and coalesce(slip_private.linked_parent_org(p_actor,r.student_id)=r.org_id,false))) then
  raise exception 'Slip access denied' using errcode='42501'; end if;
 if p_verdict is null or p_verdict not in ('valid','invalid','not_found','not_checked')
  or (p_reason is not null and p_reason !~ '^[a-z_]{2,40}$') or (p_hash is not null and p_hash !~ '^[0-9a-f]{64}$')
  or (p_verdict<>'valid' and (p_amount is not null or p_transferred_at is not null or p_amount_match is not null or p_receiver_match is not null))
  or p_amount<0 then raise exception 'Bad check' using errcode='22023'; end if;
 if p_hash is not null then
  perform pg_advisory_xact_lock(hashtextextended('algorithmics:slip-qr:'||r.org_id::text||':'||p_hash,0));
  select c.slip_id into first_slip from slip_private.slip_checks c where c.org_id=r.org_id and c.qr_hash=p_hash and c.slip_id<>p_slip;
 end if;
 insert into slip_private.slip_checks as c(slip_id,org_id,verdict,reason,amount,transferred_at,amount_match,receiver_match,checked_at,qr_hash,reused_of)
  values(p_slip,r.org_id,p_verdict,p_reason,round(p_amount,2),p_transferred_at,p_amount_match,p_receiver_match,now(),
   case when first_slip is null then p_hash end,first_slip)
  on conflict (slip_id) do update set verdict=excluded.verdict,reason=excluded.reason,amount=excluded.amount,
   transferred_at=excluded.transferred_at,amount_match=excluded.amount_match,receiver_match=excluded.receiver_match,
   checked_at=excluded.checked_at,
   -- A check that read no QR keeps what an earlier check of this slip learned about reuse.
   qr_hash=case when p_hash is null then c.qr_hash else excluded.qr_hash end,
   reused_of=case when p_hash is null then c.reused_of else excluded.reused_of end;
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(r.org_id,p_actor,'payment_slip.qr_checked','payment_slips',p_slip::text,
   jsonb_build_object('by',case when p_recheck then 'admin' else 'parent' end,'verdict',p_verdict,'reason',p_reason,'reused_of',first_slip));
 return jsonb_build_object('reused_of',first_slip);
end $$;
revoke all on function public.record_payment_slip_qr_check(uuid,uuid,boolean,text,text,numeric,timestamptz,boolean,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.record_payment_slip_qr_check(uuid,uuid,boolean,text,text,numeric,timestamptz,boolean,boolean,text) to service_role;

-- Browser, admin: whether "Check again" can run (both switches on). Not slip data, so not audited.
create function public.payment_slip_qr_enabled() returns boolean
language sql stable security definer set search_path=pg_catalog as $$
 select public.current_org() is not null and public.has_role('admin',public.current_org()) and slip_private.qr_enabled(public.current_org())
$$;
revoke all on function public.payment_slip_qr_enabled() from public,anon,authenticated,service_role;
grant execute on function public.payment_slip_qr_enabled() to authenticated;

-- Browser, admin: the slips list of migration 20261019150000, now with each slip's check ('check': null when none ran).
-- The hash never leaves the database; the parent's own list (list_my_payment_slips) is unchanged and shows no check.
create or replace function public.list_payment_slips(p_session uuid default null, p_class uuid default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare org uuid:=slip_private.admin_org(); result jsonb;
begin
 if (p_session is null)=(p_class is null) then raise exception 'Choose a session or a class' using errcode='22023'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'session_id',x.session_id,'starts_at',s.starts_at,'student_id',x.student_id,
   'student_name',sp.display_name,'parent_id',x.parent_id,'parent_name',pp.display_name,'mime',x.mime,'size_bytes',x.size_bytes,
   'status',x.status,'uploaded_at',x.uploaded_at,'reviewed_at',x.reviewed_at,
   'check',case when c.slip_id is null then null else jsonb_build_object('verdict',c.verdict,'reason',c.reason,'amount',c.amount,
    'transferred_at',c.transferred_at,'amount_match',c.amount_match,'receiver_match',c.receiver_match,'processor',c.processor,
    'checked_at',c.checked_at,'reused_of',c.reused_of) end) order by s.starts_at,x.uploaded_at),'[]')
  into result from slip_private.slips x
  join public.sessions s on s.org_id=x.org_id and s.id=x.session_id
  join public.profiles sp on sp.org_id=x.org_id and sp.id=x.student_id
  join public.profiles pp on pp.org_id=x.org_id and pp.id=x.parent_id
  left join slip_private.slip_checks c on c.slip_id=x.id
 where x.org_id=org and x.uploaded_at is not null and (p_session is null or x.session_id=p_session) and (p_class is null or s.class_id=p_class);
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
  values(org,auth.uid(),'payment_slip.listed','payment_slips',coalesce(p_session,p_class)::text,
   jsonb_build_object('session_id',p_session,'class_id',p_class,'count',jsonb_array_length(result)));
 return result;
end $$;
