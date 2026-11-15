# P4 + P4·B kit pieces · builder self-score, round 5 (Claude, 2026-11-15 09:05)

Rule 11 / rule 25 gate 1 for the P4 kit pieces P4-a to P4-h (the Class wizard kit) on the kit page. The scorer (Claude)
opened BOTH pictures of every row in this session: the two mocks and all 18 r5 sheets, on the final code.

Pass marks:
- `docs/plan/pictures/mock/t1-wizard.png` (T1 class wizard: step rail, mode cards, summary panel, Back / Next) and
  `docs/plan/pictures/mock/w11-wizard.png` (the wizard step look). No tablet or phone mock exists, so 768 and 375 are
  scored against the same pictures: same parts, same order, fitted.
- Staff look: Forest Scholar Pine, 44 px targets, lucide stroke 1.75 (icons are passed in by the caller).
- These are kit pieces, not the screen. Each piece is scored on whether it is the mock's piece, in our tokens, at every size.
  The assembled screen is GPT's (`cw-*` swap after Relief's PASS).

Capture: `capture/kit.mjs <w> <h> <en|th> 5175 r5 [zoom]` then `capture/sheet.mjs r5`; kit page
`http://127.0.0.1:5175/kit.html?lang=en|th`, no sign-in, no database. Fonts awaited.

Measured on every view (`capture/shots/kit-facts-<size>-<lang>-r5.json`, 17 states per view, 18 views):
- console errors 0, targets under 44 px 0, text under 14 px 0, overflowX 0, native selects 0.
- Worst text contrast 5.29:1 (p4a-1 "Check and make", need 4.5).
Thai and motion (`capture/thai.mjs`, `capture/shots/thai-motion-r5.json`, 1440, TH): see critique.md sec 4.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P4 kit | 1920×1080 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1920x1080-en-r5.png` | Pieces shown one by one, not assembled as in the mock (by design: kit page). Rail, mode cards (4 across), summary, pay row and Back / Next match the mock's parts and order. Wide frame leaves the rail steps very far apart. Details panel inside the frame is a nested card (mock has it; kept). | 92 |
| P4 kit | 1920×1080 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1920x1080-th-r5.png` | Same as EN. Thai wraps cleanly at 1.7; no clipped tone marks. Thai labels longer, mode cards grow taller but stay even per row. | 92 |
| P4 kit | 1440×900 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1440x900-en-r5.png` | Kit page layout, not the screen. Rail dots and lines match the mock; the "now" step lands with the 420 ms elastic. Clash warning sits next to its cause. Nested details panel (kept, mock). | 93 |
| P4 kit | 1440×900 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1440x900-th-r5.png` | Same as EN. The big money figure "฿ 14,808" uses 1.35 line height (a number, not Thai prose). | 92 |
| P4 kit | 1366×768 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768-en-r5.png` | Kit page layout. Mode card bodies 2 lines. Summary panel and pay preview row fit with no wrap of the money column. | 92 |
| P4 kit | 1366×768 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768-th-r5.png` | Weekly mode card body wraps to 3 lines while the others take 2 (cards stay equal height, small extra air). Otherwise as EN. | 91 |
| P4 kit | 1366×657 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x657-en-r5.png` | Short school laptop. Mode cards 4 across, bodies 2 to 3 lines; example lines small. Summary step (p4a-4) is taller than the view, so on a real screen Back / Make the class would sit below the fold (not checked here: pictures are per-piece captures; the screen decides sticky nav). | 91 |
| P4 kit | 1366×657 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x657-th-r5.png` | As EN; Weekly card body 3 lines as at 1366×768 TH. | 91 |
| P4 kit | 1280×609 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1280x609-en-r5.png` | Smallest laptop: same parts as 1366×657, no overflow; the summary step is taller than the view (fold not checked, as 1366×657). | 91 |
| P4 kit | 1280×609 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1280x609-th-r5.png` | As EN; Thai mode bodies 3 lines in two cards. | 90 |
| P4 kit | 1536×753 | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1536x753-en-r5.png` | Kit page layout. Fits as 1440. Nested details panel (kept, mock). | 92 |
| P4 kit | 1536×753 | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1536x753-th-r5.png` | As EN; Thai wraps cleanly. | 92 |
| P4 kit | 1366×768 @110% | EN | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768z110-en-r5.png` | 110% zoom fits: no overflow, rail labels whole. Summary step taller than the view (fold not checked). | 91 |
| P4 kit | 1366×768 @110% | TH | `docs/plan/pictures/mock/t1-wizard.png` | `capture/shots/sheet-1366x768z110-th-r5.png` | As EN; Thai mode bodies 3 lines. | 90 |
| P4 kit | 768×1024 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-768x1024-en-r5.png` | No tablet mock. Rail becomes 4 compact tabs plus a "Step N of 4" line (look change); mode cards 2×2; summary below. Rail labels shorter than at PC. | 91 |
| P4 kit | 768×1024 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-768x1024-th-r5.png` | As EN; Thai rail tab labels are small and tight in the 4 tabs but whole (no clip, overflowX 0). Mode cards 2×2, Thai bodies 3 lines. | 90 |
| P4 kit | 375×812 | EN | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-375x812-en-r5.png` | No phone mock. Rail 2×2, mode cards one column, Back / Next stacked full width (look change). Long page (each piece stacked). | 91 |
| P4 kit | 375×812 | TH | `docs/plan/pictures/mock/w11-wizard.png` | `capture/shots/sheet-375x812-th-r5.png` | As EN; Thai wraps cleanly, no clipped marks, buttons 48 px tall. | 91 |

All 18 views 90 or more; no averaging. Code checks 100% (critique.md sec 5). Lowest rows (90) are the Thai views where
the mode-card bodies wrap to 3 lines; this is copy length, kept because shortening the Thai would lose meaning.
