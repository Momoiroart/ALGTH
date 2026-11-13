# S · Sign-in · builder self-score (Claude, 2026-11-13 22:56)

Scorer: Claude (builder gate 1 of 3). I opened the mock and every live picture below myself (sheets in `sheets/`, single pictures in `shots/`).
Mock (target): `docs/plan/pictures/built/login-old.png` (1920, EN, Parent/teacher/admin door open). There is no target for the first (boat) view; it is scored against the same island look.
Live: dev build on 127.0.0.1:5175 (same code as 5176 preview), real GPU, captured by `capture/s-shots.cjs` (read-only: no sign-in submitted, nothing written). Facts per view in `capture/facts*.jsonl`.
States per view: 1 first view · 2 Student door · 3 Parent/teacher/admin door · 4 help line scrolled (768 and 375 only).

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| S | 1920×1080 live | EN | docs/plan/pictures/built/login-old.png | shots/en-1920-live-{1,2,3}-*.png | Sign-in: sky is a paler blue-grey than the target's deeper blue; stars faint (camera looks down); Mok smaller (whole-island framing kept by the accepted framing test). Heading "Welcome to Algorithmics" (run-now copy) where the target says "Welcome back". Doors are icon doors (kit DoorChoice), target has pills. Split 57/43 matches. | 90 |
| S | 1920×1080 live | TH | same | shots/th-1920-live-{1,2,3}-*.png | Same as EN. Thai door text fits on one line. | 90 |
| S | 1440×900 live | EN | same | shots/en-1440-live-{1,2,3}-*.png | Same sky/Mok-size gaps as 1920. Help line bottom 873/900 (in view). | 90 |
| S | 1440×900 live | TH | same | shots/th-1440-live-{1,2,3}-*.png | Same as EN. | 90 |
| S | 1366×768 live | EN | same | shots/en-1366-live-{1,2,3}-*.png | Short-screen card: no logo mark (hidden to keep Sign in in view). Sheet scrolls 9 px. First-view card now clears the dock (fixed 22:53, bottom 84 px on wide short screens). | 90 |
| S | 1366×768 live | TH | same | shots/th-1366-live-{1,2,3}-*.png | Same as EN; no sheet scroll. | 90 |
| S | 768×1024 live | EN | same | shots/en-768-live-{1..4}-*.png | Scene is a top strip (17dvh) so Mok is small; form is below, as on phone. Place label small. | 90 |
| S | 768×1024 live | TH | same | shots/th-768-live-{1..4}-*.png | Same as EN. | 90 |
| S | 375×812 live | EN | same | shots/en-375-live-{1..4}-*.png | Mok tiny in the 17dvh strip. Help line sits just below the fold (Sign in is in view). Doors side by side, 159×102. | 89 |
| S | 375×812 live | TH | same | shots/th-375-live-{1..4}-*.png | Same as EN; Thai door label breaks at the space only. | 89 |
| S | 1440×900 calm (reduced motion) | EN | same | shots/en-1440-calm-{1,2,3}-*.png | Still picture of the island; nothing loops. Closest to the target of all views. | 92 |
| S | 1440×900 calm | TH | same | shots/th-1440-calm-{1,2,3}-*.png | Same as EN. | 92 |
| S | 1440×900 lite | EN | same | shots/en-1440-lite-{1,2,3}-*.png | Lite still picture; same as calm. | 92 |
| S | 1440×900 lite | TH | same | shots/th-1440-lite-{1,2,3}-*.png | Same as EN. | 92 |
| S | 375×812 lite | EN | same | shots/en-375-lite-{1..4}-*.png | First view: "Still journey" list, card 2 is cut at the fold (meant as a scroll hint, but reads as cut). Sign-in views fine; help line in view (791/812). | 88 |
| S | 375×812 lite | TH | same | shots/th-375-lite-{1..4}-*.png | Same as EN. | 88 |

Not at 90: 375 live (89) and 375 lite first view (88). Both are phone layout calls I am handing to Relief as known, not hidden.

Measured on every view: no sideways scroll (hscroll 0); Sign in in view at 1366×768 and 375×812; 7 named controls on the first view, no text under 12 px ("small": []); no broken images; canvas live and moving on live views.
Not checked by picture: the orbital-ring loader (it shows only while the island loads; the capture waits past it). Motion clip: not recorded by me (Relief measures motion with a clip).
