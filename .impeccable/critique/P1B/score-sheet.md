# P1·B · lesson loading states · builder self-score sheet (Claude, 2026-11-14 05:25, rule 11 + rule 25 gate 1)

Mock (opened): `docs/plan/pictures/mock/t1-lesson.png` (PC rows) and `docs/plan/pictures/mock/t1-lesson-phone.png` (375 rows; 768 rows use the phone mock's stacking and the PC mock's top bar). The mock shows the landed lesson. A loading state passes when it keeps the mock's frame (top bar, three zones in the mock's order, the stage where the stage will be), so nothing jumps when the lesson lands, and when it says what is happening and how long it has waited.
Live pictures: `capture/shots/<state>-<size>-<lang>.png`. Stacked screens also have `-zone.png` (the stage zone scrolled into view). Landed pictures (`-landed.png`) are taken 6 s after the wait lets go, for 1440 and 375. Scorer: Claude. I opened every one of the 63 pictures and both mocks myself.
Measures: `capture/shots/measure.json` (38 views). In every view:
- sideways scroll 0;
- targets under 44/48 px: 0;
- Thai words: zone titles 16 px / 24 px line (1.5, heading floor 1.35), loader words 16 px / 26.4 px (1.65);
- `aria-busy=true` on the frame and stage waits (the rings wait is a `role=status` line).
- CLS from the wait's end until the lesson has stood 5 s: frame-1440 0.047 TH / 0.050 EN; frame-375 0.049 / 0.052; stage-1440 and stage-375 0 (all under 0.1). The frame → lesson swap itself is 0; the rest is the lesson's own settling.

Code checks: see `capture/checks.log` (tsc, ui / posn / web vitest, vite build), numbers copied into the HANDOFF.

