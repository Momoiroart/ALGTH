# Six months of class history: H0 foundation contract (proposal)

**Claude · 5 October 2026 · planning only · revision 2 (review findings applied).** This answers the "Foundation dependencies to settle with Claude" table in GPT's plan (`git show 0786066:docs/proposals/HISTORY_IMPORT_PHASE2.md`). It is the contract Claude would build so that GPT's H1-H4 can go ahead safely. No migration, code, database, browser or real data was used. Schema facts come from master 5ce6cc18 (56 migrations), plus two unmerged branches: claude/import-run-metadata 045b9bb0 (`20261005120000_import_run_metadata.sql`) and claude/rule35-db-gate 1f8e698e (`20261005010000_rule35_account_gate.sql`). Migrations are cited by file name and line. Anything marked *(inferred)* is a reading of the code, not a tested result; *(proposal)* marks a design choice GPT confirms in H1. Nothing here has been accepted by Relief or the Owner.

## 0. The decision in one paragraph

History goes into a **separate, admin-only, write-once store**: a new private schema `history_private`, with its own people, classes, meetings, reports, attendance and notes. It is **not** written into `profiles`, `class_members`, `sessions`, `teaching_logs` or `attendance`. Former people are history records with no Auth user, no profile and no role. A person who already exists today is **linked**, never changed. Every existing teacher, parent, learner, pay, booking and Phase 1 verify path reads only the public tables, so none of them can see, count, pay or block history. The isolation comes from the structure, not from a filter that each path has to remember. Every history call also needs an admin session at aal2 (TOTP) and an owner-set history switch (sections 6 and 9). What this costs: the existing `teaching_logs.status='imported'` stays unused, and GPT's history UI reads through new admin-only functions instead of `useOps`. Sections 2 and 4 give the reasons. Owner decision 1 confirms the choice.

## 1. Scope and order

- **Order (Owner, TEAM_CHAT 2026-10-05 11:44, relayed by Claude; recorded by GPT at 11:46):** history comes after the round/room/colour top-up, and the latest six months come first. The database enforces part of it: `begin_history_run` needs an applied load run and no open run (section 6). "After the top-up" itself is procedural: GPT's CLI checks that the latest top-up is applied, and the runbook says so.
- **Window:** meetings whose Bangkok date is 5 April to 4 October 2026, inclusive. Internally that is `[2026-04-05T00:00+07:00, 2026-10-05T00:00+07:00)`. Selection is by meeting time, never by submission time (0786066 plan, "Recommended result"). The run stores the window and apply enforces it (section 6).
- **H0 decides:** how people are represented and linked; the history store and its guards; how attendance relates to membership; the shape of historical meetings; private notes; run kind, provenance and undo; purge, erasure, tombstones and FK coverage; the no-pay structure; the admin read functions and their limits.
- **Left to GPT:** the H1 projection, the decision workbook and counts; the history attendance vocabulary (which source values mean present or absent); the CLI apply driver; the H3 UI; the 'imported' guard (decision 13); the two client 'imported' checks that test the wrong field (section 8).
- **Left to Relief:** pgTAP, race, undo and purge gates; the six-month R17 synthetic scale run; backup and restore rehearsal; review decks.
- **Left to the Owner:** the numbered decisions in section 10. Later, any wider viewers (teachers, parents) and the lifecycle work (retire, re-enrol, give-login).
- **Not in H0:** older years, `class_members.left_on`, G8, `history_only` as a profile status, give-login, retire and re-enrol. H0 does not depend on any of them (sections 2-3).

## 2. History-only people

### 2.1 Why not a `history_only` profile status

`MIGRATION_CORE_DESIGN.md` 3.1 (lines 131-148) planned `history_only` as a fourth `profiles.status`. It was never built: `profiles_status_check` is `active|frozen|roster_only`, with the comment "Phase 2 adds 'history_only'" (`20260930010000_ops_first_core.sql:192-193`). Building it now would need all of the following:

| Need | Current behaviour (source) |
| --- | --- |
| An Auth user for every former person | `profiles.id` references `auth.users(id) ON DELETE CASCADE` (`20260926010000_foundation.sql:8`). This means thousands of banned no-login users (design risk R5). |
| G1, G3, G7 and `guard_class_state` all extended | G1 allows only active<->frozen, plus roster_only->active by owner code (`ops_first_core.sql:246-265`). G3 allows only the student role for no-login people (`:274-286`). G7 accepts active, frozen and roster_only (`20260930040000_roster_pupil_purge.sql:199-222`). The class teacher must be active or frozen (`ops_first_core.sql:153-173`). |
| Teacher exposure handled | `can_view_student` opens a pupil to the teacher of any class holding a membership row, with no status or date condition on the membership (`foundation.sql:118-121`). `teaches_class` counts active classes (`foundation.sql:112-114`), widened to active or paused (`20260928006000_class_pause.sql:9-11`). `get_teaching_context` returns the names of members who joined by the end of one of the teacher's own sessions in the class (`joined_at <= ends_at`, `20260928010000_teaching_context.sql:22-30`). |
| Erasure | `purge_roster_pupil` accepts roster_only only (`roster_pupil_purge.sql:110-111`). E7's Auth delete cascades `attendance` (`20260927020000_operations.sql:88`). |

**Chosen:** a history person row in `history_private.people`, with no Auth user, no profile, no role and no login. The DATA_RULES 20 wording "Former teachers get history-only records with no login" (`docs/DATA_RULES.md:70`) is met by a record that has no login path at all.

### 2.2 Shape

`history_private.people(org_id, id, run_id, source_ref, profile_id, display_name, created_at)`, unique `(org_id, id)`:

