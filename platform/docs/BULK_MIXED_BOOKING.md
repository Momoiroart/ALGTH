# Bulk meeting settings and mixed classes

Owner decisions, 7 October 2026: partial overlaps are allowed for mixed classes at the same branch; room sharing applies only to selected meetings; the admin chooses highest pay once or separate pay. The tested candidate is on `gpt/mixed-booking-owner-qa`, based on the class-register/calendar candidate `7f61dfc5` and bulk application `fc1d2e0b`.

## Try the local candidate

Candidate: <http://127.0.0.1:5180/login>. Admin opens **Calendar > Choose meeting dates**. This local build contains working bulk, sharing, mixed-booking and travel checks plus the Class database and calendar changes. It is not merged or deployed. If the unavailable message is still showing in an existing draft, press **Check dates and conflicts** again; preserve unsaved choices before refreshing.

Numbered review: <http://127.0.0.1:4173/2026-10-07_0227_mixed-booking/index.html>. Pack-specific `accounts.html` contains the live link and instructions; `verification.json` records build, database and image checks. Earlier calendar layout/colour evidence remains at `2026-10-06_2314_calendar-views` and is not relabelled as a new run.

| Role | Login choice | Username or email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Choose meeting dates; defaults, selected-field Apply, Undo, per-date edits; Class database and Calendar |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Calendar mixed labels/policy; income allocations after report approval; no admin Class database access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing Family calendar; no admin booking controls |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing Schedule; no admin booking controls |

All accounts are local synthetic demo accounts. All four roles passed fresh sign-in and role-page checks on desktop and phone against the actual built preview at port 5180 (8/8). Served JavaScript/CSS bytes match the candidate's dist files. Student/parent learning state was not edited.

**Four migrations are installed in the local synthetic demo without a reset.** Owner explicitly approved this one-time GPT migration/QA run while Relief is unavailable: "i approve this then se we can see full version." This is builder-run QA, not independent Relief approval or a hosted payroll release. Original-domain preservation checks are unchanged for all 23 recorded domains; append-only synthetic audit evidence is retained.

## Bulk editing / ตั้งค่าหลายคาบพร้อมกัน

1. Set the default time, duration, teacher and room above the date picker. Defaults still apply only to dates added afterwards.
2. Select dates, including dates in different months.
3. In **Apply settings to selected dates**, tick only the fields to copy, then choose **Apply to N selected meetings**. All currently selected draft dates receive those fields; unchecked fields keep their individual values. No booking is made by Apply.
4. Edit any individual meeting below for exceptions. **Undo last bulk change** restores the previous selected-date settings. An individual edit, adding/removing a date or starting the server check clears that Undo, so it cannot overwrite later manual work.
5. Check dates and conflicts, read the preview, then Book. Controls lock while checking, during the confirmed preview and while a booking result is uncertain. A lost reply retries the same request identifier.

ภาษาไทย: ตั้งค่าเริ่มต้นด้านบน เลือกวันที่ แล้วติ๊กเฉพาะค่าที่ต้องการคัดลอกและกดใช้กับคาบที่เลือก ยังแก้แต่ละคาบด้านล่างได้ การเปลี่ยนค่าเริ่มต้นอย่างเดียวจะไม่แก้วันที่เลือกไว้ก่อนหน้า ปุ่มย้อนกลับคืนค่าก่อนการใช้แบบกลุ่มครั้งล่าสุด โดยยังไม่มีการจองจนกว่าจะตรวจสอบและยืนยัน

## Sharing a room / แชร์ห้องเฉพาะคาบ

Choose a room and tick **Share room for this meeting** on the relevant date. The same option can be applied through bulk editing. It approves that selected meeting's overlap; it does not change the room's general `allow_shared` setting or rewrite earlier bookings. Teacher conflicts remain independently checked.

Moving a shared meeting to a different time or room clears its explicit sharing permission and runs normal conflict checks. The room's existing global sharing policy, if any, still applies.

## Mixed classes / คลาสผสม

For an overlapping teacher booking, select **Mix classes — pay the highest meeting once** or **Mix classes — pay each meeting separately**. Select room sharing separately if the room is occupied.

- Both full and partial overlaps are supported at the same known room branch. A room with a branch is required for every mixed member. Thai/English spellings for the named branches are normalized; unknown branches are refused.
- The preview lists the existing meetings and selected pay policy. Classes and teaching reports remain separate records. With no overlap, the date is booked normally.
- Joining an existing group keeps its pay policy and includes the entire group. Reported meetings cannot be regrouped. Members must belong to the same pay period. Mixing a class with its own overlapping meeting is refused.
- Once grouped, teacher, class, room and times cannot be edited independently. Cancel the affected meetings and rebook with the intended schedule. Cancellation remains available; the normal pay-period restrictions still apply.