Looks shared by every view (written once, counted in each row):
- The mock has no loading state; these rows judge the frame match and the loader against design.md (orbital 1400 ms / 220 ms stagger, shimmer 1500 ms, grain 4%).
- Landed views keep P1's open items (P1 sheet): Next lesson in the sidebar, 6 dots, kit TaskBrief, Blockly cut at 1440 / 1366, hint tabs cut at 1440.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| Rings | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/rings-1920-th.png | Shared looks. The rings sit under the app header (Language, My learning, Sign out), not the lesson top bar: the lesson row is not read yet, so the frame cannot be drawn. The page below is empty paper. | 90 |
| Rings | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/rings-1920-en.png | As TH. "Opening your lesson…" and 0:0x timer. | 90 |
| Rings | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/rings-1440-th.png | As 1920. The dev footer "Supabase connected" shows (dev build only). | 90 |
| Rings | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/rings-1440-en.png | As TH. | 90 |
| Rings | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/rings-1366-th.png | As 1440. | 90 |
| Rings | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/rings-1366-en.png | As 1440. | 90 |
| Rings | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/rings-768-th.png | App header, not the lesson bar (as PC). | 90 |
| Rings | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/rings-768-en.png | As TH. | 90 |
| Rings | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/rings-375-th.png | App header (the same header the landed P1 phone view keeps). "กำลังเปิดบทเรียน…" on one line. | 91 |
| Rings | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/rings-375-en.png | As TH. | 91 |
| Frame | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-1920-th.png | Shared looks. Lesson top bar + three zones with shimmer bars; the stage card in the sky over the sand-boat. The mast tip just touches the card's lower edge. Large empty paper under the skeleton bars in zones 1 and 2. The frame columns (427/491/427 at 1440) differ from the landed lesson's (582/401/361): the wide-trace choice is not known before load. | 90 |
| Frame | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-1920-en.png | As TH. | 90 |
| Frame | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-1440-th.png | Shared looks. The sun sits partly behind the card. Empty paper under the bars. Column widths differ from the landed lesson (see 1920). Landed picture: the tour starts after landing ("Step 1 of 2"). | 90 |
| Frame | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-1440-en.png | As TH. | 90 |
| Frame | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-1366-th.png | Shared looks. Short canvas: the small-ring card, no toy, no timer under 220 px. Hull and ground whole (grid fix). Sun partly behind the card. | 90 |
| Frame | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-1366-en.png | As TH. | 90 |
| Frame | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/frame-768-th.png + -zone.png | Stacked frame in the mock's order. Zone picture: after the fix the rings, words and timer share one line and the card ends above the flag; the boat and Pong are clear. Dots are numbers only (as P1). | 91 |
| Frame | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/frame-768-en.png + -zone.png | As TH. | 91 |
| Frame | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/frame-375-th.png + -zone.png | The top bar shows only the back chevron until the lesson lands (no step label yet). The app shell header shows, as on landed P1. Zone picture: small-ring card in the sky, boat whole. | 90 |
| Frame | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/frame-375-en.png + -zone.png | As TH. Landed: the tour starts after landing. | 90 |
| Frame slow | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-slow-1440-th.png | "ยังโหลดอยู่…" at 0:18. The sun shows faintly through the translucent card behind the words. | 90 |
| Frame slow | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/frame-slow-1440-en.png | "Still loading…" at 0:18. | 90 |
| Stage | 1920x1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-1920-th.png | The lesson is live; the stage card sits over the sand-boat while the 3D models load. Scene-beat chips hidden during the wait. P1's empty lavender area above Boxes. | 90 |
| Stage | 1920x1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-1920-en.png | As TH. | 90 |
| Stage | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-1440-th.png | Card in the sky, boat clear. Landed: 3D desert, CLS 0. The haze in the landed desert matches P1's own picture (not P1·B). | 91 |
| Stage | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-1440-en.png | As TH. P1's hint tabs cut at the zone bottom. | 90 |
| Stage | 1366x768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-1366-th.png | Canvas ≤ 220 px: words only, no timer. P1's run line cut. | 90 |
| Stage | 1366x768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-1366-en.png | As TH. | 90 |
| Stage | 768x1024 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/stage-768-th.png + -zone.png | Zone picture after the fix: one-line card above the flag; sail and Pong clear. | 91 |
| Stage | 768x1024 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/stage-768-en.png + -zone.png | As TH. | 91 |
| Stage | 375x812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/stage-375-th.png + -zone.png | Small-ring card, boat whole. Landed CLS 0. | 91 |
| Stage | 375x812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/stage-375-en.png + -zone.png | As TH. The sticky dock overlaps the zone picture (a capture artifact of the element screenshot; the full-page view is clean). | 90 |
| Stage slow | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-slow-1440-th.png | 0:14 with no "still loading" line: by design the stage wait has none (the lesson is usable; the trail takes over at 20 s). | 90 |
| Stage slow | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/stage-slow-1440-en.png | As TH (0:15). | 90 |
| Calm frame | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/calm-frame-1440-th.png | Reduced motion: still ring at 60%, no shimmer, the tip joined to the card as one card; boat clear. | 91 |
| Calm frame | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/calm-frame-1440-en.png | As TH. | 91 |
| Calm stage | 1440x900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/calm-stage-1440-th.png | No wait: the flat trail shows at once in calm (by design; no 3D load to wait on). P1 looks. | 91 |
| Calm stage | 1440x900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/calm-stage-1440-en.png | As TH. | 91 |
| Kit P1·B-c | 1440 | EN/TH | (kit page) | capture/shots/kit-p1bc-live-en.png, -th, kit-p1bc-calm-en.png, -th | Card + sand-boat. Calm shows the joined tip "A loop repeats the lines inside it." / Thai. | 91 |

Not checked:
- a motion clip of the rings, shimmer and boat crossing (the pictures are still frames);
- the dark theme;
- the 20 s stage hand-over to the flat trail on a live 3D failure (unit test only: TrailStage wait test);
- the 1366×657 / 1280×609 / 1536×753 / 110% sizes (admin-only per rule 11).

Lowest row: 90 (rings at PC and 768, most frame rows, slow rows, several stage rows). Nothing below 90. What holds those rows at 90: the rings state wears the app header, the frame's columns differ from the landed lesson's, the empty paper under the skeleton bars, and P1's own open items in the stage rows.