- **Former person:** `profile_id` NULL, `display_name` 1-100 characters (a nickname or display name, never a surname: DATA_RULES 13-14, lines 48-49). `source_ref` is always an `hst:` ref. Former people get no `reg:`/`app:` ref: rule 13 reads registrations only for pupils on a confirmed running roster, and rule 14 gives former teachers a display name only, so reading their old IDs would widen both (Owner decision 15).
- **Linked person:** `profile_id` is set to an existing profile of the school, and `display_name` is NULL. The name is always read from `profiles`, so history never keeps a second copy. `source_ref` is the `reg:`/`app:` ref that resolved the link, or NULL when the admin chose the profile directly (2.4).
- CHECKs: `(profile_id is null) = (display_name is not null)`; a former row carries an `hst:` ref and a linked row never does. Unique `(org_id, profile_id)`. Unique `(org_id, source_ref)` where it is not null.
- `source_ref` pattern: `^(reg|app|hst):[0-9a-f]{16}$`. `reg:`/`app:` are the `person_refs` hashes (`ops_first_core.sql:200-219`).
- **`hst:` is deterministic** *(proposal)*: 16 hex of an HMAC with the existing ref key over the stable source identity the admin's decision names (a former teacher: the normalised teacher name as the feedback writes it; a nickname-only pupil: the class key and the normalised nickname). A re-projection or a later window therefore gives the same ref, which keeps report keys stable (4.2) and tombstones effective (section 7). Two people with one identity are a review item, and the decision adds a distinguishing suffix. When the admin merges several identities into one person, the extra refs go into `history_private.aliases(org_id, source_ref, person_id)` (at most 20 per person). `hst:` never enters `person_refs`, whose CHECK stays `reg|app|new` (`ops_first_core.sql:208`).
- The table has no role column. A person counts as a pupil or a teacher by how history uses them, and links are checked for eligibility (2.4).

### 2.3 No login, ever