| Partial-overlap example | Highest once | Separate pay |
| --- | --- | --- |
| Python 09:00–10:30, eligible calculated pay ฿600; visual coding 10:00–11:30, eligible calculated pay ฿500 | ฿600 total for that teacher/group | ฿1,100 total |

These amounts illustrate the Owner's choice, not a new rate table. The existing confirmed rates, duration, attendance, English, group and TA rules calculate each meeting's original eligible amount. Highest mode chooses the largest resulting eligible amount per author; it does not add pay for non-overlap minutes or combine attendance counts. Optional TA reports are allocated separately by their author.

Highest-mode pay waits for each noncancelled member's assigned-teacher report to be approved and missing rates to be resolved. A provisional zero is labelled as waiting and blocks CSV export/period locking. A covered meeting records zero and retains its original calculation. Approving the remaining report, correcting pay or cancelling a member refreshes the group allocation atomically and records changes in the audit history. Recalculation previews retain group context for stale-preview checks and explain that saving can reallocate other approved group reports.

ภาษาไทย: เลือกได้ว่าจะจ่ายยอดคาบที่มีสิทธิ์สูงสุดครั้งเดียวต่อครู หรือจ่ายแยกทุกคาบ แม้เวลาจะทับกันบางส่วน คลาสผสมต้องอยู่สาขาเดียวกันและระบุห้อง เมื่อมีรายงานแล้วจะนำไปจัดกลุ่มใหม่ไม่ได้ โหมดจ่ายสูงสุดรอรายงานของทุกคาบในกลุ่มที่ยังไม่ยกเลิกก่อนยืนยันยอด

## Travel warning / เตือนเวลาเดินทาง

In **Choose meeting dates**, the server checks the teacher's full stored schedule, including meetings outside the current calendar filters, and other dates in the submitted batch. It warns for different physical branches with a nonnegative gap of **120 minutes or less**, in either direction. The preview shows both branches, the other meeting's times and available minutes. Unknown branches prompt a manual check. Online meetings do not require physical travel warnings.

The admin must acknowledge the warnings before booking. The booking rechecks the schedule; changed warning/group evidence requires another preview. A warning allows a deliberate booking and does not calculate routes or promise that travel is feasible. Other existing weekly/extra booking forms are not upgraded by this slice.

## Implementation and validation

- UI/model: `apps/web/src/features/operations/IrregularBooking*`, bilingual copy, calendar badges/conflict projection, pay detail/recalculation and payroll export blocker.
- Backend source, in order: `20261007010000_booking_sharing_travel.sql`, `20261007011000_explicit_mixed_bookings.sql`, `20261007012000_mixed_booking_pay.sql`, `20261007022500_atomic_mixed_group_union.sql`. All four are installed locally and recorded in the migration ledger.
- Grouping is admin-only and serialized with the school's scheduling lock. The teacher exclusion still blocks distinct groups. Helpers have no public/anon/authenticated/service-role execute grants. Existing school RLS and public RPC authority checks remain.
- Booking receipts preserve atomic, idempotent retries. Preview compare-and-swap includes travel warnings and mixed member snapshots. Existing approval/recalculation/lock functions retain authority and pay-period guards through private implementations.
- Source pgTAP: `supabase/tests/database/booking_sharing_mixed.test.sql`. Its 66 passing assertions cover default conflicts, partial mixing, selected-only sharing, wrong/unknown branches, pay-policy mismatch, 120/121-minute warnings, Online, stale previews, highest/separate approval, corrected winner, cancellation, missing reports/rates, ties, TA authors, zero attendance, helper grants, teacher/cross-school refusals and joining two existing mixed groups. It runs in an isolated synthetic school and rolls back.
- Builder commands: `pnpm typecheck`; `pnpm exec vitest run apps/web/src/features/operations packages/pay --maxWorkers=2`; `pnpm build`. SQL and each PL/pgSQL body are syntax-parsed with pglast; an intentionally invalid body must fail. Syntax parsing does not verify PostgreSQL catalogs, runtime behavior, RLS, locks or payroll results.
- Builder evidence: main checkout `review/2026-10-07_0140_bulk-mixed-builder/checks`. This is a check log bundle, **not a visual review deck**.

Builder result retained for unchanged application `fc1d2e0b`: 79 files / **1,185 passing unit tests**, typecheck/build pass. SQL parsing passed for 54 original migration statements, 22 PL/pgSQL bodies and 95 original test-file statements; the invalid-body control was rejected. Parsing was not treated as runtime evidence. HTTP `/login` and entry/runtime/CSS assets match the built files at port 5180 (entry `index-Cogpr6ze.js`, hidden preview PID 37380). Typecheck passed again with the new review sources.

## One-time local QA results, 7 October 2026

