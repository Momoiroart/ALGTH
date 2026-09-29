# Account Edge functions

All seven functions require a Bearer JWT verified with Auth getUser. Database writes use the service-role key only from the Edge runtime environment. No credentials or provider errors are logged. CORS uses exact origins from ALLOWED_ORIGINS (comma separated); defaults cover loopback ports 5175, 4175 and 5176. Configure explicit origins for any hosted deployment. STUDENT_LOGIN_DOMAIN defaults to students.algorithmics.invalid and must match the frontend username mapping.

POST JSON contracts:

- change-student-password: {password}; active student only, 6-128 characters. Auth must succeed before the forced-change flag clears.
- provision-students: {class_id, students:[{username,display_name}]}; 1-25 students, same-organization admin only, active or paused class (including a pending urgent class). Teachers are denied before any Auth write. A class whose learning_platform is not 'ours' (an algonova class) returns 409 class_external_platform before any Auth call (K16). Returns cards:[{user_id,username,temporary_password}]. Auth users are compensated on database/batch failure. A cleanup failure returns provision_cleanup_required and requires administrator investigation; it is not reported as success.
- provision-teacher: {email,display_name}; same-organization admin only. Creates a disposable-password teacher account without assigning any class. Addresses in the student login domain, or in the no-login domain (NOLOGIN_EMAIL_DOMAIN in auth-core.mjs, nologin.algorithmics.invalid, equal to the database's nologin_email_domain()) or any subdomain of it, return 400 adult_email_required before createUser.
- reset-student-password: {student_id}; same-organization admin, or teacher of an active/paused, admin-confirmed class containing that pupil. After authorization the pupil's profile must be active: a frozen, roster_only or other target returns 409 account_not_eligible before any gate or Auth write. Returns temporary_password. Raises the password/onboarding gates before Auth changes; failed Auth update leaves the gates raised. Teachers cannot reset dual-role adult accounts.
- invite-parent: {student_id,email}; same scope and active-profile rule as password reset, checked before any invite is stored. Returns a token and expires_in_seconds=259200. Only a SHA256 digest and normalized intended recipient email are stored. No email is sent automatically.
- accept-parent-invite: {token}; confirmed Auth email must match the recipient. The service-only transaction locks and consumes the unexpired invite once, creates/validates the organization profile and parent role, and links the child. Students cannot become guardians through this function. Reviewed migration 080000 additionally refuses staff accounts and revalidates the issuer's authority through commit. The exact staff refusal returns 403 {error:'staff_account'}; invalid, expired, consumed or no-longer-authorised invitations retain a generic operation_failed response.
- freeze-account: {user_id,frozen:boolean}; same-organization admin, excluding self. Both directions move the profile status first, as one conditional row (freeze: active to frozen; unfreeze: frozen to active), then append an audit_log row (account.frozen or account.unfrozen, entity profiles, the caller as actor), then change the Auth ban (876000h, or none). Unfreeze therefore never lifts a ban on an account whose status did not become active. A target already in the requested state (a retry after an Auth failure) repeats the audit and Auth steps; any other status (roster_only, history_only) returns 409 account_not_eligible before any audit row or Auth call. A failed audit or Auth step returns 409 operation_failed and fails closed: after a failed unfreeze the ban stays until a retry succeeds.

Migration refusal codes (K16, K17): account_not_eligible (409) and class_external_platform (409). provision-students reads classes.learning_platform, so Claude's C1 column (K1) must be installed before this change is deployed or merged; without it every provision-students call returns operation_failed.

Run pure synthetic checks with:

    node --test supabase/functions/_shared/auth-functions.test.mjs

These checks do not send emails, use real identities, or contact any backend. Local Edge integration and SQL transaction/RLS tests are separate gates. Account functions are not deployed by this change. Cross-service Auth/database operations cannot share one SQL transaction: provisioning compensates, reset/freeze order fails closed, and callers must surface errors rather than imply completion. First-login completion only follows a successful Auth password operation.

The reviewed staff/parent integration candidate has a dedicated actual HTTP runner:

    node supabase/functions/staff-parent.integration.mjs --local-exclusive

Run it only after 080000/081000 installation, with the current local Edge runtime and a coordinated database writer window. It refuses non-loopback backends and requires the explicit writer flag.

All refusal recipients and their class/pupil are disposable. The persistent demo admin provisions those accounts, creates and changes the disposable class and roster, and issues invitations; it is never a refusal recipient. A successful run intentionally leaves exactly one append-only `class.urgent_confirmed` audit row for the deleted synthetic class. The runner checks staff refusal, stale issuer authority, unchanged tokens/links after rejection, restored/paused teacher authority, admin invitation independence and cleanup.

The previous local HTTP gate passed 28 assertions, or 32 with `--browser` at `http://127.0.0.1:5176`. The revised runner passed **33 actual assertions at 01:45 Bangkok on 29 September 2026**, including the exact confirmation-audit count. Independent post-run checks found zero synthetic Auth accounts/classes and the same protected class/access fingerprint. The earlier 32-assertion result remains dated historical evidence.

Current evidence: `platform/.local/qa/core-actual-recheck.log`, `platform/.local/qa/core-browser-actual/mullllaq-47520/`, and the before/after snapshots `platform/.local/qa/core-recheck-before.json` and `core-recheck-after.json`. The [actual-backend review supplement](http://127.0.0.1:5181/2026-09-29_core-live-policy/start-here.html) presents the current capture alongside the dated result.

The browser option uses **390×844 headless Edge viewport emulation**, not a physical phone. It holds the cleared success-form screenshot in memory and publishes it only after all assertions and verified cleanup pass. Failed assertions or cleanup produce no success provenance. Artifacts go to an absolute, module-relative directory: `platform/.local/qa/core-browser-actual/<unique-run-suffix>/`. The `provenance.json` records the assertion count, run suffix, start/completion/cleanup timestamps, browser version and viewport. No invitation token is captured. Each run uses a separate directory rather than overwriting earlier evidence.

Run the deterministic cleanup/publication self-test without a backend or writer window:

    node supabase/functions/staff-parent.integration.mjs --cleanup-self-test

This proves lost-response Auth discovery and publication ordering, including no publication after an assertion or cleanup failure. See `docs/reviews/2026-09-28-core-followup-integration.md` at the repository root. Physical devices and hosted policies remain unverified.

## Verified locally - 26 September 2026

- Pure handler/validation checks: 14/14 passed.
- Real locally served Edge integration: 15/15 assertions passed using the synthetic seed and a newly provisioned disposable student. Tested denied other-teacher access, real account/login, password gate, duplicate-batch compensation, wrong-email invite denial, successful acceptance and replay denial, password reset, freeze and unfreeze. The temporary student was deleted afterward.
- Eight support-RPC pgTAP assertions passed as part of QA's 141/141 foundation checks; database lint reported no errors.
- No email delivery, cloud deployment or real-account operation was performed. Real Edge runner: `node supabase/functions/auth.integration.mjs` from the platform workspace; it refuses a non-loopback API URL and never prints credentials.
