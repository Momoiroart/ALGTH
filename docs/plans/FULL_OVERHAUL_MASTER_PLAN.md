# Full Platform Overhaul Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for approved phases. This roadmap does not activate future phases or replace `docs/PLAN_NOW.md`, the sole active queue.

**Goal:** Ship the best verified Coding Knight and Student experience first, then carry the existing Platform Overhaul through class setup, teaching, operations and the wider ecosystem.

**Architecture:** Deliver through the shared Lantern Isles shell and UI kit, with Toybox 3D for Coding Knight. Extend existing routes, component contracts and data flows; keep each tranche separately testable and releasable.

**Stack:** React/Vite, shared UI/course SDK, Three.js/stage3d, Blender/glTF, Supabase, Vitest, Playwright, pgTAP and Netlify.

**Spec:** [Authorized 12 Nov overhaul proposal](../proposals/2026-11-12-immediate-overhaul-master-plan.md), [PLAN_NOW](../PLAN_NOW.md), and the [Phase 0 execution detail](CK_STUDENT_FOCUSED_PLAN.md). For evidence use `docs/RELIEF_FULL_AUDIT.md` in the Relief worktree; its feedback ledger is not exhaustive.

## Reconcile D: and C:

D: was consulted read-only at `f55bb89c` (20 Nov move checkpoint). The tracked November 12 proposal in C: and D: is byte-identical (Git blob `16e13bae1a1e89a8c3447131bec07349c37ccaef`). The difference is in subsequent priorities, evidence, and implementation, not in the original proposal. Main C: and `relief/tester-1120` are separate snapshots; the latter contains the Relief-only queue update and current CK recovery evidence.

| Original provision | Current disposition |
|---|---|
| Adventure-led student world, Pong, three-zone trace/mission/stage workspace, stepper, save and next action | **Retained with specialization.** The trace template remains relevant to code-reading lessons; the later CK GameZone uses fixed play area, bottom dock and stage card. CK mechanics and L1–L12 exist. Verify Focus/zoom, Pong states, persistence and responsive behavior where prescribed; do not make the three-zone trace rail universal. |
| Live 3D islands and speed | **Partly implemented; gate open.** 3D and still paths exist, Kit uses packed sprite strips, and local tests found a stop residency issue. Approved fallback identity, cold/warm load, real animation, and device performance need evidence. Designed posters, baked lighting, KTX2/CSP and adaptive rendering are earlier strategy items to reconcile, not completed milestones. |
| Authentic HKICO lessons and game islands | **Phased.** Follow later Set 6/7 delivery constraints for the bounded content slice; do not treat their scope as cancellation of the wider curriculum. Port more lessons only after the shared patterns are proven. |
| Parent login/invites and public entry | **Partly implemented, not fully gated.** Parent invite and onboarding routes exist; public registration is intentionally dev-only. Phase 0 verifies learner entry, not public signup rollout or parent workflow rework. |
| Four-step Class Wizard, three schedule modes and operations handoff | **Existing implementation, acceptance open.** Owner feedback distinguishes Create from confusing post-create setup and course choice. Phase 1 covers both ends without assuming the wizard must be rebuilt. |
| Teacher Studio, operations/payroll, Student World, parent reports and universal chrome | **Retained, sequenced after Phase 0 and Wizard.** Historical handoffs or existing feature trees are leads, not proof of current release readiness. |
| Playable mocks and old parallel Claude/GPT split | **Superseded where later instructions apply.** Approved mocks remain targets; no blanket mock rebuild. Relief alone runs work; keep separate build and review passes and the Owner gate. |

## Global constraints and evidence

- Preserve `CLAUDE.md`, `TEAM_SETUP.md`, `TEAM_HANDBOOK.md`, `DATA_RULES.md`, Rules 9/11/13, and approvals. This document changes no policy. Post START, HANDOFF, REVIEW or BLOCKED at task boundaries in TEAM_CHAT and update supervisor evidence; branch checkpoint commits are not gate passes. Shared log commits follow the explicit pathspec rule.
- Before UI edits, verify Impeccable actually runs and resolves Lantern Isles. Save per-screen critique, UI/UX Pro Max checklist, relevant Craft output and kit parts. For defects reproduce first, add a regression and verify it; for animation use Blender rigging/animation and asset QA, then watch the actual browser camera and transitions.
- Rule 11: compare opened candidate captures with opened approved targets per view, defects first, each ≥90, code checks pass, no unresolved review defects. Cover 1920/1440/1366/768/375, TH/EN, product viewports 1440×900 and 390×844, required admin-specific laptop/zoom views, and both themes for affected surfaces. No averaging. Preserve named builder/review/Owner gate evidence; disclose Relief self-review rather than claiming independent review.
- Use synthetic test accounts and approved local-fixture/DB-window procedures. No real data in captures; no unapproved shared data writes, reset or grant deletion. No deletion/retirement without exact Owner approval. Tester and Devlog only within standing scope and after applicable gates; no student preview, production or master product merge without separate Owner approval. Check the publish payload; do not resend embedded credentials.

