# Complete calendar review

Owner approved one-time GPT local QA on 6 October 2026 at 21:32 while Relief was unavailable. This is builder-run evidence, not an independent Relief review or permission to merge/deploy. The candidate composes staff/date-picker `a99809e1` and family/student `ed9de35c` onto master `62bfea26`; composition `c7e0bcbd` preserves both POSN and schedule translation additions.

## Reproduce

Use the isolated candidate checkout and an exclusive synthetic-demo DB window. Verify `scripts/demo-target.mjs`, preserve a `pg_dump -Fc` backup with `pg_restore` readback, and fingerprint existing domain rows. Never reset/reseed the shared demo. No migration is needed for these UI changes.

```powershell
$env:PW_PORT='5192'
$env:REVIEW_TOPIC='calendar-views'
# Use a fresh dated folder for each complete attempt.
$env:REVIEW_DIR='D:\prototype1\review\YYYY-MM-DD_HHMM_calendar-views'
pnpm exec playwright test --config playwright.review.config.ts calendar-views.review.ts --workers 1
# Read-only response-fixture regressions, on a separate server:
$env:PW_PORT='5193'
pnpm exec playwright test calendar-navigation.spec.ts calendar-bounds.spec.ts calendar-cancel.spec.ts --workers 1
# Serve this checkout's apps/web/dist on 127.0.0.1:5178, then:
node scripts/review/verify-calendar-views-live.mjs --pack YYYY-MM-DD_HHMM_calendar-views --url http://127.0.0.1:5178
node scripts/review/verify-calendar-views-deck.mjs --pack YYYY-MM-DD_HHMM_calendar-views --source c7e0bcbd --capture '24 passed' --typecheck-exit 0
```

The capture spec uses the accepted `capture`, gallery builder and review config. Steps 01–08 cover admin, 11–16 teacher, 21–26 parent and 31–37 student. Every applicable state is pictured in Thai and English at PC 1440×900, tablet 834×1112 and phone 390×844. Step 08 is PC 2560×1440; 26/36 are phone 320×844; 37 is the wide learner duration grid on PC. Narrow calendar containers deliberately use the list, even inside a tablet viewport.

For an image-only correction, preserve replaced images/manifest in the pack's `superseded-captures/`, remove only those manifest entries and set `REVIEW_ONLY_STEPS` to comma-separated exact step IDs. Rerun the affected role tests; all their assertions still execute, while unaffected captures keep their original timestamps. Record the source-tree identity and both runs. The initial dialog captures split one fully visible dialog into two identical screens; the corrected spec captures the whole dialog once.

Temporary exact-ID classes/rooms/sessions and class memberships are removed in `finally`; no existing row, lesson, booking or report is changed. Parent and student RLS reads must exclude unlinked fixture classes. Student session selects must omit the cancellation reason. Error scenes inject a browser-only 503; dark scenes set the existing CSS theme attribute without changing profile settings. Date picker interactions do not submit a booking.

## Public synthetic accounts

Live candidate: http://127.0.0.1:5178/login (local PC only). Password for all: `LocalDemo!2026`.

| Role | Login choice | Identifier | Inspect |
| --- | --- | --- | --- |
| Student | Student | demo.student.ready | Menu → Schedule, default Week, Month, details without staff reason |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Family calendar, default Month, Week, details with cancellation reason |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Own Day/Week/Month meetings, log and urgent date pickers |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Branch colours, black cancellation counts, all three staff date pickers |

The live demo retains its original meetings; screenshot fixtures are removed. The pack's account card and `checks/live-roles.json` identify the tested live build. Original 5175 remains the earlier master demo.

## Initial QA corrections

No app defect was established by the initial failed captures. The test harness was corrected to scope counts to its fixture IDs, match a full time range, expand the urgent date picker, scroll the parent's nested column, choose the correct Month at a cross-month week, and respect the tablet container breakpoint. The first live-verifier attempt refused the read-only `get_teaching_calendar_context` RPC; its `STABLE` implementation was traced before adding it to the allow-list. All other application writes stay blocked. Keep earlier packs labelled incomplete/superseded.

Backup readback initially failed when piping a custom archive into `pg_restore --list`: the listing command finished before consuming the input. Verification now reads the archive as a container file, including a full `--file=/dev/null` restore-script read, before copying and hashing it. No database restore occurred.

Physical devices, screen readers, hosted deployment, concurrent scale and the separate history/import/payroll gates are outside this pack. Recheck domain fingerprints and close the DB window after all fixture scenarios finish.

Visual follow-up for Claude: step 37 shows long learner class names wrapping heavily in three-way overlaps; the short 60-minute block can push its visible time below the clipped label. The list, tooltip and click-to-open details retain that information. Consider compact labels while retaining those alternatives. This is reported for review, not silently changed as part of the one-time test authorization.

## Owner layout return (6 October, after the 22:08 handoff)

The first deck is superseded as a design proposal: its Day/Month layouts only shared Week's colours. `docs/CALENDAR_LAYOUT_RETURN.md` describes the actual timetable/full-Month return, manual steps, safeguards and verification ledger. The source lives on gpt/calendar-layout-consistency. Run the same standard topic into a fresh dated pack; do not overwrite 2157 or interim 2244. The new spec checks a one-column Day time canvas at every viewport and keyboard Month-to-Day drilldown. Parent/student Month now keeps its blocks in a contained scrollable canvas; step 37 uses compact Week titles.


Final 6 October return: app source `65bbd76f`, pack `2026-10-06_2314_calendar-views`, 24/24 scenarios and 186 verified viewport images. Branch bands are named, tints stronger, legend swatches 20px, cancellations black. The first colour run (2309) exposed a tablet time-wrap defect; the fixed spec checks clock/label bounds and dark control contrast. `docs/CALENDAR_LAYOUT_RETURN.md` records the full return, previous failures, manual accounts and data-preservation receipt.
