# Operations measurement preparation — 1 October 2026

Owner-approved scope: complete the manual/presentation refresh, integrate reviewed R17, then prepare one bounded local/synthetic measurement harness before optional R19 comparison preparation. The first two tasks are integrated as 6392350/f34d3ad. This harness leaves the application, schema, rates and ordinary demo rows unchanged.

## Evidence contract

- Actual small retained demo: admin/teacher × PC/phone × two sequential samples × cold/warm phases = 16 numeric records. Cold means a fresh document/application/query after selected public demo Auth; browser asset caches may be warm. No browser/backend cold-cache claim.
- Browser fixture: admin × 0/500/501/1000 classes × PC/phone × one sample × cold/warm = 16 separate numeric records. These API replies are mocked, without SQL fixture writes. They test pagination/rendering; their time does not measure Postgres.
- Exactly 32 identities are required in both capture and verification. A passing subset cannot satisfy this delivery. HTTP errors, failed reads, pending bodies or forbidden attempts prevent final passing evidence.
- Pure fake-client units exercise the real exported loadOpsData/readAllRows/runAction: 21 admin /20 teacher /22 combined-role minimums, terminal empty pages at exact500/1000 multiples and complete refetch after success. No actual operation write is sent.
- Warm teacher Income & pay→Classes includes the named pay-summary read when it occurs; Auth/health/password-status reads remain excluded. Warm cached class navigation is not a save-capacity result.
- Reports contain strict reconstructed numeric aggregates, fixed operation labels, source/full web-tree identity and served JS/CSS fingerprints. No rows, headers, body text, tokens, complete URLs/query strings, storage state or raw errors are persisted. UTF-8 decoded bytes are not wire-transfer sizes; summed request durations are not elapsed page time.

## Source/review discipline

Collector/test author, browser/fixture/config author and root evidence/runbook paths are disjoint. Root alone runs heavy/browser checks. The independent reviewer Approved the full source, safety/metric boundaries and final evidence-copy corrections. Final UI/UX Pro Max review Approved four refreshed phone/account images, after an earlier six-image layout review. Runtime/artifact checks below were executed separately by root.

The simpler alternative is retained: use existing exported functions and browser read interception, rather than change product queries, instrument the application, write SQL fixtures or send real reports/approvals. Existing demo-target checks and strict local request guards apply. Existing shared learning/POSN and private/cloud windows remain protected.

Standard numbered TH/EN PC/tablet/phone panels render exact measured JSON, labelled review-only. Tablet viewport pictures reuse PC measurement aggregates; tablet timing is not measured. Manifest/source/report hashes, ordinary-file guards, image byte/dimension/HTTP checks and readable pack-specific accounts complete the handoff. Old packs are preserved. Dated all-role evidence is reused only after exact current JS/CSS matches; actual measurement Auth is separately identified.

## Root execution record

The full root run passes on executable measurement source `841ca5ab5927710aec17d1cb19efb9531c5decc5`, unchanged web tree `63687becba9fb8f8ae865912bc5bc64c6e43b3b9`. Evidence annotation/capture source is `8f688fb81bd4fda438297bb4028b3680a5eac4e5`; later notes-only commits do not change either implementation. Reproduction steps are in [operations-measurement.md](../runbooks/operations-measurement.md).

- 61 affected unit checks pass in five files, including seven selected-actor read-guard regressions. Typecheck and syntax/diff checks pass. The fake-client cases verify real exported pagination/load/refetch functions without sending an operation write.
- One sequential browser test passes in 38.5 seconds: 16 isolated public-demo Auth contexts produce exactly 32 cold/warm numeric records, with zero forbidden attempts, HTTP errors, failed reads and unfinished work. Eight contexts are actual small-demo reads; eight are browser fixtures. This is not a concurrency, SQL fixture, hosted or RLS-isolation test.
- Observed actual cold reads are 22 for the admin with both roles (three authorized classes) and 20 for the teacher (two classes). Decoded response totals are 128,692 and 38,926 bytes respectively. PC median UI-plus-drain times are about 423 and 1,565 ms; phone medians about 369 and 1,518 ms. Each median uses only two sequential samples. It is not a percentile or capacity pass.
- Warm admin navigation makes zero measured operations reads; teacher navigation makes one pay-summary read. Browser fixtures 0/500/501/1000 classes require 1/2/2/3 class-page reads, with 22/23/23/24 total reads for the selected dual-role admin. Their times include browser/mock/guard overhead rather than Postgres performance.
- The network-free fictional-canary privacy probe passes: one intentional fixed failure, two ordinary artifacts, one fixed-error/source context, zero persisted DOM canary/snapshot/media and zero app/Auth/DB requests. It was rerun after its ordinary-directory containment correction; the intentional failure is a verified probe, not a failed product check.
- Six distinct TH/EN/device capture cases pass; six affected annotation reruns also pass. Final evidence has 24 unique PC/tablet/phone viewport PNGs. The verifier checks the complete matrix, exact measured JSON/source, image IDs/bytes/dimensions/HTTP links and both current app asset hashes against eight dated 08:44 role/device checks. Account cards have zero horizontal overflow at 375 and 1440 px. Zero fresh all-four-role sign-ins are claimed; teacher/admin measurement sign-ins are separate.