## Design assets and tools inventory

This is a location and use inventory, not blanket approval of every file. Start from the tracked C: checkout for each phase; verify hashes, licenses, active wiring and accepted variants before reuse. Keep raw masters and historical evidence out of runtime bundles.

| Inventory | Where / use |
|---|---|
| Design system and tokens | Root `design.md`, `PRODUCT.md`, design sidecar where present; `platform/packages/ui/src/tokens.css`, shared `ui`, `stage3d`, `lantern-art` and `course-sdk`; web shell theme resolver and `themeColors.test.ts`. Verify rendered foreground/background pairs, not just token names. |
| Approved targets and design references | `docs/plan/mocks/`, `docs/plan/pictures/mock/`, `docs/plan/plan.html`; tracked mock set covers HKICO desert map, parent/Class Wizard, playable Tranche 1, and Tranche 2/3 showcases. Confirm approval per view; a showcase is not automatically approved. `docs/design-library/` README, structure, components, motion/texture, type/licensed code and KIT_GATE; check provenance before reuse. |
| Runtime models and stills | `platform/apps/web/src/features/auth/journey/assets/` (`characters-r2`, `earned-r12`, `island-world-r12`, `signin-islands`, `runtime`, `slime-r2`), `models.ts` and `assetManager.ts`; shared lantern-art stills/models. Map variants in `features/student/chart/assets/`; CK tiles/scenes/Kit strips in `features/student/players/knight/art/`; stage plates in `platform/packages/ui/src/art/`. Trace live request, decoder, scene and still independently. |
| Art masters and alternate passes | `platform/art/`: boat-a3, cast-a1, desert-map-r1, desert-oasis, island-materials-r15, island-world-r12, legacy-inputs, native-companion-r12, native-luau-r12, overnight, Pong refined/cheer/hop/walk, safari delivery/first-look/options, sea-map-r1 and waterhole source/dressed/review/revision/final families. Root `art/knight/` and retained design-hero ref `b2b65bb7` hold additional sources (Kit GLB/Blender master verified from Git). See `docs/RELIEF_WORKSPACE_INVENTORY.md` for local archives; ignored files and restore coverage are not complete. |
| Asset tools | `platform/scripts/art/`: A4 inventory/audit, characters-r2 build/merge/pack/reaction tools, journey runtime/packing and locomotion tools, stage-meshy-glbs (static only), poster/map/quest/story encoders, Pong sprite tools and island/props/boat/native companion/safari/Tumtum families. Use Blender import/export and QA, Meshopt/gltfpack/FFmpeg as applicable, and existing Meshy sources first. Generate new CK art with Meshy only for a documented gap and under cost/approval rules. |
| Functional, visual and data gates | From `platform/`: `pnpm typecheck`, `pnpm build`, `pnpm test`; focused web Vitest; `playwright.ck-gate.config.ts`, `playwright.ck-live.config.ts`, journey/map/review and class setup/wizard suites; `platform/supabase/tests/` pgTAP and existing local fixture helpers. Use `scripts/demo-target.mjs`, local Supabase/CSP/test-server tooling for correct target; `check-lesson-chunks.mjs`, `check-python-dist.mjs`, `audit-track1-visual.mjs` as applicable. Capture actual seeded/synthetic paths, not mock-only success. |
| Review and delivery | TEAM_CHAT append helper `tools/chat-post.mjs`, supervisor and workspace inventory, Rule 13 critique outputs and Rule 11 score sheet, Playwright review decks, Netlify/Supabase preview tooling within scope. Graphify is for navigation, not proof of current behavior. Verify deployed build ID and exact tested candidate separately. |

## Ordered phases

Estimates are focused Relief engineering days, excluding waiting for Owner gates and unknown defect work. Re-estimate at the end of each phase, not all at once. “Closes” always means after its evidence and Owner gate.

### Phase 0 — Coding Knight + Student repair (top priority; ~4–7 days, plus 1–2 if rig repair is confirmed)

**Goal:** Ship a verified learner path before restarting the wider program. Execute [the CK + Student plan](CK_STUDENT_FOCUSED_PLAN.md) in this order:

- [ ] **Login**: reproduce Garden/Mist loading, selected station and fallback identity through both doors; isolate Tumtum deformation at the actual camera before editing. Touch `LoginPage.tsx`, auth `journey/`, shared stills/motion if implicated. Prove cold/warm/Lite/failure behavior and synthetic sign-in; keep registration gated. Closes audit login journey, companion identity and motion rows.
- [ ] **Default Learn sea map**: reproduce `/learn/courses` separately from classic, verify decoded art, fill, anchors and reduced motion. Touch `StudentHome.tsx`, `student/chart/` and stage3d only where needed. Prove signed-in navigation and side-by-side default/fallback captures. Closes audit default map, classic board (separately), preview and marker rows.
- [ ] **CK completion and XP**: restore the missing completion regression from `a4d49f3e` beside—not instead of—capture tests in `platform/tests/ck-student-gate.spec.ts`. Prove a positive single award and no duplicate on reload, desktop and phone. Then finish Desert/Frost/Star composition, worksheet/tour and dark controls in `packages/ui/src/gameZone.*` and student player styles; verify play and movement. Closes CK completion/XP, stage backgrounds and affected dark-mode rows.
- [ ] Gate the exact candidate, post evidence, and obtain the applicable release approvals before moving on. Earlier 97.3 visual score stays retracted.

