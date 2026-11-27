# Coding Knight + Student View Implementation Plan

> For agentic workers: use superpowers:executing-plans. Relief is the active operator; label self-review as such and retain Owner sign-off.

**Goal:** Deliver the Coding Knight and Student-view slice of the already-authorized [Full Platform Overhaul](../proposals/2026-11-12-immediate-overhaul-master-plan.md), from login to durable lesson completion.

**Architecture:** Verify one real learner path on one identifiable candidate. Reuse Lantern Isles components and approved Toybox 3D assets; fix the actual route, asset selection or animation before generating replacements.

**Stack:** React/Vite, Three.js/GLTFLoader, shared UI and stage3d packages, Vitest, Playwright, Blender.

**Authority:** [PLAN_NOW](../PLAN_NOW.md) remains the active spec. This is a scoped execution plan, not a replacement. Audit cross-references below are the row names in `C:/prototype1/.worktrees/relief-tester/docs/RELIEF_FULL_AUDIT.md` (working-tree evidence, not assumed present on master). Teacher/admin/staff tranches, public signup enablement, DB grant changes, retirement, and production or student-preview deployment are out of scope. This planning pass makes no product or shared data changes.

## Provenance and pre-move reconciliation

Compared the Nov 12 overhaul proposal and PLAN_NOW on C: with the Git snapshots at `D:/prototype1`, `f55bb89c` (Nov 20 move notice). Also checked the Relief worktree’s PLAN_NOW, whose current-work section supersedes old agent assignments. D: is historical reference only; no write there. “Done” below means the named implementation/evidence exists, not that the whole surface passed its current gate.

| Pre-move requirement | C: disposition |
|---|---|
| Lantern Archipelago / Expedition Compass, approved mocks, shared kit and design tools | **Retained.** Lantern Isles is the UI system; Toybox 3D is the approved CK art direction. Hook/tool proof and full visual gate still open. Use current approved references, not the old build as a target. |
| Old parallel Claude/GPT implementation split and playable-mock-first queue | **Superseded for this slice.** Relief owns execution; reuse approved comps rather than restart mock production. Preserve build, review and Owner sign-off boundaries. |
| Tranche 1 three-zone code-trace workspace, mission card, stepper, save badge and Next Lesson | **Specialized, not cancelled.** CK uses the later fixed GameZone, bottom dock and right stage card, instead of imposing a code-trace rail on every level. Trail, save/resume and lesson UI exist; Focus, zoom, Pong states and responsive parity need evidence wherever required by the active spec. |
| CK Modules 1–3, living backdrop and consistent game area | **Implemented in part.** Twelve lesson records historically verified; board mechanics, worksheets, Toybox art and parallax plates implemented. Frost frame/Star edge, dark labels, tour obstruction and completion coverage are open. |
| Live 3D, designed still first, baked lighting, KTX2 evaluation, pre-rendered board sprites, adaptive resolution/draw on change without extra device load | **Mixed.** Kit board sprites are implemented; journey and fallback infrastructure exists. Actual stop readiness, approved 2D/3D identity, Tumtum playback, cold/warm performance and remaining optimization acceptance are open or unverified. Do not assume WebP or a higher memory cap satisfies the original performance gate. |
| Adventure-led Student maps and authentic HKICO game islands | **Map open; curriculum breadth deferred.** Default Cel route and classic card route are separate; classic restyle is done in code, default preview/marker issue not closed. No HKICO lesson migration or wider game build in this slice. |
| Parent invitation and staff workflows, subsequent tranches | **Out of slice, not superseded or declared done.** Only shared login shell behavior required for student entry is touched; no role-specific rework. |

## Ordered phases

**Preflight for every phase:** Before any UI edit, verify the worktree Impeccable hook is active and resolves Lantern Isles. Identify the exact candidate and approved references, record existing failures, and preserve current regression coverage. A blocked UI prerequisite does not prevent read-only diagnosis.

### 1. Login journey and companion identity (1–2 days; allow 1–2 more for confirmed rig deformation; high risk)

**Goal:** A learner can sign in without waiting on optional 3D, keep their selected station, and see the approved companion in every display mode.

**Files:** `platform/apps/web/src/features/auth/LoginPage.tsx`, `journey/{BoatJourney,RevisedFriendArt,assetManager,models,stationLife,scene}.*` under auth; shared `platform/packages/lantern-art` stills and `platform/packages/stage3d/src/character-motion.ts` if implicated.

