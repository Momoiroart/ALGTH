# W9 — busy-day lanes

Stacked on W8 (`6be8e798`); W8's new read RPC is a deployment prerequisite for admin report badges. Booking-class-teacher and W7 remain separate review branches, not silently integrated.

Calendar keeps the existing month grid, selected day and session dialog. The day panel has List / Rooms / Teachers. It starts in List. The first lane view chooses one branch unless the user already chose a branch; explicit branch/search choices persist across views, including All branches. Rooms group by branch and room ID. Teachers group by their full stable ID but show their display name. Unknown and unassigned resources stay reachable.

The timeline runs horizontally in its own keyboard-focusable scroll region. Time axis and lane labels stick within that region. Standard / More space changes its scale. Only actual overlapping intervals get separate rows; adjacent 90-minute meetings share a row. Cards fit their duration with a 4px gap. Under 150px they show a compact class chip with times, scheduled/cancelled status, conflict/shared-room flags and report status still visible. Only named secondary details (course, room, teacher and open-detail text) collapse visually, remain in the accessible name, and expand on keyboard focus or hover. Cancelled has an icon as well as text. Each row sizes to its tallest card. Very short meetings widen the whole time axis consistently so each still has a 44px hit area; the card never silently lengthens its time interval. On phones the same buttons become full chronological cards under each lane, with no horizontal page grid. List remains available in one click.

Conflicts use actual half-open intervals across the unfiltered authorized month data, including other branches and meetings hidden by class/course/search filters. Adjacent start/end times do not conflict. Cancelled meetings do not block. Different teachers may overlap in an allowed shared room; a shared room does not permit a teacher overlap. Flags are advisory: these views do not certify availability outside the authorized read and never bypass server booking guards. No drag or alternate scheduling writer is added.

## Labels, colour and attendance

- Corrected rule-27 interpretation (Relief 12:07): child names are forbidden in calendar labels; teacher display names and stored administrative class/room names are permitted. Class code wins (including `py-sat.1`), then stored class name, then short ID. Full IDs still key selection/grouping. Teacher display names appear on cards and lane labels, with short ID only as a missing-name fallback. Pupil fields, notes, attendance and comments are excluded from the label/search projection. Administrators remain responsible for complying with rule 27 in the names they enter; this is not a person-name detector.
- Rooms use the stored room name and branch; missing branches are not inferred from a label such as `PK.1`. Ekkamai/Eakamai normalize to the existing Eakamai UI branch; custom branch labels remain readable. Missing assignment and unavailable room rows have separate localized labels. A string containing `&` is never expanded into several booked rooms.
- Course labels map known supplied catalog families to fixed labels. Unknown/custom course text says Other course; the authorized detail view retains the original catalog. Proper course names remain English in TH controls.
- Python/POSN use the theme primary stripe; game/Roblox/Luau/Unity teal; Mars/Knight/Visual Programming amber; other families muted. Teal/amber have dark-theme values. Text is always present. Prohibited conflicts have a warning icon/style and a day-level affected-meeting count, distinct from allowed sharing. These are new view cues, **not imported legacy colours**. The separately queued import follow-up will carry approved old colour metadata.
- The existing authenticated calendar metadata still supports adult assignment/filter/detail controls. W9 adds no person-name request and passes only its safe projected objects into the new day views. Authorized details/forms are not removed by this change. Relief must inspect network and DOM canaries, not infer safety from the screenshot alone.
- The `.ics` call uses class code, else stored class name/short fallback, and the stored room label. No teacher/pupil, attendance, comment or contact fields are added to the export.
- Admin badges come from W8's counts-only RPC, in batches of at most 100 visible meeting IDs (at most 1000 for a day; refusal above that). Partial failure hides all earlier batch results. Unknown is distinct from Not reported. One confirmed report can show recorded absent + unrecorded counts; drafts remain status-only. Several reports show the report count, never a combined pupil count. Open meeting → W8 summary → original report gives detail. Teachers do not request admin summaries.
- Background reads keep the last good badges and card buttons mounted. Only initial pending data announces loading (visually hidden, so it does not shift lanes); errors still hide stale counts. This query explicitly opts into refresh on window focus. Conflict projection depends only on sessions, rooms and selected date, not the parent's inline course-label callback.

## Builder evidence / limits

The affected units cover 70 simultaneous meetings, 110 available class records, shared/unshared rooms, other-branch teacher conflicts, cancellation, adjacency, short/long/overnight intervals, missing resources, privacy canaries, 201-report paging failure, persistent filters and native detail actions. Typecheck and synthetic build passed. No new W9 SQL. No browser, screenshot, DB or performance-acceptance measurement by GPT.

The interval tests prove model geometry, **not browser layout**. Phone/desktop overflow, sticky labels, text expansion, full keyboard reachability and p95 timing need Relief's independent device gate. No claim that all 70 fit on one screen or that every device meets a timing target.

## Relief gate and accepted numbered deck

Use REVIEW_DECK_STANDARD with exact candidate build verification, TH/EN 1440x900, 1024x768, 390x844 plus the established tablet viewport. Synthetic fixtures only:

