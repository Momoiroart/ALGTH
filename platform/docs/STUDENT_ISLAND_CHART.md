# Student island atlas and illustrated lessons

> Current implementation, 13 October 2026: R12 replaces the earlier rendered-island course/module pictures and active 3D module atlas with original illustrated course destinations, an illustrated module gallery, character-led module stories and task-specific lesson checkpoints. Captions stay outside artwork. The selected module highlights its own next open lesson. See [the current design record](story-r12/DESIGN.md). The older description below is historical; the old chart scene is no longer mounted by the course page. The compact lobby and actual 3D lessons are separate consumers.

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

## Illustrated destinations and lesson trail — 12 October R10

This section is authoritative for the R10 course and selected-module surfaces. It supersedes the earlier description of a text course list, a selected module sharing a mounted overview renderer, and illustrated lesson cards. It is a source-grounded extension of Lantern Isles, not a replacement global design system. The incumbent root `design.md` and `designlearningplatform.md` remain untouched. No product facts or new global tokens are inferred from the absence of `PRODUCT.md`.

### Overview

The flow is illustrated course destination → that course's module overview → one module's dotted lesson trail. Course selection contains an original island scene, character, localized title, actual module/lesson totals, completion count and one entry link. Luau uses garden/beacon art with Tumtum; POSN uses train/meadow art with Tao; the fallback uses dock/meadow art with Wun. These are navigation choices through already available lessons, not enrolment or unlock controls.

Selecting a module removes the overview and presents its Back link, focusable heading, Total/Learning/Completed/Locked counts and lesson trail. The heading receives focus and scrolls into view when the requested unit changes. Only that module's lessons appear. The course Back link, module-overview Back link and browser history retain the existing URL model. Class scope and legacy unit-link course inference still come from `courseSelection`; a selected unit does not grant lesson access. Practice Papers and Trap Deck remain in the closed disclosure after the selected course content.

### Colors

The scoped palette pairs warm chart paper with deep teal text, muted green or blue water, green completed stops, subdued locked stops and purple current-step emphasis. Destination paper is `#fffaf0`; trail paper is `#f7f0df`, with ink `#214b50`, secondary text `#486365` and dotted routes `#738f88`. Current actions use `#6341b0` with white text. These are observed local values, not additions to the shared theme token contract. Text and icon state labels accompany color.

### Typography

Both components inherit the existing Nunito / Noto Sans Thai body family; heading preferences remain owned by the shell. The course chooser heading scales from 1.6rem to 2.2rem; destination titles from 1.25rem to 1.65rem, with a 1.35rem small-screen override. Trail heading is 1.35rem, then 1.2rem in the narrow container; lesson titles are 1.04rem, then 1rem. Titles use weight 800 and wrap; descriptive copy uses 1.6–1.65 line height. This records the scoped hierarchy rather than introducing a new font family or global type scale.

### Layout

Course destinations use two equal columns with a 28px gap and stack at viewport widths of 700px or less. Their scene stays above the readable title, counts and action. The module trail uses a three-column snake with native DOM order preserved: left-to-right, then right-to-left on the next row. Container queries switch to two columns at 760px or less and one staggered column at 430px or less. Narrow stops alternate left/right at 82% width; corresponding decorative connectors change with the same breakpoint. The first three lesson images load eagerly; later images use native lazy loading.

### Elevation & Depth

Destination containers use soft ambient shadows; original island and character images use diffuse drop shadows. The trail is a paper field with inset framing, with open lesson stops rather than separately filled cards. Hover lifts island art by 3px and moves the destination arrow by 4px without changing layout bounds. Reduced-motion styles remove those transitions and transforms. No new canvas, continuous animation or renderer is introduced by either component.

### Shapes

Destinations and the chart field have gently rounded 16px corners. Circular numbered markers identify lesson order; completed markers display a check and locked markers a lock, with the step number also available in readable text. Dotted SVG curves join consecutive stops. A flag marks the final stop and the trail footer; it does not promise an additional reward.

### Components

**The One Surface Rule.** Course choices mount neither the module chart nor the lesson trail. The module overview mounts the existing `IslandChart`; selecting a module unmounts that overview and renders `LessonJourney`, exported through the existing `LessonPath` interface. Earlier overview GPU budgets apply only when that renderer is mounted, not to this static trail.

