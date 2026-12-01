# Platform Design Blueprint

**Source date:** 1 December 2026 (ICT). **Adoption and static source check:** 2 December 2026.

**Source:** `C:/Users/wee__/OpenBot/Shared/ProjectControlHub/projects/prototype1/PLATFORM_DESIGN_BLUEPRINT_2026-12-01.md` (read in full).

This document adopts that source's design substance for the Phase 0.5 Foundation Reset, with routing corrections verified against the current worktree. It is a supporting blueprint, not a replacement for protected `docs/PLAN_NOW.md`, `CLAUDE.md`, `AGENTS.md`, `DATA_RULES.md`, or existing release gates. The source calls itself an active source of truth and proposes replacing stale 20 November Impeccable context; this adoption does **not** grant that precedence or change any hooks or configuration. Conflicts require an Owner decision under the existing plan.

## 1. Scope and evidence boundary

- Audiences: Coding Knight learners ages 5–7, Grade 5–9 core-course learners, parents following progress, and teachers/admins running school operations.
- Phase 0.5 concerns the foundation: coherent route/surface inventory, asset governance, design vocabulary, and acceptance requirements. This document does not implement or certify runtime changes.
- Preserve existing lesson/course IDs, content versions, saved answers and progress, class entitlements, navigation context, and XP-once contracts. In particular, retain `ck-ws-2026-11-v1` persistence; XP remains written only through `complete_lesson`.
- Phase 1 mechanics below are future work, not implemented by this reset and not authorized to bypass the active plan's phase order or Owner gate.
- Cleanup and hook configuration remain **BLOCKED**. No deletion or modification of scratch/test-results, `.claude`, `.impeccable`, settings, ignore files, or caches is implied.
- No DB/cloud/master writes, paid asset generation, commits, pushes, or deployment are part of this document adoption.

**Evidence labels:** “Statically verified” means the named route declaration, constant, or source dispatch was inspected. It does not mean authenticated navigation, rendering, visual quality, accessibility, or release acceptance passed. All visual rules below are **future visual acceptance requirements**, not claims about the present app.

## 2. Feedback synthesis, newest first

### 1 December: four-screen playtest, 320px map, foundation reset

1. Establish one coherent runtime asset and routing vocabulary. Align design enforcement with current Lantern Isles rules when hook/configuration work is separately cleared; do not treat old 20 November context as current evidence.
2. Frame the entire island in Lobby and Module Journey live 3D views at 320, 375, 768, 1440, and 1920px and wider. No camera buried in an orange tent edge, cropped static box, or disconnected Pause control.
3. Waypoint/lesson art such as `prop-ice-block`, `prop-gold-key`, and `prop-baby-dragon` needs transparent alpha or an integrated themed card frame. No solid-black sticker squares on paper surfaces.
4. Below 500px, the course map needs a dedicated vertical scrollable adventure list/path, including 320px: no overlapping pins and zero axe `target-size` or `color-contrast` violations. At 500px and above, retain the living sea-chart/island experience. This breakpoint requirement is adopted from the source as an acceptance target; it is not a claim that current runtime branching already matches it. Any conflict with the protected plan's map requirements must be resolved by the Owner, not silently superseded here.
5. Coding Knight's eight-world vision:
   - World 1: Linear Algorithms — Lantern Isles.
   - World 2: Loops — Frost Peak & Dragon Tower.
   - World 3: Introduction to ScratchJr — a real interactive scene and character-coding adventure, not white quiz boxes over Dragon Tower and not “ใบงานโค้ด”.
   - Worlds 4–8, future phases: Events & Animations, Messages, Conditional Operators, Game Mechanics, Individual Projects.

### 1 December: seven findings and Batch G accessibility

- Respect `prefers-reduced-motion`, calm mode (`data-motion="calm"`), and Lite support. Reduced motion means no shake or looping/transition animation; provide a mute control and appropriate static fallback.
- Learner interactive targets at least 48px. Keyboard focus must never hide behind bottom navigation.
- Text contrast at least 4.5:1; Thai line height at least 1.5, with the protected design rules' body/type requirements retained. Zero console errors.

### Late November: AppSheet, active plan, part2-final r15/r16

