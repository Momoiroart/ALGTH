-- Roster-pupil purge (Claude C5). Contract K19 as amended by Claude on 29 Sep 20:37 (docs/MIGRATION_PLAN.md
-- section 6; DATA_RULES rule 31). Phase 1 covers roster_only pupils only; a staff deletion request is answered by
-- freezing the account until the Phase 2 purge exists (D11).
--
-- purge_roster_pupil(p_actor, p_user, p_reason, p_request) is the database half of a deletion. Edge E7
-- (remove-nologin-people) calls it as service_role and then deletes the Auth user. That Auth delete cascades
-- profiles, student_profiles, user_roles, class_members, attendance, guardian_links, parent_invites (for the pupil)
-- and any person_refs left. teaching_logs are not touched: they keep their stored present/total counts.
-- This function deletes what would otherwise stay behind or block that delete:
--   - person_refs of the pupil (old-system keys; they cascade anyway, but go now so the purge is visible at once);
--   - teacher_notes ABOUT the pupil (student_id);
--   - every learning row whose foreign key to student_profiles is NO ACTION. From pg_constraint on 29 Sep 2026
--     (live-clone catalog with 20260930010000 applied), all ten NO ACTION references to student_profiles:
--     activity_events, code_snapshots, inventory, lesson_progress, notebook_entries, predictions,
--     student_achievements, teacher_notes, world_placements, xp_ledger. world_placements also references inventory
--     (NO ACTION), so it is deleted first. The K19 pgTAP file pins this list against the catalog, so a new NO ACTION
--     reference fails that test until this function handles it.
-- It never deletes the Auth user, the profile or the memberships (E7's Auth delete does, by cascade).
--
-- Refusals come first, in this order, and nothing changes when one fires:
--   1. p_actor is not an active admin: 42501 'Admin access denied';
--   2. a bad argument: 22023 'Invalid purge request'. p_user is NULL; p_reason is NULL, blank or over 500 characters;
--      p_request is not the Owner's deletion-request number DR-YYYY-NNN (^DR-[0-9]{4}-[0-9]{3}$, R15b #2);
--      p_request is NULL with a reason other than 'undo' (NULL means the undo of a migration run, which E7 sends); or
--      p_request is a DR number with the reason 'undo' (the audit row would call a request purge an undo, and undo's
--      rule in 4 would not run; R15b lens N2);
--   3. p_user is not a roster_only pupil of the admin's school (checked under the locks below): 42501 'Roster pupil
--      required';
--   4. an undo (p_request NULL) for a pupil who has a class membership or an attendance row, or an undo in a
--      transaction that is not READ COMMITTED: 55000 'Purge blocked'. Undo hands out only pupils with neither; one who
--      joined a class or was marked since then is refused here, checked under the locks, so the membership and
--      attendance do not go with the pupil (R15b #3). The check must see what was committed up to the moment the locks
--      were granted; under REPEATABLE READ or SERIALIZABLE it would read the caller's older snapshot, so undo runs only
--      in READ COMMITTED (the default, and what E7's calls get; R15b lens N3). A purge by deletion request (a DR number)
--      removes memberships and attendance by design, so neither rule applies to it;
--   5. a staff reference to the pupil: any foreign key to profiles that does not cascade, read from the catalog at call
--   time. On 29 Sep 2026 these are the 13 staff columns (classes.teacher_id and declined_by, sessions.teacher_id and
--   created_by, teaching_logs.author_id and reviewed_by, payouts.teacher_id, pay_rates.confirmed_by,
--   pay_periods.locked_by, parent_invites.created_by, teacher_notes.author_id, import_batches.created_by,
--   import_staging.updated_by), plus import_private.migration_runs.created_by once Relief's R5 migration is applied;
--   a staff column added later is covered without a change here. None can point at a roster_only pupil through any
--   server path; if one does, the purge stops with 55000 'Purge blocked', because E7's Auth delete would fail on it.
--   Table and column names come from the catalog (regclass and %I quoting), the pupil's id is a bound parameter.
-- Every catalog table and every type the body names is written pg_catalog.<name> (R15b #1): a caller's temporary
-- table or type is searched before pg_catalog for relation and type names even with search_path=pg_catalog, so a temp
-- table called pg_constraint would otherwise hide every staff reference. The declarations name pg_catalog.int4 and
-- pg_catalog.bool too, although the keywords integer and boolean would mean the same. lock_account_roles, which this
-- calls, is replaced below with the same qualification (R15b lens N1): it cast p_user::text, and a caller's
-- temporary DOMAIN named text (over varchar(1), say) turned that into the first character of the id, so the purge
-- silently locked 'account-roles:0' instead of the pupil's key. Only a temp table named text failed closed there.
-- Every comparison of p_reason, p_request or v_status is made in the collation pg_catalog."C" (R15b recheck P3-1); the
-- isolation-level check has no operand in the caller's collation, and the audit lookup (columns and literals only)
-- compares in "C" too, so that it is the same lookup as G7's and uses the index at the end of this file.
-- A PL/pgSQL function takes the caller's collation for its text arguments and its text variables, and a
-- service_role session can create a nondeterministic ICU collation in pg_temp: 'UNDO' under a case-insensitive one,
-- or 'undo' with a zero-width space or a soft hyphen under locale 'und' with deterministic=false, compared equal to
-- 'undo', and the audit row then stored that text as the reason; a tailored one (ICU rules) even made 'frozen' equal
-- 'roster_only'. So the argument check compares p_reason and p_request with COLLATE pg_catalog."C" (the DR pattern
-- also no longer fails with "nondeterministic collations are not supported" under such a caller, which broke K21's
-- fixed messages), v_status is declared COLLATE pg_catalog."C" for the roster check, and the audit reason is a
-- literal chosen by a CASE on the C-collated p_reason, never p_reason itself.
--
-- Idempotency (decided here): the purge always deletes whatever of the above still exists and returns the counts.
-- A repeat call for a pupil already purged (refs, notes and learning rows gone; E7 not yet done, or its Auth delete
-- failed and E7 retries) returns zero counts with already_purged=true and writes no audit row. already_purged means an
-- earlier 'person.purged' audit row exists for this pupil. A repeat call that still finds rows (for example a note
-- written between the first purge and E7's Auth delete) deletes them and writes one more audit row.
-- Once E7 has deleted the Auth user the profile is gone, and a further call raises 'Roster pupil required'.
-- That 'person.purged' row is also the mark that keeps a purged pupil out of class rosters until E7's Auth delete:
-- G7 (guard_member_status, replaced at the end of this file) refuses any class_members insert or update for a pupil
-- with the mark (Relief 05:01 P3-1).
--
-- Error contract (K21): fixed messages and SQLSTATEs, never a row value. The audit row carries IDs and counts only:
-- never the name, never p_reason (free text); the reason is reduced to the code 'undo', 'request' or 'other'.
-- Lock order (staff_not_parents): the account advisory lock (lock_account_roles), then the pupil's profile row and
-- student profile row FOR UPDATE, so a concurrent status change, role grant, membership, note or learning write that
-- references the pupil waits for the purge.

-- The per-account lock of staff_not_parents (20260928080000), replaced with the same signature, language, volatility,
-- security definer, search_path, owner and grants (CREATE OR REPLACE keeps the owner and the ACL: owner only), and the
-- same lock key. The only change: every type and function in the body is written pg_catalog.<name> (R15b lens N1), so
-- a caller's temporary type named text cannot change the key. Every path that takes this lock gets the fix.
create or replace function public.lock_account_roles(p_user uuid) returns void
language sql volatile security definer set search_path=pg_catalog as $$
 select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('account-roles:'||p_user::pg_catalog.text,0))
$$;
revoke all on function public.lock_account_roles(uuid) from public, anon, authenticated, service_role;

create function public.purge_roster_pupil(p_actor uuid,p_user uuid,p_reason text,p_request text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := public.ops_admin_org(p_actor);
 v_status pg_catalog.text collate pg_catalog."C"; v_n pg_catalog.int4; v_total pg_catalog.int4 := 0;
 v_deleted pg_catalog.jsonb := '{}'::pg_catalog.jsonb;
 v_before pg_catalog.bool; v_fk pg_catalog.record; v_hit pg_catalog.bool;
begin
 if v_org is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 -- p_request: the deletion-request number DR-YYYY-NNN from the Owner, or NULL with reason 'undo' for the undo of a
 -- migration run (E7 sends NULL then). A DR number never comes with reason 'undo' (R15b lens N2). Compared in "C",
 -- never in the caller's collation (R15b recheck P3-1).
 if p_user is null or p_reason is null or length(p_reason)>500 or length(btrim(p_reason))=0
    or (p_request is null and p_reason collate pg_catalog."C" is distinct from 'undo')
    or (p_request is not null and p_request collate pg_catalog."C" !~ '^DR-[0-9]{4}-[0-9]{3}$')
    or (p_request is not null and p_reason collate pg_catalog."C" = 'undo') then
  raise exception 'Invalid purge request' using errcode='22023'; end if;

 perform public.lock_account_roles(p_user);
 select p.status into v_status from public.profiles p where p.id=p_user and p.org_id=v_org for update;
 perform 1 from public.student_profiles s where s.user_id=p_user and s.org_id=v_org for update;
 if v_status is distinct from 'roster_only' or not found then
  raise exception 'Roster pupil required' using errcode='42501'; end if;
 -- The undo rule, checked again under the locks: no class membership and no attendance row, read in READ COMMITTED
 -- so the check sees what was committed before the locks were granted, not an older snapshot (R15b lens N3).
 if p_request is null and (pg_catalog.current_setting('transaction_isolation') is distinct from 'read committed'
    or exists(select 1 from public.class_members m where m.student_id=p_user)
    or exists(select 1 from public.attendance a where a.student_id=p_user)) then
  raise exception 'Purge blocked' using errcode='55000'; end if;

 for v_fk in
  select c.conrelid::pg_catalog.regclass::pg_catalog.text as tbl,
   (select string_agg(format('t.%I',a.attname),',' order by k.i) from unnest(c.conkey) with ordinality k(n,i)
     join pg_catalog.pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n) as cols,
   (select string_agg(format('p.%I',a.attname),',' order by k.i) from unnest(c.confkey) with ordinality k(n,i)
     join pg_catalog.pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.n) as refcols
  from pg_catalog.pg_constraint c
  where c.contype='f' and c.confrelid='public.profiles'::pg_catalog.regclass and c.confdeltype<>'c'
  order by 1, c.conname
 loop
  execute format('select exists(select 1 from %s t where (%s)=(select %s from public.profiles p where p.id=$1))',
   v_fk.tbl, v_fk.cols, v_fk.refcols) into v_hit using p_user;
  if v_hit then raise exception 'Purge blocked' using errcode='55000'; end if;
 end loop;

 delete from public.person_refs x where x.org_id=v_org and x.person_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('person_refs', v_n); v_total := v_total+v_n;
 delete from public.teacher_notes x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('teacher_notes', v_n); v_total := v_total+v_n;
 delete from public.world_placements x where x.org_id=v_org and x.student_id=p_user;   -- before inventory (its FK)
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('world_placements', v_n); v_total := v_total+v_n;
 delete from public.inventory x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('inventory', v_n); v_total := v_total+v_n;
 delete from public.student_achievements x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('student_achievements', v_n); v_total := v_total+v_n;
 delete from public.xp_ledger x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('xp_ledger', v_n); v_total := v_total+v_n;
 delete from public.lesson_progress x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('lesson_progress', v_n); v_total := v_total+v_n;
 delete from public.predictions x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('predictions', v_n); v_total := v_total+v_n;
 delete from public.code_snapshots x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('code_snapshots', v_n); v_total := v_total+v_n;
 delete from public.notebook_entries x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('notebook_entries', v_n); v_total := v_total+v_n;
 delete from public.activity_events x where x.org_id=v_org and x.student_id=p_user;
 get diagnostics v_n = row_count; v_deleted := v_deleted||jsonb_build_object('activity_events', v_n); v_total := v_total+v_n;

 -- The mark lookup, word for word the one G7 makes below (and served by the index made for it).
 v_before := exists(select 1 from public.audit_log a where a.org_id=v_org and a.action collate pg_catalog."C"='person.purged'
  and a.entity collate pg_catalog."C"='profiles' and a.entity_id collate pg_catalog."C"=p_user::pg_catalog.text);
 if not v_before or v_total>0 then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, p_actor, 'person.purged', 'profiles', p_user::pg_catalog.text,
   jsonb_build_object('request', p_request,
    'reason', case p_reason collate pg_catalog."C" when 'undo' then 'undo' when 'request' then 'request' else 'other' end,
    'deleted', v_deleted, 'total', v_total, 'repeat', v_before));
 end if;
 return jsonb_build_object('person_id', p_user, 'already_purged', v_before and v_total=0, 'deleted', v_deleted, 'total', v_total);
end $$;
revoke all on function public.purge_roster_pupil(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.purge_roster_pupil(uuid,uuid,text,text) to service_role;

-- G7 after a purge (Relief 05:01 P3-1). The undo rule (check 4) holds only until the purge commits, and E7 deletes the
-- Auth user in a later step. In between (while deleteUser runs, or after auth_delete_failed and before the retry) G7
-- accepted the pupil into a class: E7's Auth delete then cascaded the new membership away without a word, or E7's undo
-- retry was refused (55000) and the pupil stayed in the class with refs and learning rows already gone.
-- The mark is the purge's own 'person.purged' audit row (entity 'profiles', entity_id the pupil id, org_id the school):
-- the purge writes it in the transaction that deletes the rows, and audit_log is append-only for every role (UPDATE,
-- DELETE and TRUNCATE are refused by trigger; 20260927010000), so it stays until E7's Auth delete removes the pupil.
-- G7 now refuses any class_members insert or update for a pupil with that mark (42501 'Pupil removed'). DELETE is not
-- guarded, so an admin can still take a purged pupil off a roster. The purge is unchanged: a repeat call (E7's retry)
-- still returns already_purged, and since no membership can be added after the purge, an undo retry passes check 4.
-- Race with a purge: G7 first reads the pupil's profile FOR SHARE, which waits for the purge's FOR UPDATE until the
-- purge commits. In READ COMMITTED the mark lookup is the function's next statement, which takes a new snapshot after
-- that wait and so sees the committed mark (scripts/purge-member-race.mjs runs this with two sessions). REPEATABLE READ
-- or SERIALIZABLE would read the transaction's older snapshot, where a purge that committed after it is invisible (a
-- row that was only locked FOR UPDATE raises no serialization error), so a membership write for a roster_only pupil
-- outside READ COMMITTED is refused (55000 'Membership blocked'), as check 4 does for an undo. Every server path
-- (PostgREST, Edge, the import functions) runs READ COMMITTED. A purged pupil stays roster_only until E7 (G1 allows no
-- other change except Phase 2's give-login), so the rule covers every pupil the purge can mark.
-- Both lookups (G7's and the purge's already_purged) compare in "C" and use this partial index: only purge rows, keyed
-- by school and pupil id, so a membership write costs one index probe however long the audit log grows.
create index audit_log_person_purged on public.audit_log (org_id, entity_id collate pg_catalog."C")
 where action collate pg_catalog."C" = 'person.purged' and entity collate pg_catalog."C" = 'profiles';

-- G7 of 20260930010000, replaced with the same signature, language, security definer, search_path, owner and grants
-- (CREATE OR REPLACE keeps the owner and the ACL: owner only) and the same trigger. The status rule is unchanged; the
-- mark and isolation rules above are new. Every type and function is written pg_catalog.<name>, and every text
-- comparison is made in "C" (v_status is declared so), as in the purge.
create or replace function public.guard_member_status() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_status pg_catalog.text collate pg_catalog."C";
begin
 select p.status into v_status from public.profiles p where p.id=new.student_id and p.org_id=new.org_id for share;
 if not found then return new; end if;
 if v_status not in ('active','frozen','roster_only') then
  raise exception 'Pupil not available' using errcode='42501'; end if;
 -- A statement of its own, after the FOR SHARE wait: in READ COMMITTED it reads a snapshot taken after the purge
 -- committed.
 if exists(select 1 from public.audit_log a where a.org_id=new.org_id and a.action collate pg_catalog."C"='person.purged'
    and a.entity collate pg_catalog."C"='profiles' and a.entity_id collate pg_catalog."C"=new.student_id::pg_catalog.text) then
  raise exception 'Pupil removed' using errcode='42501'; end if;
 if v_status='roster_only'
    and pg_catalog.current_setting('transaction_isolation') collate pg_catalog."C" is distinct from 'read committed' then
  raise exception 'Membership blocked' using errcode='55000'; end if;
 return new;
end $$;
revoke all on function public.guard_member_status() from public, anon, authenticated, service_role;
