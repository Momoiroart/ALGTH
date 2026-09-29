# Reviewed account and lesson-access integration

Candidate: `gpt/core-followup-integration` in `.worktrees/gpt-core-integration`, based on the committed class-review correction `cf83444`. No master merge, push, cloud deployment or shared database reset.

## What this changes

The Owner requires staff to use a separate adult account when acting as a parent. An invitation must also stop granting access when its issuing teacher loses authority over that pupil. Pending urgent classes must not grant teachers lesson-access write permission before an admin confirms the class.

Claude owns and authored the account schema/policy and family UI. GPT adopted the reviewed source unchanged, composed it with the operations/Edge implementation, and added integration coverage of those boundaries.

| Reviewed source | Local adoption | Behavior |
| --- | --- | --- |
| `f41bee4` | `f5dcce7` | Initial staff/parent restriction and issuer validation |
| `cb844d7` | `89aca8a` | Pending-class teacher lesson-access write restriction |
| `79a8661` | `a8838ce` | Fail-closed legacy preflight, consistent account locks and issuer authority retained through commit |
| `10e6c27` | `81bae8c` | EN/TH staff explanation before invitation acceptance, plus safe backend refusal mapping |

All twelve affected files compare equal to Claude's reviewed branch. The prior GPT Edge implementation maps only database code `42501` with exact message `Staff accounts cannot be parents` to `403 {error:'staff_account'}`. Other failures remain generic and do not disclose database messages.

## Verified evidence

| Check | Result | Scope |
| --- | --- | --- |
| Existing-data clone, full database suite | 1,023/1,023, 27 files | Reviewed 080000/081000 composed with installed 082000/083000; eight explicit fixture-count overlays in copied foundation tests |
| Clean migration and seed replay | 1,023/1,023, 27 unmodified files | A second isolated database replayed all 25 migrations and four seed files; no count overlays; seeded data unchanged after tests |
| Actual two-connection account races | 4/4 | Issuer revocation before/after the authority check and both provision/accept orders, on the isolated clone |
| Added direct-RLS access checks | 30/30 | UI-shaped upsert, pending UPDATE/DELETE denial with full-row preservation, active/paused positive controls, admin, declined history and cross-school isolation; rollback verified |
| Application units | 185 pass, 1 expected Windows skip | Exact adopted application source |
| Luau / Robotics runtimes | 27 / 35 pass | Existing runtime suites |
| Account Edge units | 36/36 | Handler error mapping and account boundaries; these are not actual HTTP Edge tests |
| Typecheck / production build | Pass | Existing large lesson bundle warning remains; separate Claude course-player changes are not adopted here |
| Invitation browser baseline | 24/24 | EN/TH at 390, 834 and 1440; actual local sign-ins/reads, invitation responses intercepted and labeled |
| Final generic-error recheck | 6/6 | Uses the real handler's generic status 409; all six bilingual/viewport cases pass |
| Additional invitation layouts | 20/20 | Staff explanation and parent form, EN/TH, at 1024, 1280, 1366, 1920 and 2560; no Edge writes |
| Student sign-in/home | 3/3 | Actual local synthetic student, three configured sizes, read-only course-map RPC; completes fresh sign-in coverage of all four roles |
| Access-policy counterfactual | Expected failure, then 30/30 restored | Exact pre-081 policy fails six relevant assertions; current policy restored byte-for-byte and original checks pass |
| Actual browser origin probe | Pass on port 5176 | Browser reads 401 authentication_required from the real Edge handler using invalid synthetic credentials; no invitation RPC or link mutation |

The source clone dump is private local backup material and is excluded from the public review folder. Its SHA256 is `506f374fc39a55e84f0efdffd439203b88686dde38e470a8590042e277c06144`. Class/lesson-access fingerprints matched before and after the composed clone gate. All race fixtures were removed and both scratch databases were dropped, with authoritative absence verified. Raw safe logs and the overlay manifest live under `platform/.local/qa/core-integration`; application results have a clearly labeled observed summary, not a fabricated console transcript.

Source backup: `backups/20260928-before-core-followup-adoption/source-81bae8c.zip`, 488 verified entries, SHA256 `8b5ca21b62c856cb3ef9e3ad70e18741624df4a1f34fa68c860a737f25423493`.

## Local installation completed — 29 September

After Claude handed over the writer window, reviewed migrations 080000/081000 were installed atomically at 00:49 Bangkok. The private backup `backups/20260929-before-core-policy/public-and-history.sql` is 2,102,310 bytes, SHA256 `7ec9405a19b871ffe6ed243742276c2072cbe7ba12eba6632157eb1be445fd12`. Class/access fingerprint `7f41b88f667e15806f4a6e8b70350eec` matched before and after.

The prior actual Auth/Edge/Postgres run passed 32 assertions, including a valid invitation accepted on port 5176 in **390×844 headless Edge viewport emulation**. This was not a physical-phone test. The installed-policy rollback suite passed 39/39. All refusal recipients, teacher, pupil and class were disposable and cleanup was verified.

The persistent demo admin was not a refusal recipient: it provisioned the teacher and pupil, created and changed the synthetic class and roster, and issued invitations. The confirmed-class transition intentionally leaves exactly one append-only `class.urgent_confirmed` audit row per successful run after the class is removed. The revised runner asserts that count and discovers Auth identities after ambiguous provisioning responses.

