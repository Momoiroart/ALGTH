# MAP · HKICO desert map + all-courses sea · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-15, round 2)

> SUPERSEDED for the current MAP repairs on `claude/t1-map-fix` (base `bcb67faf`). The pictures, measurements and scores below belong to the earlier candidate rejected in `gate-MAP-fc9a7c4b.md`. They do not verify the current working tree. See `repair-checks.md` for current results and blocked evidence. No final visual PASS or HANDOFF.

Design file: `design.md` "Lantern Isles" (Impeccable hook on in this worktree). Mode: Operate (pick a place or a course,
set off) with the 3D desert and the 3D sea as the Experience part. Targets (PLAN_NOW sec MAP):
- HKICO course map: `docs/plan/pictures/mock/hk-map.png` (PC 1200; no tablet or phone mock).
- All-courses sea: `docs/plan/pictures/built/s-courses-sea-old.png` (the original sea, "keep and make better"; there is no
  picture of the redesigned sea and none on the phone). Not this: `built/s-course-py-new.png` (a plain list).
Score sheet: `score-sheet.md` (40 app views: 2 maps x 5 sizes x EN/TH x 3D and 2D, + 8 kit views), all opened in this
session on the final code.

## What MAP is (plan match)
- **HKICO course map (part 1):** an HKICO course opens on Pong's desert map, in view on open (no scroll at 1920 / 1440 /
  1366 / 768): title + hint, the "whole map" pill and pause, the stage, the Set off bar for the circled place, then the
  place cards. Same order as the mock. One sign per place on its island: number, place, topic, "n of m done"; state in
  words and by shape (done tick, circled "you are here", ahead, locked padlock). Set off rides Pong's sand boat there (3D).
- **All-courses sea (part 2):** the original sea of islands, kept and redesigned with the same kit pieces: one MapStop
  sign per course on its own islands (the three HKICO courses as three places on one desert island), the Set sail / Set
  off bar for the circled course with its one next lesson beside it, and a row of course cards, each with a direct link to
  its modules. Set sail sails the boat (Pong rides for an HKICO course) and opens that course's map on arrival. **No
  list.** In view on open at 1920 / 1440 / 1366 / 768 (map + bar); on the phone the map fills the view and the bar is one
  scroll down.
- Lite device, calm motion or a failed scene: both maps stay maps, in 2D (each place's / course's own Blender island
  picture on sand or calm water, the dotted trail, Pong's "you are here"); Set off opens at once.
- Presentation only: access, progress and grading come from the existing models (expeditionModel, courseMapModel).

## Critique (what is still off; written first)
1. Pong is small on the 3D stages at every PC size (the mock's boat is small too, but the mock's Pong reads at a glance).
2. Desert 1920: the signs stand high above their islands (signs 2 and 4 about 10 px under the stage's top edge); an orange
   mesa corner cuts in at the top right.
3. Desert 1440: the Camp sign stands beside the Supply tent island, and sign 5 sits over the edge of the next island
   (never over another sign: overlaps 0).
4. Desert 1366: some signs stand short (number + place); the Set off bar says the circled one's topic.
5. Sea 1440 / 1366: one or two course signs stand short at the HKICO island (three courses on one island, close).
6. Sea (fixed this round): the courses-sea sand island is framed whole at every size (scene frameView `padHalf`; at 768
   it was cut by the stage's bottom-left edge), and its two front signs lean outward on their tails so the HKICO Python
   workshop at the back shows between them (it was hidden behind signs 5 and 6 at 1920 / 1440 / 768; unit test). A sign
   with another course's islands just above its own leans away from them (at 1366 the circled HKICO Python sign stood
   over Luau Lab's islands; unit test). The front sand signs' tails now stand on their island's outer shoulder (0.3 x
   island width), and the back stop's island core is a keep-clear place no other sign may cover (kit `shortStops keep`;
   unit test): at 768 the workshop now shows whole (sign 6 is a pin, sign 5 short). Still off: at 1366 sign 5 is a pin
   (number only; the cards and the bar name it) and the circled sign 4 (in order, never moved) covers most of Luau Lab's
   lower island; at 1440 sign 4's left edge touches it. The HKICO desert at 768 / 375 frames more sand below.
7. Phone (both maps): the Set off / Set sail bar is below the map (desert: one scroll; sea: the stage is now 675 px
   tall at 375, so about two scrolls); the bottom nav covers the stage's foot.
8. Phone sea (fixed this round): a stage under 500 px wide shows the sea in 2D (the 3D sea stood six courses' islands
   small in the middle, signs on long posts and pins); each course has its own island picture and a short sign
   (unit test). The 2D phone sea is the phone's default; `-sea` and `-flat` at 375 are the same view.
9. Lesson counts on the course signs come from the shared local DB at capture time (one earlier TH 1920 capture said
   57 for POSN Python; the current one says 51). Presentation only: no MAP code counts lessons.
10. The 3D sand ripples are stronger lines than the mock's soft ones; the 2D sand ripples are a repeating gradient
    (detector flag, kept: the mock has ripples).
11. Nothing is done on the capture account, so done ticks show only on the kit pictures (MAP-a, MAP-b).
12. Motion (the ride, the sail, the camera, signs settling) is stills only.
13. 2D tall maps (fixed this round): the last island now stands its half-height above the stage's foot (fallbackPoints
    `foot`, unit test); flat 768 desert: the yard island is whole. Flat 375: sign 5, the yard and the bar are below the
    fold on open (one scroll), as in 3D.
