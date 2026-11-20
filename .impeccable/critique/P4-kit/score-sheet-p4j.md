# P4-j kit piece (SelectField, TimeField, NumberField, MeetingList) · builder self-score (Claude, 2026-11-19 21:45)

Asked for by GPT for the P4 schedule (TEAM_CHAT REQUEST 19 Nov 21:04, items 1-4). Rule 11 / rule 25 gate 1.
The scorer (Claude) opened both mocks (`docs/plan/pictures/mock/t1-wizard.png`, `docs/plan/pictures/mock/w11-wizard.png`)
and the five sheets `capture/shots-p4j/sheet-1..5.png` (every view below, at real size), plus
`p4j-390x844-th-error.png` and `p4j-390x844-en-error.png`, in this session on the final code.

Pass mark: t1-wizard (its "Session Duration" is a native select in the kit box: SelectField is that control; Start Date /
day chips stay P4-i DateField and P4-b ChoiceGroup) and w11-wizard (field label over box, help under it, staff pine).
No mock exists for the number box or the meeting plan; they are scored on being the same family: same box, radius,
label, help and error as P4-i, 44 px targets, 16 px reading type.

Capture: `capture/p4j.mjs 5191` (vite dev in `platform/apps/web`, `kit.html?lang=en|th`, no sign-in, no database),
sheets `capture/p4j-sheet.mjs`. Facts per view in `capture/shots-p4j/p4j-facts.json`.

Measured on all 22 views (11 sizes x TH/EN):
- every select, the number box and both step buttons are 44 px high; step buttons 44 x 44;
- nothing inside the piece reaches past its column (`outside: 0`); page errors 0;
- help, unit, plan line, "and 6 more", table cells at 16 px; leading 1.7 (EN table cells 1.6, TH 1.7); column heads 14 px;
- typing 45 shows the problem line under the box (1 error element), + turns off, the plan keeps "12 classes";
  at 40 + is off; − from 40 gives 39; the focused select has a 3 px solid ring.

| # | View | Mock | Live picture | What is wrong (first) | Score |
|---|------|------|--------------|-----------------------|-------|
| 1 | 1920x1080 EN | t1-wizard | shots-p4j/p4j-1920x1080-en.png | Wide screen leaves the right half of the demo empty (kit page column, not the piece). | 93 |
| 2 | 1920x1080 TH | t1-wizard | shots-p4j/p4j-1920x1080-th.png | Same empty right half. Thai times read "10:00 น." everywhere. | 93 |
| 3 | 1536x753 EN | t1-wizard | shots-p4j/p4j-1536x753-en.png | Nothing beyond 1. | 93 |
| 4 | 1536x753 TH | t1-wizard | shots-p4j/p4j-1536x753-th.png | Nothing beyond 2. | 93 |
| 5 | 1440x900 EN | t1-wizard | shots-p4j/p4j-1440x900-en.png | Plan card caps at 44rem, so its columns are no longer stretched; fine. | 94 |
| 6 | 1440x900 TH | t1-wizard | shots-p4j/p4j-1440x900-th.png | None seen. | 94 |
| 7 | 1366x657 EN | t1-wizard | shots-p4j/p4j-1366x657-en.png | Plan card falls below the fold at 657 (one scroll; it is a summary, not an action). | 92 |
| 8 | 1366x657 TH | t1-wizard | shots-p4j/p4j-1366x657-th.png | Same as 7. | 92 |
| 9 | 1366x657 at 110% EN | t1-wizard | shots-p4j/p4j-1366x657z110-en.png | Same as 7. | 92 |
| 10 | 1366x657 at 110% TH | t1-wizard | shots-p4j/p4j-1366x657z110-th.png | Same as 7. | 92 |
| 11 | 1280x609 EN | t1-wizard | shots-p4j/p4j-1280x609-en.png | Same as 7. | 92 |
| 12 | 1280x609 TH | t1-wizard | shots-p4j/p4j-1280x609-th.png | Same as 7. | 92 |
| 13 | 768x1024 EN | w11-wizard | shots-p4j/p4j-768x1024-en.png | None seen. | 94 |
| 14 | 768x1024 TH | w11-wizard | shots-p4j/p4j-768x1024-th.png | None seen. | 94 |
| 15 | 390x844 EN | w11-wizard | shots-p4j/p4j-390x844-en.png | Day + Length sit side by side; plan date line wraps as one unit ("22 Nov 2026" kept together). | 93 |
| 16 | 390x844 TH | w11-wizard | shots-p4j/p4j-390x844-th.png | Same; "22 พ.ย. 2569" kept together. | 93 |
| 17 | 375x812 EN | w11-wizard | shots-p4j/p4j-375x812-en.png | In the kit page's 277 px column, "Pick a day" + "90 min" do not fit one row, so Length wraps under Day (clean wrap, no clipping). In GPT's wizard column (wider) they share the row. | 90 |
| 18 | 375x812 TH | w11-wizard | shots-p4j/p4j-375x812-th.png | Thai fits one row. | 93 |
| 19 | 1440x900 dark EN | t1-wizard | shots-p4j/p4j-1440x900d-en.png | Chevron and box edge read on dark; none seen. | 93 |
| 20 | 1440x900 dark TH | t1-wizard | shots-p4j/p4j-1440x900d-th.png | None seen. | 93 |
| 21 | 390x844 dark EN | w11-wizard | shots-p4j/p4j-390x844d-en.png | None seen. | 93 |
| 22 | 390x844 dark TH | w11-wizard | shots-p4j/p4j-390x844d-th.png | None seen. | 93 |

Lowest 90 (view 17). Code checks: wizard.test 55/55 incl. 6 new; packages/ui + dev + i18n + shell 505/505; typecheck 0; build 0.

Fixed during this self-score (seen on the first pictures, then recaptured):
- typing 45 made the demo plan say "0 classes": the plan now keeps the last good count;
- "22 / Nov / 2026" split across lines at 390: no-break spaces in the date;
- the plan table stretched the full 1300 px demo width at 1440+: card capped at 44rem.