- **Database:** 16 affected pgTAP suites / **549 assertions passed**, including booking batches, sharing, payroll/recalculation, reports, rescheduling, class decline and calendar reads. Final receipts are copied into the 0227 pack's `checks/` directory.
- **Concurrency:** four real two-client cases passed: sharing toggle before booking, booking before sharing toggle, two highest-group report approvals, and pay-period locking before cancellation. Waiters were observed blocked, then checked after release. Highest total is 600 and combined highest/separate payout is 1,700 in the synthetic fixture.
- **Browser:** six passing journeys, English/Thai at PC 1440x900, tablet 834x1112 and phone 390x844. Thirteen numbered states cover Apply/Undo/manual exceptions, both mixed choices, actual booking, lost-response idempotent retry, travel acknowledgment, a 105-class register, future-start paging, saved history/audit, empty states, admin/teacher mixed details, and stale-read Retry/focus. Step 4 deliberately drops a real saved response; step 13 deliberately fails a read. Other feature reads/writes use the local database.
- **Actual built candidate:** all four roles on PC/phone pass (8/8), including non-admin refusal of the Class database. The capture harness uses dev port 5181 separately from the verified built preview at 5180.
- **Preservation:** guarded backup/readback in `backups/20261007-0200-mixed-booking`; 23 original-domain fingerprints unchanged after exact-ID fixture cleanup. No reset, real-data access, auth/password changes or learning-progress edits. Temporary browser classes are removed. Append-only synthetic audit entries and the empty isolated race organization that owns its audit remain.
- **Limits:** no independent Relief sign-off, physical-device/hosted/load acceptance, real payroll reconciliation, spreadsheet import, source merge or deployment. The existing rate formula was not changed. QA uses confirmed synthetic rate fixtures.

### Runtime defects found and corrected

1. A PL/pgSQL `branch` variable in the mixed-booking guard conflicted with a room column. The first rollback validation reproduced PostgreSQL's ambiguity error before installation. Renaming it to `booking_branch` fixed the actual executed path; the original migration was corrected before being applied.
2. A new meeting connecting two existing mixed groups updated their members one statement at a time. The teacher exclusion checked a temporarily half-moved group and rejected a valid booking. A five-meeting regression reproduced `23P01` and two incorrect separate groups. Migration `022500` updates all existing members in one statement and makes the same teacher exclusion deferrable, initially immediate: it validates the completed statement without weakening final conflict protection. The regression now produces one group and pays the highest eligible 900 once even when approvals arrive in reverse order. All 549 assertions and four concurrency checks were run after this fix.

Test-harness corrections are separate from application fixes: the old W4 test now builds matching conflict-preview settings; the log-lock source assertion follows the private implementation and checks wrapper/ACLs; zero-attendance checks sum payable amounts, retaining original raw calculations. The browser route was corrected to Calendar, cleanup respects append-only audit, and the built-role read allowlist includes the existing read-only `meeting_report_summaries` RPC. Intermediate failures and capture packs remain preserved and labelled superseded.

### Reproduce the evidence

From this worktree's `platform/`, use the guarded `scripts/review/mixed-booking-db.mjs` and `mixed-booking-race.mjs` in a claimed local demo window. The database helper's backup/apply gates are specific to this recorded run; do not replay the original migration gate on an already migrated database. Never reset the shared demo to reproduce these tests.

Set `REVIEW_TOPIC=mixed-booking`, a new dated `REVIEW_DIR`, and `PW_PORT=5181`, then run `pnpm exec playwright test --config playwright.review.config.ts mixed-booking.review.ts`. `scripts/review/verify-mixed-booking-live.mjs --pack <dated_mixed-booking> --url http://127.0.0.1:5180` checks the built roles; `scripts/review/verify-mixed-booking-deck.mjs <dated_mixed-booking>` validates the manifest/images and produces account cards/verification. The latter intentionally pins this run's 549 database receipts. `cleanup-mixed-fixtures.mjs` is a guarded exact-ID recovery tool, not a general data cleanup script.

## Independent Relief follow-up when available

1. Inspect the source and compatibility of copied pay entrypoints with current master. Exercise all earlier booking/pay regressions, the new pgTAP file, RLS/grants and concurrent preview/book/report/recalculate/cancel/period-lock races. Check tenant scoping and no double allocation under reordered reports or retries.
2. Verify the four installed migrations/source receipts in a claimed protected local DB window. Preserve the Owner's demo progress. Do not reapply installed migrations or reset the shared demo merely to run this fixture.
3. Independently test three or more meetings, chained partial overlaps, several existing groups, equal amounts, rejected/missing/no-rate reports, cancelled members, optional TA reports, locked periods, zero attendance and recalculation moving the winner. Verify payouts/CSV and teacher totals against the Owner's selected policy.
4. Browser-check both languages at PC/tablet/phone, all roles, keyboard focus/Undo, long labels and defaults versus existing dates. Verify warnings, selected-only sharing, mixed badges/details, save/retry and read-only role boundaries against the actual migrated build.
5. Inspect the accepted numbered review deck and reproduce only checks justified by a concrete concern or changed source. Record independent acceptance separately from this explicitly authorized builder-run QA. The Owner retains merge/release decisions; no cloud or real-data acceptance is claimed.