1. A 70-meeting day 08:00–21:00 across Samyan, Pinklao, Eakamai and Online, with 100+ class choices in a branch. List totals and every distinct meeting accessible.
2. Rooms first defaults to one branch. Select another branch, search, switch Teachers/List/Rooms; preserve explicit filters and selected day. Clear then All branches stays All branches.
3. Different teachers share SY1 at the same time: separate rows, Allowed shared room, no room conflict. Add a true same-teacher conflict in another branch; flag persists with that branch filtered out.
4. Unshared room overlap, adjacent meetings, cancellation, unknown rooms, identical room labels in different branches, unassigned teacher/room. No dropped or merged resource identities.
5. Tiny meetings and a long 08:00–21:00 meeting: no rectangles/text cover another card. Overnight both directions; printed times and day notes correct.
6. Keyboard Tab reaches all 70 native buttons; Enter opens the same existing detail. Axis and resource labels remain visible during local scrolling. More space, 200% browser text zoom, long teacher/class labels, TH wrapping, dark/light themes, axe. Compact chips expand on focus; their accessible names retain branch/teacher/report context. No horizontal page overflow.
7. Phone Rooms/Teachers shows chronological cards; List always works. All control targets >=44px.
8. Teacher draft/save/submit; admin badges reflect W8 without guessed absences. Multiple reports show count only. Failed/partial/revoked reads remove old values; no named pupils/comments in lane payloads, DOM, accessible labels or .ics.
9. Parent/student have no new lane/report route. Existing teacher view stays within its authorized sessions. No scheduling/pay/attendance mutation from view actions.
10. Measure day/branch/view changes over 20 repetitions after data is ready on the documented QA browser/machine. Target p95 <=250ms, excluding network wait. Record actual results and misses; no broad device guarantee. Virtualization is deferred unless this measurement shows a need, preserving keyboard/list access.

Baseline: http://127.0.0.1:5175/login serves W1–W6, not these fixes. The existing `review/2026-10-05_0150_ops-workflow/index.html` does not prove W8/W9. Relief must serve and identify the candidate for this deck. Relief's Owner-authorized baseline tablet/phone rerun finished at 11:30. At 12:07 its earlier composed candidate passed 4,378 units + 1 skip, typecheck/build and scratch pgTAP (new 65; full 2,636); the new fixes still need independent re-gates and a deck.

| Role | Login choice | Username/email | Password | Inspect on candidate |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | No new admin calendar/report access |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | No new report/comments access |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Authorized day list/lanes; no admin attendance badge request |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Day views, conflicts, reports, original detail and safe .ics |

Local synthetic accounts only. GPT has not verified live sign-in for this candidate; no private data, merge or cloud action.

## Review-fix breadcrumb ledger (5 October)

The fail-first label/geometry suite produced 7 failures and 7 passes. The narrow code/room allow-list rejected accepted administrative labels, while the 240px minimum plus extra occupancy gap reserved 124 minutes for a 90-minute meeting. Removing label over-filtering and packing by actual end time fixes both mechanisms. Background query isFetching also hid otherwise valid data; isPending now controls initial loading while isError still hides stale values. The original tests encoded the over-filtered labels and geometric workaround, so they did not expose the intended workflow defect.

Final affected suite: 8 files, 87 passes; typecheck and synthetic build pass. W8 fix c0c29eef is already carried on this branch as 0f6ce7fc. These are isolated model/React checks, not browser geometry evidence. Relief must recompose and verify focus during polling, adjacent cards, compact expansion, long Thai, theme contrast and canaries with the accepted deck. W8 fresh-summary versus older operations snapshot on opening a report remains the documented P3 follow-up.

## Compact-chip review return (Relief 12:40)

Required items 1-2 reproduced separately before the fix: the unchanged POSN hint-2 whitespace guard failed on both broad child selectors; the new isolated compact-card disclosure test failed on the same hide-all-except-title rule. The hide rule selected warning/status spans as well as secondary details. Its last selector compound was also broad enough to violate the shared code/list whitespace contract.

Both desktop hide and phone restore selectors now target only `.day-lane-detail`. Warning flags, sharing, cancellation, report badges, printed times and overnight notes are not in that disclosure. Cancellation also has a CircleSlash icon. No POSN source, test or allow-list was changed. Four affected unit files pass, 40 tests total, including all 15 math-hints tests; typecheck and compile-only synthetic build pass. Actual CSS layout/visibility and screen-reader acceptance remain Relief's browser/deck gate.

Open P3 observations from that review (not resolved by this bounded return): tablet tap opens the existing detail dialog before an expanded-card inspection; an extreme short overnight tail can widen the whole axis substantially; focus/hover expansion can cover a neighboring chip; ClassDetailsPanel still removes the expanded round list while its own meetings query refetches. The previously recorded fresh-summary/older-operations-snapshot issue also remains. Class-name fallback continues to rely on admin compliance with rule 27.

Candidate inspection: at Standard scale, a 60-minute conflicting meeting must show its warning icon/text before focus or hover; a cancelled meeting shows icon plus Cancelled; allowed sharing and report status remain visible. Check TH/EN, light/dark, PC/tablet/phone and compact focus expansion. Baseline URL/accounts above remain unchanged and do not yet serve this fix.
