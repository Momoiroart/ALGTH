# MAP · HKICO desert course map · builder self-score, round 1 (Claude, 2026-11-15 03:50)

Rule 11 / rule 25 gate 1. The scorer (Claude) opened BOTH pictures of every row below in this session, after the last code
change (smaller mesas on a tall 3D stage, scene.ts). Pass mark: the Owner-approved mock `docs/plan/pictures/mock/hk-map.png`
(PC 1200, "All New"). There is no tablet or phone mock picture, so 768 and 375 are scored against the same mock: same parts,
same order, same states, fitted to the width.

Account `demo.qa.c05` (Student login), course HKICO Python, opened with `capture/look.mjs <w> <h> <lang> 5175 <tag>`. Every
database write in every run was held and logged: `blocked: []` (no write was even tried). Fonts awaited before each picture.

Measured on every app picture (look.mjs facts, `hkico` block):
- overflowX 0, wide [] (no element wider than the screen), clipped [] (no sign cut by the stage edge) at all 10 views.
- Stage height (px): 1920 EN 603 / TH 586, 1440 EN 423 / TH 406, 1366 EN 335 / TH 318, 768 EN 467 / TH 454, 375 EN/TH 525.
- The Set off bar is fully in view on open at 1920, 1440, 1366 and 768 (EN and TH). On the phone it is below the fold
  (the phone stage stands 525 px tall so five islands each get their own row) - see Not checked / open items.

Measured on every kit picture (kit.mjs facts, `kit-facts-<w>-<lang>-kit5.json`), groups MAP-a to MAP-f:
- overlaps 0 (no two signs meet), brokenImages 0, overflowX 0, errors [] at 1440 and 375, EN and TH.
- Narrow maps (375 MAP-a, all MAP-f) stand every sign short (compact 5); 1440 MAP-a stands all five full.

Live pictures: `capture/shots/hkico-<w>x<h>-<lang>-<tag>.png` (g5 = final code for the wide views; g6 = final code after the
mesa change, which only touches a tall stage, aspect < 1.3) and `capture/shots/kit-<group>-<w>-<lang>-kit5.png`.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| MAP course map (3D) | 1920×1080 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1920x1080-en-g5.png` | Signs 2 and 4 stand close to the stage's top edge (about 10 px). Pong on the sand boat is small at the yard (the mock's Pong is small too). The ripples are stronger lines than the mock's soft ones. An orange mesa corner cuts in at the top right. This account has nothing done, so the done tick shows only on the kit page. Place cards below the fold (bar in view). | 90 |
| MAP course map (3D) | 1920×1080 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1920x1080-th-g5.png` | Same as EN. Thai signs whole on 3 lines, no clipped tone marks; "ดูทั้งแผนที่" pill and the pause button on one row. | 90 |
| MAP course map (3D) | 1440×900 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1440x900-en-g5.png` | The Camp sign's right edge sits over the supply tent island's left edge; sign 5's left edge over the workshop island's right edge (signs over islands, never over signs). Pong small. Bar in view, cards below. | 90 |
| MAP course map (3D) | 1440×900 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1440x900-th-g5.png` | As EN; the Thai Camp sign is wider, so it covers a little more of the tent island. Thai text whole. | 90 |
| MAP course map (3D) | 1366×768 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1366x768-en-g5.png` | Three signs stand short (number + place) where full ones would meet; the mock shows all five full (it has more room). Circled sign 5 and Oasis full. Mesa blobs cut at the left and right edges. Bar in view. | 90 |
| MAP course map (3D) | 1366×768 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1366x768-th-g5.png` | Same short signs as EN; sign 2 short, circled 5 and Oasis full. Sarabun loaded. Bar in view. | 90 |
| MAP course map (3D) | 768×1024 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-768x1024-en-g6.png` | Compact signs on a tablet (the bar says the circled topic). Sign 5 stands over the top of its own yard island, so the island and Pong peek out under it. The toolbar wraps under the title. Mesas now smaller (were the biggest shapes in g5). Bar and both buttons in view. | 90 |
| MAP course map (3D) | 768×1024 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-768x1024-th-g6.png` | As EN. Thai compact signs on one line each. | 90 |
| MAP course map (3D) | 375×812 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-375x812-en-g6.png` | The Set off bar, sign 5 and the yard are below the fold on open (the stage is 525 px tall so each island has its own row); the student scrolls once. "Whole map" pill hidden on the phone (it is only a label until a ride). Signs compact and clear. | 90 |
| MAP course map (3D) | 375×812 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-375x812-th-g6.png` | As EN; the bottom nav's Thai labels wrap to 2 lines (shell, not MAP). | 90 |
| Kit MAP-a (2D map frame) | 1440 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-1440-en-kit5.png` | Closest to the mock: done ticks, circled Oasis, dashed ahead, locked yard, Pong pill on the trail, bar + cards. The "Pong is here" pill sits just under the Oasis sign's corner (touching distance, not over it). Supply tent topic wraps to 2 lines. | 92 |
| Kit MAP-a (2D map frame) | 1440 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-1440-th-kit5.png` | As EN; Thai "ลิสต์ ทูเพิล ดิกชันนารี และ / เซต" breaks before the last word. | 91 |
| Kit MAP-a (2D map frame) | 375 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-375-en-kit5.png` | Zigzag down, compact signs, Pong (picture only) on the Oasis island under its sign; the Workshop sign starts about 10 px right of Pong's face. "Sand-boat yard" wraps to 2 lines. Bar buttons full width. | 90 |
| Kit MAP-a (2D map frame) | 375 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-375-th-kit5.png` | As EN; Pong visible under sign 3 and clear of it. | 90 |

Lowest view: 90 (all 3D app views and the phone kit view). No averaging.

Code checks (100% needed):
- `npx tsc --noEmit` (platform): exit 0.
- `packages/ui` vitest: 228 / 228.
- `apps/web` vitest `src/features/student/chart src/features/student/expedition src/dev`: 165 / 165.
- Impeccable detector, static (`DesertMap.tsx`, `desert-map.css`, `map.tsx`, `map.css`, `kitPage.tsx`, `kit-page.css`):
  `detector-g5.txt`, no MAP finding. Detector on the running kit page (`detector-kit-{en,th}-g5.txt`): see critique.md;
  the only MAP-owned flag is the 2D sand ripples (repeating-radial-gradient), kept on purpose (the mock's ripples).
- Tokens only in map.css and desert-map.css (unit tests: no raw colour). Thai line height 1.5 or more in map.css (test).

Not checked:
- The app's own 2D fallback (lite device, calm motion, failed scene) is not captured: look.mjs has no reduced-motion mode.
  It uses the same kit pieces (MapTrail, YouAreHere, MapStop) checked on the kit page groups MAP-a and MAP-f.
- The Set off ride (Pong sails to the circled place, then its lessons open) is not on a picture; the 4 s arrival fallback
  is in a unit test only.
- The signed-in app page cannot be scanned by the detector by URL (it cannot sign in); only the kit page is scanned live.
- The courses list's sea map (`courses-*` pictures) is the old look and is not part of MAP; not scored.
- Keyboard order and screen reader text were not run with a screen reader; the buttons are native and their names come
  from i18n (unit tests read the markup).
