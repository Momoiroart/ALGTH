# MAP · HKICO desert map + all-courses sea · builder self-score, round 2 (Claude, 2026-11-15 07:20)

> SUPERSEDED: these are earlier-candidate scores, not scores for the current MAP repair working tree on `claude/t1-map-fix`. Relief rejected that candidate. No final repair pictures have been captured or opened; every current view is UNSCORED and blocks HANDOFF. See `repair-checks.md`.

Rule 11 / rule 25 gate 1, for the whole of MAP (part 1 the HKICO desert map, part 2 the all-courses sea). The scorer
(Claude) opened BOTH pictures of every row below in this session, on the final code (last change: the phone sea stage,
fallbackPoints `top` and the tablet island cap; the 375 and 768 2D views and the kit were captured again after it).

Pass marks:
- HKICO course map and the kit: the Owner-approved mock `docs/plan/pictures/mock/hk-map.png` (PC 1200).
- All-courses sea: `docs/plan/pictures/built/s-courses-sea-old.png` (PLAN_NOW sec MAP: the original sea, "keep and make
  better"; there is no picture of the redesigned sea). Scored on: still a sea of islands, one sign per course in the kit's
  words and shapes, Set sail bar + one next lesson, course cards, no list, in view on open.
- No tablet or phone mock exists, so 768 and 375 are scored against the same pictures: same parts, same order, fitted.

Account `demo.qa.c05` (Student login), `capture/look.mjs <w> <h> <lang> 5175 <sea|flat>`: `sea` = real GPU (the 3D maps),
`flat` = reduced motion (the 2D maps). Every database write in every run was held: `blocked: []`. Fonts awaited.

Measured on every app picture (`capture/shots/facts-<w>x<h>-<lang>-<tag>.json`, both maps):
- overflowX 0, wide [], clipped [] (no sign cut by the stage), overlaps [] (no sign over another; incl. the "Pong is here"
  pill) at all 40 views.
- Set off / Set sail bar fully in view on open at 1920, 1440, 1366 and 768 (stage bottom 666 px at 1366×768, 798 at
  1440×900, 862 at 768×1024). On the phone it is below the fold: desert stage 525 px, sea stage 675 px (critique 7).
- Signs (full / short / pin) per view are listed in each facts file; the short ones are named in the rows.

Measured on every kit picture (`capture/shots/kit-facts-<w>-<lang>-kit6.json`): overlaps 0, brokenImages 0, overflowX 0
in every MAP group at 1440 and 375, EN and TH; MAP-a at 375 stands all 5 signs short; MAP-b crowded: 4 short, 1 lifted,
1 pin.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| HKICO map (3D) | 1920×1080 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1920x1080-en-sea.png` | All five signs full, in the mock's order and states. Signs 2 and 4 stand close to the stage's top edge. Pong on the sand boat is small. Ripples stronger lines than the mock's. An orange mesa corner at the top right. Cards below the fold (bar in view). | 90 |
| HKICO map (3D) | 1920×1080 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1920x1080-th-sea.png` | As EN; Thai signs whole, Sarabun, no clipped tone marks. | 90 |
| HKICO map (3D) | 1440×900 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1440x900-en-sea.png` | All signs full. Mesa corner at the top right. Pong small on the yard. Sign 2 high near the top edge. The Camp sign's edge over the tent island (never over a sign). Bar in view. | 90 |
| HKICO map (3D) | 1440×900 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1440x900-th-sea.png` | As EN; the Thai signs are wider, so they cover a little more island. | 90 |
| HKICO map (3D) | 1366×768 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1366x768-en-sea.png` | Signs 2 and 4 short (number + place), 1, 3, 5 full; the mock shows all five full. Mesa blobs cut at the left and right edges. Bar in view. | 90 |
| HKICO map (3D) | 1366×768 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1366x768-th-sea.png` | Signs 1, 2 and 4 short; circled and 5 full. Same mesas. Bar in view. | 90 |
| HKICO map (3D) | 768×1024 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-768x1024-en-sea.png` | Zigzag with all signs short (the bar names the circled topic); rocks round the islands. The yard at the bottom with sign 5 over its top, so Pong peeks out under it. Toolbar wraps under the title. Bar in view. | 90 |
| HKICO map (3D) | 768×1024 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-768x1024-th-sea.png` | As EN; Thai short signs on one line each. | 90 |
| HKICO map (3D) | 375×812 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-375x812-en-sea.png` | All short and clear. The yard, sign 5 and the Set off bar are below the fold on open (one scroll). The bottom nav covers the stage's foot. | 90 |
| HKICO map (3D) | 375×812 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-375x812-th-sea.png` | As EN; the bottom nav's Thai labels wrap to 2 lines (shell, not MAP). | 90 |
| HKICO map (2D) | 1920×1080 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1920x1080-en-flat.png` | Closest to the mock's layout: the five place pictures on sand, wave left to right, all signs full, dotted trail, Pong pill on the trail. Sand ripples are a repeating gradient (a little busy). Lots of open sand above the low row. | 90 |
| HKICO map (2D) | 1920×1080 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1920x1080-th-flat.png` | As EN; Thai signs whole. | 90 |
| HKICO map (2D) | 1440×900 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1440x900-en-flat.png` | Sign 4 short where a full one would meet sign 5; the rest full. Ripples as above. Bar in view. | 90 |
| HKICO map (2D) | 1440×900 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1440x900-th-flat.png` | Sign 2 short and lifted 54 px on a post, sign 4 short; the post reads as a sign stand but is a second shape to learn. | 90 |
| HKICO map (2D) | 1366×768 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1366x768-en-flat.png` | Signs 1 and 2 short, sign 4 a pin (number only; the card and bar name it). Low stage (359 px). Bar in view. | 90 |
| HKICO map (2D) | 1366×768 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-1366x768-th-flat.png` | Signs 1, 2 and 4 short; circled 3 and 5 full. Bar in view. | 90 |
| HKICO map (2D) | 768×1024 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-768x1024-en-flat.png` | Zigzag down, all short, every island whole (the yard included). Trail dots heavy. Bar in view. | 91 |
| HKICO map (2D) | 768×1024 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-768x1024-th-flat.png` | As EN. | 91 |
| HKICO map (2D) | 375×812 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-375x812-en-flat.png` | All short. Sign 5 sits at the fold; the yard and the bar one scroll down. Trail dots thick. | 90 |
| HKICO map (2D) | 375×812 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/hkico-375x812-th-flat.png` | As EN; circled sign 5 at the fold. | 90 |
| Courses sea (3D) | 1920×1080 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1920x1080-en-sea.png` | Still the sea of islands, now with kit signs, the Set sail bar and cards (no list). Sign 5 short at the sand island (three HKICO courses close together). Course islands small; much empty water at the right. Pong small. | 90 |
| Courses sea (3D) | 1920×1080 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1920x1080-th-sea.png` | As EN; Thai signs whole. | 90 |
| Courses sea (3D) | 1440×900 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1440x900-en-sea.png` | The sand island carries signs 4, 5 (short) and 6; the workshop shows between the leaning front signs. Course islands small, empty water at the right; Pong not readable at a glance. Sign 4's left edge touches Luau Lab's island. Bar in view. | 90 |
| Courses sea (3D) | 1440×900 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1440x900-th-sea.png` | As EN. | 90 |
| Courses sea (3D) | 1366×768 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1366x768-en-sea.png` | Sign 5 a pin; the circled sign 4 (in order, never moved) covers most of Luau Lab's lower island. Islands small. Bar in view. | 90 |
| Courses sea (3D) | 1366×768 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1366x768-th-sea.png` | As EN. | 90 |
| Courses sea (3D) | 768×1024 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-768x1024-en-sea.png` | All short; sign 2 lifted 58 px on a long post; sign 6 a pin. The sand island is whole, the workshop shows. Small course islands. Bar in view. | 90 |
| Courses sea (3D) | 768×1024 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-768x1024-th-sea.png` | As EN. | 90 |
| Courses sea (2D, phone default) | 375×812 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-375x812-en-sea.png` | The phone shows the 2D sea (same view as `-flat`): six course islands about 100 px apart, short signs in the gaps. Sign 2 just touches island 1's right edge. The bar is about two scrolls down; the bottom nav covers the stage's foot. | 91 |
| Courses sea (2D, phone default) | 375×812 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-375x812-th-sea.png` | As EN. | 91 |
| Courses sea (2D) | 1920×1080 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1920x1080-en-flat.png` | Six course pictures on calm water in a wave, all signs full, trail and Pong pill. Calmer than the 3D sea; the water is plain. | 90 |
| Courses sea (2D) | 1920×1080 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1920x1080-th-flat.png` | As EN. | 90 |
| Courses sea (2D) | 1440×900 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1440x900-en-flat.png` | All six full, close together in the wave; plain water. Bar in view. | 90 |
| Courses sea (2D) | 1440×900 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1440x900-th-flat.png` | As EN. | 90 |
| Courses sea (2D) | 1366×768 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1366x768-en-flat.png` | Sign 5 short, the rest full; low stage (405 px). Bar in view. | 90 |
| Courses sea (2D) | 1366×768 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-1366x768-th-flat.png` | As EN. | 90 |
| Courses sea (2D) | 768×1024 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-768x1024-en-flat.png` | Islands now stand apart (they overlapped down each column), signs in the gaps, the Pong pill on the workshop island. Bar in view. | 91 |
| Courses sea (2D) | 768×1024 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-768x1024-th-flat.png` | As EN (stage 581 px). | 91 |
| Courses sea (2D) | 375×812 | EN | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-375x812-en-flat.png` | As the phone `-sea` row. | 91 |
| Courses sea (2D) | 375×812 | TH | `docs/plan/pictures/built/s-courses-sea-old.png` | `capture/shots/courses-375x812-th-flat.png` | As the phone `-sea` row. | 91 |
| Kit MAP-a (map frame) | 1440 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-1440-en-kit6.png` | Matches the mock layout: done ticks, the circled Oasis, the "Pong is here" pill, the locked yard, bar and cards row. Supply tent topic wraps to 2 lines. | 92 |
| Kit MAP-a (map frame) | 1440 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-1440-th-kit6.png` | As EN; the Thai supply tent topic wraps to 2 lines. | 92 |
| Kit MAP-a (map frame) | 375 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-375-en-kit6.png` | Zigzag down, short signs, Pong's face ring on the Oasis island under its sign; the Workshop sign starts just right of Pong's ring. "Sand-boat yard" wraps to 2 lines. Bar buttons full width. | 91 |
| Kit MAP-a (map frame) | 375 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapa-375-th-kit6.png` | As EN; the Thai yard sign fits one line. Card title wraps to 3 lines. | 91 |
| Kit MAP-b crowded (place sign) | 1440 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapb-crowded-1440-en-kit6.png` | A short done sign, the circled Oasis, pin "4", the locked short yard; "Show full signs" toggle. Signs only (no islands), as a piece demo. | 92 |
| Kit MAP-b crowded (place sign) | 1440 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapb-crowded-1440-th-kit6.png` | As EN. | 92 |
| Kit MAP-b crowded (place sign) | 375 | EN | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapb-crowded-375-en-kit6.png` | Same four states stacked down the narrow sand; the pin "4" has a dashed ring (ahead). Lots of empty sand between signs. | 91 |
| Kit MAP-b crowded (place sign) | 375 | TH | `docs/plan/pictures/mock/hk-map.png` | `capture/shots/kit-mapb-crowded-375-th-kit6.png` | As EN; Thai caption wraps to 5 lines. | 91 |

Lowest view: 90 (most 3D views at every size, and the PC 2D views). No averaging.

Code checks (100% needed):
- `npx tsc --noEmit` (platform): exit 0.
- `packages/ui` vitest: 241 / 241.
- `apps/web` vitest `src/features/student/chart src/features/student/expedition src/dev src/features/student/navLabels.test.ts`:
  178 / 178.
- Impeccable detector: `detector-r2.txt` (static, 10 MAP files: 0 anti-patterns) and `detector-kit-{en,th}-r2.txt` (running
  kit page; see critique.md "Impeccable detector").
- Tokens only in map.css, desert-map.css and course-sea.css (unit tests: no raw colour). Thai line height >= 1.5 (test).

Not checked:
- Screen reader and a keyboard-only run (buttons are native, names from i18n; unit tests read the markup).
- The ride / sail as a clip (stills only; the 4 s arrival fallback is in a unit test).
- Dark theme.
- The signed-in app page cannot be scanned by the detector by URL (it cannot sign in); only the kit page is scanned live.
