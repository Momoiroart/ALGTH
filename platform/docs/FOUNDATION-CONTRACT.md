# Foundation contract

Implementation assumptions for Phase 1; these are not additional owner decisions.

## Accounts and client queries

- `profiles`: `id` (Auth user UUID), `org_id`, `display_name`, `locale` (`th|en`), `status` (`active|frozen|roster_only`; see the ops-first section), `created_at`. No email/password columns.
- `user_roles`: `user_id`, `org_id`, `role` (`student|parent|teacher|admin`), composite primary key. Multiple roles are supported within one organization.
- `student_profiles`: `user_id`, `org_id`, globally unique lowercase `username` (NULL only for a pupil without a login), `must_change_password`, `onboarding_complete`, `avatar` JSON object (8 KiB maximum), `theme_color` (`#RRGGBB`), `theme_mode` (`light|dark|system`), `world_name` (80 characters maximum).
- Query profile by `id`, roles by `user_id`, and student profile only for students. Frozen callers see zero application rows, including their profile/roles; show a generic account-unavailable screen. A stale JWT does not bypass a frozen profile.
- All direct account, role, student-profile, guardian-link and invitation mutations are server-only. Client grants cannot change flags, status, organization, role or username. Service provisioning must validate caller, organization, role and class independently. Student accounts are created by admins only: `provision_student_record` accepts only an active admin of the class's organization (Owner 28 Sep, migration 072000).
- Student Auth address: `lower(trim(username)) + '@students.algorithmics.invalid'`. Never render the internal address in student UI. No public signup is supported.

## Safe client RPCs

`update_my_preferences(p_locale text = null, p_theme_color text = null, p_theme_mode text = null) -> void`

Active caller only. Updates their locale and, for students, theme. Theme arguments from nonstudents are rejected. No actor/user ID argument exists.

`complete_student_onboarding(p_avatar jsonb, p_world_name text, p_theme_color text, p_theme_mode text) -> void`

Requires an active student whose server-owned `must_change_password` is false. Validates avatar object/size, nonempty trimmed world name, color and mode; updates own avatar/world/theme and sets `onboarding_complete=true`. It cannot clear the password flag. Edge password change clears that flag only after Auth confirms the password change.

## Classes, content and access

- All domain relationships have `org_id` composite foreign keys; mismatched organizations fail even under a service-role insert.
- `courses`: UUID, org, slug, localized JSON title/description, published flag.
- `course_versions`: UUID, org, course, version string, published flag, created_at.
- `modules`: UUID, org, course, slug, localized title, sort_order.
- `lessons`: UUID, org, course, module, slug, localized title, kind, sort_order, xp_reward. These are metadata fixtures in Phase 1, not full lessons or reward authorization.
- `classes`: UUID, org, name, teacher_id, active/paused/archived status, `needs_admin_review` (true for a teacher's urgent class until an admin confirms it; 061000/071000, confirmation is audited), and `declined_at`/`declined_by`/`decline_reason` (082000: an admin may decline a pending urgent class with a 1-500 character reason through the private `decline_urgent_class_for_current_admin`, called only by GPT's wrapper; a declined class is archived, stays unconfirmed, is audited as `class.urgent_declined`, can never be confirmed, reopened or re-assigned, and its teacher can read only the class row and reason).
- `class_courses`: org, class_id, course_id, version_id. A class can contain both Luau and Robotics; the version FK belongs to the same course and org.
- `class_members`: org, class_id, student_id (references student_profiles), joined_at.
- `class_lesson_access`: org, class_id, course_id, lesson_id, state (`hidden|locked|open`), open_at. Course must be assigned to this class. Open with a future open_at remains unavailable.
- Admins manage their organization's content, classes and class membership; only admins add, move or remove pupils (Owner 28 Sep, 072000). Teachers read their own class roster and manage lesson access only in their own classes that are not waiting for admin review (081000). Confirming an urgent class unlocks the teacher's password reset, parent invite and lesson access for it; it never unlocks roster changes. Students cannot mutate these records. Students read open lesson metadata only through their active enrolled classes. Parents read only linked-child scope; teachers can read metadata for assigned courses. Lesson body/version persistence is extended in Phase 2.
- `guardian_links`: org, guardian_id, student_id, verified_at, created_at. Unverified links grant no parent visibility. A teacher or admin account never holds the parent role or a guardian link, and a parent account never becomes staff (Owner 28 Sep, 080000 triggers on user_roles and guardian_links); staff who are parents use a separate adult account.
- `parent_invites`: id, org, student_id, created_by, token_hash (64-character hash), expires_at, accepted_at, created_at. Clients cannot select token_hash. Edge support migration adds recipient email binding and atomic consumption; no invitation UI should rely on a raw token stored here. Acceptance also requires the issuer to still be an active admin, or the active teacher of a confirmed active/paused class containing the pupil (080000).