- Preserve the three-zone lesson layout: Stage + Code/Dock + Compact Companion Card, adapted within the active plan's lesson contracts.
- Space shortcut must not double-fire a focused button.
- Award XP strictly once per lesson; preserve saved progress and content-version compatibility.
- TH/EN parity is mandatory, with natural child-level Thai and all product copy through i18n.

### Foundational library

The external source cites `docs/design-library` and 18 sources. Retain Lantern Isles: Sunlit Paper `#fbf8f3`, Cloud `#ffffff`, Midnight Ink `#1b2440`, Lantern Amethyst `#663bc4`; Forest Scholar Pine `#195b4e` for school operations. These are palette references, not permission for raw hex in product code. Use existing tokens; Nunito (EN), Sarabun (TH), JetBrains Mono (code). Keep shared-kit usage, provenance, contrast, touch, and motion requirements from the protected plan.

## 3. Route declarations — statically verified

Evidence: `apps/web/src/PlatformApp.tsx`, route declarations at lines 211–234; registration guard at lines 51–52. Supporting constants: `apps/web/src/features/auth/AuthProvider.tsx:64` and `apps/web/src/features/auth/totp.ts:8–9`. Paths in this section are relative to `platform/` unless stated otherwise.

| Route | Declared element / restriction | Verification boundary |
|---|---|---|
| `/login` | `LoginPage` | Statically verified declaration; two-door warm arrival remains a visual/flow requirement. |
| `/first-password` | Student `RoleGate`, `allowPasswordChange`, `FirstPasswordPage` | Statically verified; student chooses own password, never an email sign-in. |
| `/onboarding` | Student `RoleGate`, `allowOnboarding`, `Onboarding` | Statically verified. |
| `/account/password` | `STAFF_PASSWORD_PATH`; parent/teacher/admin gate, `allowPasswordChange`, `StaffPasswordPage` | Constant and declaration statically verified. |
| `/sign-in/code` | `ADMIN_CODE_PATH`; admin gate, `allowCode`, `TotpCodePage` | Constant and declaration statically verified. |
| `/account/two-step` | `TWO_STEP_PATH`; admin gate, `TwoStepPage` | Constant and declaration statically verified. |
| `/invite` | `ParentInvitePage` | Statically verified; clear Set your password action is an acceptance requirement, not a tested flow here. |
| `/register` | Lazy `RegisterPage`, only when `import.meta.env.DEV` | Statically verified **development-only** route, not a production registration promise. |
| `/learn` | Student gate, `StudentHome` | Statically verified; home dispatches `StudentLobby` after map loading/scope selection. |
| `/learn/courses` | Student gate, `StudentHome courseList` | Statically verified; query parameters select nested map surfaces, not separate router declarations. |
| `/learn/lesson/:lessonId` | Student gate, lazy `LessonPage`, `LessonOpening` fallback | Statically verified shared declaration; specific player dispatch is not certified by this route check. |
| `/learn/schedule` | Student gate, `StudentSchedule` | Statically verified. |
| `/learn/world` | Student gate, `StudentWorld` | Statically verified. |
| `/learn/me` | Student gate, `StudentMe` | Statically verified. |
| `/family/*` | Parent gate, `FamilyPage` | Statically verified wildcard, not a verification of every descendant. |
| `/teach` | Teacher gate, `SchoolOverview` | Statically verified explicit route; do not describe it as the generic operations page. |
| `/teach/*` | Teacher gate, `OperationsPage` | Statically verified fallback for teacher descendants. |
| `/admin` | Admin gate, `SchoolOverview admin` | Statically verified explicit overview. |
| `/admin/today` | Admin gate, `AdminToday` | Statically verified explicit override of `/admin/*`. |
| `/admin/queue` | Admin gate, `AdminQueue` | Statically verified explicit override of `/admin/*`. |
| `/admin/fees` | Admin gate, `AdminFees` | Statically verified explicit override; finance navigation is conditional in the shell, not proof of runtime authorization here. |
| `/admin/history` | Admin gate, `AdminHistory` | Statically verified explicit override of `/admin/*`. |
| `/admin/*` | Admin gate, `OperationsPage admin` | Statically verified wildcard, not a substitute for the explicit routes above. |
| Other paths | `Navigate` to `homeFor(auth.roles)`, replace | Statically verified fallback; destination depends on roles. |

## 4. Student map query and dispatch — statically verified

