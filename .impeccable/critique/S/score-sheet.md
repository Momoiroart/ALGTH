# S · Sign-in · builder self-score sheet (Claude, 2026-11-14 01:57, rule 11 + rule 25 gate 1)

Mock (opened): `docs/plan/pictures/built/login-old.png` (1920 EN, adult door). It is the only S target picture, so every door view is scored against it; first views are scored against PLAN_NOW S ("live 3D island, lanterns, two doors, Board, Pause") with the mock as the look reference.
Live pictures: `capture/shots/<lang>-<size>-<mode>-<n>-<view>.png` (92 pictures, 32 MB, kept in the worktree, not committed) (views: 1 first, 2 student door, 3 adult door, 4 wrong password, 5 paused). Each row's sheet `capture/sheets/<lang>-<size>-<mode>.png` puts that row's views side by side. Scorer: Claude; I opened every sheet below and the mock myself, and the single pictures named in the notes.
Measures: `capture/measure.json` (92 views), `capture/motion.json`. In every view: sideways scroll 0, smallest text 16 px, targets under 48 px 0, Sign in inside the viewport, focus stays on the password box after a wrong password.
Code checks: vitest 538/538 (38 files), tsc 0 errors, vite build OK (01:52, worktree head + uncommitted S fixes, committed with this sheet).

Looks shared by every door view (written once, counted in each row): the cel look is a little greyer and greener than the mock painting; the mock's warm sand path is not in the 3D island; the selected door pill is solid Amethyst (mock: lavender with an Amethyst ring) and the pills carry icons.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| S | 1920x1080 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1920x1080-live.png | Shared looks. Mok fills ~18% of the scene pane width (mock ~25%). Pane and form widths match the mock. | 90 |
| S | 1920x1080 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1920x1080-live.png | Shared looks. Mok a little small as EN. Thai lines 1.65, no clipping. | 90 |
| S | 1440x900 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1440x900-live.png | Shared looks. First view: the moon disc sits against the "Sign in as" pill (pill is opaque, reads as a stray blob). Paused view 0.00% change. | 90 |
| S | 1440x900 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1440x900-live.png | Shared looks. Moon disc touches the pill row in the first view. | 90 |
| S | 1366x768 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1366x768-live.png | Shared looks. Moon disc touches the pill row. Sign in bottom 657/768. | 90 |
| S | 1366x768 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1366x768-live.png | Shared looks. Sign in bottom 665/768. | 90 |
| S | 1366x657 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1366x657-live.png | Shared looks. Pane compacted (logo tile hidden) to keep Sign in at 596/657 incl. the error view. Fixed in this round: the first-view board card covered the dock; now one low row, dock and boat clear. | 90 |
| S | 1366x657 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1366x657-live.png | Shared looks. Sign in 604/657. Board row clear of the dock (picture th-1366x657-live-1-first.png opened). | 90 |
| S | 1280x609 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1280x609-live.png | Shared looks. Tightest pane: Sign in 562/609, little air under it. Board row clear of dock and boat (picture opened). | 90 |
| S | 1280x609 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1280x609-live.png | Shared looks. Sign in 562/609. | 90 |
| S | 1536x753 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1536x753-live.png | Shared looks. Sign in 657/753. | 90 |
| S | 1536x753 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1536x753-live.png | Shared looks. Sign in 665/753. | 90 |
| S | 1366x657 @110% | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1366x657-zoom110-live.png | Shared looks. Sign in 562/597. Board row clear of the dock (was covering it). | 90 |
| S | 1366x657 @110% | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1366x657-zoom110-live.png | Shared looks. Board row clear (picture th-1366x657-zoom110-live-1-first.png opened). | 90 |
| S | 768x1024 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-768x1024-live.png | Shared looks. First view: empty sea under the board card. Tablet camera wider so the whole dock island shows. | 90 |
| S | 768x1024 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-768x1024-live.png | Shared looks. Empty sea in the lower first view. | 90 |
| S | 375x812 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-375x812-live.png | Shared looks. First view: the door block takes the top; island partly shown, boat small. Door views: Mok only as a short strip above the form. Wrong-password note wraps to 3 lines (Sign in still 771/812). Pause is a switch with its label read to screen readers only. | 90 |
| S | 375x812 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-375x812-live.png | Shared looks. Same phone notes; Thai note 2 lines. | 90 |
| S calm | 1440x900 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1440x900-calm.png | Shared looks. Still island on paper, no loop; door views keep Mok in fog, frozen. | 90 |
| S calm | 1440x900 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1440x900-calm.png | As EN calm. | 90 |
| S lite | 1440x900 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-1440x900-lite.png | Shared looks. "Still journey" grid of island cards: second card row cut by its scroll box (intended scroll, but no fade hint). | 90 |
| S lite | 1440x900 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-1440x900-lite.png | As EN lite. | 90 |
| S calm | 375x812 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-375x812-calm.png | Phone door views are plain form + Mok thumbnail (calm, no 3D canvas). First view: still island small, white space above the board. | 90 |
| S calm | 375x812 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-375x812-calm.png | As EN calm. | 90 |
| S lite | 375x812 | EN | docs/plan/pictures/built/login-old.png | capture/sheets/en-375x812-lite.png | Card list scrolls under a sticky Previous / Next bar; door views as calm. | 90 |
| S lite | 375x812 | TH | docs/plan/pictures/built/login-old.png | capture/sheets/th-375x812-lite.png | As EN lite. | 90 |

