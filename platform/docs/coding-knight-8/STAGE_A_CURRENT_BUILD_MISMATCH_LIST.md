# Stage A — Current-Build Mismatch List

**Task:** CK8-STAGE-AB-20261202 · **Date:** 2 December 2026 · **Author:** Relief
**Scope:** Source-level causes only. No product code was changed in this pass.

## 1. World identity mismatch

| Item | Evidence | Consequence |
|---|---|---|
| Only three knight world identities exist (knight/beacon/meadow) for eight reference environments | `assets/assetRegistry.ts` `KNIGHT_WORLD_REGISTRY` (3 entries) | Circuit, meadow, cave, forest, volcano, frost, castle and dragon collapse into three generic islands. This is the central mismatch the Owner reported. |
| Lobby always requests the `knight` cluster for every CK lesson | `chart/ModuleIslandScene.tsx:17-20` (`lobbyIslandFallback` returns `{cluster:['knight']}` when knight) | Selecting Worlds 2–3 does not reliably change the scene to their own world. |
| World title comes from narrative keys, not the eight reference worlds | `assetRegistry.ts:23-26`, `i18n/student.en.ts` `knightWorldTitles` | Only World 1–3 titles exist; Worlds 4–8 have no identity at all. |

## 2. Lobby 3D causes

| Symptom | Evidence | Cause |
|---|---|---|
| Giant/blurred lone prop instead of whole island | `ModuleIslandScene.tsx:35` `fallback` includes `prefs.lite`, reduced motion and `failed`; `:65` renders `.module-story-illustration` | When WebGL or prefs route to fallback the poster is the only content, and the fallback composition scales the single picture. |
| Pause visible while static | `ModuleIslandScene.tsx:70` (tools block) — previously guarded only by Lite/reduced | A static fallback could still show scene controls. |
| No continuous motion in captured state | `scene.ts` mounts on `[fallback]` only; view changes go through `runtime.update(view)` | If the canvas fails or is forced off, nothing animates; no retry or explicit failure message. |

## 3. Course-card art mismatch

| Symptom | Evidence | Cause |
|---|---|---|
| Mixed pixel-art/low-poly/rendered covers | `assetRegistry.ts:35-40` `courseCoverArt` maps families to three files plus desert pictures | Only three intentional covers exist; other courses reuse desert/island pictures. |
| Repeated tent imagery | desert `place-*.webp` fallbacks | Several HKICO-family courses resolve to the same desert place. |
| Blank or generic cards | `courseCoverArt` falls back to `islandPicture()` | A missing family returns a generic meadow/knight image. |

## 4. Coding Knight map (Image 6) mismatch

| Symptom | Evidence | Cause |
|---|---|---|
| Flattened island pictures on a sea sheet | `CourseChart.tsx:340` narrow branch returns a DOM list; `StudentHome.tsx:83-84` uses `CourseChart` only when look is `cel`, else `CourseDestinations` | The default (non-cel) path renders destination cards/flat composition; 3D is conditional. |
| Islands read as 2D icons | `CourseChart.tsx:302` draws `course-sea-island-live` images over the canvas | Live islands are overlaid stills for several courses. |
| Mobile piled pins (historical) | fixed by the `<500px` vertical list; see `CourseChart.tsx:125,340` | Present branch is a list, not the reference adventure path; styling still differs. |

## 5. World/module banner (Image 7) mismatch

| Symptom | Evidence | Cause |
|---|---|---|
| Square render between beige sidebars | `chart/lesson-journey.css` `.module-story` grid + `.module-story-world` fixed height | Layout reserves two columns and a fixed-height picture; no wide scene composition. |
| Static art | `ModuleIslandScene.tsx` fallback path | Same fallback logic; no ambient animation when fallback is active. |

## 6. Lesson picker (Image 8) mismatch

| Symptom | Evidence | Cause |
|---|---|---|
| Static medallions, dotted line | `chart/LessonJourney.tsx:66-72` | Waypoint art is a static image inside a circle; connectors are CSS. |
| No story response to progress | `LessonJourney.tsx` renders state labels only | No scene/prop animation reacts to lesson state. |
| Black-square props were framed, not fixed | `lesson-journey.css` `.trail-waypoint-art` circular frame | Framing hides the opaque background; the image itself still has one. |

## 7. Playable lesson mismatch

| Symptom | Evidence | Cause |
|---|---|---|
| Desert camp rendered for World 1 instead of circuit world | `players/grid.tsx` `cfg.art` / board art | World 1 uses oasis/desert props by design of the old build. |
| Cave uses crabs, not spiders | `players/knight/tasks-cave.ts` (`X` crab tiles), `copy-cave.ts` | Mechanic/enemy mismatch with reference World 3. |
| Volcano uses snow/ice guardians in some lessons | `tasks-frost.ts`, `tasks-guardians.ts` + art | Environment/enemy design mismatch with reference World 5. |
| World 3 theater is rejected | `players/knight/WorksheetPlayer.tsx` | Wrong direction; not to be polished. |

## 8. Conflicts with protected documents

| Conflict | Detail |
|---|---|
| `docs/PLAN_NOW.md` still describes the previous Phase 0 order/focus | The Owner's eight-world direction is newer. This plan records the conflict; it does not rewrite PLAN_NOW. |
| Protected rule files were already modified in this worktree before this task | Authorship unverified; untouched and excluded from the docs commit. |
| Older peer Phase 3 requests | Superseded: current Module 3 is rejected. No further theater work. |

## 9. Not inspected

- Exact camera parameters in `scene.ts` beyond the mount/update lines.
- Every course slug's live data (only source-recognised identifiers were used).
- Archive asset contents (registry metadata only).
- Browser-rendered confirmation of each cause; these are source-level findings awaiting Stage C proof.