**Correction to the external source:** its Module Journey row used `/learn/courses?module=...`. The inspected runtime uses **`/learn/courses?course=...&unit=...`**. Do not introduce a `module` query parameter based on the source wording.

Evidence:

- `apps/web/src/features/student/courseMapModel.ts:230–236`: `mapLink` writes `course`, then `unit`, then optional `class` using `URLSearchParams`.
- `courseMapModel.ts:241–253`: `courseSelection` reads `unit`; validates it against visible modules and the selected course; an explicit course wins. A legacy unit-only link can infer its course. Conflicting or invalid unit IDs cannot select another course's lessons.
- `courseMapModel.ts:223–228`: lesson links retain optional `class`, plus `course` and `unit` when origin context is supplied. Preserve this Back/reload context.
- `apps/web/src/features/student/StudentHome.tsx:46–100,116–125`: current dispatch below.

| URL / condition | Current source dispatch | Future visual acceptance requirement |
|---|---|---|
| `/learn` | `StudentHome` → scoped `StudentLobby` after loading | Fully framed live animated island; calm/Lite static fallback; illustrated covers for all eight assigned course cards in the source's target scenario. Eight is not permission to fabricate assignments or expose unassigned courses. |
| `/learn/courses`, no selected course | `CourseMapView` → `CourseChart` when `pageLook() === 'cel'`, otherwise `CourseDestinations`; empty/error/elsewhere states remain supported | Desktop living sea chart with distinct islands; dedicated non-overlapping vertical mobile adventure path below 500px. |
| `/learn/courses?course=...`, valid course, no active unit | Non-desert: `ModuleSea`; desert courses: `HkicoExpedition` | Coding Knight Worlds 1–3 have distinct themed islands and normalized TH/EN titles. |
| `/learn/courses?course=...&unit=...`, valid selected unit | Non-desert: unit heading/counts and `LessonPath`; desert: `HkicoExpedition` with selected unit in place | Module Journey: fully framed live 3D hero; transparent or themed-frame lesson art; normalized world titles. |

The source's names `ModuleStory` + `LessonJourney` describe its intended Module Journey surface. The inspected `StudentHome.tsx` dispatch uses `LessonPath` (from `chart/IslandChart`) and the branches above; it does **not** establish imports or dispatch of components with those source names. Route/query existence is not evidence that the intended hero, camera framing, artwork, titles, or responsive presentation has passed.

## 5. Lesson and utility surface targets — future visual acceptance

- Coding Knight Worlds 1–2: the source names `GridPlayer` / `PlanPlayer` as the target surfaces. Keep icon-first compact presentation, a clear stage and dock, and the companion. Their player dispatch and mechanics were not verified by the routing inspection in this document.
- World 3: dedicated painted ScratchJr theater, color-coded draggable Motion/Looks/Control blocks, animated Kit and props. No Q&A worksheet boxes masquerading as the scene-coding adventure.
- HKICO / POSN / Luau / Robotics: shared three-zone lesson shell, unified tokens, WCAG 2.2 AA. Preserve protected course priority/order; robotics stays last.
- `/learn/schedule`, `/learn/world`, `/learn/me`: consistent tokens and focus clearing bottom navigation at 320–390px.
- Auth: warm Lantern Isles arrival with two doors — Student username and own password; Parent/Teacher/Admin email and password. Supporting password, code, two-step, invite, and development registration routes retain their existing role/security contracts.
- Parent/Teacher/Admin operations: calm school-operations pine/teal treatment and clear step-by-step workflows; do not infer identical layout or theme implementation merely from wildcard routes.

### Phase 1 mechanics — future, not implemented by Phase 0.5

Carry these source requirements forward without claiming this reset delivers them:

- True drag-and-drop command icons into the codeground/program strip.
- Hold-to-repeat count increment, ascending tick SFX, and cell-sized ghost footprints based on `--tile`, never board-width percentages.
- Approximately 60% less text clutter, while retaining understandable task/hint guidance and accessible alternatives.
- Tactile spring press, tiered hit-stop and trauma-decay shake/SFX; all honor reduced motion and mute.
- A genuinely rewarding Win celebration: animated stars, confetti, fanfare, badge, with a calm alternative.
- World 3 interactive scene/character coding as described above; Worlds 4–8 remain future phases.