Motion (changed pixels per second, `capture/motion.json`): 1440 live first 0.6%, student 3.74%, adult 4.74%; 375 live 0.66 / 1.2 / 1.41%; paused 0.00% in every view. Clip: `capture/clips/en-1440-signin-motion.webm`.
Not checked: side-by-side clip against the old moving login (gate #6 asks for it; not made).
Lowest row: 90 (every row). Nothing below 90; the shared look items keep every door view from scoring higher.

## Re-gate fixes (Relief 14 Nov 07:29, `docs/design-library/notes/gate-S-5c4f74ab.md`) · Claude self-score 2026-11-14 07:50

Fixes: #1 the loader card ends above the board card at every size and the island picture shrinks first (journey.css); #2 the moon keeps one spot in open sky, under the measured top bar, in the gap between the place card and the doors on wide screens and on the left on narrow ones, and on phones it counts the camera's view offset (scene.ts `placeMoon`); #3 the phone Pause switch keeps its word and the bar wraps to a second row (journey.css).
Capture: `capture/s-regate2.cjs` (read-only, dev server 5175, Student door opened, nothing typed or sent). Pictures: `capture/shots/regate2/<lang>-<size>-<0-loader|1-first|2-door>.png` (48, not committed); contact sheets `sheets/sheet-0-loader.png`, `sheet-1-first.png`, `sheet-2-door.png`. I opened all three sheets, plus en-1366x768-0-loader, th-1280x609-0-loader, en-1440x900-1-first, en-1280x609-1-first, en-375x812-1-first, th-375x812-1-first and th-375x812-2-door at full size, and the mock.
Measures (every view): loader card whole inside its still box (16/16); Pause word shown (16/16; 375: 177x48 EN, 202x48 TH; desktop 181x48 / 206x48); sideways scroll 0 (16/16).
Code checks: journey vitest 119/119, tsc 0 errors, vite build OK (07:47). Full vitest (07:54): 11296 passed, 3 failed under load (order.test CPython, PyStepsPlayer card 8, robotics goals); those 3 files rerun alone: 97/97 pass. None touch S.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| S | 1920x1080 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-1920x1080-*.png | Shared looks. Moon in open sky left of centre, clear of pills and place card. Loader card 570-677 in box 187-778. | 90 |
| S | 1920x1080 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-1920x1080-*.png | Shared looks. As EN. | 90 |
| S | 1440x900 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-1440x900-*.png | Shared looks. Moon now sits low over the mountains between the place card and the doors (was against the "Sign in as" pill). Loader 458-564 in 187-598. | 90 |
| S | 1440x900 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-1440x900-*.png | Shared looks. As EN. | 90 |
| S | 1366x768 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-1366x768-*.png | Shared looks. Loader card whole (398-505 in 187-512; was cut). Moon clear of the pill row. | 90 |
| S | 1366x768 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-1366x768-*.png | Shared looks. As EN. | 90 |
| S | 1366x657 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-1366x657-*.png | Shared looks. Moon hidden behind the far mountains in the first view (not touching any pill). Loader 368-475 in 187-480. | 90 |
| S | 1366x657 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-1366x657-*.png | Shared looks. As EN. | 90 |
| S | 1280x609 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-1280x609-*.png | Shared looks. Loader card fits with no spare room (326-432 in 187-432): island picture small. Moon hidden by mountains; pills clear (picture opened). | 90 |
| S | 1280x609 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-1280x609-*.png | Shared looks. As EN; Thai loader line on one line (picture opened). | 90 |
| S | 1536x753 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-1536x753-*.png | Shared looks. Moon in open sky over the mountains. Loader 389-495 in 187-497. | 90 |
| S | 1536x753 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-1536x753-*.png | Shared looks. As EN. | 90 |
| S | 768x1024 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-768x1024-*.png | Shared looks. Moon on the left under the pill row. Empty sea under the board card (unchanged). | 90 |
| S | 768x1024 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-768x1024-*.png | Shared looks. As EN. | 90 |
| S | 375x812 | EN | docs/plan/pictures/built/login-old.png | capture/shots/regate2/en-375x812-*.png | Shared looks. Moon no longer peeks behind "Sign in as" (it sits behind the left mountain). Door view: Pause shows its word; Back and Pause on two rows, so the form starts lower. | 90 |
| S | 375x812 | TH | docs/plan/pictures/built/login-old.png | capture/shots/regate2/th-375x812-*.png | Shared looks. As EN; "หยุดการเคลื่อนไหว" whole on one line (picture opened). | 90 |

Look changes (Old | New for the deck): moon position (fixed in world -> placed in open sky per screen size); phone Pause (switch only -> switch with its word, bar wraps); loader (could cut at short screens -> island picture shrinks, loader card stays whole above the board).
Not checked in this round: calm and lite modes, @110% zoom (no code path changed for them beyond the CSS rules above), adult door and wrong-password views.
Lowest row: 90.