Final [numbered measurement deck](http://127.0.0.1:5181/2026-10-01_1415_ops-measurement/index.html), [pack accounts](http://127.0.0.1:5181/2026-10-01_1415_ops-measurement/accounts.html), [numeric report](http://127.0.0.1:5181/2026-10-01_1415_ops-measurement/measurement.json) and [verification](http://127.0.0.1:5181/2026-10-01_1415_ops-measurement/verification.json). Report SHA-256 is `2946893bcb608df9d266da9c5ec5c901800a54583c912ade4c1d4e3411d8cde2`. The 14:03 pack is preserved as superseded annotation evidence; both packs contain identical measurement bytes.

## Harness fix record

**Summary:** the new harness initially refused an existing read-only admin request, then failed on an ambiguous workspace locator. It now measures all planned cases without changing product queries or permissions. The same reviewed source disables Playwright's automatic failure DOM snapshots while preserving fixed diagnostic/source artifacts.

**Root cause:** selected public admin Auth includes the teacher role; `loadOpsData` therefore invokes `get_teaching_context`. The initial guard allowed it only for the teacher login. Forwarding that context in fixture mode would also merge retained classes into mocked totals. Separately, `.ops-workspace` matched the main `OperationsFields` fieldset and the nested `TeacherAccounts` fieldset. Playwright raised a strict-locator error before a visibility assertion could poll. Trace/video/screenshot settings alone did not disable Playwright 1.63's automatic failure DOM snapshot.

**Fix:** `677e570` allows only the selected authenticated admin/teacher exact-empty context read, keeps the teacher pay-summary restriction and mocks empty context only in fixture mode. It sets `PLAYWRIGHT_NO_COPY_PROMPT` before worker creation and adds the fictional failure-artifact probe. `841ca5a` scopes every main-workspace check to `.ops-page > fieldset.ops-workspace`, preserving readiness/enabled assertions. No arbitrary first-match fallback or product selector change was used.

**How it was found:** five browser failures preceded the complete passing run. Two fixed-count reproductions isolated the admin-context refusal; three progressively classified UI reproductions ended with `strict-locator` and workspace count two. This falsified the locale/range and duplicate-module hypotheses. A proposed missing empty-branch hypothesis was also falsified by the model's four initialized zero-count branches; the original zero-class branch/search checks remain. The first automatic failure artifact was removed unread before the guarded reproductions. Dependency setup/typecheck failures came from absent ignored worktree dependency junctions and one compiler command in the wrong directory; correcting setup made the unchanged application compile.

**Why it slipped through:** pure collector tests did not exercise the retained actor's combined roles or nested rendered account form. Source review and the first actual browser run supplied that workload coverage. Final independent review also found ambiguous actual/mock captions, unlabeled medians and copied historical payroll detail on the account card; the annotation-only `8f688fb` correction addresses all three without rerunning or altering the measured workload.

**Validation and follow-up:** the original sequential browser workload now passes in full; guard regressions and the fictional failure probe cover the safety changes. The final numbered artifact pack separately verifies delivery. GPT's next capacity task is hosted TEST with an Owner-agreed simultaneous peak and thresholds, followed by targeted query work if approved. Physical devices, payroll-person acceptance and September R19 remain separate open gates; no broader capacity or deployment validation is inferred.

## Available local roles

Live: http://127.0.0.1:5175/login . Student choice: `demo.student.ready`. Parent, teacher or admin choice: parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test`. All public synthetic passwords: `LocalDemo!2026`.

Inspect home/map while preserving shared progress, linked child/calendar, teacher Classes/reports/income without the admin export, and admin Classes/Income & pay. Hosted accounts/URL, actual devices/robot, real payroll and simultaneous capacity remain unverified. Applicable paused data prerequisites are not waived. Production12/13October and the exclusive Owner-run TEST window remain separate inputs. No cloud/private action, reset/reseed, push or deployment is performed through this task.
