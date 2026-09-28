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

## Local installation completed ? 29 September

After Claude handed over the writer window, reviewed080000/081000 were installed atomically at00:49 Bangkok. The private backup `backups/20260929-before-core-policy/public-and-history.sql` is2,102,310bytes, SHA256 `7ec9405a19b871ffe6ed243742276c2072cbe7ba12eba6632157eb1be445fd12`. Class/access fingerprint `7f41b88f667e15806f4a6e8b70350eec` matched before and after.

Actual Auth?Edge?Postgres tests now pass32 assertions, including a real390?844 browser accepting a valid invitation on5176. The installed-policy rollback suite passes39/39. All test recipients, teacher, pupil and class were disposable and cleanup was verified. Persistent demo accounts were not refusal recipients; append-only synthetic audit metadata remains.

[Actual-backend supplement](http://127.0.0.1:5181/2026-09-29_core-live-policy/start-here.html) contains the real success capture and installation evidence. The earlier28-image pack remains unchanged as dated isolated/intercepted evidence.

## Remaining verification

- Fresh replay is reset-equivalent database evidence, not a claim that the shared stack or Supabase CLI was reset. The CLI orchestration itself was not exercised.
- Initial student smoke checks blocked the read-only `get_my_course_map` RPC because the test treated every POST as a mutation. Its SQL STABLE SELECT implementation was verified, that exact RPC was allowed, and all three student checks then passed. No application change was needed. The original failure log is retained.
- The actual HTTP Edge suite `supabase/functions/staff-parent.integration.mjs --local-exclusive --browser` is now executed;32 assertions pass. Its source/browser extension remains requested for peer review.
- Shared local080000/081000 installation is complete; this does not install hosted database policies.
- A nonmutating empty-token probe found that port 5177 was refused by the current Edge runtime (403), while allowed port 5175 reached validation (400). Gateway OPTIONS returned 200 for both and was therefore insufficient evidence. The identical candidate now serves on already-allowed port 5176, leaving the shared runtime untouched; a real browser reads the expected 401 JSON from an invalid-authentication probe there. That probe verified origin reachability; the separate actual browser gate now also verifies valid invitation acceptance. Future Playwright runs must choose another explicit PW_PORT while 5176 serves this preview.
- Physical devices, hosted database policies, production performance and pilot use are unverified. POSN's new player/layout is Claude's separate active work; this preview does not include it.

## Owner inspection

[Integration preview](http://127.0.0.1:5176/login) · [Review deck](http://127.0.0.1:5181/2026-09-28_core-followup-integration/start-here.html) · [Previous class-review preview](http://127.0.0.1:5175/login)

Sign in, then open `/invite`. Teacher/admin accounts should see the explanation to use a separate parent account, with a keyboard-accessible sign-out action. Parent accounts should see the labeled invitation form. The original deck labels simulated responses. The new supplement shows actual acceptance; its disposable invitation was consumed and cleaned, so no valid reusable invitation is supplied.

Final review pack: 28 images and 108 verified file hashes. Manifest SHA256 `4249659fe1a5962f7542d97b4785c129496d1bd42e3fa529774d9585d4b99fe5`; SHA256SUMS hash `59829cd08c112a169938755203cfc23185e767ab840beb12541ed4a0432abf15`. Original screenshot records retain their tested origin 5177; preferred navigation links now use verified 5176. All image/evidence links were checked; only the five changed links were rechecked after the origin correction.

All accounts below are local synthetic accounts. Password for every role: `LocalDemo!2026`.

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Student inspection is ordinary sign-in/home only. Staff/parent invitation checks do not certify a student lesson or robot connection.
