-- Owner adoption of H0 decision 13 (TEAM_CHAT 2026-10-05 16:56).
-- History belongs in history_private, never in the live teaching/pay tables.
-- Do not rewrite or delete legacy rows, remove their check constraints, or
-- weaken the existing imported-history exclusion in the rate engine.
create function public.guard_retired_imported_log() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if new.status='imported' then
  raise exception 'Imported teaching logs are retired' using errcode='55000';
 end if;
 if tg_op='UPDATE' then
  -- A legacy imported row cannot be relabelled as draft/approved to reach pay.
  -- Reads and existing authorized DELETE/purge paths are unaffected.
  if old.status='imported' then
   raise exception 'Imported teaching logs are retired' using errcode='55000';
  end if;
 end if;
 return null;
end $$;

-- AFTER examines the final row, including any BEFORE-trigger changes. No role,
-- import-run, session setting or owner-DML bypass; every UPDATE is covered.
create trigger guard_retired_imported_log after insert or update on public.teaching_logs
for each row execute function public.guard_retired_imported_log();
alter table public.teaching_logs enable always trigger guard_retired_imported_log;
revoke all on function public.guard_retired_imported_log() from public,anon,authenticated,service_role;