14. Phone / tablet 2D sea (fixed this round): six courses on the phone stage stood 57 px apart, each sign over the island
    before it. Now the phone sea stage is taller (`course-sea.css`: clamp(560px, 180vw, 720px); 675 px at 375), the first
    island stands just under its sign (fallbackPoints `top`, unit test), and on a tall stage an island is at most 0.9 x the
    gap to the next island in its column (CourseChart): at 768 the six 163 px islands overlapped down each column, now they
    stand apart with the signs in the gaps. Still off: at 375 sign 2 just touches island 1's right edge.

## UI/UX Pro Max checklist (built screens)
- **Accessibility:** signs and cards are native `<button>`s with `aria-pressed` for the circled place / course; each
  sign's name is "state. topic. n of m done" from i18n; the 3D canvas and the 2D picture layer are aria-hidden (signs and
  cards carry everything); every course card has a plain link to that course's modules (no voyage needed); camera
  buttons named; the toolbar pill is a button only during a ride (a label otherwise).
- **Touch (CSS min-heights):** signs 48 px (short ones and pins too), Set off 48, cards 72, toolbar pill buttons 48.
- **Colour not alone:** done = tick + words, here = circled + "you are here" words, ahead = dashed, locked = padlock +
  words.
- **Style:** tokens only (tests: no hex in map.css, desert-map.css, course-sea.css); a lifted sign's post uses the
  `--radius-chip` token and the kit colours.
- **Layout:** overflowX 0 and no sign clipped by the stage at all 40 app views; no sign covers another (overlaps [] at all
  40 views); the "Pong is here" pill never covers a sign (shows the face only when crowded; checked in look.mjs as
  "here xN" overlaps, [] at all views). Kit groups 0 overlaps at 1440 and 375, EN and TH.
- **Type:** Thai line height >= 1.5 in map.css (test); Sarabun on every TH picture; signs wrap, never cut.
- **Motion:** the ride, the sail and the camera stop on pause and on calm motion (2D map, no ride); a ride or a sail that
  never reports its arrival still opens the next page after 4 s (tests).
- **Not checked:** screen reader, keyboard-only run, the ride / sail as a clip, dark theme.

## Impeccable detector
- Static scan, 10 MAP files (`detector-r2.txt`: DesertMap.tsx, desert-map.css, course-sea.css, CourseChart.tsx, map.tsx,
  map.css, kitPage.tsx, kit-page.css, StudentHome.tsx, scene.ts): 0 anti-patterns (regex rules only, as the tool says).
  4 advisory notes: literal colours in scene.ts (3D materials: lamp #ffe8a6 and boat #667f85 from before MAP, the new mesa
  #c98f55, post wood #6b4a2c). Three.js materials take colours, not CSS tokens; kept.
- Running kit page (`detector-kit-en-r2.txt`, `detector-kit-th-r2.txt`): nested-cards 52 (the kit page's showcase frames
  around every piece, not a product screen), shape-assembled-illustration 5 and bounce-easing 2 (other kit groups, not
  MAP files), straggler 2 EN / 6 TH and line-length 2 EN (kit page captions), cream-palette 1 (the Sunlit Paper token,
  design.md), repeating-stripes-gradient 1 (the 2D sand ripples, kept; critique 10). Same as round 1: no new flag.
- The signed-in app page cannot be scanned by URL (the detector cannot sign in).

## Code checks
- `npx tsc --noEmit` (platform): exit 0.
- `packages/ui` vitest: 241/241.
- `apps/web` vitest `src/features/student/chart src/features/student/expedition src/dev src/features/student/navLabels.test.ts`:
  178/178.

## Craft tool output
- Blender MCP: the five desert place islands → `chart/assets/desert-map-r1/place-*.webp` (round 1); the sea's course
  islands (meadow and the other island looks) rendered the same way → `chart/assets/sea-map-r1/island-*.webp`, with
  `platform/art/sea-map-r1/provenance.json` (own Blender work, rows per file). Used by the 2D sea and the cards.
- Playwright capture: `capture/look.mjs` (signed in as demo.qa.c05; tag `sea` = real GPU, the 3D maps; tag `flat` =
  reduced motion, the 2D maps; every write held, `blocked: []`; facts: overflowX / clipped / overlaps incl. the here
  pill / stage) → `capture/shots/{courses,hkico}-<w>x<h>-<lang>-{sea,flat}.png` + `facts-*.json`; `capture/kit.mjs`
  (overlaps / compact / lifted / pins / broken images / overflow per group) → `capture/shots/kit-*-kit6.png` +
  `kit-facts-*-kit6.json`.

## Kit pieces used
`MapFrame` (sand and sea ground), `MapStop` (+ `stopAlign`, `useShortStops` / `shortStops`: short signs, leans, lift on a
post, neighbour re-lean with lift, pin; `keep` / `KeepClear`: places no other sign may cover), `MapTrail`, `YouAreHere` (face only when its pill would meet a sign: `coversAny`; steps sideways off a sign: `nudgeClear`;
measures again when the signs or the stage settle),
`SetOffBar` (+ `extra` slot for the next lesson), `PlaceCard` (+ `after` slot for the course link), `PlaceCardRow`; kit
page groups MAP-a to MAP-f (MAP-b also crowded: short, lifted, pin).
