# Calendar layout return, 6 October 2026

The Owner's screenshot showed that the first calendar candidate matched Week colours but retained the old staff Day list and split mini-Month layout. This return changes the layouts themselves on `gpt/calendar-layout-consistency`, based on `b3d46ed3`.

## How to inspect

Use http://127.0.0.1:5178/login on this PC. All accounts below are synthetic, with password `LocalDemo!2026`.

| Role | Login choice | Identifier | Inspect |
| --- | --- | --- | --- |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Calendar: Day timed blocks, Month full-width blocks, date/View all drilldown, room/teacher views and three date pickers |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Same staff layouts, own meetings only, teaching-log and urgent date pickers |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Family Month class blocks in a contained canvas; Week and linked-child details |
| Student | Student | demo.student.ready | Schedule Week/Month, compact overlap titles with time, details without staff cancellation reason |

Day reuses Week's minute scale and overlap columns. Branch/room/search filters and the readable list remain available; Rooms and Teachers replace the timetable with their existing resource lanes. Very crowded timetables scroll inside the canvas rather than widening the page.

Month fills the available width. Each date displays at most three compact class blocks (branch band, class code, start time and short status); the detail action retains the full time range. The date or View all opens Day and focuses its date input. Totals and explicit cancelled counts remain visible when a cancelled meeting is beyond the first three. A 70-meeting date is covered by a bounded-render unit check, not a production load test.

Small date pickers retain single/multiple-date semantics and booking bounds while sharing the grid lines, today marker and compact block corners. Parent/student Month retains class blocks inside a horizontally scrollable canvas at narrow widths; the separate readable list and existing data privacy are unchanged. Long learner Week titles truncate instead of pushing the time below the short block; full names remain in the list and details.

## Clearer calendar colours

The Owner's second screenshot identified faint tints. Branches now use stronger backgrounds and solid bands labelled Samyan, Pinklao, Eakamai, Online or Other, so the meaning does not depend on colour alone. Legend swatches are 20px. Class-status chips remain separate; cancelled classes remain black with a word and icon. The same palette reaches Day, Week, Month, date pickers and parent/student schedules.

Light and dark branch labels exceed 4.5:1 contrast against their solid bands; coloured counts also meet 4.5:1, and cancellation text remains 21:1. Very short or crowded timed blocks retain their true duration; the list and details contain the complete text.

## Verification ledger

- First affected-unit pass: 77 of 79 files passed. The new Day time canvas repeated the existing empty message; `dayOnly` now leaves that message to the Day workspace. The original failing interaction test passes.
- Two pre-existing stylesheet assertions prohibited the explicitly requested contained Month scrolling and focus ring. They now allow that layout while retaining the Week container breakpoint, visible list, touch-target and no-motion checks. The three affected files passed 64 tests; the compact-label refinement passed 19 affected tests.
- Initial layout browser pack `2026-10-06_2244_calendar-views`: 24 all-role TH/EN PC/tablet/phone scenarios passed. Its screenshots prompted more compact Month cards. Preserve it as interim evidence, not the final visual pack.
- The old navigation suite identified a duplicated accessible name on the Month canvas and month input. The canvas now has a distinct translated name. Date selection intentionally changes to Day, so focus/retry expectations and the cancellation test's next-date helper follow that new route.
- Review helper typecheck found five unused declarations in the prior review sources; removed them without changing fixture ownership or reads.

The one-time GPT QA exception is recorded in canonical TEAM_CHAT at 21:32 and the layout return at 22:36. This is builder-run local QA, not independent Relief review. No source merge, cloud deployment, private-data read, database reset or migration. Fresh backup and domain fingerprints are under `backups/20261006-2244-calendar-layout`. Temporary fixture IDs are cleaned in `finally`; final receipts are in the new review pack. Original learning/code progress must match afterward.

- Final colour return: 79 affected files / 1,209 unit tests pass; typecheck and production build pass. Layout navigation/cancellation return covers 48 browser cases (36 initial passes, 12 passes after the accessible-name correction). The 2257 layout-only pack passed 24 scenarios and is preserved as interim evidence. A fresh all-role bilingual viewport pack captures the colour return.

- First colour capture (2309): 22/24 pass. The new bounds assertion exposed the staff clock wrapping below a 60-minute block in a three-way tablet overlap; `.week-block-time` now truncates on one line with the full range in the accessible label/list/details. No duration geometry changes. The dark screenshot also showed pale text on pale selected controls and totals: the shell leaves its light `primary-soft` token in place. Calendar-only dark surfaces now pair with the existing dark ink; browser checks require at least 4.5:1 contrast on these actual controls. Preserve the 2309 pack as interim/failed evidence.

## Final review handoff

Application source: `65bbd76f` on `gpt/calendar-layout-consistency`. Final pack: http://127.0.0.1:4173/2026-10-06_2314_calendar-views/index.html ; account card: accounts.html in that pack. Live candidate remains http://127.0.0.1:5178/login with the accounts above.

Final 24/24 all-role TH/EN PC/tablet/phone scenarios pass, including the previously failing short-block fit check and actual dark-control contrast. The last narrow unit return passes 33/33; typecheck/build pass. Actual built-preview account checks pass 8/8 and served JS/CSS hashes match this build. The standard verifier checked 186 unique viewport images and the account card at 375/1440; 204 served artifact links and hashes match. No physical-device or independent Relief claim.

All 18 domain fingerprints match the fresh backup; temporary fixtures are removed and the local DB window is closed. Saved code/learning is unchanged. The 2157, 2244, 2257 and 2309 packs remain preserved and marked superseded/interim; the failed runs and their repairs remain in the ledger and final pack's checks. No merge or deployment.