**The Native Action Rule.** Each destination is one native route link. Each available lesson is a `LearnerLink` to its real lesson and class context. Locked lessons are focusable buttons that toggle the existing availability explanation with `aria-expanded`, an associated description and a status message; they create no player link or preload. Current links use `aria-current="step"`. Decorative imagery, connectors and companion art are hidden from assistive technology; localized title, step, state and action text remain readable.

**The Existing Art Rule.** Both components reuse the delivered 768px island WebPs from the `props-r3/maps/manifest.json` provenance chain and current `RevisedFriendArt` portraits. Lesson image choice uses its slug where recognized and a deterministic existing-art fallback otherwise. A companion appears only at the real next open lesson, when it belongs to the selected module. This extension adds no raster, GLB, paid generation, texture set or upload. Course/trail imagery requires no Three renderer.

The trail-specific presentation uses the `trail-*` namespace, including its caption, to avoid the global authentication journey caption styles. Focus rings remain explicit; the smaller visual action label sits inside the full-stop link or button rather than being an independent small target.

### Do's and Don'ts

- Do preserve actual course/class scope, progress totals, localized labels and native navigation when changing the map's appearance.
- Do keep the visual snake and keyboard/DOM lesson sequence aligned at every container width.
- Do keep illustrations decorative and preserve an explanatory action for locked lessons.
- Don't keep a second large overview above the selected module's trail or infer access from a map marker.
- Don't promote the local paper palette, scene composition or pirate-map form to requirements for unrelated platform surfaces.

### Evidence and remaining verification

Source inspected for this record: `StudentHome.tsx`, `CourseDestinations.tsx`, `course-destinations.css`, `LessonJourney.tsx`, `lesson-journey.css`, the `IslandChart` export, shared font tokens and `LEARNER_MAP_SURFACE.md`. The final browser pass after the caption namespace correction was pending when this addendum was written. No tests, browser review, database operation or commit were run by the documenter. Prior R7–R9 passes above are historical and do not establish R10 acceptance.

The reproducible R10 review source is `tests/review/visual-learning-r10.review.ts`; the parent handoff must identify the actual source/build and final numbered EN/TH PC/tablet/phone pack before claiming visual acceptance. Preview target is `http://127.0.0.1:5231/learn/courses`, with login at `http://127.0.0.1:5231/login`. Inspect illustrated destinations, module selection replacing the overview, dotted reading order, heading focus/Back, lock explanation and phone text clearance. The all-role local synthetic account table above applies, all with password `LocalDemo!2026`; Student uses `demo.student.ready`, adult roles use `demo.parent.a@example.test`, `demo.teacher.a@example.test` and `demo.admin.a@example.test`. Actual authentication, role permissions, persistence, physical devices and hosted behavior remain unverified by this source documentation and by mocked visual evidence.

Not canonized or repaired: existing home-page eyebrow styling, historic Walnut-oriented root reference documents, and local hard-coded chart colors are not made global rules by this record. Final rendered legibility and theme behavior require the parent's current-build evidence; this addendum does not turn a pending check into acceptance.

## Course-specific worlds and lesson guides — 12 October R11

This section supersedes R10's arbitrary course hosts and rotating lesson-image fallback. It preserves the accepted course → module → selected lesson journey, compact lobby, paper/teal visual identity, native URLs, class scope, unlock states and keyboard sequence.

### Content-led illustration and introductions

- **Luau Lab:** the course preview is an actual render of the shipped Luau bridge world, with its explorer, platforms and gate. `scripts/art/course-previews-r11.ts` captures the runtime canvas against fail-closed browser-only synthetic mocks; it dismisses the onboarding overlay and records provenance. The delivered `chart/assets/luau-bridge.webp` is 1600×920 and 101,084 bytes. Its lossless source is preserved under `D:/prototype1/review/2026-10-12_course-art-r11/`. This is a course illustration, not evidence of a student's result. All Luau lessons presently use this bridge runtime, including events, modules and simulated score-saving practice. No unrelated Wun/Tumtum host is assigned to them.
- **POSN:** the course composition includes all three currently shipped scenario families: Wun's meadow for loops, Tumtum's garden for nested loops/patterns, and Captain Tao's train for arrays/strings. The scene-specific portrait sits beside each corresponding lesson illustration, with a short Thai/English introduction describing its actual learning action. The three course portraits are positioned into separate horizontal ranges above the scenery so the train cannot hide Tumtum.
- **Unknown content:** a neutral compass and generic mission introduction replace an invented character or rotating island. Adding a new lesson requires deliberate presentation metadata rather than silently borrowing another lesson's scenario.

