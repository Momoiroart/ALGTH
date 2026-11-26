# Coding Knight recovery — Relief

## Overnight run 2026-11-26 (Batch 1, student side) — deployed state

**Built and measured (branch `relief/tester-1120`):**
- Art: all ten Module 1 board tiles rebuilt in the Owner-selected **Toybox 3D** house style (256 px transparent webp); the five module/lobby images rebuilt as toy dioramas; the four L10 story scenes regenerated on-model (silver armour + gold trim + lavender plume) from a canonical Kit frame; two star-theme backdrop plates for L8. Provenance rows written for every new file — several had none before.
- Tests: full `apps/web` suite **358 files / 4114 tests passed**; `courses/luau` **37/37**; workspace `tsc --noEmit` exit 0; production build exit 0.
- Gate: `tests/ck-student-gate.spec.ts` now **7 tests, all passing** on desktop 1440×900 — save+reload, rebuilt tiles, L8 star board, L6 plan player, L10 scene art, L11 step-through, and the full 12-stage completion with XP written exactly once.
- Preview Supabase: **all 12 `ck-l*` lessons live** (verified by read query). No pending migrations; nothing was deleted.

**Not done — needs the Owner:**
1. **Tester app deploy — held.** The deploy guard stopped it because the L6–L12 access scope is unresolved. Read-only evidence gathered afterwards: Preview carries **96 open CK grants across 8 classes**, and **all eight carry test/preview-style names and `learning_platform = 'ours'`**; none matches the seeded real-school class naming pattern. The names are deliberately not recorded here. That is not the same as "tester class only", so the deploy still waits for one word from the Owner; the risk is low and bounded to the preview database.
2. **Grants correction — parked.** Removing access rows is destructive shared-data work. It needs the Owner to confirm the exact tester class and approve the before-list. Nothing in this run touched those rows.
3. **Devlog entry — not published** (same access question; the entry text is ready).

**Not verified:** phone-width re-shoot of the rebuilt art, and modules 2/3 driven end-to-end on the deployed site (the local gate covers them, the tester deploy does not exist yet).

## Finale art checkpoint
Reserved the baby-dragon artwork for L8’s finale rather than using it on every Torch obstacle. The finale renders one dragon before and after the hearth opens; a focused regression checks both states and the no-Torch failure. Typecheck and 34 focused tests passed. This is still the shared Torch mechanic, not a separately modeled hearth encounter.

## Repeat, completion, and phone layout checkpoint
Queued Repeat blocks can be edited in place and show the current iteration. Short and blocked runs retain their program and attempts. A cleared finale can be submitted after reload; retrying a failed completion in the same session does not record a second run. Chromium checked all 12 lesson openings at 390 × 844 in Thai and 2560 × 1440 in English: after fixing the L9 stepper overflow, no image decode failure or horizontal page overflow was detected in those opening states. No hosted persistence or release claimed.

## Module 3 playthrough checkpoint
Chromium at 390 × 844, Thai, reduced motion: played all 16 questions through the registered L9–L12 player and verified a completion callback for each lesson in a no-save harness. This does not verify Preview persistence or XP. L10 uses scene icons and L11 has step-through examples; dedicated illustrations and animated examples remain open.

## Module 2 playthrough checkpoint
Typecheck and 50 focused tests passed. In a no-save Thai Chromium phone run (390 × 844), L6 stage 7 loaded its ice artwork, cleared the ice without leaving stone rubble, and reached the win screen. L8 stage 12 loaded the dragon artwork, won after Torch, and kept the dragon visible. A DOM regression verifies the same route cannot win without Torch. L8 still reuses the existing obstacle rules; no signed-in save or XP verification is claimed.

## Tester release checkpoint
Current typecheck and 395 chart/player tests passed. Preview migration dry run found no pending migration. A read-only access audit found 56 open grants for L6–L12, 49 outside the named tester class. This does not establish learner exposure. No Preview writes, Tester deploy, or DevLog publication in this pass. Keep the release gate open pending verified synthetic-only access and signed-in play/save/reload checks on the exact candidate.

## 2D integration checkpoint
START recorded in TEAM_CHAT at line 86915. Reused downloaded Meshy PNGs for guardian, ice, key, gate, dragon and Pong reactions; WebP derivatives are wired into the local grid player. Desert and frost each use two generated plates with the existing position-driven motion. Kit unchanged. Typecheck passed; player/chart/UI slice: 790 tests across 60 files passed (existing ChoiceGroup key warnings). No browser visual gate or release claimed.

## Local browser checkpoint
Chromium at 390 × 844 with reduced motion decoded both desert plates and Pong’s idle portrait in L5. In Thai L7, Chromium decoded the generated key and gate images; Repeat 6 Right collected the key, opened the gate and reached the win card. Local web build passed. These are targeted no-save checks, not the full visual or hosted persistence gate.

## Lobby and regression checkpoint
HKICO lobby now selects the authored desert poster from the active module rather than allowing a generic 3D island to replace it locally. This does not change POSN classification or course access. Typecheck and the final targeted chart/queued-player run passed (21 tests); signed-in browser coverage is pending. The two-worker full-suite rerun exited successfully: 619 files passed, 1 skipped; 12,630 tests passed, 2 skipped. The earlier higher-concurrency teardown failure was not reproduced. This is a test checkpoint, not the signed-in browser or release gate.

## 3D staging checkpoint
Blender MCP could not connect to localhost:9876 and reported that the installed addon is behind protocol 16. Runtime models were not swapped; the raw generated files should be reused once model processing is available.
Tumtum and Mok Meshy GLBs downloaded alongside, not over, live models. Wun, Tao and Pong raw originals were previously preserved separately. All five need runtime optimization, animation/attachment review and in-app visual checks before replacement. Base companion story stills and the shared Pong map marker are wired locally, as are Pong’s worksheet reactions. Evolved forms and remaining legacy surfaces still need review. The first full regression run had four failures; all three affected files passed together on targeted rerun (105 tests) after pinning exact CSS exceptions. Full rerun: 12,629 passed, 1 failed, 2 skipped. The remaining failure was a PyStepsPlayer teardown timeout; the run also reported a CodeMirror reentrant update from PyStepsPlayer.replay.test.ts. Root cause is not yet established. Release gate remains open. Remaining: full Module 1–3 visual and signed-in gameplay sweep, missing art and legacy surfaces, Preview cohort verification, exact Tester build release and bilingual DevLog.

## Candidate and test-recovery checkpoint (2026-11-25)
Release candidate identified as `relief/tester-1120` @ `1b554a24` plus an uncommitted working tree (31 tracked files changed, diff hash `24e53f26`; untracked art assets separate). The plan-player regression coverage lost when an uncommitted test file was overwritten has been rebuilt: Repeat edit in place, queue retained on a short run, failed completion retried without a second run record, finished board set resumed, and the finale torch lock (both directions). Measured on this candidate: full `apps/web` suite 358 files / 4114 tests passed; `courses/luau` 37/37 passed; workspace `tsc --noEmit` exit 0; web production build exit 0. These are local checks on the exact working tree, not a Tester or Preview pass. Open: Tester access audit (49 grants outside the tester class); `gpt/ck-admin-m1-m3` has zero product commits vs master; the signed-in play/save/reload/XP flow has not been run. Order of work is kept in `docs/CK_M1-M3_RELEASE_PLAN.md`.
