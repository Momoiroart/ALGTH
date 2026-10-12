# Student island atlas and illustrated lessons

## Current scope: 12 October 2026

The Owner requested a geographic overview of every module, zoom into a selected module, clearer illustrated lesson selection and the same original art family as the login/lobby. This refinement is on `gpt/login-scene-flow-r5` in the local integrated candidate. It supersedes the old three-island decorative window and text zigzag from the 11 October chart. Course content, access rules, class scope, counts and lesson links remain unchanged.

All modules occupy stable world coordinates in reading order. Overview columns follow the map width (two below 500px, otherwise three), with horizontal spacing adapted to the viewport. The overview is bounded to 520px and uses compact pins; full titles remain in link names, tooltips and the native selector. Larger combined maps use smaller numbered pins. Focused height stays compact. The orthographic camera shows the whole archipelago initially. A native module link or unit select writes `?unit=` and moves the camera to that island over 650 ms; World overview and browser Back restore the geographic overview. Choosing an island never moves the boat away from the real next open lesson. The native pins project from the camera, so the labels travel with their islands. Internal map links deliberately omit the global page View Transition, which would obscure the camera movement.

The Owner's 12 October follow-up makes module selection the first step: overview renders no combined lesson list or lesson counts. Only a valid selected module renders its heading, counts and illustrated lessons. Unknown modules return to overview. Class-wide Practice Papers and Trap Deck remain available in a closed native disclosure, keeping their original scope without extending the initial page into a long list.

A fresh derived lesson array or consumed change notification during the transition must not cancel or snap the camera. Camera and scenery generations are separate, and repeated updates preserve an in-flight move. The first map guide remains stable within the selected course. Changing a module preserves the mounted renderer; switching courses remounts the map so its guide and focus belong to the new course.

A locked module can still be selected. Its lessons retain focusable Why is this locked? buttons with readable explanations, never links or player preloads. The lesson list now uses original island illustrations plus the current character stills. Titles, all lessons, progress labels, actions, class context, Practice Papers and Trap Deck semantics are unchanged.

## Art, motion and resource contract

- The shared model loader supplies the current original `props-r3` meadow, garden, beacon, dock and train. Medium/High renders at most six detailed islands; Low renders one. Every other island remains a geographically projected DOM sprite from the same original model, without extra GPU textures. The selected island always has full detail.
- The six 768px RGBA WebP island renders also supply Lite/error/reduced-motion views, illustrated lessons and the dock fallback. They total 211,332 bytes. Encoding source: `scripts/art/encode-island-maps.py`; source PNG, model and encoded-image hashes: `apps/web/src/features/auth/journey/assets/props-r3/maps/manifest.json`. They are offline renders of the actual delivered models, not application screenshots.
- The map keeps every unit and lesson in native controls. Focused view hides offscreen pins from keyboard navigation and retains the native unit select and World overview. No canvas hit targets, dragged-only navigation, canvas text or page-wheel interception.
- Real links paint before the renderer; it starts after two animation frames. Lite/reduced motion never starts Three. Load failure and the 20-second timeout retain the static illustrated map. The shared stage owns tiers, page-wide ceiling, hidden/offscreen pause and renderer disposal. Pause stops the scene life, camera movement and short completion beats.
- Completed/opened change detection is session-only, stores IDs and two flags for one learner and up to eight class scopes, and never writes awards. First load, unknown new lessons, unchanged refetch, mastery-only changes and removals create no celebration. A genuine change animates a lantern for at most 850 ms, with a DOM announcement independent of its 900 ms motion timer.
- Source budget tests read the actual delivered GLBs, including the new train. Bounds remain below 60k Low / 120k Medium triangles, 60 / 90 draws, 3.5 MiB delivered model/decoder reserve and 24 MiB texture budget. New island meshes are vertex-coloured and use no textures. These are conservative source bounds, not measured GPU acceptance.

## Verification and handoff

Final helper check, 12 October: `pnpm vitest run apps/web/src/features/student/chart apps/web/src/features/student/dock` passed 6 files / 35 tests. This includes camera zoom and Back, duplicate data updates during the tween, stable map guide, all-module geography, class links, locked actions, renderer fallback/disposal, current-asset budgets and all six still/model fingerprints. The first attempts exposed native select/options and CSS-property omissions in the local tiny test DOM; the chart test fixture now implements those browser primitives. No production behavior was altered to bypass the tests.

The first parent browser batch exposed a projected-image visibility override and tablet/phone label collisions. Distant alpha images remain hidden in focused view and Explore stacks above map art. The later compact-map follow-up passed 7 files / 81 tests (`chart`, `practiceScorecard.test.ts`, `trapDeck.test.ts`), including selected-module-only lesson rendering, locked class scope, practice preservation, separate eight/sixteen-module compact anchors and resize continuity during a camera move. The parent owns screenshot confirmation of the compact overview.

The parent agent owns the combined typecheck/build, actual browser framing, EN/TH PC/tablet/phone review deck and final source/build identity. No browser, DB reset, paid call, upload, release approval or commit was performed by this helper. This document does not claim a live-role or physical-device pass. The older 11 October test totals are historical and do not validate this refinement.

Preview target: `http://127.0.0.1:5231/learn/courses`; it serves the new work only after the parent rebuilds. Inspect all modules, Module 5 zoom, browser Back, native unit picker, locked lesson explanations, class context, Lite/reduced motion and the lobby island. The parent review pack records the exact served build.

All credentials are local synthetic; password for every role is `LocalDemo!2026`.

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student, then Sign in now | `demo.student.ready` | Island atlas, zoom/Back, illustrated lessons, class context and lobby; real authentication unverified by helper |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Family/calendar; unverified |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Studio; unverified |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Operations; unverified |

Owner approval is still required for the next merge, shared DB window or upload according to the temporary handover. This source change does not deploy.

## Course-first selection — 12 October R9

The course page now starts with available courses, then shows only the chosen course's module map, then only the chosen module's lessons. `?course=` is retained by module/overview links; the native course switcher clears the old unit and pushes browser history. Choose a course returns to the initial course list. No renderer mounts at that first step.

Existing `?unit=` links infer their course from visible map rows. An explicit course takes precedence: a mismatched unit produces that course's overview; an invalid course returns to course choices. Class filters continue to determine which courses, modules and lesson states are available. This changes navigation, not access permissions or saved progress.

Affected helper units: 113 across nine files; final chart controls/scope 15 rerun after the course remount boundary. Parent typecheck passes. Browser evidence and exact source/build identity are recorded in the R9 handoff; older R8 pictures remain historical evidence.