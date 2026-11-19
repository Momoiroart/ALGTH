# P4 + P4·B kit pieces · builder self-score, round 7 (Claude, 2026-11-19 23:05)

Rule 11 / rule 25 gate 1 for the whole Class wizard kit, P4-a to P4-j, on `claude/p4-kit-fields-1119` (base 54dc2735 +
this round's commit). Answers Relief 19 Nov 21:58: "one sheet covering P4-a..i at the current head" (P4-j included).
Supersedes `score-sheet.md` (round 6) and `score-sheet-p4j.md` for the gate.

The scorer (Claude) opened BOTH pictures of every row personally in this session: `t1-wizard.png`, `w11-wizard.png`
and all 28 `sheet-*-r7.png` (24 at 23:00 19 Nov, plus 2560 and TV 3840 @200% TH+EN added 20 Nov 00:10, same head and code), captured AFTER the last code change (wizard.css `text-wrap: pretty`, kit-page.css
P2-a fit). No helper looked at any picture.

Pass marks (no new mock since round 6):
- `docs/plan/pictures/mock/t1-wizard.png`: step rail, mode cards, fields, Back / Next. Used for every PC and laptop size and dark.
- `docs/plan/pictures/mock/w11-wizard.png`: tabs-on-top rail, campus chips, course cards, footer with Save draft + status.
  No tablet or phone mock exists, so 768 / 390 / 375 are scored against w11 (same parts, same order, fitted).
- Staff look: Forest Scholar Pine, 44 px targets, lucide stroke 1.75. The plan wins over mock-only words (three modes ->
  our four, pupil roster -> pay step).
- These are kit pieces, not the screen. A piece is scored on: is it the mock's piece, in our tokens, at every size.
  The assembled screen is GPT's.

Capture: `capture/kit.mjs <w> <h> <en|th> 5191 r7 [zoom] [light|dark]`, then `capture/sheet.mjs r7`; kit page
`http://127.0.0.1:5191/kit.html?lang=en|th` (dev server of this worktree), no sign-in, no database. Fonts awaited.
Dark = the app's `data-theme=dark`.

## Measured (capture/shots/kit-facts-<size>-<lang>-r7.json; 28 views x 20 states = 560 states)

| Check | Result |
|---|---|
| Console errors | 0 in all 28 views |
| Targets under 44 px | 0 |
| Text under 14 px | 0 |
| Page overflow sideways | 0 states |
| Native selects outside P4-j | 0 (P4-j SelectField is a native select by design, GPT REQUEST 21:04) |
| Button labels past 2 lines / step names past 2 lines | 0 / 0 |
| Rail step words hidden | 0 |
| Busy (p4a-4-busy) | rail buttons live 0, footer buttons live 0, status "Making the class…" / "กำลังสร้างคลาส…", picture taken while still busy in all 28 views |
| Worst text contrast, light | 5.29:1 (need 4.5): upcoming rail step sub-line ("Check and make" / "ตรวจแล้วสร้าง", "Pay & confirm" at 768 and phones), every light view |
| Worst text contrast, dark | 6.07:1 (need 4.5): "Sat" / "ส." day chip in the summary, both dark views |
| "Learned from" tag | 14.45:1 |
| Impeccable detector, source files | `detector-r7.txt`: wizard.tsx + wizard.css exit 0, no finding |
| Impeccable detector, live kit page | nested-cards (kit page demo frame), cream-palette (Sunlit Paper token), bounce-easing (the plan's elastic stepper), stripes + shape-assembled (P2 game SVGs on the same kit page). No wizard finding; the round 6 straggler ("(SalaryRevision)." alone on a line) is gone after `text-wrap: pretty` |

## Score sheet

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P4 kit | 3840×2160 TV @200% | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-3840x2160z200-en-r7.png` | (Added 20 Nov 00:10.) Lays out at 1920×1080 CSS px with 2× pixels (PLAN_NOW 19 Nov TV rule), so the layout is the 1920 view; text and icons sharp at 2×, no blur. Same open items as 1920 (rail spread, busy rail not greyed). | 92 |
| P4 kit | 3840×2160 TV @200% | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-3840x2160z200-th-r7.png` | (Added 20 Nov 00:10.) As TV EN; Thai tone marks sharp, mode bodies 3 lines as at 1920. | 92 |
| P4 kit | 2560×1440 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-2560x1440-en-r7.png` | (Added 20 Nov 00:10.) The kit page column caps each piece frame at about 1390 px (full shot `kit-p4a-2-2560x1440-en-r7.png` opened: 1392 px wide), so the piece looks like 1920; how wide the wizard runs on a 2K screen is the screen's choice (GPT's ClassWizard; not checked here). Mode cards, chips and footer at full size, no stretch. | 92 |
| P4 kit | 2560×1440 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-2560x1440-th-r7.png` | (Added 20 Nov 00:10.) As 2560 EN; Thai mode bodies 3 lines in two cards; Thai rail sub-lines whole. | 92 |
| P4 kit | 1920×1080 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1920x1080-en-r7.png` | Pieces shown one by one (kit page, by design). Rail, four mode cards, summary with Change links, pay row, Back / Next match the mock's parts and order. Wide frame spreads the rail steps far apart. Busy rail is not greyed itself (buttons disabled, measured). P4-j table, number stepper and meeting row read cleanly. | 92 |
| P4 kit | 1920×1080 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1920x1080-th-r7.png` | As EN. Thai mode-card bodies 3 lines in two cards (cards stay even). P4-j Thai dates one line each. No clipped tone marks. | 92 |
| P4 kit | 1536×753 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1536x753-en-r7.png` | Fits as 1440. Summary step (p4a-4) is taller than 753, so Back / Make the class fold below it on a real screen (not checked here: the screen decides sticky nav). | 92 |
| P4 kit | 1536×753 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1536x753-th-r7.png` | As EN; Thai wraps cleanly; pay source line wraps without a lone last word. | 92 |
| P4 kit | 1440×900 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1440x900-en-r7.png` | Kit page layout, not the screen. Clash card sits right under its cause. Busy rail not greyed (as 1920). | 93 |
| P4 kit | 1440×900 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1440x900-th-r7.png` | As EN; Thai mode bodies 3 lines. Money figure uses 1.35 line height (a number, not prose). | 92 |
| P4 kit | 1440×900 dark | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1440x900d-en-r7.png` | No dark mock: same parts. Mint primary on deep pine, clash card dark red with light text, missing line amber on brown; all read. P4-j select and stepper keep their borders on dark. | 91 |
| P4 kit | 1440×900 dark | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1440x900d-th-r7.png` | As EN; Thai keeps its line height on dark; no-pay-rule warning one line here. | 91 |
| P4 kit | 1366×768 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1366x768-en-r7.png` | Mode bodies 2-3 lines; summary schedule line wraps to 2; money column does not wrap. | 92 |
| P4 kit | 1366×768 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1366x768-th-r7.png` | Thai mode bodies 3 lines; Thai no-pay-rule warning (p4f-missing) 2 lines. Otherwise as EN. | 91 |
| P4 kit | 1366×657 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1366x657-en-r7.png` | Short school laptop: summary step folds below the view (not checked: screen decides). Otherwise as 1366×768. | 91 |
| P4 kit | 1366×657 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1366x657-th-r7.png` | As EN; Thai mode bodies 3 lines, warning 2 lines. | 90 |
| P4 kit | 1366×768 @110% | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1366x768z110-en-r7.png` | 110% fits: no overflow, rail labels whole, Next one line; course-card text wraps. Summary step folds (not checked). | 91 |
| P4 kit | 1366×768 @110% | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1366x768z110-th-r7.png` | As EN; Thai warning 2 lines; long Thai Next label ("ถัดไป: ค่าสอนและยืนยัน") is the widest button but one line. | 90 |
| P4 kit | 1280×609 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1280x609-en-r7.png` | Smallest laptop: course-card and mode-card text wraps; summary step folds (as 1366×657). Pay note now wraps evenly (round 6 straggler fixed). No overflow. | 91 |
| P4 kit | 1280×609 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-1280x609-th-r7.png` | As EN; Thai mode bodies 3 lines, warning 2 lines. | 90 |
| P4 kit | 768×1024 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-768x1024-en-r7.png` | No tablet mock. Rail = 4 tabs plus "Step N of 4" (w11 look); mode cards 2×2; course cards 2 + 1 (Luau Creator alone on its row). P4-j list fits in two columns of fields. | 91 |
| P4 kit | 768×1024 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-768x1024-th-r7.png` | As EN; Thai rail tab labels tight but whole (rail words hidden 0, step names ≤ 2 lines measured); summary schedule 3 lines. | 90 |
| P4 kit | 390×844 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-390x844-en-r7.png` | Product-must phone. Rail 2×2, cards one column, Back / Next stacked full width (look change since round 6, unchanged). Clash card text 4 lines. P4-j Day / Length side by side, list 3 columns fit. Long page (each piece stacked). | 91 |
| P4 kit | 390×844 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-390x844-th-r7.png` | As EN; Thai no-pay-rule warning 4 lines; Thai day chips wrap to 3 rows; no clipped marks. | 90 |
| P4 kit | 390×844 dark | EN | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-390x844d-en-r7.png` | No dark mock: same parts as the light phone; mint buttons, dark-red clash card, amber missing lines all read. | 91 |
| P4 kit | 390×844 dark | TH | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-390x844d-th-r7.png` | As EN; Thai on dark, warning 4 lines. | 90 |
| P4 kit | 375×812 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-375x812-en-r7.png` | As 390 with less room: P4-j Length drops under Day; date "Pick the first class day" button full width under the date. | 91 |
| P4 kit | 375×812 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `.impeccable/critique/P4-kit/capture/shots/sheet-375x812-th-r7.png` | As EN; Thai day chips 3 rows, buttons 48 px tall, warning 4 lines. | 90 |

All 28 views 90 or more; no averaging. Code checks 100% (table above). Lowest rows (90) are Thai views where copy is
long (mode bodies 3 lines, the no-pay-rule warning 2 to 4 lines); kept because shorter Thai would lose meaning.

## UI/UX Pro Max checklist (priority 1-8)

- Accessibility: contrast ≥ 5.29:1 light / 6.07:1 dark measured; visible focus rings (unchanged from round 6); icon
  buttons named (Copy button found by its aria-label); clash on load is not an alert, live status on busy.
- Touch: 44 px staff targets, 0 under; ≥ 8 px gaps; busy footer disabled.
- Layout: no sideways scroll at any size, including the kit page at 390 (P2-a game boxes were 179 px wide before
  this round; `minmax(0, …)` tracks).
- Type: 16 px body at 1.7 on reading lines; Thai never under 1.5; notes wrap with `text-wrap: pretty`.
- Forms: visible labels, helper under field, error under field with fix words, native select for P4-j only.
- Motion: elastic stepper per plan; calm motion honoured (unchanged, not re-recorded this round).

## Not checked this round

Keyboard walk and screen-reader reading on the live kit page (unit-tested only), motion clips, the assembled screen
(GPT's), the summary fold on short laptops (screen decides sticky nav). Craft tools: none used (no new art).