These are target requirements, not a mechanic inventory, migration instruction, or permission to change lesson outcomes, progress contracts, scoring, or content versions.

## 6. Single asset hub and governance

**Delivered registry — statically inspected on 2 December:** `platform/apps/web/src/features/student/assets/assetRegistry.ts` (repository-relative), equivalent to `apps/web/src/features/student/assets/assetRegistry.ts` from this workspace, now exists. It provides:

- Coding Knight Worlds 1–3 presentation mappings by stable module UUID, with lesson-slug fallback, narrative/story keys and island model identifiers/tints. `knightWorldTitle` resolves titles through the supplied `StudentCopy` rather than embedding TH/EN text.
- Course cover selection for desert, Coding Knight, POSN/fastx/Python and Luau/Roblox families, with island-image fallbacks; course, module and companion story-art helpers, including the clean World 1 illustration preference.
- Lesson waypoint keys/art, including Frost lesson props for `ck-l6`–`ck-l8`. All three Frost entries explicitly retain `alphaPending: true`; registering their URLs does not certify transparent rendering or a themed frame.
- A catalogue of `desert`, `kingdom`, `kit`, `dao` and `chest`, each marked `pending-license` and availability `unverified`, with no archive-path import.

This is delivered source functionality, not proof that every consumer uses the hub or that the complete proposed governance scope is implemented. Camera presets, complete 3D model records and source URL/license provenance are not supplied by this registry. Its island model identifiers are not model imports or geometry validation. Consumer integration, localized title rendering, asset loading and visual acceptance remain unverified by this documentation update. Do not introduce a competing registry or reroute consumers under this document-only change.

**Catalogue only, zero credits spent in this task:** the source lists Meshy GLBs `desert`, `kingdom`, `kit`, `dao`, `chest` at `C:/Prototype1/review/2026-11-20_progress/models/` and `claude-ck-design/art/approved-web/`. These paths are recorded from the source only; no review-folder inspection or asset/license validation was performed. Treat those catalogue entries as `pending-license` until the Owner explicitly clears license and geometry cleanup. This is not a new finding about every existing asset's actual license, and it does not override recorded provenance for other assets.

Any later adoption must preserve source URL/license records and existing provenance. No paid generation, import, model cleanup, hook update, or runtime asset replacement is authorized or performed here.

## 7. Acceptance and release evidence — required, not yet run here

The source requires real-browser visual checks before any Tester push at 320, 375, 1440, and 1920px across Lobby, Course Map, Module Journey, and Coding Knight Worlds 1–3, plus `tsc --noEmit`, vitest, Vite build, and axe WCAG 2.2 AA with zero serious/critical findings. Its framing requirement also includes 768px and 1920px+.

These are **additive acceptance requirements**, not a smaller replacement for the protected plan's full viewport list, Thai/English views, 2K/TV checks, score sheets, tool proof, approved-target comparison, Old | New switches, exact-candidate verification, Relief review, or Owner gate. Keep the stronger applicable requirements; this blueprint neither authorizes a Tester push nor changes release gates.

Future evidence must distinguish:

1. Static route/query declarations (verified in Sections 3–4) and delivered registry exports (inspected in Section 6). Registry presence does not establish consumer integration, cleared assets, camera framing, or completed Phase 1 gameplay.
2. Runtime navigation and role/access behavior (not checked by this adoption).
3. Real rendered framing, alpha/framed art, course covers/titles, zero overlapping pins, focus visibility, TH/EN parity, contrast, 48px targets, and console errors (not checked here).
4. Motion, Lite/reduced-motion and mute behavior (not checked here).
5. Progress persistence, XP-once and compatibility regression results (not checked here).
6. Exact-candidate typecheck, unit suite, build and browser/axe evidence (not run for this documentation-only change).

**Verification scope:** the original adoption recorded the external source read in full and inspection of `PlatformApp.tsx`, auth route constants, `StudentHome.tsx`, and `courseMapModel.ts`. This documentation update inspected `assetRegistry.ts` in full and corrected Sections 6–7 to reflect its delivered exports; it did not repeat the earlier route/source checks or verify consumer integration. Impeccable / UI-UX: not applicable (no screen changed). No visual acceptance, implementation-complete, or release-PASS claim is made.
