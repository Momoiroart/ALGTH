# MAP · HKICO desert course map · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-15, round 1)

Design file: `design.md` "Lantern Isles" (Impeccable hook on in this worktree). Mode: Operate (pick a place, set off) with
the 3D desert as the Experience part. Target: `docs/plan/pictures/mock/hk-map.png` (PC 1200; no tablet or phone mock).
Score sheet: `score-sheet.md` (10 app views + 4 kit views, all opened in this session on the final code).

## What MAP is (plan match)
- An HKICO course opens on Pong's desert map, in view on open (no scroll at 1920 / 1440 / 1366 / 768): title + hint, the
  "whole map" pill and pause, the stage, the Set off bar for the circled place, then the place cards. Same order as the mock.
- One sign per place on its island: number, place, topic, "n of m done"; state in words and by shape (done tick, circled
  "you are here", ahead, locked padlock). Tap a sign or a card to circle it; Set off rides Pong's sand boat there (3D) and
  opens that place's lessons under the map. The next lesson link sits beside Set off.
- Lite device, calm motion or a failed scene: the same map in 2D (the islands' own Blender pictures on sand, the dotted
  trail, Pong's "you are here"), Set off opens the lessons at once.
- Presentation only: access, progress and grading come from the existing model (expeditionModel), untouched.

## Critique (what is still off; written first)
1. Pong is small on the stage at every PC size (the mock's boat is small too, but the mock's Pong reads at a glance).
2. 1920: signs 2 and 4 stand about 10 px under the stage's top edge (headroom rule holds them in, but it is tight).
3. 1440: the Camp sign and sign 5 sit over the edge of the next island (never over another sign: `overlaps 0`).
4. 1366: three signs stand short (number + place); the Set off bar says the circled one's topic. The mock has more room.
5. 768: compact signs; sign 5 sits over the top of its own yard island, so Pong there peeks out under it.
6. 375: the Set off bar, sign 5 and the yard are below the fold on open; the bottom nav covers the stage's foot. The phone
   stage is 525 px tall on purpose (one island per row, so no two signs share a row).
7. The 3D sand ripples are stronger lines than the mock's soft ones; the 2D fallback ripples are a repeating gradient
   (detector flag, kept: the mock has ripples).
8. Nothing is done on the capture account, so the done tick is only on the kit page pictures (MAP-a), not the app pictures.
9. Motion (the ride, the camera, the signs settling) is stills only.

## UI/UX Pro Max checklist (built screen)
- **Accessibility:** signs and cards are native `<button>`s with `aria-pressed` for the circled place; each sign's name is
  "state. topic. n of m done" from i18n; the 3D canvas and the 2D picture layer are aria-hidden (the signs and cards carry
  everything); camera buttons are named; the toolbar pill is a button only during a ride (a label otherwise).
- **Touch (CSS min-heights):** signs 48 px (compact ones too), Set off 48, place cards 72, toolbar pill buttons 48 (the
  static label 40, not a button). The next lesson link and the camera buttons keep their existing styles: not re-measured.
- **Colour not alone:** done = tick + words, here = circled + "you are here" words, ahead = plain, locked = padlock + dashed
  island + words.
- **Style:** tokens only (map.test / desertMap.test: no hex in map.css or desert-map.css).
- **Layout:** overflowX 0, no element wider than the screen, no sign clipped by the stage at all 10 app views; kit groups
  0 overlaps at 1440 and 375 (score sheet).
- **Type:** Thai line height ≥ 1.5 in map.css (test); Sarabun loaded on every TH picture; signs wrap, never cut.
- **Motion:** the ride and the camera stop on pause and on calm motion (2D map, no ride); a ride that never reports its
  arrival still opens the lessons after 4 s (test).
- **Not checked:** screen reader, keyboard-only run, the ride as a clip, the app's own 2D fallback (only the kit's), dark
  theme.

## Impeccable detector
- Static scan, 6 MAP files (`detector-g5.txt`): 0 findings (regex rules only, as the tool says).
- Running kit page, whole page (`detector-kit-en-g5.txt`, `detector-kit-th-g5.txt`): nested-cards 52 (the kit page's
  showcase frames around every piece, not a product screen), shape-assembled-illustration 5 and bounce-easing 2 (other kit
  groups, not MAP files), straggler 2 EN / 6 TH and line-length 2 EN (kit page captions), cream-palette 1 (the Sunlit Paper
  token, design.md), repeating-stripes-gradient 1 (MAP's 2D sand ripples, kept on purpose; see critique 7).
- The signed-in app page cannot be scanned by URL (the detector cannot sign in).

## Code checks
- `npx tsc --noEmit` (platform): exit 0 (after the last change).
- `packages/ui` vitest: 228/228. `apps/web` vitest chart + expedition + dev: 165/165 (after the last change).

## Craft tool output
- Blender MCP: the five place islands (camp, tent, oasis, workshop, yard) rendered from the map's Blender model to
  `assets/desert-map-r1/place-*.webp` (provenance.json rows); the 3D desert uses the same models.
- Playwright capture: `capture/look.mjs` (signed in as demo.qa.c05, every write held, facts: overflowX / wide / clipped /
  blocked / stage height) → `capture/shots/hkico-*.png`; `capture/kit.mjs` (overlaps / broken images / overflow per group)
  → `capture/shots/kit-*.png` + `kit-facts-*.json`.

## Kit pieces used
`MapFrame`, `MapStop` (+ `stopAlign`, `useShortStops` / `shortStops`), `MapTrail`, `YouAreHere`, `SetOffBar`, `PlaceCard`,
`PlaceCardRow`; kit page group MAP-a to MAP-f.
