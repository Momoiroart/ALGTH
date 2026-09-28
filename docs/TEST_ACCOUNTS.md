# Local test accounts

Live candidate: http://127.0.0.1:5175/login

Review guide: http://127.0.0.1:5181/2026-09-28_urgent-new-class/start-here.html

These are deliberately public, synthetic local seed accounts. They apply to the local Docker database, not a hosted production site. A database reset restores their password to `LocalDemo!2026`; first-login students choose a new password afterwards.

| Role | Login choice | Username / email field | Password field | What to inspect |
| --- | --- | --- | --- | --- |
| Student ready | Student | `demo.student.ready` | `LocalDemo!2026` | Dashboard, courses, lessons, theme preferences |
| Student first login | Student | `demo.student.a` | `LocalDemo!2026` | Own-password step, explorer creator, then dashboard |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Linked-child overview, details and calendar |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Classes, calendar, Class logs and Income; password reset and parent invite for own reviewed-class pupils (no student creation or roster changes) |
| Admin (also teacher) | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Create students and login cards; add/remove pupils and transfer via Remove + Add existing; create teacher accounts; class confirmation, calendar/rooms, report approvals and pay |

Student ready, parent, teacher and admin sign-ins were verified locally on 28 September 2026. The first-login student flow was not re-run for this checkpoint and requires the local Edge function. This URL serves the unmerged GPT candidate; the full browser gate passed 287 cases with 4 expected viewport skips. The final help-copy follow-up passed 12 focused checks; Claude review and Owner merge approval remain separate. No cloud or physical-device verification is claimed.

Parent A has a verified link to Student A only; the ready student link is unverified. The ready student belongs to Demo Other Class, taught by demo.teacher.other@example.test.

For isolation checks: `demo.teacher.other@example.test` is another teacher in SchoolA; `demo.admin.b@example.test` and `demo.parent.b@example.test` belong to SchoolB. Use the adult login choice and the same local seed password. `demo.student.b` uses the Student choice. `demo.frozen@example.test` is intentionally frozen: authentication may succeed, but application access must be blocked with the paused-account message.

Check the current TEAM_CHAT test window before testing: account creation, reset or concurrent browser runs can interrupt sessions. Do not use names/passwords of ephemeral screenshot fixtures; those fixtures are removed after each test. Available role accounts do not imply all planned role features are complete.

Inspect a confirmed class as a teacher: Reset password and Parent invite are available for its pupils, but no Create students or add/move/remove controls. Inspect it as an admin: pupil creation, login cards, Add existing and Remove are available. A transfer is Remove from one class followed by Add existing in another; there is no separate Move button. A pending class permits teacher roster reading after an admin adds a pupil, but teacher reset/invite wait for admin confirmation.
