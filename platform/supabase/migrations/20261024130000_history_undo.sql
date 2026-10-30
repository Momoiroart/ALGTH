-- Undo of a history run, slice H0c (Claude; docs/proposals/HISTORY_FOUNDATION_H0.md revision 6, sections 6 Undo and
-- 10.1). The one remover of a run's history rows: H0b's undo_migration_run refuses a history run ('History run') and
-- every load run while a history run of the school is not undone ('Run has history'); this file lifts the second.
-- Ordering: after 20261024120000 (H0b: the run kind checks, require_history_admin and the migration-run lock key) and
-- 20261005150000 (H0a: the store). It replaces no function and touches no object of any other file.
--
-- 1. undo_history_run(p_run): an admin of the school at aal2 (require_history_admin, 42501 'Import unavailable'), then
--    the run: NULL, unknown or another school's is 42501 'Run unavailable', a load run 55000 'Load run'. Under the
--    school's migration-run advisory lock (the key begin and apply take, so an apply in flight finishes first and a
--    later one finds the run undone) and the run row FOR UPDATE.
-- 2. A repeat on an undone run returns zero counts and writes no audit row, as undo_migration_run does.
-- 3. Newest first (LIFO): 55000 'Later history run' while a history run of the school that is later by (created_at, id)
--    is not undone. A later run's rows may reference this run's people and classes, so no per-row analysis is needed.
-- 4. A run in any status (open, applied, failed) can be undone. The history switch is not checked, so the Owner can
--    undo with history off.
-- 5. Delete order, children first: the notes and then the attendance of this run's reports (by report: they carry no
--    run_id), the reports, meetings and classes, the aliases with this run_id (including aliases this run added to an
--    earlier run's people), the people with this run_id, and the batch receipts. Then status 'undone' and one
--    history.run_undone audit row with the counts only. History rows are final against UPDATE and TRUNCATE (H0a's
--    triggers); a DELETE is the permitted path. A foreign-key violation (a row of another object that H0d or a later
--    slice may add) is 55000 'Undo blocked' and nothing is deleted; the error carries no value.
-- 6. It never touches profiles, public classes, rooms, courses or anything outside history_private, apart from the
--    run's status and the audit row. Erasure tombstones stay.
-- 7. Returns {notes, attendance, reports, meetings, classes, aliases, people, batches}: the rows deleted.
-- EXECUTE for authenticated only. Errors are fixed texts with no values (K21).

create function public.undo_history_run(p_run uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := import_private.require_history_admin(); r import_private.migration_runs;
 v_notes pg_catalog.int4 := 0; v_attendance pg_catalog.int4 := 0; v_reports pg_catalog.int4 := 0; v_meetings pg_catalog.int4 := 0;
 v_classes pg_catalog.int4 := 0; v_aliases pg_catalog.int4 := 0; v_people pg_catalog.int4 := 0; v_batches pg_catalog.int4 := 0;
 v_counts pg_catalog.jsonb;
begin
 if p_run is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));
 select * into r from import_private.migration_runs m where m.id=p_run and m.org_id=v_org for update;
 if r.id is null then raise exception 'Run unavailable' using errcode='42501'; end if;
 if r.kind<>'history' then raise exception 'Load run' using errcode='55000'; end if;
 if r.status<>'undone' then
  if exists(select 1 from import_private.migration_runs h where h.org_id=v_org and h.kind='history' and h.status<>'undone'
     and h.id<>r.id and (h.created_at, h.id)>(r.created_at, r.id)) then
   raise exception 'Later history run' using errcode='55000'; end if;
  begin
   delete from history_private.notes n using history_private.reports t
    where t.org_id=v_org and t.run_id=p_run and n.org_id=t.org_id and n.report_id=t.id;
   get diagnostics v_notes = row_count;
   delete from history_private.attendance a using history_private.reports t
    where t.org_id=v_org and t.run_id=p_run and a.org_id=t.org_id and a.report_id=t.id;
   get diagnostics v_attendance = row_count;
   delete from history_private.reports t where t.org_id=v_org and t.run_id=p_run;
   get diagnostics v_reports = row_count;
   delete from history_private.meetings m where m.org_id=v_org and m.run_id=p_run;
   get diagnostics v_meetings = row_count;
   delete from history_private.classes k where k.org_id=v_org and k.run_id=p_run;
   get diagnostics v_classes = row_count;
   delete from history_private.aliases a where a.org_id=v_org and a.run_id=p_run;
   get diagnostics v_aliases = row_count;
   delete from history_private.people p where p.org_id=v_org and p.run_id=p_run;
   get diagnostics v_people = row_count;
   delete from history_private.batches b where b.org_id=v_org and b.run_id=p_run;
   get diagnostics v_batches = row_count;
  exception when foreign_key_violation then
   raise exception 'Undo blocked' using errcode='55000';
  end;
 end if;
 v_counts := pg_catalog.jsonb_build_object('notes', v_notes, 'attendance', v_attendance, 'reports', v_reports,
  'meetings', v_meetings, 'classes', v_classes, 'aliases', v_aliases, 'people', v_people, 'batches', v_batches);
 if r.status<>'undone' then
  update import_private.migration_runs m set status='undone', updated_at=pg_catalog.now() where m.id=p_run and m.org_id=v_org;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, auth.uid(), 'history.run_undone', 'migration_runs', p_run::pg_catalog.text, v_counts);
 end if;
 return v_counts;
end $$;

revoke all on function public.undo_history_run(uuid) from public, anon, authenticated, service_role;
grant execute on function public.undo_history_run(uuid) to authenticated;
