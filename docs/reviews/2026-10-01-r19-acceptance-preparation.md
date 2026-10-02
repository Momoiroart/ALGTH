# R19 acceptance preparation — 1 October 2026

The approved optional milestone prepares the comparison contract, eight fictional examples and a blank Owner acceptance worksheet. It follows the completed measurement milestone. It does not read real inputs, implement a reconciliation parser/CLI, change app UI or pay rates, write a database, approve payroll or lock a period.

## Source and evidence

- Branch: `gpt/r19-acceptance-prep`; final capture/verifier source `0186cde756ff0b88df983304bf44c879e5dfba33`. The final notes commit changes only this review record; source integration remains an Owner gate.
- [Bilingual contract and blank worksheet](../runbooks/r19-acceptance-preparation.md).
- [Eight fixed examples / 13 fictional records](../../platform/tests/review/fixtures/r19-preparation.json).
- Fixed-source validation: [evidence helper](../../platform/scripts/review/r19-preparation-evidence.mjs). It reads only the tracked fixture and worksheet, without a real-input filename argument. Golden checks cover teacher offsets, null incomplete totals, exact cents, Bangkok boundary and payable-only R18 snapshots.
- Reproducible standard capture: [four TH/EN panels](../../platform/tests/review/r19-preparation.review.ts), using the existing review harness. [Verifier](../../platform/scripts/review/verify-r19-preparation-deck.mjs) binds committed source, fixture and worksheet to exact images and dated current-build role evidence.

## Review and checks

Independent pay/date source review Approved the contract and fixture. A separate reviewer Approved the evidence helper, capture, verifier, notes and phone-gallery guard. Eight fictional cases and 13 records pass fixed-source consistency checks; the contract's 15 relative links exist; typecheck, syntax, six-case discovery and diff checks pass.

Final [15:04 review deck](http://127.0.0.1:5181/2026-10-01_1504_r19-preparation/index.html), [accounts](http://127.0.0.1:5181/2026-10-01_1504_r19-preparation/accounts.html), [fictional cases](http://127.0.0.1:5181/2026-10-01_1504_r19-preparation/preparation.json) and [verification](http://127.0.0.1:5181/2026-10-01_1504_r19-preparation/verification.json) are available. The affected final standard capture passes 6/6 and produces exactly 24 TH/EN PC/tablet/phone viewport PNGs. All panels fit the screen with no horizontal overflow. The verifier passes exact six-field manifest/schema/ID/project/path coverage, full source/fixture/worksheet binding, ordinary file guards, all PNG dimensions/hashes/served bytes, 28 index links and six account-card links plus the final report self-link. Gallery at 375px has 24 image elements and zero overflow; all four account/password cards are readable with zero overflow at 375px and 1440px.

Both current app assets match all eight dated 08:44 actual role/device checks. Zero fresh sign-ins, actual comparisons, Auth/DB writes or application browser actions are performed by this milestone. The capture aborts network requests; the verifier browser admits only the exact public gallery index/account page and 24 already-verified picture resources. Tablet images show real viewport rendering, without claiming physical-device acceptance. Independent UI/UX Pro Max visual review Approved six sampled final images: four phone panels, Thai desktop amounts and the 375px account card. The sample is distinct from root's complete 24-image artifact checks.

Initial source `30277ebf69d71c013b70ed2f14e4383e2b3daa1a` capture passed five cases and failed English phone step 4; 23 of 24 pictures were created. The original 14:56 pack is incomplete and preserved, with a link to corrected evidence. Two fixed-source, network-aborted probe runs each rendered the identical panel three times: all six reproductions had bottom 861.78px in an 844px viewport with zero horizontal overflow. The fail path was six repeated `Pending` labels reserving row width and wrapping every decision label. The suspected step 3 issue was disproved by its existing screenshot and step 4 error context. Smaller status type did not change the result; deleting the file-path note would fit but lose useful context. The second probe added the candidate: six blanks and one localized pending label fit at 779.78px while retaining the full path, policy and date notes. Final standard capture verifies both languages and every device after this correction. The one-screen check caught a review-panel defect before delivery; no app defect or data change was involved.

Fixture SHA-256: `cccbcc5645d732bb648d6a0a56f37b94435f6209e64752f8676402f3418cab3d`. Worksheet SHA-256: `90c954ff79794e923f007cdf3cbca17bb025d6a53690099eb0262b9757289f1d`. Full capture-source file and image hashes are in verification; generated evidence remains ignored, with prior packs preserved. No unaffected W4/unit/build/SQL suite was repeated for this public preparation-only change.

R19 September per-teacher reference comparison is separate from R18 post-cutover stored-snapshot export. Imported history is excluded from R18, so it cannot supply the September reference. Two teacher discrepancies still block acceptance when the school-wide net difference is zero. Missing mapping, duplicate records, unpriced records, unconfirmed rules and incompatible periods leave comparison totals unavailable rather than zero. The example-only exact-match policy is not an approved real tolerance or rounding policy.

The current provisional pay engine rounds each session to two decimals, then totals eligible amounts; this preparation changes neither that implementation nor historical policy. The fixed Bangkok boundary agrees with existing half-month metadata. R18 excludes a positive nonpayable snapshot from payable totals, without recalculating rates.

## Reproduce the public evidence

From this branch's `platform/`, after committing all capture/fixture/worksheet/verifier sources, run one sequential standard review task:

```powershell
$env:REVIEW_TOPIC = 'r19-preparation'
pnpm review r19-preparation.review.ts
Remove-Item Env:REVIEW_TOPIC
# Use the dated folder printed by the review harness:
node scripts/review/verify-r19-preparation-deck.mjs YYYY-MM-DD_HHMM_r19-preparation
```

Use a fresh dated pack under the main checkout's `review/`; keep prior packs. Capture panels abort all network requests. Verification reads only the fixed public prior pack, loopback app JS/CSS and loopback gallery artifacts. The verifier may open the pack's public account card for readability; it does not log in, access private rows or call cloud services.

## Review access and limits

Live local app: http://127.0.0.1:5175/login. Every public synthetic role password is `LocalDemo!2026`, local only.

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | Home/map; preserve shared progress |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Linked child/calendar |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Classes/reports/income; no admin export |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Classes/Income & pay; R18 dates, counts and CSV |

Product role evidence is dated 08:44 and is reused after both current served JS/CSS hashes match every one of the eight PC/phone role checks. No fresh all-role sign-in is implied. The 24 new pictures are review-only fictional preparation panels, not application screenshots or real payroll comparisons. Hosted URL/accounts, physical devices, actual payroll and concurrent capacity remain unavailable or unverified.

Owner inputs remain reference provenance/mapping/period, confirmed historical rules, precision/rounding/tolerance, private per-teacher discrepancies, payroll recipient/channel, actual handover and late-form decisions, and real R19 acceptance. Fill a private worksheet copy outside the repository; publish only permitted aggregate counts and fixed codes. Shadow pay and unlocked periods remain. Conditional 14 October operations-first is adopted; the production 12/13 October choice and actual exclusive TEST window remain separate decisions.

The preparation branch requires Owner integration under TEAM_SETUP section 5.4 and returning Claude review. Canonical TEAM_CHAT/PROGRESS/OWNER_TODO updates belong on master only. Owner-only plans/data rules are unchanged; no deployment, private processing or parked privacy work is performed.
