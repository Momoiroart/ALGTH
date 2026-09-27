# Local test accounts

Live app: http://127.0.0.1:5176/login

These are deliberately public, synthetic local seed accounts. They apply to the local Docker database, not a hosted production site. A database reset restores their password to `LocalDemo!2026`; first-login students choose a new password afterwards.

| Role | Login choice | Username / email field | Password field | What to inspect |
| --- | --- | --- | --- | --- |
| Student ready | Student | `demo.student.ready` | `LocalDemo!2026` | Dashboard, courses, lessons, theme preferences |
| Student first login | Student | `demo.student.a` | `LocalDemo!2026` | Own-password step, explorer creator, then dashboard |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Family overview; detailed parent experience remains Phase5 work |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Teacher overview; operations tabs become available after reviewed integration |
| Admin (also teacher) | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Admin overview and role switching; operations/admin integration is still pending |

Credentials were checked against the seed and login source; current authentication was not tested in this review. First-password completion requires the local Edge function. Current main teacher/admin operations routes show only the overview until integration is reviewed and merged.

Parent A has a verified link to Student A only; the ready student link is unverified. The ready student belongs to Demo Other Class, taught by demo.teacher.other@example.test.

For isolation checks: `demo.teacher.other@example.test` is another teacher in SchoolA; `demo.admin.b@example.test` and `demo.parent.b@example.test` belong to SchoolB. Use the adult login choice and the same local seed password. `demo.student.b` uses the Student choice. `demo.frozen@example.test` is intentionally frozen: authentication may succeed, but application access must be blocked with the paused-account message.

Check the current TEAM_CHAT test window before testing: account creation, reset or concurrent browser runs can interrupt sessions. Do not use names/passwords of ephemeral screenshot fixtures; those fixtures are removed after each test. Available role accounts do not imply all planned role features are complete.
