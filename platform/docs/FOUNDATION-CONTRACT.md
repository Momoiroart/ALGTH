# Foundation contract

Implementation assumptions for Phase 1; these are not additional owner decisions.

## Accounts and client queries

- `profiles`: `id` (Auth user UUID), `org_id`, `display_name`, `locale` (`th|en`), `status` (`active|frozen|roster_only`; see the ops-first section), `must_change_password` (staff only; see the C4 section), `created_at`. No email/password columns.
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
- Guards (fixed messages, no row values): status changes by any writer only active <-> frozen; inserting `roster_only` and roster_only -> active only by owner-level code, and never while the username is NULL (42501 'Status change not allowed'); status changes are audited through `write_audit`; roster_only holds only the student role (42501 'Role not available for this account'); username NULL on a login account (42501 'Username required for a login account'); guardian links and parent invitations only for login accounts, on insert and on re-pointing (update of org_id or student_id) (42501 'Login not available'); a username on a roster_only pupil is refused at COMMIT for every writer, owner-level code included (deferred constraint trigger `guard_roster_username`, 42501 'Login not available'), so Phase 2's give-login must set the username and switch roster_only -> active in the same transaction (a `SET CONSTRAINTS ALL IMMEDIATE` between the two breaks it); memberships accept active, frozen and roster_only pupils (other statuses 42501 'Pupil not available').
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
- Phase 2 (not built): `history_only`, give-login, retire, the full purge, re-enrol, membership end dates. The roster-pupil purge (K19, `purge_roster_pupil`) is Phase 1, in migration 20260930040000.

## Staff password, C4 (migration 20260930050000, contract K20)

MIGRATION_PLAN section 6, K20: `profiles.must_change_password boolean not null default false`, set by `provision_teacher_record` and `reset-staff-password`, cleared by `change-own-password` (minimum 10) after Auth succeeds. Where this section and the lines above differ, this section wins.

- The flag: readable by the person (`profile_read`) and by an admin of the school; no browser role has INSERT or UPDATE on `profiles`, so nobody can set or clear it through PostgREST. Server code changes it only through the functions below; `service_role` keeps table ALL on `profiles` for freeze-account, and any other direct service write of the flag is a defect. No backfill (demo staff stay unflagged; seed 011 is flagged).
- `provision_teacher_record` (replaced, same body and lock order): a NEW account starts flagged (the card password). Giving the teacher role to an existing adult of the school does not set it.
- Service functions (SECURITY DEFINER, `search_path=pg_catalog`, every catalog name and type in the body written `pg_catalog.<name>`, EXECUTE for `service_role` only; fixed messages, no row values):
  - `mark_staff_password_temporary(p_actor, p_user) -> void`, for reset-staff-password BEFORE its Auth update (fail closed): `p_actor` an active admin; `p_user` someone else in that school, active, with the teacher role and neither admin nor student. Otherwise 42501 'Account access denied'. Sets the flag; one audit row `account.password_reset`, detail `{}`.
  - One change in audit rows (entity `profiles`, entity_id the person, detail `{}` unless noted): `account.password_change_started` just before the Auth update, `account.password_change_failed` when Auth refused the password, `account.password_changed` once recorded. A change is OPEN while the newest of the person's started, failed, changed and reset rows of the last hour is a started row. Every writer of these rows holds the account lock, then the profile row lock, and checks the staff rule again under it.
  - `own_password_gate(p_user) -> jsonb {allowed, must_change, change_open}` (stable): `p_user` active with the teacher or admin role, else 42501 'Staff account required'. `allowed` is false once, per person within 15 minutes, 5 `account.password_change_refused` rows exist, or 10 refusal and started rows together. `change_open`: an open change exists.
  - `own_password_refused(p_user) -> void`: that audit row (same staff check).
  - `own_password_change_started(p_user) -> void` and `own_password_change_failed(p_user) -> void`: those audit rows (same staff check).
  - `own_password_changed(p_user) -> boolean`: same staff check; only an open change (else 55000 'No password change to record'), so the flag is never cleared without an Auth update that change-own-password started, and an admin's reset after the start closes the change and keeps its flag. Clears the flag and writes `account.password_changed` with `{forced: <flag before>}`; returns the flag before. A repeat raises 55000.
  - Helpers with no API role: `own_password_staff_org`, `own_password_change_open(p_user, p_org)`, `own_password_lock(p_user)`.