Helpers `current_org()`, `has_role(role,org=current_org())`, `teaches_class(class)`, `is_guardian_of(student)`, and read-scope helpers are security-definer with fixed search paths and actor derived from auth.uid(). No anonymous execution; no caller-supplied acting-user identity. Tables have RLS plus explicit grants.

## Ops-first go-live, Phase 1 (migration 20260930010000)

Owner-approved 29 Sep 2026 (MIGRATION_PLAN r2 section 6, K1-K14 and the DB part of K16, with K11 as amended on 29 Sep by R15a REQUEST #10; design MIGRATION_CORE_DESIGN r2, superseded where section 6 differs). Where this section and the lines above differ, this section wins.

- `classes` gains: `learning_platform` (`ours` default, or `algonova`); `code` (NULL or trimmed, lowercase, 1-60, no control characters; unique per school); `branch` (default `''`, trimmed, at most 60; same canonical text as `rooms.branch`, and canonical means trimmed: a direct write with surrounding spaces fails 23514, `upsert_class_records` trims; `save_room` does not trim `rooms.branch` yet, which is a REQUEST to the rooms owner); `weekly_pattern` (default `[]`; at most 7 slots `{"day":1-7 ISO, "start":"HH:MM" Bangkok, "minutes":15-480, "room_id"?: uuid}`, no other keys, no repeated day and start; checked by `valid_weekly_pattern(jsonb)`; `room_id` is accepted in either case, like any uuid text, and stored in lower case); `starts_on`, `ends_on` (Bangkok dates, `ends_on >= starts_on`); `source_ref` (opaque, unique per school, `classdb:<code>` in week 1). Classes are readable by their pupils and guardians, so codes never hold names and `source_ref` stays opaque.
- `class_courses` references `classes(org_id, id, learning_platform)` with its own `learning_platform` fixed to `ours` (one FK, replacing the old one). So an `algonova` class never has courses or lesson access: assigning a course, or switching a class with courses to `algonova`, fails with 23503; `algonova` to `ours` is allowed. Changes of `learning_platform` are audited as `class.platform_changed`.
- Class guards: `source_ref` is set only by owner-level definer functions (42501 'Use the class import function') and always has the shape `^classdb:[a-z0-9][a-z0-9._-]{0,59}$` for every writer (23514 on the CHECK; 22023 for an upsert row); a class's teacher must hold the teacher role in the school and be active or frozen, checked on create, re-assign and reopening from archived (42501 'Class teacher not allowed'). The migration stops (55000) if an open class breaks the teacher rule.
- `profiles.status` is `active|frozen|roster_only`. `roster_only` = a pupil on a class roster with no login: unusable Auth user at `<uuid v4>@<nologin_email_domain()>` (`nologin.algorithmics.invalid`), unconfirmed, no phone, banned for over 50 years, student role only. `current_org()` is unchanged (an allowlist on `active`), so these people see nothing and every RPC refuses them. RLS also hides their own profile and roles, so if such an account ever held a session the app would show the generic account-unavailable screen, as for a frozen account.
- `student_profiles.username` is NULL until a login is given, and only while the account is not active or frozen.
- Guards (fixed messages, no row values): status changes by any writer only active <-> frozen; inserting `roster_only` and roster_only -> active only by owner-level code, and never while the username is NULL (42501 'Status change not allowed'); status changes are audited through `write_audit`; roster_only holds only the student role (42501 'Role not available for this account'); username NULL on a login account (42501 'Username required for a login account'); guardian links and parent invitations only for login accounts, on insert and on re-pointing (update of org_id or student_id) (42501 'Login not available'); a username on a roster_only pupil is refused at COMMIT for every writer, owner-level code included (deferred constraint trigger `guard_roster_username`, 42501 'Login not available'), so Phase 2's give-login must set the username and switch roster_only -> active in the same transaction (a `SET CONSTRAINTS ALL IMMEDIATE` between the two breaks it); memberships accept active, frozen and roster_only pupils (other statuses 42501 'Pupil not available'); from migration 20260930040000 on, never a pupil the purge has marked, and a roster_only pupil only in READ COMMITTED (K19).
- `provision_student_record` also refuses an `algonova` class (42501 'Class learns on another platform', after the admin check, which keeps 42501 'Class access denied').
- `person_refs(org_id, source_ref, person_id, created_at)`: person keys, many per person, admin-read only, written only by the functions below. A ref is one of three opaque kinds, `<kind>:` plus 16 lower-case hex, `^(reg|app|new):[0-9a-f]{16}$`; the table CHECK and every ref-format check in the functions below use this one pattern.
  - `reg:` and `app:` are keyed hashes of old-system IDs, never raw IDs. The key never leaves the Owner's PC.
  - `new:` (K11 amendment, 29 Sep 2026, R15a REQUEST #10, accepted by Claude) is 16 random lower-case hex for a pupil added after go-live with "Add pupil (no login)". It is drawn once per form, so a retry sends the same ref and stays idempotent. The keyed hash never produces `new:`, so a `new:` ref never collides with a `reg:`/`app:` ref; Phase 2 attaches the pupil's keyed ref to the same person with `link_person_ref`.
- Service functions (SECURITY DEFINER, EXECUTE for `service_role` only; `p_actor` must be an active admin, else 42501 'Admin access denied'; rows are scoped to that admin's school; pages of 1-100 rows):
  - `upsert_class_records(p_actor, p_rows jsonb) -> (source_ref, class_id, created)`: keys `source_ref`, `name`, exactly one of `teacher_ref`/`teacher_id`, optional `learning_platform`, `code`, `branch`, `weekly_pattern`, `starts_on`, `ends_on`, `status` (omitted = column default). `teacher_id` and room ids are uuid text in either case; `name` and `branch` are trimmed. A known `source_ref` returns the existing class unchanged. One `class.records_upserted` audit row per call. Errors: 22023 'Invalid class rows'/'Invalid class row'/'Teacher unavailable'/'Room unavailable'; 42501 'Class teacher not allowed'; 23505 'Class code already used'.
  - `lookup_person_refs(p_actor, p_refs text[]) -> (source_ref, person_id, status)`: known refs only (at most 1000). A NULL array, a NULL element or more than 1000 refs: 22023 'Invalid references'.
  - `link_person_ref(p_actor, p_person, p_ref) -> boolean`: true for a new link (`person.ref_linked`), false for the same link; 22023 'Invalid reference' when `p_ref` is not a K11 ref; 23505 'Reference already linked'; 42501 'Account access denied' outside the school.
  - `record_people_without_login(p_actor, p_rows jsonb) -> (source_ref, person_id, created)`: keys `user_id` (uuid text in either case), `kind` (`student`; alias `pupil`), optional `status` (`roster_only`), `display_name` (1-100), `source_ref`. It locks every row's ref first, in sorted order, so overlapping calls wait instead of deadlocking. The Auth user must pass the no-login check (42501 'No-login account required'); a known ref returns the existing person and writes nothing; 23505 'Account already recorded'; 22023 'Invalid person rows' (not an array of 1-100 rows) and 'Invalid person row'. Audited as `person.recorded_without_login` when someone was created.
  - `add_class_members_by_ref(p_actor, p_rows jsonb) -> integer`: keys `class_ref`, `person_ref`, `joined_at` (ISO timestamp with an offset, or a Bangkok `YYYY-MM-DD`; never in the future). Existing memberships are kept. Errors 22023 'Invalid member rows' (not an array of 1-100 rows)/'Invalid member row'/'Join date in the future'/'Unknown class reference'/'Unknown person reference'/'Person is not a pupil'. Audited as `class.members_added` when rows were added.
  - `nologin_orphans(p_actor) -> setof uuid`: no-login-domain Auth users with no profile, older than 1 hour.
  - `nologin_email_domain()` is executable by `service_role` only.
- Phase 2 (not built): `history_only`, give-login, retire, the full purge (staff and `history_only` people), re-enrol, membership end dates.

## Roster-pupil purge, K19 (migration 20260930040000, installed after Relief's 020000 and 030000)

- `purge_roster_pupil(p_actor uuid, p_user uuid, p_reason text, p_request text) -> jsonb`: SECURITY DEFINER, EXECUTE for `service_role` only. Edge E7 (`remove-nologin-people`) calls it, then deletes the Auth user. Phase 1 purges `roster_only` pupils only; a staff deletion request is answered by freezing the account (D11).
- Checks, in this order, each with nothing changed and a fixed message:
  1. `p_actor` must be an active admin (42501 'Admin access denied').
  2. Arguments (22023 'Invalid purge request'): `p_user` not NULL; `p_reason` 1-500 characters and not blank; `p_request` is the Owner's deletion-request number `DR-YYYY-NNN` (`^DR-[0-9]{4}-[0-9]{3}$`, the same format in E7 and the runbook), or NULL for the undo of a migration run, which is accepted only with `p_reason` 'undo'. A request number with `p_reason` 'undo' is refused too: 'undo' is kept for the undo of a run (NULL request), whose rule in check 4 applies only then. The request number goes into the append-only audit log, so nothing else (a name, for one) is accepted.
  3. `p_user` must be a `roster_only` profile with a student profile in the admin's school (42501 'Roster pupil required', also for unknown ids, other schools, active or frozen pupils and staff). Checked under the locks below.
  4. Undo only (`p_request` NULL): the pupil has no class membership and no attendance row, and the transaction is READ COMMITTED (55000 'Purge blocked'). Checked under the locks, so a pupil who joined a class or was marked after undo handed them out keeps that history; READ COMMITTED makes the check see what was committed before the locks were granted, where REPEATABLE READ or SERIALIZABLE would read an older snapshot (E7's calls are READ COMMITTED, the default). A purge by deletion request removes memberships and attendance by design (E7's cascade), so neither condition applies to it.
  5. No staff reference may point at the pupil (55000 'Purge blocked'): every foreign key to profiles that does not cascade, read from the catalog at call time, so a staff column added later is covered too. Today these are the 13 staff columns (class teacher or decliner, session teacher or creator, log author or reviewer, payout teacher, rate confirmer, period locker, invite creator, note author, import batch creator or staging updater), plus the migration run creator once R5 is applied. The body names every catalog table and type as `pg_catalog.<name>`, so a caller's temporary table (searched before pg_catalog for relation and type names) cannot hide a reference. `lock_account_roles` does the same (the purge migration replaces it with only its body qualified), so a caller's temporary type named `text` cannot change which account lock is taken.
- Takes the account lock (`lock_account_roles`), then the profile and student profile rows FOR UPDATE, before check 3. Deletes the pupil's `person_refs`, `teacher_notes` about the pupil (`student_id`), and every learning row with a NO ACTION reference to `student_profiles`: `world_placements` (first; it references `inventory`), `inventory`, `student_achievements`, `xp_ledger`, `lesson_progress`, `predictions`, `code_snapshots`, `notebook_entries`, `activity_events`. It never deletes the Auth user, the profile, memberships or attendance: E7's Auth delete cascades profiles, student_profiles, user_roles, class_members, attendance, guardian_links, parent_invites and any refs left. `teaching_logs` are untouched and keep their present/total counts.
- Returns `{person_id, already_purged, deleted: {<table>: count, ...}, total}` and writes one `person.purged` audit row (`entity` 'profiles', `entity_id` = the pupil id; detail: `request`, `reason` reduced to 'undo', 'request' or 'other', `deleted`, `total`, `repeat`). Never the name, never `p_reason` itself.
- Repeat calls: the purge always deletes whatever is left. With nothing left and an earlier `person.purged` row it returns zero counts with `already_purged: true` and writes no audit row, so E7 can retry a failed Auth delete by id. A repeat that finds new rows (a note written before E7 ran) deletes them and writes a row with `repeat: true`. After E7's Auth delete the profile is gone and a call raises 'Roster pupil required'.
- Between the purge and E7's Auth delete (while deleteUser runs, or after `auth_delete_failed` and before the retry) the pupil stays out of every class (Relief 05:01 P3-1). The mark is the purge's own `person.purged` audit row (append-only, written in the purge's transaction; partial index `audit_log_person_purged` on school and pupil id). The purge migration replaces G7 (`guard_member_status`, same shape and trigger), which then refuses, for every writer:
  - any `class_members` insert or update for a pupil with the mark: 42501 'Pupil removed'. DELETE is not guarded, so an admin can still take the pupil off a roster. So nothing joins a class after an undo, E7's retry passes check 4 and returns `already_purged`, and no membership is dropped by E7's cascade without a word;
  - any `class_members` insert or update for a `roster_only` pupil in a transaction that is not READ COMMITTED: 55000 'Membership blocked'. A write that waited for the purge's locks (G7 reads the profile FOR SHARE) looks for the mark in its next statement, which in READ COMMITTED sees the committed purge; REPEATABLE READ or SERIALIZABLE would read an older snapshot without it. Every server path (PostgREST, Edge, the import functions) is READ COMMITTED. `scripts/purge-member-race.mjs` runs both orders with two sessions on a scratch copy.
  - The purge itself and E7's retry are unchanged: a repeat call returns `already_purged` as above.

## Local synthetic fixtures

Only `db reset --local` should load the seed files in supabase/seed/. Never upload these demo accounts to hosted production. All demo passwords are deliberately public: `LocalDemo!2026`.

| Login | Role / scenario | User UUID suffix |
| --- | --- | --- |
| demo.admin.a@example.test | School A admin + teacher | 001 |
| demo.teacher.a@example.test | School A assigned class | 002 |
| demo.teacher.other@example.test | School A different class | 003 |
| demo.student.a | First password/onboarding required | 004 |
| demo.student.ready | Ready student, other class | 005 |
| demo.parent.a@example.test | Verified link to student A; unverified ready-student link | 006 |
| demo.frozen@example.test | Frozen admin + teacher; no app access | 007 |
| demo.admin.b@example.test | School B admin + teacher | 008 |
| demo.student.b | Ready School B student | 009 |
| demo.parent.b@example.test | School B verified parent | 010 |

User IDs: `00000000-0000-4000-8000-` plus twelve-digit suffix. Org A: `11111111-1111-4111-8111-111111111111`; org B: `22222222-2222-4222-8222-222222222222`.

Class A: `c1000000-0000-4000-8000-000000000001`; other class A ends002; class B: `c2000000-0000-4000-8000-000000000001`.

Course/version/module A Luau: `d1000000-0000-4000-8000-000000000001`; A Robotics ends002; B Luau: `d2000000-0000-4000-8000-000000000001`. Lessons A use `f1000000-0000-4000-8000-000000000001` through005: open, locked, hidden, future-open, Robotics metadata. B lesson uses f200...001. No real names, comments, CSV data or operational credentials are seeded.

## Verification status

Verified locally: reset applied foundation and Edge support migrations plus synthetic seed; 141 pgTAP assertions passed across foundation policies, Edge support and Phase 0 health. Database lint found no schema errors. Real Edge HTTP and authentication browser coverage remain separate checks. No hosted migration or real data import was performed by this work.

