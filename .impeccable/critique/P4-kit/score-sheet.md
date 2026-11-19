# P4 + P4·B kit pieces · builder self-score, round 6 (Claude, 2026-11-15 14:07)

> Current sheet: `score-sheet-r7.md` (round 7, P4-a..j, 19 Nov). This round 6 sheet is history.

> SUPERSEDED for `claude/t1-p4-kit-followups` (base `5f4e6acc`). These scores belong to round 6, not the current typography/calendar repairs. No current final pictures have been captured or opened; all current views are UNSCORED and block HANDOFF. See `checks-followups.md`.

Rule 11 / rule 25 gate 1 for the P4 kit pieces P4-a to P4-i (the Class wizard kit) on the kit page, after Relief's
gate-P4kit-65702b18 fixes 1-11. The scorer (Claude) opened BOTH pictures of every row in this session: the two mocks and
all 24 r6 sheets, on the final code.

Pass marks:
- `docs/plan/pictures/mock/t1-wizard.png` (T1 class wizard: step rail, mode cards, summary panel, Back / Next) and
  `docs/plan/pictures/mock/w11-wizard.png` (the wizard step look). No tablet or phone mock exists, so 768, 375 and 390 are
  scored against w11-wizard (its tabs-on-top rail): same parts, same order, fitted.
- Staff look: Forest Scholar Pine, 44 px targets, lucide stroke 1.75 (icons are passed in by the caller).
- These are kit pieces, not the screen. Each piece is scored on whether it is the mock's piece, in our tokens, at every size.
  The assembled screen is GPT's (`cw-*` swap after Relief's PASS).

Capture: `capture/kit.mjs <w> <h> <en|th> 5175 r6 [zoom] [light|dark]` then `capture/sheet.mjs r6`; kit page
`http://127.0.0.1:5175/kit.html?lang=en|th`, no sign-in, no database. Fonts awaited. Dark = the app's `data-theme=dark`.

Measured on every view (`capture/shots/kit-facts-<size>-<lang>-r6.json`, 20 states per view, 24 views):
- console errors 0, targets under 44 px 0, text under 14 px 0, overflowX 0, native selects 0, rail words hidden 0,
  button labels past 2 lines 0, step names past 2 lines 0.
- Busy (p4a-4-busy): rail buttons live 0, footer buttons live 0, status says "Making the class…", the picture is taken
  while still busy (`stillBusy` = 2 in all 24 views).
- Clash shown on load (p4g) is not an alert (role empty); "Learned from" tag contrast 14.45:1.
- Worst text contrast, light views 5.29:1 (p4i helper "The system made this code…", need 4.5); dark views 6.07:1
  ("Sat" / "ส." day chip in p4a-4, need 4.5).

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P4 kit | 1920×1080 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1920x1080-en-r6.png` | Pieces shown one by one, not assembled (by design: kit page). Rail, mode cards 4 across, summary, pay row and Back / Next match the mock's parts and order. Wide frame spreads the rail steps far apart. Busy rail is not greyed itself (only the footer greys; the rail buttons are disabled and measured). | 92 |
| P4 kit | 1920×1080 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1920x1080-th-r6.png` | As EN. Thai mode-card bodies wrap to 3 lines in two cards (cards stay even). No clipped tone marks. | 92 |
| P4 kit | 1440×900 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1440x900-en-r6.png` | Kit page layout, not the screen. Rail and mode cards match t1-wizard. Clash card sits right under its cause. Busy rail not greyed (as 1920). | 93 |
| P4 kit | 1440×900 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1440x900-th-r6.png` | As EN; Thai mode bodies 3 lines. Money figure uses 1.35 line height (a number, not prose). | 92 |
| P4 kit | 1366×768 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768-en-r6.png` | Kit page layout. Mode bodies 2 lines; summary and pay row fit, money column does not wrap. | 92 |
| P4 kit | 1366×768 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768-th-r6.png` | Thai mode bodies 3 lines; the Thai no-pay-rule warning (p4f-missing) wraps to 2 lines. Otherwise as EN. | 91 |
| P4 kit | 1366×657 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x657-en-r6.png` | Short school laptop: the summary step (p4a-4) is taller than the view, so Back / Make the class fold below it on a real screen (not checked here: per-piece captures; the screen decides sticky nav). | 91 |
| P4 kit | 1366×657 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x657-th-r6.png` | As EN; Thai mode bodies 3 lines, no-pay-rule warning 2 lines. | 90 |
| P4 kit | 1280×609 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1280x609-en-r6.png` | Smallest laptop: course-card text wraps; summary step folds (as 1366×657). No overflow. | 91 |
| P4 kit | 1280×609 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1280x609-th-r6.png` | As EN; Thai mode bodies 3 lines, warning 2 lines, course-card text wraps. | 90 |
| P4 kit | 1536×753 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1536x753-en-r6.png` | Fits as 1440; summary step folds at 753 tall (not checked, as above). | 92 |
| P4 kit | 1536×753 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1536x753-th-r6.png` | As EN; Thai wraps cleanly. | 92 |
| P4 kit | 1366×768 @110% | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768z110-en-r6.png` | 110% fits: no overflow, rail labels whole, Next keeps one line. Summary step folds (not checked). | 91 |
| P4 kit | 1366×768 @110% | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768z110-th-r6.png` | As EN; Thai mode bodies 3 lines, the long Thai Next label ("ถัดไป: ค่าสอนและยืนยัน") is the widest button but one line. | 90 |
| P4 kit | 1440×900 dark | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1440x900d-en-r6.png` | No dark mock: scored on the same parts. Mint primary buttons on deep pine, clash card dark red with light text, missing line amber; all read cleanly. Selected mode card a shade lighter (mock's selected tint, darkened). | 91 |
| P4 kit | 1440×900 dark | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1440x900d-th-r6.png` | As EN; Thai on dark keeps its line height; the no-pay-rule warning reads amber on brown (measured above 4.5). | 91 |
| P4 kit | 768×1024 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-768x1024-en-r6.png` | No tablet mock. Rail = 4 tabs plus "Step N of 4" (w11-wizard look); mode cards 2×2; course cards 2 + 1 (Luau Creator alone on its row). | 91 |
| P4 kit | 768×1024 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-768x1024-th-r6.png` | As EN; Thai rail tab labels tight in the 4 tabs but whole (overflowX 0, step names ≤ 2 lines measured). | 90 |
| P4 kit | 375×812 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-375x812-en-r6.png` | No phone mock. Rail 2×2, cards one column, Back / Next stacked full width (look change). Long page (each piece stacked). | 91 |
| P4 kit | 375×812 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-375x812-th-r6.png` | As EN; Thai day chips wrap to 3 rows; no clipped marks; buttons 48 px tall. | 90 |
| P4 kit | 390×844 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-390x844-en-r6.png` | Product-must phone size: as 375, a little more room; clash card text wraps to 4 lines. | 91 |
| P4 kit | 390×844 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-390x844-th-r6.png` | As EN; Thai no-pay-rule warning 4 lines on the phone. | 90 |
| P4 kit | 390×844 dark | EN | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-390x844d-en-r6.png` | No dark mock: same parts as the light phone; mint buttons, dark-red clash card, all read. | 91 |
| P4 kit | 390×844 dark | TH | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-390x844d-th-r6.png` | As EN; Thai on dark, warning 4 lines. | 90 |

All 24 views 90 or more; no averaging. Code checks 100% (critique.md sec 5). Lowest rows (90) are the Thai views where
copy is long (mode-card bodies 3 lines, the no-pay-rule warning 2 to 4 lines); kept because shortening the Thai would
lose meaning.
