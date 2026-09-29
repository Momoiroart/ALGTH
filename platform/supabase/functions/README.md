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

## change-own-password (C4, K20; Claude's, Relief reviews)

POST {current_password, new_password}, exactly these two string keys; teachers and admins only (pupils keep change-student-password). The module is `_shared/own-password.mjs` (it imports auth-core.mjs only; handler.mjs is not used), the entry `change-own-password/index.ts`, `verify_jwt = false` in config.toml. It needs SUPABASE_ANON_KEY (a default Edge secret) for the password check, and migration 20260930050000.

Order, and every refusal makes no later call: CORS, POST (405), Bearer + getUser (401), JSON (400/413/415), the two keys (400 invalid_request; the current password 1-72 UTF-8 bytes); an active profile (403 active_account_required) with the teacher or admin role (403 staff_required); a verified MFA factor needs an aal2 token (403 mfa_required); the new password: under 10 characters 422 {error:'weak_password', reasons:['length']}, over 72 bytes or a control character 400 invalid_request, equal to the current one 422 same_password; own_password_gate (403 staff_required, or 429 too_many_attempts after 5 wrong current passwords or 10 tries in all, wrong current passwords and started changes, per person in 15 minutes; it also says whether a change is open); the current password, checked by signInWithPassword on a new anon client per check that must return the caller and is signed out (scope local) at once (GoTrue 429: 429 too_many_attempts; anything but a right or wrong password: 409 operation_failed). A wrong current password: only while a change is OPEN (started by this function within the hour and not recorded, failed or reset since) is the new password tried the same way, since a match means the reply of that change was lost (the resend); otherwise one own_password_refused row and 403 current_password_incorrect (429 if the second check got GoTrue's 429, still counted). own_password_change_started opens the change (409 if it cannot, and Auth is not called); auth.admin.updateUserById (GoTrue weak_password: own_password_change_failed closes the change, best effort, and 422 with only the reasons length, characters and pwned; any other error 409 operation_failed and the change stays open, since Auth may have applied it; the flag is untouched); own_password_changed, only after Auth succeeded and only for an open change (else 55000): an error is 409 changed_not_recorded, and the same form again completes it through the resend without a second Auth update; in the resend, 55000 means that the "new" password is simply the account's password (the card, for example), which is a wrong current password: a refusal row and 403, and the flag stays raised (K20); auth.admin.signOut(<caller's token>, 'others'), best effort. Reply 200 {ok:true, others_signed_out}. A caller session already ended by the password change (AuthSessionMissingError) counts as signed out: GoTrue's admin password update may end every session of the account, which the web handles by signing in again with the new password. After no reply, a 409 or a 401, the web tries the new password: if it signs in, Auth has it, and a change that is still flagged (or reported changed_not_recorded) is completed by sending the same form once more; a second Save after "not confirmed" starts with that test too, so a change that went through is never sent as a new one.

    node --test supabase/functions/_shared/own-password.test.mjs          # fakes only, no backend
    node supabase/functions/own-password.integration.mjs --local-exclusive # W4 or later: writes Auth users

The integration runner (loopback only; never prints a password or token) creates a disposable teacher through provision-teacher, checks the flag, the refusals (9 characters, the same password, a wrong card password and its one refusal row, and the card sent as the new password with a wrong current one: 403, counted, the flag raised and the card still working), the change with the card password and its one started row, that the card no longer signs in and the new password does, that another device cannot refresh, that the same form after a recorded change is a 403 and records nothing twice, GoTrue's own 422 for a 9-character admin update, and a student's 403; it prints whether the caller's own refresh token still works, and deletes the teacher at the end. The resend of a lost reply needs a database failure between Auth and the record, so it is covered by the unit tests and pgTAP.