The revised runner passed **33 actual Auth/Edge/database/browser assertions at 01:45 Bangkok on 29 September 2026**. Independent SELECT checks found zero synthetic Auth accounts and zero synthetic classes after cleanup. The protected class/access fingerprint remained `7f41b88f667e15806f4a6e8b70350eec`. The writer window closed at 01:46; no migration, reset or cloud change was made.

Evidence is preserved in `platform/.local/qa/core-actual-recheck.log`, the success capture and provenance under `platform/.local/qa/core-browser-actual/mullllaq-47520/`, and `platform/.local/qa/core-recheck-before.json` / `core-recheck-after.json`. Provenance records 33 assertions and verifies that cleanup completed before publication. The earlier 32-assertion run is retained as dated historical evidence.

The current runner publishes browser evidence only after both the test and verified cleanup succeed. It writes the screenshot and `provenance.json` to `platform/.local/qa/core-browser-actual/<unique-run-suffix>/`, resolved from the module rather than the working directory. Provenance includes the assertion count, run suffix, start/completion/cleanup timestamps and explicit headless Edge emulation details. A failed test or cleanup writes no success provenance. The deterministic self-test verifies this ordering and lost-response cleanup without contacting a backend.

The 29 September failure-diagnostic follow-up prints all four exact per-run synthetic email addresses when provisioning, assertions, cleanup or publication fail. This lets an operator find a late-completing account for manual cleanup. Successful runs do not emit this diagnostic; passwords, keys and invitation tokens are not added. The backend-free `--cleanup-self-test` covers provisioning failure, cleanup failure, simultaneous run/cleanup failure, publication failure and success, alongside the existing discovery/publication checks. Syntax and this focused self-test pass; no actual Auth or browser run was repeated for this diagnostic change. Evidence: `platform/.local/qa/core-diagnostics/`.

**Remaining late-commit possibility:** a teacher provisioning request can time out after 20 seconds while Edge continues creating the account. Inventory and cleanup may complete before that late commit, so a failed run can still leave its disposable teacher behind. Printing the exact addresses is the minimum diagnostic correction, not a fix for that race. Bounded polling or coordinated completion tracking remains a separate follow-up; after a timeout, re-check the reported addresses after the outstanding request has finished.

[Actual-backend supplement](http://127.0.0.1:5181/2026-09-29_core-live-policy/start-here.html) contains the actual-backend success capture and installation evidence. The earlier 28-image pack remains unchanged as dated isolated/intercepted evidence.

## Remaining verification

- Fresh replay is reset-equivalent database evidence, not a claim that the shared stack or Supabase CLI was reset. The CLI orchestration itself was not exercised.
- Initial student smoke checks blocked the read-only `get_my_course_map` RPC because the test treated every POST as a mutation. Its SQL STABLE SELECT implementation was verified, that exact RPC was allowed, and all three student checks then passed. No application change was needed. The original failure log is retained.
- The revised actual HTTP/browser suite `supabase/functions/staff-parent.integration.mjs --local-exclusive --browser` passed 33 assertions with verified cleanup. Its 390×844 headless Edge viewport emulation is not physical-device certification; the earlier 32-assertion result remains dated evidence.
- Shared local 080000/081000 installation is complete; this does not install hosted database policies.
- A nonmutating empty-token probe found that port 5177 was refused by the current Edge runtime (403), while allowed port 5175 reached validation (400). Gateway OPTIONS returned 200 for both and was therefore insufficient evidence. The identical candidate now serves on already-allowed port 5176, leaving the shared runtime untouched; a real browser reads the expected 401 JSON from an invalid-authentication probe there. That probe verified origin reachability; the separate actual browser gate now also verifies valid invitation acceptance. Future Playwright runs must choose another explicit PW_PORT while 5176 serves this preview.
- Physical devices, hosted database policies, production performance and pilot use are unverified. POSN's new player/layout is Claude's separate active work; this preview does not include it.

## Owner inspection

[Integration preview](http://127.0.0.1:5176/login) · [Review deck](http://127.0.0.1:5181/2026-09-28_core-followup-integration/start-here.html) · [Previous class-review preview](http://127.0.0.1:5175/login)

Sign in, then open `/invite`. Teacher/admin accounts should see the explanation to use a separate parent account, with a keyboard-accessible sign-out action. Parent accounts should see the labeled invitation form. The original deck labels simulated responses. The new supplement shows actual acceptance; its disposable invitation was consumed and cleaned, so no valid reusable invitation is supplied.

The dated review pack has 28 images and 108 verified file hashes. Manifest SHA256 `4249659fe1a5962f7542d97b4785c129496d1bd42e3fa529774d9585d4b99fe5`; SHA256SUMS hash `59829cd08c112a169938755203cfc23185e767ab840beb12541ed4a0432abf15`. Its original admin screenshots used the seeded admin+teacher account. The revised intercepted browser fixture supplies an admin-only role row and passes 27/27 at desktop, tablet and phone in EN/TH against 5176. The refreshed supplement publishes its log and 24 screenshots with individual provenance separately from the actual 33-assertion result; no invitation request escaped the interceptor. Its 62 file hashes and 111 local links verify. Original screenshots retain their tested origin 5177; preferred navigation links now use verified 5176. The dated pack is not presented as evidence of the newer runs.

All accounts below are local synthetic accounts. Password for every role: `LocalDemo!2026`.

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Student inspection is ordinary sign-in/home only. Staff/parent invitation checks do not certify a student lesson or robot connection.
