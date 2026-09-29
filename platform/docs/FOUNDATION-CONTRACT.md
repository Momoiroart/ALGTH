# Foundation contract

Implementation assumptions for Phase 1; these are not additional owner decisions.

## Accounts and client queries

- `profiles`: `id` (Auth user UUID), `org_id`, `display_name`, `locale` (`th|en`), `status` (`active|frozen`), `created_at`. No email/password columns.
- `user_roles`: `user_id`, `org_id`, `role` (`student|parent|teacher|admin`), composite primary key. Multiple roles are supported within one organization.
- `student_profiles`: `user_id`, `org_id`, globally unique lowercase `username`, `must_change_password`, `onboarding_complete`, `avatar` JSON object (8 KiB maximum), `theme_color` (`#RRGGBB`), `theme_mode` (`light|dark|system`), `world_name` (80 characters maximum).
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