### Phase 1 — Class Wizard and post-create Class Setup (~3–6 days; high data-integrity risk)

**Goal:** Create and manage a real class without confusing course selection, pupil accounts, parent pairing or lesson activation.

- [ ] Start from the accepted Wizard/parent mock and review existing `features/operations/admin-v2/ClassWizard.tsx`, `classWizard{Choices,Create,Defaults,Model}.ts`, `useClassWizardData.ts`, translations and post-create class view. Compare intended course with version/lesson assignment and identify actual owning mutations before edits.
- [ ] Preserve all three schedule modes (regular, intensive, flexible); verify teacher clashes and salary preview against the applicable rules. Clarify course choice and make lesson/account/pairing actions discoverable. Reuse existing wizard kit; do not introduce a parallel data model.
- [ ] Run Wizard model/creation tests, relevant class setup and local pgTAP checks, plus browser Create → class overview → assign/open lesson → invite/pair on synthetic fixtures. Include validation, retry/double-submit, conflict and affected roles. Close the audit class editing/pairing and course selector items after visual and Owner gates.

### Phase 2 — Finish remaining Tranche 1 lesson and entry work (~4–8 days for foundation; content batches estimated separately)

- [ ] Carry proven shared lesson controls into eligible HKICO/POSN/Luau routes (`LessonPage.tsx`, student player registry, `platform/courses/`, shared UI/course SDK). Keep restricted exam sets separate and preserve source/rights. Gate code trace, mission card, game stage, save, focus, zoom, hints and long-line scroll on representative lessons before batch migration. Plan 29 Python games in proven batches; Mars Academy last per later direction.
- [ ] Verify parent invite/accept, first password and resulting landing using `features/family`, `parent-invite`, auth routes and their synthetic specs. Production registration remains gated unless separately approved. Close deferred curriculum/shared UI and entry rows where tested, not all by association.

### Phase 3 — Tranche 2: Teacher Studio (~5–10 days; high permissions and concurrent-state risk)

- [ ] Verify teacher routes, role boundaries and existing class/lesson evidence (`features/teaching`, `schedule`, `school`, related DB functions/tests). Build Classroom Today and live roster on Phase 1 assignments.
- [ ] Gate attendance locking, make-up visitors, grading and confirmed lesson logs before exposing earnings. Test concurrent edits, stale roster, failed save/retry, and cross-role access with synthetic accounts, pgTAP and browser tests. Compare the teacher views to approved targets; close teacher/schedule audit unknowns only where exercised.

### Phase 4 — Tranche 3: Operations and finance (~6–12 days; high financial and audit risk)

- [ ] Build on the teacher log/attendance contract; reconcile Operations calendar and rescheduling in `features/operations`, `features/schedule`, `features/slips` and relevant SQL/tests. Verify conflict handling, retry, cancellation and audit lineage before payroll.
- [ ] Validate rate calculator, tier boundaries, payroll previews, digital payslips and dispute trail against approved requirements using synthetic fixtures. Reconcile totals independently and gate authorized roles, access isolation, corrections and reports. No real payroll execution or messaging in tests. Closes relevant operations/slips audit unknowns only with proof.

### Phase 5 — Tranche 4: Ecosystem and unified chrome (~5–10 days; medium-high integration risk)

- [ ] Grow Student My World, trophies, customization and quests from verified completion data (`features/student`, chart, rewards/lantern). Add parent reporting (weekly summaries, LINE and downloadable reports) in family/reporting lanes after data contract and recipient approval. No live external sends during QA.
- [ ] Unify role navigation, theme/motion and search/command palette in the shell and shared kit. Prove role routing, keyboard navigation, Thai/English, responsive and reduced-motion behavior; validate report contents and cross-role isolation with synthetic evidence. Close relevant world/rewards, family and shell audit coverage gaps.

## Review focus and handoff

Wrong route and fallback parity → Phase 0 map/login regressions; duplicate completion → Phase 0 XP test; conflicted schedule and retries → Phase 1 fixture cases; concurrent and role-restricted data → Phases 3–4 data/browser gates; notification and report scope → Phase 5 synthetic-only proof. Each phase stops at its own gate and feeds the next only after the applicable approval. This roadmap is for review; the next work remains Phase 0 through `PLAN_NOW.md`.