- [ ] Reproduce Garden/Mist cold, warm, Lite/calm and forced failure on the exact build. Record model/still identity, stop readiness and station before/after opening or switching sign-in doors. Use synthetic accounts via a permitted browser path. A hosted block remains open, not replaced by HTTP smoke.
- [ ] Pin reproduced behavior in browser regression and run red before editing. Trace request → decode/budget → scene → displayed fallback. Fix the owning selector or loader path; retain Mok’s whole-group float. For Tumtum capture idle/walk/plant/recovery at the route camera, compare the same pose in Blender, and isolate weights, root motion, scaling or blending before touching the rig.
- [ ] Run journey unit/payload tests and rerun the browser path green. Open screenshots and motion footage; verify usable form, correct island/still, no sustained loading and no visible deformation. Keep public `/register` deliberately gated.

**Closes on evidence:** Login form and role doors; Login journey loading; Companion identity; Tumtum animation; Mok animation. Signup stays an explicit boundary, not a closure claim.

### 2. Default Learn sea map (1–2 days; medium-high risk)

**Goal:** Correct island art, banner fill and marker anchoring on the actual default learner route.

**Files:** `platform/apps/web/src/features/student/StudentHome.tsx`, `chart/{CourseChart,CourseDestinations,ModuleIslandScene}.tsx`, `chart/{course-sea,course-destinations,lesson-journey}.css`; `platform/packages/stage3d/src/pageLook.ts` for route comparison.

- [ ] Reproduce `/learn/courses` with a fresh tab and capture both Live 3D and 2D fallback; separately exercise `?look=classic`. Measure decoded image size, alpha padding, preview bounds and marker anchors. Classic success cannot stand in for default Cel.
- [ ] Add failing image-decode/geometry and navigation assertions, then fix the actual preview and marker owner. Use current kit and library assets first. Verify layers through movement extremes and keep targets stationary in reduced motion.
- [ ] Run chart/theme suites and signed-in browser checks. Open default and fallback captures versus approved comps in light/dark; verify no clipped labels, gaps, obscured actions or displaced targets.

**Closes on evidence:** Default Learn sea map; Classic quest board (separate verification); 2D map previews / markers; relevant Student Home contrast/tour findings.

### 3. Coding Knight completion and XP regression (0.5–1 day; medium risk)

**Goal:** Complete L1, persist completion and award lesson XP only once, without trading away visual captures.

**Files:** `platform/tests/ck-student-gate.spec.ts`, `platform/playwright.ck-gate.config.ts` and existing local synthetic fixture helpers. Historical test: `a4d49f3e:platform/tests/ck-student-gate.spec.ts`.

- [ ] Restore the missing test beside, not instead of, the capture cases. Assert positive lesson award and completed status, then reload and check the same lesson award is not duplicated. Use isolated or run-owned fixtures and the existing approved local DB rules; no shared Preview writes for this gate.
- [ ] Run dedicated desktop and phone CK projects. Show actual completion, saved reload, single award, retained queue checks and intact capture coverage. If product behavior fails, diagnose save/run/award boundary before changing runtime code.

**Closes on evidence:** CK completion and XP; regression coverage for L1 grid save/resume. Does not certify all 12 lessons or hosted persistence.

### 4. Gameplay visuals and exact-candidate gate (1–2 days plus review; medium-high risk)

**Goal:** Deliver coherent stage backgrounds and readable learner states without dropping functional checks.

**Files:** `platform/packages/ui/src/{gameZone.tsx,gameZone.css,grid.css,art/}`, `platform/apps/web/src/features/student/players/{grid.tsx,grid.css,knight/worksheet.css}`, `features/shell/page-tour.css` under web src; existing CK gate spec.

- [ ] Reproduce Desert/Frost/Star layers at rest and movement extremes; verify worksheet tour and prompt visibility. Fix proven composition and contrast defects with existing approved assets. Check text, icons, focus, disabled/selected states and 2D animation under light/dark and reduced motion.
- [ ] Before UI edits confirm the Impeccable hook is active and reads Lantern Isles. Save per-screen Impeccable critique, UI/UX Pro Max checklist, applicable Craft output and kit list. Use Blender asset QA for motion edits. Run focused suites, typecheck, build and full changed-flow browser regressions on the exact candidate.
- [ ] Rule 11: open both approved and candidate images for each required size/language (1920, 1440, 1366, 768, 375; TH/EN), also product viewports 1440×900 and 390×844, with both themes on affected views. Record defects first, every required view ≥90, code checks pass and no review defects. No averaging. Log START/HANDOFF/REVIEW/BLOCKED and supervisor evidence. Keep candidate, deployment and final Owner decision separate.

**Closes on evidence:** CK stage backgrounds; Dark mode, focus and tour; changed L1–L12 visual states; Devlog and QA gate discrepancy. Current hosted authentication, full feedback reconciliation and overall platform readiness are not claimed by this plan.
