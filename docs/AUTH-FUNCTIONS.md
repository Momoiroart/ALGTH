# Account Edge functions

All seven functions require a Bearer JWT verified with Auth getUser. Database writes use the service-role key only from the Edge runtime environment. No credentials or provider errors are logged. CORS uses exact origins from ALLOWED_ORIGINS (comma separated); defaults cover loopback ports 5175, 4175 and 5176. Configure explicit origins for any hosted deployment. STUDENT_LOGIN_DOMAIN defaults to students.algorithmics.invalid and must match the frontend username mapping.

POST JSON contracts:

- change-student-password: {password}; active student only, at least 10 characters and at most 72 UTF-8 bytes, no control characters. Auth must succeed before the forced-change flag clears. A short password, or GoTrue refusing a weak one (hosted: the leaked-password check), is 422 {error:'weak_password', reasons} with only the known reasons length, characters and pwned.
- provision-students: {class_id, students:[{username,display_name}]}; 1-25 students, same-organization admin only, active or paused class (including a pending urgent class). Teachers are denied before any Auth write. Returns cards:[{user_id,username,temporary_password}]. Auth users are compensated on database/batch failure. A cleanup failure returns provision_cleanup_required and requires administrator investigation; it is not reported as success.
- provision-teacher: {email,display_name}; same-organization admin only. Creates a disposable-password teacher account without assigning any class.
- reset-student-password: {student_id}; same-organization admin, or teacher of an active/paused, admin-confirmed class containing that pupil. Returns temporary_password. Raises the password/onboarding gates before Auth changes; failed Auth update leaves the gates raised. Teachers cannot reset dual-role adult accounts.
- invite-parent: {student_id,email}; same scope as password reset. Returns a token and expires_in_seconds=259200. Only a SHA256 digest and normalized intended recipient email are stored. No email is sent automatically.
- accept-parent-invite: {token}; confirmed Auth email must match the recipient. The service-only transaction locks and consumes the unexpired invite once, creates/validates the organization profile and parent role, and links the child. Students cannot become guardians through this function.
- freeze-account: {user_id,frozen:boolean}; same-organization admin, excluding self and any admin (403 admin_target, both directions; Owner decision (a), 30 Sep: only the Owner pauses an admin, in the Supabase dashboard). Freezing first revokes profile access, then bans Auth; unfreezing first lifts the Auth ban, then grants profile access.

Run pure synthetic checks with:

    node --test supabase/functions/_shared/auth-functions.test.mjs

These checks do not send emails, use real identities, or contact any backend. Local Edge integration and SQL transaction/RLS tests are separate gates. Account functions are not deployed by this change. Cross-service Auth/database operations cannot share one SQL transaction: provisioning compensates, reset/freeze order fails closed, and callers must surface errors rather than imply completion. First-login completion only follows a successful Auth password operation.

## Verified locally - 26 September 2026

- Pure handler/validation checks: 14/14 passed.
- Real locally served Edge integration: 15/15 assertions passed using the synthetic seed and a newly provisioned disposable student. Tested denied other-teacher access, real account/login, password gate, duplicate-batch compensation, wrong-email invite denial, successful acceptance and replay denial, password reset, freeze and unfreeze. The temporary student was deleted afterward.
- Eight support-RPC pgTAP assertions passed as part of QA's 141/141 foundation checks; database lint reported no errors.
- No email delivery, cloud deployment or real-account operation was performed. Real Edge runner: `node supabase/functions/auth.integration.mjs` from the platform workspace; it refuses a non-loopback API URL and never prints credentials.

## Fresh local verification — 27 September 2026 (GPT)

- Existing disposable-student Edge integration rerun: **15/15 passed**. Password, provisioning/compensation, parent invite/replay, reset and freeze/unfreeze were exercised locally. Named demo account passwords were unchanged.
- Cleanup counts returned to profiles 10, guardian links 3 and invites 2; persisted lesson progress remained 1. No database reset or cloud writes.
- Authenticated POST with Origin `http://127.0.0.1:5175` reaches request validation; a real Chromium fetch also passes CORS. Invalid `{}` input prevents account mutation in this origin probe. The local gateway returns `Access-Control-Allow-Origin: *`; response-origin equality alone is therefore not a valid local test.
- Origin `http://127.0.0.1:5178` is rejected with 403 `origin_not_allowed`. That composed preview remains suitable for viewing pages, not account actions. Temporary GPT5175 preview was stopped to release the port to Claude's polish gate.
- Full pgTAP before and after: **not green**. Nine suites pass; learning suite passes its first 21 assertions, then `learning.test.sql:24` sees multiple progress rows. The demo ready student already has progress for a different lesson from the fixture. Existing activity was preserved; Claude owns the requested test-isolation fix. This failure predates the Edge run and is identical afterward.
- Evidence: `review/2026-09-27_2018_roles-and-sun/account-verification.html` and local-only `account-origin-check.mjs`. Earlier screenshots remain dated captures, not certification of Claude's changing polish checkout.

## Staff-parent refusal response — 28 September 2026

The accept-parent-invite handler maps only SQLSTATE 42501 with message `Staff accounts cannot be parents` to HTTP 403 `{error:"staff_account"}`. Other failures retain existing generic behavior; raw messages are not exposed. All 36 handler unit checks pass. Claude's 080000 policy and family message are source-approved but not adopted/applied here yet; actual staff-refusal end-to-end validation follows that integration.
