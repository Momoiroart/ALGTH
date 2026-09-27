-- GPT-owned append-only audit prerequisite for versioned course administration.
-- Column contract matches the unmerged operations trial; remove that trial's
-- duplicate audit table/index declarations when rebasing it onto this migration.
create table public.audit_log (
 id bigint generated always as identity primary key,
 org_id uuid not null references public.orgs(id),
 actor_id uuid,
 action text not null check(length(btrim(action)) between 1 and 120),
 entity text not null check(length(btrim(entity)) between 1 and 120),
 entity_id text not null check(length(btrim(entity_id)) between 1 and 200),
 detail jsonb not null default '{}'::jsonb
   check(jsonb_typeof(detail)='object' and octet_length(detail::text)<=32768),
 created_at timestamptz not null default now()
);
create index audit_log_org on public.audit_log(org_id,created_at desc,id desc);
alter table public.audit_log enable row level security;
create policy audit_admin_read on public.audit_log for select to authenticated
 using(org_id=public.current_org() and public.has_role('admin',org_id));

-- Clients cannot forge, alter or remove events, even if their UI role is admin.
-- Trusted SECURITY DEFINER operations owned by postgres insert in their own
-- transaction. Account Edge Functions use the server-only service_role.
revoke all on public.audit_log from public,anon,authenticated,service_role;
grant select on public.audit_log to authenticated,service_role;
grant insert on public.audit_log to service_role;
revoke all on sequence public.audit_log_id_seq from public,anon,authenticated,service_role;
grant usage,select on sequence public.audit_log_id_seq to service_role;

create function public.reject_audit_mutation() returns trigger
 language plpgsql set search_path=pg_catalog as $$
begin
 raise exception 'Audit events are append-only' using errcode='55000';
end $$;
revoke all on function public.reject_audit_mutation() from public,anon,authenticated,service_role;
create trigger audit_log_append_only before update or delete on public.audit_log
 for each row execute function public.reject_audit_mutation();
create trigger audit_log_no_truncate before truncate on public.audit_log
 for each statement execute function public.reject_audit_mutation();