`chart/learningScenes.ts` derives presentation from exact shipped lesson slugs. The opaque POSN exam slugs cannot be reliably classified by keywords. `learningScenes.test.ts` compares every assignment against the real POSN lesson module and every Luau lesson against the bridge scenario. The model carries the semantic scene into the atlas; POSN 3D module scenery therefore agrees with its lesson topic. Luau's overview uses a neutral dock as geographic navigation, while its factual preview/lesson illustrations show the bridge. The atlas actor and legend are absent when the real module has no matching island guide.

These metadata do not decide access, order, progress, awards or which lessons are offered. Server-scoped map rows retain those responsibilities. Reordering a module preserves its semantic art and access state.

### More useful module choices on touch and keyboard

Every module pin in the current five-module Luau and three-module POSN maps shows its actual lesson count and first lesson title, with the title visually limited to two lines. This basic detail is always visible and does not require hover. Tapping the native island link still opens the lesson journey directly.

The larger detail panel beneath the atlas initially describes the next available module, or the first module if none is open. Pointer entry or keyboard focus on another island updates its localized title, actual progress, first three actual lesson titles, next available lesson where one exists, and direct Explore link. It retains the course/class URL context. Fully completed modules offer a factual practice-again note; locked modules are not presented as unlocked. Course-card action rows align despite differing description lengths.

### R11 checks and evidence status

- **Unit checks:** 21/21 across `learningScenes.test.ts`, `model.test.ts` and `chart.test.ts` passed after the first-look repairs. Coverage includes every shipped lesson's scene, stable art under module reordering, unchanged locked/open state, unknown/Luau no-host behavior, visible native module summaries, scoped links, keyboard controls, motion preferences and renderer fallback. The earlier full typecheck passed before the later small legend/layout changes; final combined typecheck/build belongs to the parent handoff.
- **First-look browser batch:** `D:/prototype1/review/2026-10-12_quality-r11/learning-first/index.html`, `accounts.html` and per-device verification files. All six mocked EN/TH PC/tablet/phone cases passed and produced 84 numbered viewport pictures. This was the first combined working-tree build, explicitly before final model/prop still refresh. It verified actual Luau imagery, all 37 POSN guide/image assignments, module details, native navigation/Back, locks, reduced motion, touch targets and no unexpected backend traffic.
- **Concrete picture findings:** Tumtum was obscured by the train in the course composition, the Luau legend still displayed Wun, and course action baselines differed. Source repairs separate the three portrait silhouettes, remove unrelated Luau/unknown legends and actors, and align action rows. Always-visible mobile module summaries were then added. The harness now checks those summaries and portrait separation. The first-look pictures are retained as pre-fix evidence, not a final acceptance pack.
- **Final browser confirmation: PENDING.** Final source/build identity, final numbered deck path, served-index hash and independent finish result must be recorded by the parent after the stable assets are rebuilt and the confirmation batch completes. No final visual pass is claimed here.

Reproducible harness: `tests/review/visual-learning-r10.review.ts`, with `REVIEW_TOPIC=visual-learning-r11`; historical `visual-learning-r10` remains supported. The R11 pack uses the existing numbered review format and all-role account card. Preview target: `http://127.0.0.1:5231/learn/courses` (sign-in `http://127.0.0.1:5231/login`). Local synthetic password for every role is `LocalDemo!2026`: Student → Sign in now → `demo.student.ready`; Parent, teacher or admin → `demo.parent.a@example.test`, `demo.teacher.a@example.test`, or `demo.admin.a@example.test`. Inspect course-specific art, module details and matching lesson introductions. Actual authentication, other-role flows, permissions, persistence, physical devices and hosted behavior remain **UNVERIFIED**; all browser account/data traffic is mocked. R11 makes no merge, shared database change, paid upload or deployment.
