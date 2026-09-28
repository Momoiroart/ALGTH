# Account Edge functions

All seven functions require a Bearer JWT verified with Auth getUser. Database writes use the service-role key only from the Edge runtime environment. No credentials or provider errors are logged. CORS uses exact origins from ALLOWED_ORIGINS (comma separated); defaults cover loopback ports 5175, 4175 and 5176. Configure explicit origins for any hosted deployment. STUDENT_LOGIN_DOMAIN defaults to students.algorithmics.invalid and must match the frontend username mapping.

POST JSON contracts:

- change-student-password: {password}; active student only, 6-128 characters. Auth must succeed before the forced-change flag clears.
- provision-students: {class_id, students:[{username,display_name}]}; 1-25 students, same-organization admin only, active or paused class (including a pending urgent class). Teachers are denied before any Auth write. Returns cards:[{user_id,username,temporary_password}]. Auth users are compensated on database/batch failure. A cleanup failure returns provision_cleanup_required and requires administrator investigation; it is not reported as success.
- provision-teacher: {email,display_name}; same-organization admin only. Creates a disposable-password teacher account without assigning any class.
- reset-student-password: {student_id}; same-organization admin, or teacher of an active/paused, admin-confirmed class containing that pupil. Returns temporary_password. Raises the password/onboarding gates before Auth changes; failed Auth update leaves the gates raised. Teachers cannot reset dual-role adult accounts.
- invite-parent: {student_id,email}; same scope as password reset. Returns a token and expires_in_seconds=259200. Only a SHA256 digest and normalized intended recipient email are stored. No email is sent automatically.
- accept-parent-invite: {token}; confirmed Auth email must match the recipient. The service-only transaction locks and consumes the unexpired invite once, creates/validates the organization profile and parent role, and links the child. Students cannot become guardians through this function. Reviewed migration 080000 additionally refuses staff accounts and revalidates the issuer's authority through commit. The exact staff refusal returns 403 {error:'staff_account'}; invalid, expired, consumed or no-longer-authorised invitations retain a generic operation_failed response.
- freeze-account: {user_id,frozen:boolean}; same-organization admin, excluding self. Freezing first revokes profile access, then bans Auth; unfreezing first lifts the Auth ban, then grants profile access.

Run pure synthetic checks with:

    node --test supabase/functions/_shared/auth-functions.test.mjs

These checks do not send emails, use real identities, or contact any backend. Local Edge integration and SQL transaction/RLS tests are separate gates. Account functions are not deployed by this change. Cross-service Auth/database operations cannot share one SQL transaction: provisioning compensates, reset/freeze order fails closed, and callers must surface errors rather than imply completion. First-login completion only follows a successful Auth password operation.

The reviewed staff/parent integration candidate has a dedicated actual HTTP runner:

    node supabase/functions/staff-parent.integration.mjs --local-exclusive

Run it only after 080000/081000 installation, with the current local Edge runtime and a coordinated database writer window. It refuses non-loopback backends and requires the explicit writer flag. All refusal recipients and their class/pupil are disposable; the persistent demo admin is only an issuer. It checks staff refusal, stale issuer authority, unchanged tokens/links after rejection, restored/paused teacher authority, admin invitation independence and cleanup. The local HTTP gate passes28 assertions after reviewed policy installation. Add `--browser` to also verify real phone-browser acceptance at the running preview `http://127.0.0.1:5176`, for32 assertions total. It captures the cleared success form with animations settled and writes safe provenance under `.local/qa/core-browser-actual`; no invitation token is captured. That optional gate proves browser CORS for5176 only. See docs/reviews/2026-09-28-core-followup-integration.md at the repository root. Physical devices and hosted policies remain unverified.

## Verified locally - 26 September 2026

- Pure handler/validation checks: 14/14 passed.
- Real locally served Edge integration: 15/15 assertions passed using the synthetic seed and a newly provisioned disposable student. Tested denied other-teacher access, real account/login, password gate, duplicate-batch compensation, wrong-email invite denial, successful acceptance and replay denial, password reset, freeze and unfreeze. The temporary student was deleted afterward.
- Eight support-RPC pgTAP assertions passed as part of QA's 141/141 foundation checks; database lint reported no errors.
- No email delivery, cloud deployment or real-account operation was performed. Real Edge runner: `node supabase/functions/auth.integration.mjs` from the platform workspace; it refuses a non-loopback API URL and never prints credentials.
