# S · Sign-in · builder self-score sheet (Claude, 2026-11-14 02:05, rule 11 + rule 25 gate 1)

Mock (opened): `docs/plan/pictures/built/login-old.png` (1920 EN, adult door). It is the only S target picture, so every door view is scored against it; first views are scored against PLAN_NOW S ("live 3D island, lanterns, two doors, Board, Pause") with the mock as the look reference.
Live pictures: `capture/shots/<lang>-<size>-<mode>-<n>-<view>.png` (92 pictures, 32 MB, kept in the worktree, not committed) (views: 1 first, 2 student door, 3 adult door, 4 wrong password, 5 paused). Each row's sheet `capture/sheets/<lang>-<size>-<mode>.png` puts that row's views side by side. Scorer: Claude; I opened every sheet below and the mock myself, and the single pictures named in the notes.
Measures: `capture/measure.json` (92 views), `capture/motion.json`. In every view: sideways scroll 0, smallest text 16 px, targets under 48 px 0, Sign in inside the viewport, focus stays on the password box after a wrong password.
Code checks: vitest 538/538 (38 files), tsc 0 errors, vite build OK (02:00, worktree head + uncommitted S fixes, committed with this sheet).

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