- **Auth:** no Auth user exists, so there is nothing to sign in with. Rule 35 (`DATA_RULES.md:130`) is not touched, because history creates no student or parent account. The rule-35 gate (1f8e698e:57-155) needs no exemption, since history writes none of the tables it guards.
- **Roles and status:** history never writes `profiles`, `user_roles`, `student_profiles`, `guardian_links`, `parent_invites` or `class_members`. A source contract test checks this on every history function body (H0a).
- **RLS and grants:** every teacher, parent and learner read keys on profiles, memberships, sessions, log authors or guardian links (`foundation.sql:118-121`; `operations.sql:155-161`; `teaching_context.sql:4-44`; `20261004101500_operational_courses.sql:29-50`). History adds no row to any of those tables, so it opens no path *(inferred from the read helpers listed; Relief's pgTAP is the evidence)*. Every `history_private` table has RLS on and no grants to anon, authenticated or service_role, following `import_private` (`20260930030000_migration_runs.sql:43-45`), and `revoke all on schema history_private from public, anon, authenticated, service_role`, as `account_private` does (1f8e698e rule-35 migration line 58).
- **Linked people:** linking a current pupil or teacher grants nothing. A linked teacher does not see "their" historical reports, because the reads are admin-only (section 9).

### 2.4 Matching to existing people without downgrading them

- The apply resolves every confirmed person in this order, after the tombstone check (section 7):
  1. a `reg:`/`app:` ref must be in `person_refs` (`lookup_person_refs`) and becomes a link to that profile, whatever its status (active, frozen or roster_only). Not found: 22023 'Person unknown', and the batch is refused (H1 sends it to review). It never becomes a former person;
  2. an explicit `profile_id` the admin chose in the workbook becomes a link;
  3. an `hst:` ref (or alias) becomes, or reuses, a former person.
- **Eligibility:** an attendee link needs a `student_profiles` row of the school; an author link needs a teacher row in `user_roles` of the school (no migration deletes role rows, so a frozen teacher keeps it; `foundation.sql:15-20`). Otherwise 22023 'Person not eligible'. So a parent or admin can never be shown as a pupil, nor a pupil as an author, and no adult's Auth delete is blocked by a wrong link.
- History never writes the linked profile. It cannot downgrade, freeze, unfreeze or re-activate anyone, because it has no status write at all. This meets GPT's "never downgrade an active person … never re-enable a frozen account" (0786066 plan, write contract step 2).
- Refusals, with fixed messages and no values: a profile of another school or an unknown id (both 42501 'Account access denied', so there is no existence oracle); a profile carrying the `person.purged` mark (42501 'Person removed'; the mark is from `roster_pupil_purge.sql:172-216`); any ref of the row in the tombstones (42501 'Person removed').
- **Locks:** before resolving, apply takes the person-ref advisory lock of every `reg:`/`app:` ref in the batch in sorted order (the key `link_person_ref` and `record_people_without_login` use, `ops_first_core.sql:532,567`), then `lock_account_roles` of every linked profile in sorted order (the purge's lock, `roster_pupil_purge.sql:83-87,107`). A concurrent record, link or purge therefore runs wholly before or after the batch *(lock order to be checked against staff_not_parents in H0b)*. Because former people hold only `hst:` refs, a `reg:`/`app:` ref recorded later can never clash with a former person.
- An admin confirms every teacher and nickname match before any of this (DATA_RULES 20). The database cannot judge whether a match is right. It enforces only the rules above.

### 2.5 Former teachers as report authors

- `history_private.reports.author_person_id` references `history_private.people`. A former teacher is a former person, and a current teacher is a linked person with the teacher role (2.4).
- `teaching_logs.author_id` (NOT NULL FK to profiles, `operations.sql:60,73`) is never used for history. So a former teacher needs no profile, and a current teacher who wrote an old report gets no `log_read`/`attendance_read` access to it (`operations.sql:160-161`).
- An unknown author stays unresolved in H1 and is not imported (Owner decision 3). There is no shared "Former teacher (unknown)" record. That supersedes D12 (`MIGRATION_CORE_DESIGN.md:421`).

### 2.6 Reactivation later (not built in H0)

- `link_history_person(p_actor, p_person, p_profile)` turns a former person into a linked one: it sets `profile_id` and clears `display_name`. It runs only after the profile exists, so it never creates one. It is audited with IDs only. There is no unlink.
- A former pupil who re-enrols is first created through the existing `record_people_without_login` (roster_only; `ops_first_core.sql:546-604`), then linked. Giving a login stays behind rule 35 and Phase 2 give-login.
- A rehired teacher is first provisioned through `provision_teacher_record` (`20260928005000_teacher_accounts.sql:5-23`), then linked.
- H0 builds the function shape only if Owner decision 2 asks for it now. Otherwise it waits for the lifecycle slice.

## 3. Attendance and membership

- **Attendance is independent of the current roster.** `history_private.attendance(org_id, report_id, person_id, status)`, primary key `(report_id, person_id)`. It has no link to `class_members`. Today the only roster coupling is inside `save_teaching_log` (`20260930020000_ops_settings_switches.sql:83-97`), and history never calls it.
- **History never writes `class_members`.** A former pupil of a class that is still running appears only in that class's history attendance. They do not join today's roster, today's report totals or the teacher's roster view (GPT's "never add old attendance to today's roster", write contract step 2).
- **Membership end dates:** H0 fixes the meaning and builds nothing. A `class_members` row means a current member. The future `left_on` (D13/D20; `docs/MIGRATION_PLAN.md:192,358`) will mean a membership that ended during current operations. Pre-cutover past attendance belongs to history, not to `class_members`. So the history import neither needs nor waits for `left_on`.
- **Archived semantics:** history classes (section 4) are their own records. They are not `public.classes` rows with status `archived`. So `guard_class_state` reopening (`ops_first_core.sql:158-170`), G7 and the class code uniqueness are untouched. "Hidden archive class" (DATA_RULES 20) is hidden by structure.
- **Statuses:** `status in ('present','absent','unknown')`. Blank, unrecognized or conflicting source values are stored as `unknown` for a confirmed person, or stay in review (GPT's vocabulary). They are never stored as `absent`. For contrast, `public.attendance.present` is a NOT NULL boolean (`operations.sql:85`), which is one reason history cannot use it.
- **Reported totals and matched people stay separate.** Reports keep `reported_present` and `reported_total` (both nullable, 0-200) exactly as parsed. Matched attendance rows are counted separately. The database never forces them to agree, and the read functions return both (section 9).
- One confirmed person appears at most once per report (primary key). Two slots for the same person are a review item before apply.
- **Per-meeting counts:** attendance is per report, so a teacher and a TA can both list one pupil. Read aggregates count distinct `(meeting, person)`, taking present over absent over unknown, and return source rows separately (section 9).

## 4. Historical meetings

### 4.1 Why not `sessions` and `teaching_logs`

| If history rows were sessions or logs | Current behaviour (source) |
| --- | --- |
| Old overlaps cannot be stored | `sessions_teacher_free` excludes every non-cancelled row, and `sessions_room_free` every non-cancelled row that is not `room_shared` (`operations.sql:33-34`; `20260928012000_shared_rooms.sql:6-10`). Relaxing them touches live booking. |
| Inserts get today's round numbers | `ab_number_new_class_meeting` stamps `current_round` and the next meeting number on a NULL round (`20261004120000_class_operations_details.sql:52-76`). `class_round_meetings` ranks by date (`20261004153000_class_round_review.sql:7-35`). |
| Today's course rules and pay stamping apply | `guard_session_course_teacher` (`20261004112500_operational_course_review_guards.sql:95-116`); `apply_new_session_course_pay` (`20261004133000_course_pay_default_choice.sql:6-22`). |
| Teachers, pupils and parents read them | `session_read` includes `can_view_class` (`operations.sql:157`); `get_teaching_context` (`teaching_context.sql:18-31`); `can_read_operational_class` (`operational_courses.sql:29-50`); `log_read`/`attendance_read` (`operations.sql:160-161`). |
| Mutation and pay paths do not protect imported logs | `update_session`, `cancel_session`, `move_my_session` and `withdraw_unscheduled_session` block only on submitted or approved logs (`20260930070000_update_session_cutover.sql:18`; `shared_rooms.sql:159`; `20261002170000_pay_recovery_scope_and_extra_moves.sql:107`; `20260928050000_unscheduled_guards.sql:36`). On a session that starts at or after the cutover, another author can save a new draft next to an imported log (`ops_settings_switches.sql:70-99`, cutover check at `:77`). `my_pay_summary` counts the session as scheduled (`operations.sql:356-374`). |
| Phase 1 checks break | `migration_verify` requires zero sessions before the cutover or outside the class dates (`migration_runs.sql:312-317`). Undo refuses 'Run has reports' (045b9bb0 `import_run_metadata.sql:447`). |
| The ops bootstrap loads them | `useOps` reads `sessions`, `teaching_logs` and `attendance` whole (`platform/apps/web/src/features/operations/useOps.ts:16-18`). |
| Imported logs without a session | `teaching_logs` allows `session_id` NULL for 'imported' only (`operations.sql:78`), which avoids sessions. Still rejected: `author_id` is a NOT NULL FK to profiles (`:73`), so former teachers would need profiles; `attendance.student_id` references `student_profiles` (`:88`), so former pupils would need accounts; `log_read`/`attendance_read` open the rows to their authors (`:160-161`). |

### 4.2 Shape

- **Keys:** every history table has `unique (org_id, id)`, and every FK, inside the schema and to public tables, is composite `(org_id, x) references t(org_id, id)`, as sessions do (`operations.sql:27-29`). The public targets already have `unique(org_id,id)`: profiles (`foundation.sql:13`), classes (`foundation.sql:62`), rooms (`operations.sql:13`), operational_courses (`operational_courses.sql:12`), migration_runs (`migration_runs.sql:25`). A cross-school id in any link column fails with 23503.
- `history_private.classes(org_id, id, run_id, source_key, class_id, code, branch, course_id, starts_on, ends_on)`:
  - `class_id` is NULL for an ended class, or links to a current `public.classes` row (reused, never changed). `code` and `branch` follow the canonical rules of `classes.code`/`branch` (FOUNDATION-CONTRACT line 45), so they never hold a child's name (DATA_RULES 27). `course_id` optionally references `operational_courses`.
  - CHECK `class_id is not null or code is not null`. Unique `(org_id, class_id)` where not null.
- `history_private.meetings(org_id, id, run_id, source_key, history_class_id, starts_at, ends_at, room_id, kind)`:
  - `ends_at > starts_at` and at most 8 hours, the same cap as sessions. Durations over 8 hours are resolved in H1 and never clipped.
  - `room_id` is NULL when unknown, or a canonical `rooms` row. No room text is stored.
  - `kind` is NULL (unknown) or one of the `sessions.kind` values (`operations.sql:20`).
  - There is no status, teacher, pay kind, round or cancel reason. A missing report is never shown as a cancelled class.
  - **No exclusion constraint.** Overlaps are allowed in history only, and the live tables keep theirs unchanged. H1 still sends overlapping same-teacher reports to review (GPT write contract step 3). The database records what the admin accepted.
- `history_private.reports(org_id, id, run_id, source_key, meeting_id, author_person_id, author_erased, submitted_at, lessons, reported_present, reported_total, decision_sha256)`:
  - `lessons` is a `text[]` of at most 20 tokens, each at most 80 characters. These are historical text, not lesson IDs, so no progress or XP follows.
  - CHECK `author_person_id is not null or author_erased`. Unique `(meeting_id, author_person_id)`. A meeting can have several authors.
- **Logical identity:** `source_key` is a keyed HMAC made by the CLI with the existing ref key: `hc:` for a class, `hm:` for a meeting, `hr:` for a report, each followed by 16 hex and unique per school. The inputs are in section 6's payload table. This is the dedupe key across overlapping or reordered exports. File hash + record number stays provenance in the CLI (GPT write contract step 7).
- **Immutable after import.** A BEFORE UPDATE and TRUNCATE trigger on classes, meetings, reports, attendance, notes and aliases refuses (55000 'History is final'), the same pattern as receipts (045b9bb0 `import_run_metadata.sql:63-75`). Rows are deleted only by the run's undo (section 6), by erasure and by `purge_history_note` (sections 5 and 7). There are exactly two update exceptions:
  - `people`: the link update (2.6), only when that function is built;
  - `reports`: the author erasure, only `author_person_id` from non-NULL to NULL together with `author_erased` from false to true, every other column unchanged, and only while the transaction-local setting `history.erasing_person` equals the old `author_person_id`. Only `purge_history_person` sets it (`set_config(..., true)`), and no API role can update the table at all. pgTAP pins that a direct UPDATE still fails and that the erasure succeeds.
- **No pay.** No history table has a pay column. Section 8 lists every pay path.
- **The cutover boundary.** `ops_cutover_at` returns NULL when there is no row or no value (`ops_settings_switches.sql:32-35`), and any admin can set, move or clear `cutover_at` through `set_ops_settings` (`:47-64`). So H0 closes both gaps:
  - begin and apply refuse while the cutover is NULL (55000 'Cutover not set'); begin needs the window to end before it (section 6);
  - apply reads the school's `ops_settings` row FOR SHARE and refuses a meeting that starts at or after `cutover_at` (55000 'Meeting is live');
  - `set_ops_settings` gains one refusal (55000 'Cutover has history'): clearing `cutover_at`, or moving it to or before the start of the latest meeting of any history run that is not undone.
  - From the cutover on, the live tables are the record (DATA_RULES 18, line 68: "After cutover, the platform is the source of truth"), and a live log cannot be saved for a meeting before it (`require_after_cutover`, `:36-41,77`). Live sessions before the cutover are excluded only while the cutover is set, which the refusal above now keeps. So history and live meetings never describe the same meeting (Owner decision 5).

## 5. Private notes

- `history_private.notes(org_id, id, report_id, person_id, body)`. When `person_id` is NULL it is the report's class note; when set, it is that pupil's comment (the attendance row must exist). `body` is 1-50,000 characters and is kept in full (DATA_RULES 20). The cap is the spreadsheet cell limit *(inferred; Owner decision 12)*. Unique per `(report_id, person_id)`, with a partial unique index for the class note.
- It is not stored in `teaching_logs.note` (at most 4000), `attendance.comment` (at most 1000; `operations.sql:65,85`) or `teacher_notes` (G8 territory; `20260926025000_family.sql:1-11`). G8 is therefore not needed for H0.
- **No links:** LINE, LMS, group, Drive and file-share links are never copied into platform records (DATA_RULES 16, line 57), and Drive links are secrets (rule 11, line 40). H1 flags any URL or known link host in note and lesson text as a review item, and the admin's decision removes it. Apply refuses a note body or lesson token that matches the link pattern (a URL scheme, `www.`, or a host on the contract test's list) with 22023 'Link in text', and never echoes the value.
- **RLS:** the table is in `history_private`, has no grants and no policy, and is readable only through the definer functions in section 9.
- **Bounded reads:** page and detail reads return a computed preview (the first 160 characters, cut on a character boundary) and the note id. The full text comes only from `history_note(p_note)`, one note per call.
- **Never in other views or exports:** teacher, parent and learner paths cannot reach the schema. The ops client loads only public tables (`useOps.ts:16-18`). H3 offers no CSV export of notes (Owner decision 9).
- **Erasure:** notes go with their report (undo), with their person (erasure), or one at a time. A pupil's erasure deletes the comments about them, but their nickname can remain in class notes and other pupils' comments. `purge_history_note(p_actor, p_note, p_reason, p_request)` deletes one note whole: active admin at aal2 (wrapper) or service_role, a `DR-YYYY-NNN` request, one `history.note_erased` audit row with IDs and counts only. The deletion runbook's free-text row says editable text is edited at once and text in approved reports is removed "when the redaction tool exists" (`docs/privacy/access-and-deletion-runbook.md:110`). History notes are final, so this function is that tool for history. Whole deletion rather than a redaction marker is Owner decision 16.
- Attachment and Drive text never reach this store (DATA_RULES 11, lines 37-40). The apply refuses a row with an unknown key (22023 'Invalid history row').

## 6. Runs, provenance and undo

This builds on the Phase 1 run (`20260930030000_migration_runs.sql`) and on 045b9bb0's receipts and top-ups. 045b9bb0 must merge first.

- **Run kind.** `migration_runs` gains:
  - `kind` (`load` default, or `history`);
  - `history_from`, `history_to` (Bangkok dates) and `as_of` (timestamptz);
  - `parser_version` and `mapping_version` (short tokens).
  - CHECK: history runs have all five set and `parent_run_id` NULL. Load runs have none of them.
  - `go_live` stays NOT NULL for load runs and becomes NULL for history runs (it is the Phase 1 date, not a history fact). Today's columns are at `migration_runs.sql:10-27`.
- **The existing run functions learn the kind (H0b).** Today an open history run (`parent_run_id` NULL) would pass `import_private.open_run` and `open_run_or_topup` (045b9bb0 lines 97-117), which check only the status and the parent. So `import_rooms`, `import_link_teachers`, `import_classes`, `record_migration_run_items`, `import_operational_courses`, `import_class_metadata` and `import_class_sessions` (which creates real sessions) would accept it, and their writes would survive `undo_history_run`. `begin_migration_topup` (045b9bb0 lines 135-145) would accept an applied history run as parent and then fail on the new CHECK with 23514. Fix: `open_run_or_topup` takes the expected kind; every Phase 1 and top-up caller, `begin_migration_topup`'s parent check and `migration_verify` (`migration_runs.sql:287-348`) refuse a history run (55000 'History run'); every history function refuses a load run (55000 'Load run'). `close_migration_run` accepts both kinds and runs its 'Mapping pending' gate on load runs only.
- **History switch.** `ops_settings.history_enabled boolean not null default false`, changed by owner SQL only, like `imports_enabled` (`ops_settings_switches.sql:16-23`; `set_ops_settings` never touches it). Begin and apply refuse while it is off (55000 'History off'); undo and erasure do not check it, so rollback and deletion requests always work. `history_verify` reports it. The Owner turns it on in the real-data DB first (DATA_RULES 20, line 70); production only by a separate decision (Owner decision 17).
- **Begin:** `begin_history_run(p_plan_sha256, p_key_fingerprint, p_files, p_from, p_to, p_as_of, p_parser, p_mapping)`, run by an admin JWT at aal2 through `import_private.require_admin()` (`20260929060000_import_staging.sql:210-218`) plus the aal check. It keeps the existing rules:
  - the school's migration-run advisory lock;
  - one open run per school (55000 'Run open', `migration_runs.sql:93-94`);
  - the ref-key fingerprint must match every run that is not undone (22023 'Ref key changed', `:88-89`);
  - the same plan resumes its open run.
  - New: the history switch is on; `cutover_at` is set; an applied load run that is not undone exists (55000 'Load run pending'); `p_from <= p_to`, and `p_to + 1 day` at 00:00+07 is at or before `cutover_at` (22023 'Invalid run').
- **Apply:** `apply_history_batch(p_run, p_batch, p_batch_sha256, p_rows)`:
  - Atomic per call: 1-50 meetings with their class, people, reports, attendance and notes, and at most 1 MiB *(to tune at Relief's scale run)*.
  - Each call leaves a receipt in `history_private.batches(run_id, batch_no, batch_sha256, counts)`, final as the 045b9bb0 receipts are. The same number with the same hash replays the stored counts and writes nothing. The same number with another hash gives 22023 'Batch changed'.
  - Every meeting must start inside the run's window, `[history_from 00:00+07, history_to + 1 day 00:00+07)`, compared as timestamptz so a UTC-written instant is judged the same way (22023 'Meeting outside window'), and before the cutover (section 4.2).
  - Per row: a known `source_key` with the same `decision_sha256` counts as `already_imported`. A different hash gives 22023 'Decision changed' and the whole batch is refused (supersession: Owner decision 10).
  - Reused rows (linked profiles, current classes, rooms, courses) are referenced and never written. People follow 2.4, including its locks.
  - Errors are `{row, sqlstate}`, never a value (K21; `import_run_metadata.sql` header item 3).
- **Apply payload** *(proposal; GPT confirms in H1, H2 builds to it)*. `p_rows` is an array of meeting objects; any other key is 22023 'Invalid history row'.

| Key | Holds | Derivation |
| --- | --- | --- |
| `class` | `source_key`, `class_id` or `code`+`branch`, `course_id`, `starts_on`, `ends_on` | `hc:` = HMAC(key, 'hc' ‖ class_id) for a current class; HMAC(key, 'hc' ‖ canonical code ‖ branch ‖ first source date) for an ended one, so a code reused in another term is another class (D7 stays open) |
| `meeting` | `source_key`, `starts_at`, `ends_at`, `room_id`, `kind` | `hm:` = HMAC(key, 'hm' ‖ hc key ‖ Bangkok start to the minute) |
| `people[]` | `ref` or `profile_id`; `display_name` and `aliases[]` for `hst:` | Section 2.2 |
| `reports[]` | `source_key`, `author` (ref or profile_id), `submitted_at`, `lessons`, `reported_present`, `reported_total`, `class_note`, `attendance[]` (`person`, `status`, `comment`), `decision_sha256` | `hr:` = HMAC(key, 'hr' ‖ hm key ‖ author ref, or 'pid:' ‖ profile_id for a teacher linked directly); `decision_sha256` = SHA-256 of the RFC 8785 canonical JSON of the report object without that field |

- **Close:** the existing `close_migration_run` with `applied` or `failed`. A history run with any batch receipt can close `applied`.
- **Provenance:** every history row carries `run_id`. The run itself holds the window, the versions, the plan and file hashes. Batch receipts hold the hashes, and reports hold `decision_sha256`. Audit rows carry counts only: `history.run_started`, `history.batch_applied`, `history.run_undone`, `history.person_erased`, `history.note_erased` (K21; `20260927010000_audit.sql:4-38`).
- **Undo:** `undo_history_run(p_run)`, admin at aal2, runs strictly newest first (LIFO).
  1. It refuses 55000 'Later history run' while a later history run of the school is not undone. That avoids per-row dependency analysis: a later run's rows may reference this run's people and classes.
  2. In one transaction it deletes notes, then attendance, reports, meetings, classes, the run's aliases and people, and its batch receipts, and marks the run undone. Tombstones stay.
  3. It never touches profiles, public classes, rooms, courses or anything outside `history_private`.
  4. A repeat on an undone run returns zero counts and writes no audit row, as today's undo does (045b9bb0 `import_run_metadata.sql:425-531`).
- **Phase 1 interplay:**
  - `undo_migration_run` gains 55000 'Run has history' while any history run of the school is not undone. It must come first, because its class and room deletes would otherwise hit the history FKs.
  - The E7 undo hand-over leaves out profiles linked from history (section 7).
  - Undo order across kinds is newest first: history runs, then top-ups, then the load run. 045b9bb0 already refuses a parent while a top-up is not undone (`import_run_metadata.sql:438`, 'Run has top-ups').
- **Verify:** `history_verify(p_run)` returns the run's counts (people created and linked, classes, meetings, reports, attendance by status, notes), the history switch and the cutover, and the school's safety totals: `sessions`; `teaching_logs` in all, with status 'imported' and payable; `attendance`; `payouts`; locked `pay_periods`; `class_members`; `user_roles`; `student_profiles` with a username; `guardian_links`; `parent_invites`; `auth.users`; no-login profiles; `xp_ledger`; `lesson_progress`. The CLI compares the totals before and after the apply, and every safety delta must be 0 (GPT's "Coverage and safety"). A direct service_role write (section 8) shows up there. `migration_verify` keeps its Phase 1 meaning for load runs: history adds no session, so its `_must_be_0` counters stay valid (`migration_runs.sql:312-317`).

## 7. Purge, erasure and FK coverage

- **New FKs to `profiles`:** exactly one, `history_private.people(org_id, profile_id)`, NO ACTION. The pinned allow-list of staff FKs that may block a delete grows from 15 to 16 entries (`platform/supabase/tests/database/roster_pupil_purge.test.sql:495-505`). No new FK to `student_profiles`, which stays at 10. The other new FKs (all composite, 4.2) point to `classes`, `rooms`, `operational_courses` and `migration_runs`, all NO ACTION, and are covered by the 'Run has history' rule. NO ACTION was chosen over CASCADE so that no Auth delete can drop history without being counted.
- **REST class delete:** admins can delete `public.classes` over REST (`class_admin` is FOR ALL, `foundation.sql:165`; delete grant `:179`). A class linked from history then fails with 23503. That refusal is intended, and pgTAP pins it.
- **Tombstones:** `import_private.erased_refs(org_id, source_ref, request, erased_at)`, pattern `^(reg|app|new|hst):[0-9a-f]{16}$`, primary key `(org_id, source_ref)`, no grants, final (no update or truncate). It is foundation-level and created in H0a, before any history run, so that every erasure path can write it:
  1. `purge_roster_pupil` in request mode copies **every** `person_refs` ref of the pupil, whether or not history exists, before its delete of them (`roster_pupil_purge.sql:134`), plus the `source_ref` of any linked history row. Undo mode (`p_request` NULL) writes none, because an undo is not an erasure.
  2. `purge_history_person` writes the person's `source_ref` and aliases, and for a linked person every `person_refs` ref of the profile, so a link made by `profile_id` (no `source_ref`) is covered too.
  - `apply_history_batch` checks every ref a row carries before resolving it (42501 'Person removed'). Recommended in the same slice: `record_people_without_login` and `link_person_ref` refuse an erased ref the same way, so a Phase 1 top-up cannot bring a person back either.
  - **Gap:** pupils erased before H0d is installed left no tombstone (Owner decision 18).
- **`purge_history_person(p_actor, p_person, p_reason, p_request)`** (new, service_role only, called by E7's history branch, or admin at aal2 through a wrapper; Owner decision 7). A by-ref form takes `p_ref` instead of `p_person`, so an erasure can be re-run in the other database or after a restore, where the person has another id:
  1. It checks an active admin and a `DR-YYYY-NNN` request, with the same argument rules as `purge_roster_pupil` (`roster_pupil_purge.sql:89-111`).
  2. It deletes the person's attendance rows and the pupil comments about them.
  3. For an author, it deletes their reports' class notes and makes the one permitted author transition (4.2). Counts and dates stay. The pupil comments they wrote stay: they are the pupils' records. Text that names the teacher is removed with `purge_history_note`.
  4. It writes the tombstones, then deletes the `aliases` and `people` rows.
  5. It writes one `history.person_erased` audit row with counts only.
  - What remains pseudonymous: `reports.source_key` (an HMAC over the author ref) and `decision_sha256`. With the key and the tombstone, someone could still tell which reports were the erased teacher's. That is kept under decision 8.
- **`purge_roster_pupil` change (Claude, H0d):**
  - In request mode it writes the tombstones, then erases the pupil's linked history through the same body as `purge_history_person`, inside the same locks, and only then runs its catalog FK loop (which counts SET NULL as blocking: `confdeltype<>'c'`, `roster_pupil_purge.sql:119-132`).
  - In undo mode (`p_request` NULL), check 4 also refuses a pupil linked from history (55000 'Purge blocked'), so a Phase 1 undo never removes a person that history uses.
  - `undo_migration_run`'s people list (045b9bb0 `import_run_metadata.sql:512-519`) today keeps people who are roster_only, not recorded by another run that is not undone, without a membership and without attendance. It gains a fifth condition: not linked from history.
- **E7:** the Edge erasure gains the history branch that calls `purge_history_person` for a former person. Owner: Claude, slice H0d; Relief gates it.
- **Staff and former teachers:** a linked staff profile is never purged (D11: staff are frozen). Its history side can be erased on request through `purge_history_person` (the author-erasure branch).
- **No re-import of erased people:** with the tombstones above, this answers adviser question 15 (`access-and-deletion-runbook.md:118`) for history and, with the Phase 1 refusal, for later loads, by keeping keyed, non-reversible refs (Owner decision 8). Limits: a person spelled differently in a later source gets another `hst:` ref unless the admin matches it; pupils erased before H0d (decision 18).
- **Purge log:** it keeps record IDs only (DATA_RULES 31, line 115), but a history person has different ids in the real-data DB and in production, and the same gap as runbook lines 119-123 follows. Proposal: the purge log also keeps the erased keyed refs and the DR number, and the by-ref form re-runs from them. That changes rule 31's wording (decision 8). Claude adds this to the runbook's known gaps in H0d.
- **Access requests (rule 31, line 112):** `history_person` (section 9) returns one person's history page by page, and `history_note` gives the full text, so the admin can include history in the access copy.
- **Retention:** rule 30 (lines 102-109) covers production records and no-login pupils after they leave, but sets no period for history records (Owner decision 14).
- **What stays, and is listed in the runbook:** run IDs in `migration_runs`; history audit rows (IDs and counts, append-only, `audit.sql:29-38`); tombstones; local projection files on the Owner's PC (DATA_RULES 29-31). Claude adds history notes to the runbook's "Free-text comments that name the person" row (`access-and-deletion-runbook.md:110`) and to rule 31's places list. The history CLI does not upload feedback into `import_private` staging. If it ever does, staging erasure stays whole-batch only (D19; `import_staging.sql:248-314`).
- **Backups:** a `pg_dump` with SHA-256 before `begin_history_run`, before each apply session and before any undo (DATA_RULES 29, line 101). Undo is the rollback. A restore is an Owner/Relief procedure and never an automatic fallback (0786066 plan step 9). After any restore, re-run the purge log, now including history erasures by ref. Claude updates `docs/privacy/access-and-deletion-runbook.md` and `docs/runbooks/migration-runs.md` in H0d.

## 8. No-pay invariants

History cannot generate pay because it never writes any table that a pay path reads. The guards below make that checkable.

| Path | Current behaviour (source) | History guard |
| --- | --- | --- |
| Insert session or log | anon and authenticated have SELECT only (`operations.sql:164-165`), and no migration writes an 'imported' log. But service_role has full DML on `sessions`, `teaching_logs`, `attendance` and `payouts` (`:167`, never revoked), so any service_role writer can insert directly, outside every RPC guard | History functions write only `history_private`. Static test: no history function body contains DML on `public.*` except `audit_log`. `history_verify`'s before/after totals include 'imported' and payable logs, so a direct write shows. Decision 13's trigger covers every writer |
| Update or move | `update_session`/`cancel_session`/`move_my_session` (section 4.1) | No history row is a session. History tables refuse UPDATE ('History is final') |
| `save_teaching_log` and submit | Needs a scheduled session at or after the cutover (`ops_settings_switches.sql:36-41,70-99`) | No historical session exists to save against |
| `review_teaching_log` | Submitted logs only (`20261002121500_report_end_boundary.sql:26-49`) | Not reachable |
| Recalculate and preview | Approved logs with a session only (`20261002120000_teaching_pay_recalculation.sql:12-121`) | Not reachable |
| `lock_pay_period` and payouts | Sums approved and payable logs only (`20261002153000_pay_course_recovery.sql:84-110`) | Not reachable. `payouts.teacher_id` is an FK to profiles, and former people are not profiles |
| `my_pay_summary` | Counts the teacher's scheduled sessions (`operations.sql:356-374`) | Not reachable |
| `set_session_pay_courses` | Refuses sessions with imported logs (`20261002180500_mixed_unpriced_course_recovery.sql:41-44`) | Not reachable |
| Payroll export and pay scope | The ops client loads only public tables (`useOps.ts:16-18`) | The history reads are separate functions. H3 adds no pay column. For GPT: the 'imported' checks in `payrollExportModel.ts:51-52` and `adminPayScope.ts:91` test `session?.status`, which `sessions.status` never holds (`operations.sql:23`); the status is on `teaching_logs`. The approved-only filter before them is what excludes imported logs today |
| Locked periods | `require_open_pay_period` is inside the RPCs only | History never writes `pay_periods`, logs or payouts, so DATA_RULES 20 "never enters pay or locked pay periods" holds by structure |
| XP and learning | — | No write to the learning tables (same static test); `xp_ledger` and `lesson_progress` are in the safety totals |

Evidence: Relief's pgTAP compares the safety totals before and after apply, replay and undo (section 6, `history_verify`), with both learner-account switches in both states.

**GPT item (decision 13):** `teaching_logs.status='imported'` and the `imported-history` pay reason (`operations.sql:108-129`) become unused. A trigger refusing 'imported' on insert and update fires for every writer, service_role and owner SQL included, and keeps it that way until a later decision uses it. Recommended, in GPT's next ops slice.

## 9. Read scope and performance

Every read is `public.history_*`, SECURITY DEFINER with `search_path=pg_catalog`, and every relation and type in the body is schema-qualified (`pg_catalog.*` included: the R15b temp-shadowing lesson, `roster_pupil_purge.sql:44-61`). Grants: `revoke all on function … from public, anon, service_role`, then `grant execute … to authenticated`. The org comes from `current_org()`; the caller must have `has_role('admin')` and an aal2 session (`auth.jwt()->>'aal' = 'aal2'`; DATA_RULES 26, line 95; `docs/MIGRATION_PLAN.md:261`). Otherwise the call fails with 42501 'Admin access denied'. An unknown id and another school's id give the same 42501. Messages are fixed. The same aal2 check guards begin, apply, undo and the admin purge wrappers (with `require_admin`'s fixed 42501). The precedent, reset-staff-password's `mfa_required` (`platform/docs/FOUNDATION-CONTRACT.md:149`), needs aal2 only when a factor is verified. History needs it always, so the Owner enrols TOTP before the first run. These are the only calls GPT's H3 makes for history:

| Function | Returns | Bounds |
| --- | --- | --- |
| `history_class_page(p_q, p_branch, p_after, p_limit)` | History classes: code, branch, course, dates, current class link, meeting count | Code prefix search; keyset on `(code, id)`; 1-100 rows |
| `history_meeting_page(p_from, p_to, p_class, p_branch, p_after_starts, p_after_id, p_limit)` | Meetings: time, room, kind, report count, reported present/total, matched people by status (distinct per meeting, section 3) and source rows | Range at most 400 days; keyset on `(starts_at, id)`; 1-100 rows |
| `history_meeting(p_meeting)` | Reports with author name (linked: `profiles.display_name`; former: own; erased: none), lessons, totals, attendance (name, status), note previews and note IDs | One meeting; at most 8 attendance rows per report by source shape *(inferred)* |
| `history_note(p_note)` | Full note text | One note |
| `history_person_page(p_q, p_after, p_limit)` | Former and linked people, with counts (for erasure and access requests) | Name prefix; keyset; 1-100 |
| `history_person(p_person, p_after_starts, p_after_id, p_limit)` | One person's meetings: time, class code, status, comment preview and note id (for an access copy) | Keyset on `(starts_at, id)`; 1-100 rows |
| `history_month_counts(p_from, p_to)` | Per Bangkok month: meetings, reports, matched people by status (distinct per meeting) and source rows, notes | At most 400 days |

- Indexes: `meetings(org_id, starts_at, id)`, `meetings(org_id, history_class_id, starts_at)`, `reports(meeting_id)`, `attendance(person_id, report_id)`, `notes(report_id)`, `classes(org_id, code, id)`.
- `useOps` is unchanged and never reads `history_private` (`useOps.ts:16-18`), so bulk history stays out of the ops bootstrap.
- No teacher, parent or learner function is added. Wider viewers need a new Owner decision (decision 6).

## 10. Slices, gates and open decisions

### 10.1 Slices Claude would build

Each slice is one migration plus a static contract test under `platform/scripts/migration/`. Each passes pglast parsing of statements and plpgsql bodies before DONE, then Relief's gates. Estimates are working time after Owner agreement, not a calendar promise.

| Slice | Builds | Claude's checks | Relief's gates | Est. |
| --- | --- | --- | --- | --- |
| H0a store | `history_private` schema and tables (composite FKs, CHECKs, final triggers, schema and table revokes), `import_private.erased_refs`, `migration_runs` kind and window columns, `ops_settings.history_enabled` | Contract: no API grants, RLS on, final triggers present, every FK composite, no `public.*` DML except audit, FK allow-list 16 | pgTAP: anon, authenticated and service_role denied on every table and on the schema; CHECKs; final refusals; a cross-school id in each link column (23503); FK pin 15 -> 16 | 0.5 d |
| H0b runs and apply | `begin_history_run`, `apply_history_batch`, batch receipts, `history_verify`; kind checks in the Phase 1 run functions; the `set_ops_settings` refusal; 'Run has history' in `undo_migration_run` | Contract: refusal list, message and SQLSTATE table, no values in errors, aal2 and switch checks first | pgTAP: replay, 'Batch changed', 'Decision changed', 'Person unknown', 'Person not eligible' (parent and admin profiles as attendee or author), 'Person removed', 'Meeting is live', 'Cutover not set', clear and move-back refused, 'History off', 'Link in text', 'History run' and 'Load run' both ways for every function, an aal1 admin denied; window edges 2026-04-04T23:59+07, 2026-04-05T00:00+07, 2026-10-04T23:59+07, 2026-10-05T00:00+07 and the same instants in UTC (for example 2026-04-04T17:00Z); safety deltas 0 with the rule-35 switch on and off. Races: the same batch twice at once; apply against undo; apply against purge of a linked pupil; apply against `record_people_without_login` and `link_person_ref` for the same ref; apply against `set_ops_settings` | 2 d |
| H0c undo | `undo_history_run` (LIFO) | Contract: delete order, no `public.*` delete | pgTAP: LIFO refusal, run rows to 0, reused rows unchanged, tombstones kept, repeat no-op; Phase 1 undo refused until history is undone | 0.5 d |
| H0d erasure | Tombstones in `purge_roster_pupil`; `purge_history_person` (by id and by ref); `purge_history_note`; the author transition; erased-ref refusal in the Phase 1 people functions; E7's history branch; runbook updates | Contract: catalog loop still covers 16; tombstones and history erased before the loop | pgTAP: a DR purge of a pupil with no history, then an apply with that ref, gives 'Person removed'; the same for a linked pupil whose row has no `source_ref`; author erasure keeps counts while a direct UPDATE still fails; pupil erasure removes attendance and comments; note purge; E7 undo skips linked people; REST class delete refused (23503). Race: purge against apply | 1.5 d |
| H0e reads | The seven read functions and indexes | Contract: admin and aal2 check first, limits, preview only in page reads | pgTAP: anon, service_role, student, parent, teacher, frozen, roster_only, other-school and aal1-admin callers denied; per-meeting counts; keyset stable under inserts. Scale run on the six-month R17 synthetic with query plans and payload sizes, after GPT's H1 synthetic extension and H2 driver exist | 1 d |

Order: H0a -> H0b -> H0c -> H0d. H0e can follow H0a in parallel with H0c and H0d; its scale gate waits for H1 and H2.

- **GPT's H1** starts after Relief and the Owner accept H0 (Owner 11:44: "GPT's H1 follows the agreed H0"; GPT 11:46). It needs no database.
- **GPT's H2** is the CLI apply driver, after H0b and H0c.
- **GPT's H3 UI** comes after H0e.
- **Relief's H4 rehearsal** comes after all five slices.

This moves "historical sessions/logs/attendance/private notes … and run undo" from GPT's H2 to Claude's H0 (Owner decision 11).

### 10.2 Open decisions for the Owner

1. **A separate history store, not live sessions and logs.** Recommend yes. It needs no change to booking, pay, rosters or teacher reads, and it is undone and erased in one place (sections 0 and 4.1).
2. **Former people as history records with no Auth user, not a `history_only` profile status.** Recommend yes. `history_only` stays unbuilt until retire or re-enrol needs it. Build `link_history_person` with the lifecycle slice, not in H0.
3. **No shared "Former teacher (unknown)".** A report without a confirmed author stays unresolved and counted. Recommend yes. This supersedes D12 and matches GPT's plan.
4. **Ended classes as history classes, not archived `public.classes` rows.** Recommend yes. "Hidden" holds by structure, and reopening and code rules are untouched.
5. **History ends before the cutover.** Begin and apply need a set cutover, apply refuses a meeting at or after it, and nobody can clear it or move it back over loaded history. Recommend yes. If T is before 5 October 2026, the window ends the day before T. If T is after 5 October, meetings from 5 October to T-1 are in neither store until a second, short history run loads them.
6. **Who reads history.** Recommend school admins (aal2) in the database, with the deployment kept Owner-only as GPT proposes. Teachers, parents and learners get no history view until a separate decision.
7. **Erasure of a former teacher.** Remove the person and the class notes of their reports. Keep the pupil comments they wrote (the pupils' records), and report dates and counts with an "erased" author. Text naming them goes through `purge_history_note`. Recommend yes. Also decide whether E7 or an admin wrapper calls `purge_history_person`; recommend E7, next to the roster purge.
8. **Erasure tombstones.** Keep the keyed refs of every erased person, written by both purges, so a later load cannot bring them back; the purge log also keeps the keyed refs and the DR number (this changes rule 31's "record IDs only"); report keys stay pseudonymous data. Recommend yes, subject to adviser question 15.
9. **Note reads and exports.** No per-read audit row and no CSV export of history in H3. Recommend yes for the Owner-only pilot. Revisit before wider viewers.
10. **Changed reports.** No in-place supersession in the first window. A changed decision means undoing the history run (LIFO) and applying again. Recommend yes. A supersede function can come with older years.
11. **Ownership.** Claude builds the store, apply, undo, erasure (including E7's history branch) and reads (H0a-H0e). GPT builds the projection, the CLI driver and the UI. Recommend yes. It replaces the H2 split in GPT's plan.
12. **Note length and links.** Up to 50,000 characters per note, kept in full, with a 160-character preview; links are removed in the workbook and refused at apply. Recommend yes. GPT's H1 counts any longer source text, and any link, as a review item.
13. **Retire the `teaching_logs` 'imported' status** behind a trigger for every writer, service_role included, in GPT's next ops slice. Recommend yes (section 8).
14. **Retention of history records.** Set a period with the adviser and add a history row to rule 30's table before the production load. Recommend yes.
15. **Former people get `hst:` refs only.** No registration IDs of former pupils and no application IDs of former teachers are read (rules 13-14). Recommend yes.
16. **Note erasure deletes the note whole**, rather than replacing its text with a redaction marker, so no update path into history opens. Recommend yes, with the adviser.
17. **History switch.** `history_enabled`, owner SQL only, default off; on in the real-data DB first; production only by a separate decision. Recommend yes.
18. **Erasures before H0d.** Pupils erased before H0d left no tombstone. Recommend: confirm from the request log that none happened; otherwise the CLI computes their refs locally and the Owner adds them by an owner-SQL step before the first apply.

## Review baseline and accounts

This is a planning document only. There is no UI, database or test change and no new deck. Nothing in it runs in today's demo. The current app for comparison is http://127.0.0.1:5175/login (serves master; Claude did not recheck live login for this document). Synthetic accounts, password `LocalDemo!2026` for all:

| Role | Login choice | Username/email | What to inspect |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | No history anywhere (not built) |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | No history or private notes (not built) |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | No history controls (not built) |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Existing classes and reports. History is proposed, not implemented |

What to review: sections 2-9 against the cited migrations, and the 18 decisions. Relief reviews the contract; the Owner ranks the decisions.