- Admin read `staff_password_pending() -> table(user_id, display_name)` (SECURITY DEFINER, stable, EXECUTE for `authenticated` only): the caller must be an active admin (42501 'Admin access denied'); active people of the caller's school with the teacher or admin role and the flag set, by name. IDs and names only (plan 8.3 step 8).
- Edge `change-own-password` (Claude; Relief reviews): teachers and admins only; body exactly `{current_password, new_password}`. Order and replies: see `supabase/functions/README.md` and `_shared/own-password.mjs`. The current password is checked by a password sign-in on a new anon client per check (signed out at once); the change is opened in the database, then Auth is updated with the admin API; the flag is cleared only after that, and only for that open change; other sessions are signed out (best effort). A resend after a lost reply completes an open change without a second Auth update; with no open change, a wrong current password is refused and counted even when the "new" password is the account's own (the card), so that never clears the flag. A failed record after Auth succeeded is 409 `changed_not_recorded`.
- Web: `Profile.must_change_password` (the profile select names the column, so 050000 must be applied before this build ships). A flagged teacher or admin is sent to `/account/password` from every page (RoleGate), from the login page and from the brand link; the navigation and the space switcher are hidden while flagged. The page asks for the "Password on the card" in forced mode (no Cancel; the hint says it is the password used to sign in; a lost card sends the person to an admin), the "Current password" otherwise. "Change my password" sits in the top bar for unflagged staff (icon-only below 768 px) and passes the page it was opened from, so Cancel and Back return to that space. After a change the page signs in again with the new password, because GoTrue's admin update may end every session of the account, and clears the flag on screen at once (a failed reload of the same user keeps the page). No reply, a 409 or a 401: the page tries the new password and completes or confirms the change (see the README); otherwise it says the change is not confirmed and to press Save again unchanged.
- Not in C4: enforcing the flag in the API (it is a page gate; RLS is unchanged), password change for parents and pupils (pupils keep change-student-password), a "flagged since" date, and email notices.
- Known limit, for an Owner decision at W4 (not changed by C4): `secure_password_change` makes GoTrue ask for reauthentication only for sessions older than 24 hours, so whoever holds a fresh session can still set a new password with `PUT /user` (supabase-js `updateUser`) without the current one. Hosted GoTrue (v2.197.0) has "require current password" (`security_update_password_require_current_password`), which closes that and keeps both Edge functions working (they use the admin update), but its current-password check at `PUT /user` has no rate limit. Record the choice in MIGRATION_PLAN 8.1.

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
| demo.teacher.first@example.test | School A teacher who still has the card password (C4 forced first change; card password = the demo password) | 011 |

User IDs: `00000000-0000-4000-8000-` plus twelve-digit suffix. Org A: `11111111-1111-4111-8111-111111111111`; org B: `22222222-2222-4222-8222-222222222222`.

Class A: `c1000000-0000-4000-8000-000000000001`; other class A ends002; class B: `c2000000-0000-4000-8000-000000000001`.

Course/version/module A Luau: `d1000000-0000-4000-8000-000000000001`; A Robotics ends002; B Luau: `d2000000-0000-4000-8000-000000000001`. Lessons A use `f1000000-0000-4000-8000-000000000001` through005: open, locked, hidden, future-open, Robotics metadata. B lesson uses f200...001. No real names, comments, CSV data or operational credentials are seeded.

## Verification status

Verified locally: reset applied foundation and Edge support migrations plus synthetic seed; 141 pgTAP assertions passed across foundation policies, Edge support and Phase 0 health. Database lint found no schema errors. Real Edge HTTP and authentication browser coverage remain separate checks. No hosted migration or real data import was performed by this work.

