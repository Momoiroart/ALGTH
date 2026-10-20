# Admin self-check against the supervisor brief

20 October 2026 · GPT · Source/evidence self-check, not Relief’s independent review.

Builds and redesigns stopped after Owner pause relayed at 16:23. Class-setup checkpoint: `gpt/admin-guided-class-setup` / `24f624ef`. No new acceptance gate requested.

| Work | One focus spot | Clear right/wrong or action result | Humanized guidance | Live data alongside old system |
|---|---|---|---|---|
| Day calendar | **Partial.** Shared header and issue path exist, but rooms, counts and agenda still compete; gate 6 measured only 85/95 EN and 79/95 TH bookings at 1440×900. | **Partial.** Typed issues and safe labels are tested; new dark/selection behavior still awaits independent measurement. | **Partial.** Course/room information replaces unsafe labels, but dense codes and operational terms still need explanation. | **Miss.** No Sheets mirror or freshness state. |
| Week/Month | **Partial.** Selected issues now precede the matrix below 1100px; toolbar, heat and matrix remain simultaneous attention targets. | **Partial.** Overlaps have explicit severity, unknown coverage stays unknown, issue-to-Day routing passed prior Relief checks; gate-7 contrast/fit is not accepted yet. | **Partial.** Localized controls and dates exist; calendar density and why an action is needed need a new focus hierarchy. | **Miss.** Existing app data only; no old-system sync. |
| Guided class setup | **Partial.** Accepted concept has steps; current checkpoint has pupil grid and review-before-create, not the complete guided flow. | **Partial.** Review blocks initial writes; uncertain retries retain request identity. Schedule planner is implemented but not wired into submission. | **Partial.** Review names what is actually saved and family confirmations are explicit; no completed course/booking/registration narrative yet. | **Miss.** No sync; registration conversion is not a Sheets integration. |
| People/Families; Logs/Audit/Imports; Pay/Courses/Rooms | **Miss at redesign target.** Remaining concepts were returned for redraw at 14:30: weak hierarchy, sparse content and repeated controls. Existing app functions do not prove the proposed designs work. | **Partial.** Existing workflows have confirmations, but revised states have not been built or measured. | **Partial.** Mapping work exists; staff-language redesign is unfinished. | **Miss.** No continuous mirror. |

For admin, “right/wrong” means unambiguous saved, blocked, uncertain and failed outcomes—not a game verdict. A green local test is not evidence of clear presentation.

## What is actually parked

Update from Relief's 16:25 gate 7: rendered dark contrast is 7.1–12:1; Branch width, header overlap, issue-first ordering, header parity, typed severity and Month fit pass. Routing 24/24, filters, unknown coverage and role denial rechecks pass. Remaining: Month selection blocks 200–350 ms in development, Thai count is 12px, Week extends to y979, selected cancellation contrast is 4.34:1, Day fits 79/95 EN bookings at 1440, and phone header takes seven rows. These supersede the earlier measured figures above and remain **replan inputs, not permission to fix**. Pack: `review/2026-10-20_school-flow-7/index.html`.

- Calendar `163ed65f`: eight gate-6 correction groups; previous 62 targeted tests/typecheck/build pass. Relief gate 7 measures it.
- Setup `24f624ef`: preview-only pupil grid, TSV import, per-family confirmation, review-before-create and preserved creation recovery; schedule controls/model prepared but not integrated. Latest 37 targeted tests, typecheck and build pass. Browser behavior unverified.
- The setup is **not complete**: course-first navigation, saved course association, staged booking execution, registration conversion/existing-family confirmation, duplicate/last setup and completion stepper remain.
- Per-family checkboxes still feed the existing combined backend consent flag. They do not create separate persisted per-family consent audit records. That requirement needs a contract decision before claiming completion.
- Proposal: [Live Sheets sync](LIVE_SHEETS_SYNC_PROPOSAL.md). Recommends a five-minute admin-only mirror and identifies policy gates. No implementation or real data access.

## Suggested inputs to Relief’s replan

1. Define one decision per admin screen: “Which issue needs action?”, “What should be scheduled?”, or “Is this class ready to create?” Hide secondary evidence until requested, without hiding uncertainty.
2. Agree the meaning and placement of saved/blocked/uncertain states across calendar and setup before drawing another surface.
3. Resolve the Sheets coexistence and consent-audit contract decisions on paper.
4. Only after the ranked plan, draw at least two admin concepts in PC/phone and EN/TH for its named surfaces. The Owner sees these before any further build.

## Evidence access

The current checkpoint has not been served or browser-verified by GPT. Existing Owner demo: http://127.0.0.1:5176/login (Relief-owned, not this checkpoint). Hosted baseline remains https://algth-preview.netlify.app/login.

Local synthetic accounts only, password `LocalDemo!2026`:

| Role | Login choice | Identifier |
|---|---|---|
| Student | Sign in now | `demo.student.ready` |
| Parent | Parent or teacher | `demo.parent.a@example.test` |
| Teacher | Parent or teacher | `demo.teacher.a@example.test` |
| Admin | Parent or teacher | `demo.admin.a@example.test` |

For future Relief inspection: preview OFF parity, pupil paste/limits/family edits, review-before-write, uncertain retries and actual responsive focus. Candidate role flows are unverified; this is a parked checkpoint, not a new review request.
