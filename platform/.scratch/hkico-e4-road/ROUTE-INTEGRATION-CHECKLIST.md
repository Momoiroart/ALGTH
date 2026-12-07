# HKICO E4 → learner-route integration checklist (light prep for the mount ticket)

Source of truth: `exam/hkico-e4-three-paths` at `0dededf9` (8/8 harness passes, five stills written). Nothing here is
wired yet: the route, its guard and the entry link are all still to be added on the mount branch.

## 1. Mount seam
- **New student route** in `platform/apps/web/src/PlatformApp.tsx` `Routes`:
  `path="/learn/hkico-road"` → `<RoleGate roles={['student']}><ScholarsRoadPage/></RoleGate>` (lazy import, like the other
  heavy student pages).
- **Page component** (new, thin): `ScholarsRoadPage.tsx` loads the course map with the existing `useCourseMap` /
  `courseSelection` helpers, builds `papers` from `@algorithmics/posn/catalog` `restrictedPapers` (slug, set, marked —
  never question text), passes the best scores it already can read from `get_test_state`, and renders
  `<ScholarsRoad papers={...} completed={...} best={...} locale={auth.locale}
  onOpenPaper={lessonId => navigate('/learn/lesson/' + lessonId + (classId ? '?class=' + classId : ''))}
  onClose={() => navigate(-1)} />`.
- **Do not** mount `ScholarsRoad` inside `LessonPage` or the restricted player: keeping it a sibling route leaves the
  exam-taking surface byte-identical (E1/E3 evidence stays valid).
- **Entry link**: the HKICO course page's primary action (`HkicoExpedition` / course header) links to `/learn/hkico-road`;
  the Lobby HKICO island keeps its current destination until the route is approved.
- **3D stage mount**: `ScholarsRoadStage` renders on the map page only (lazy `roadStage.ts`); its still fallback is the
  shipped `hkico-road-still-<gate>.webp`. Never mount it in `/learn/lesson/:lessonId`.

## 2. Route guard
- `RoleGate roles={['student']}` gives auth + onboarding + password-change gating exactly like the other student routes.
- Paper access stays **server-side**: `/learn/lesson/:lessonId` keeps `restrictedClass` and the Edge
  `restricted-lesson` / RPC authorization; SET 6–7 must still resolve their class path (`f1800000-…-0006/0007`,
  version `hkico-sc-supplied-2026-11-v1`), and the nine pack stays class-free (`hkico-papers-2026-12-v1`).
- No new query parameter may bypass a class check; the road page passes only the existing `class` param through.

## 3. Cases to verify on the mount branch (heavy slot)
| Case | Expected |
|---|---|
| TH | Course name เส้นทางสอบหลวง, gate/lantern words, tour copy all Thai |
| EN | "The Scholar's Road", same layout, no Thai leakage except names |
| Full (WebGL) | `data-mode=3d`, one canvas, ≥30 FPS idle on the real GPU, five gates focusable |
| Lite | `data-mode=still`, painted gate still + particles, zero canvases |
| Reduced motion | `data-mode=still` (or frozen 3D), no animation, same stills |
| No-WebGL | `data-mode=still` after the scene fails, no page error, no blank panel |

## 4. Skip + cleanup (actual learner interaction, not the harness)
- Course tour (4 steps) and the four first-meeting tours: Skip closes at once, seen bit written once per learner and
  module, Back/reload never replays it; tours never cover the question text.
- Mid-cutscene: the Skip control ends the dolly immediately; leaving the route (Back, lesson open, tab close) disposes the
  renderer, stops the loop, aborts model fetches, removes the canvas. The harness proves `__unmount` cleanup only — the
  real Skip button must be clicked here.
- Opening a paper mid-tour must not leave a dialog over the player.

## 5. Panel framing to inspect
- The harness gave the stage the full viewport; the learner route sets its own panel height. Check 1440x900, 1366x768 and
  390x844: the gate is whole (no roof/wall cut at the panel edge), the road and title stay inside, no horizontal scroll.
- `ScholarsRoad` map cards: 3 path tabs, 5 scratch stops (2 special), Blockly 3, Python 3, royal hall row.
- **d6 roof overlap**: in live 3D the focus keeps later gates visible (`index >= focus`), so the qilin head can peek over
  an earlier roof (seen in harness `full-th-gate-2.png`). Decide on the mount branch: accept as depth, shrink the d6
  model, or fade later gates at distance; capture isolation is not the runtime answer.
- Still path: confirm `hkico-road-still-*.webp` are the ones served in the built app (hashes in
  `.scratch/hkico-e4-road/STILLS-SHA256.md`).

## 6. Out of scope for the mount ticket
Exam questions/keys/grading, DB/migrations, Preview/Tester, push/deploy, the Lobby banner. E1 `38a863a3`, E3 `9d6939fd`,
migration fix `1ee49316` and CP0 stay untouched.
