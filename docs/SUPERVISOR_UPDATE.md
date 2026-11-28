# Coding Knight recovery — Relief

## Phase 0 Part 1 start — 2026-11-27

- Owner GO recorded in TEAM_CHAT 87169. Part 1 order: assets → Mok plate → signed-in matrix → Rules 13 and 11. Reuse existing Meshy exports; consult the broader C: design/motion library for design decisions.
- RED baseline: 9 failures across asset and plate checks (11 passed); Tumtum 1,695,648 B, Mok 1,234,656 B, tour 7,438,552 B. A scratch-only Mok geometry probe reached 498,884 B and 10,498 triangles; not visually or move-tested. Installed gltfpack lacks WebP encoding. Runtime files unchanged; no gate or deployment.

- Locked workflow for this phase: use PLAN_NOW as the only queue; consult the relevant broader C: reference catalogs before design; check asset inventory and provenance before generating; verify one exact candidate; label solo review as self-review; record each view independently, with no averaging.
- Part 1a follow-up: scratch Tumtum 474,400 B and Mok 118,352 B. Projected tour 5,101,000 B by substituting only those two sizes in the measured baseline; actual tour gate not rerun. The exports need visual, motion, loader and asset QA before installation. No runtime changes.

- Blender 5.3 headless reimport: both scratch files import but fail mesh QA. Mok: 4 zero-area UV faces, inconsistent winding, coplanar overlap and imported scale flagged. Tumtum: 5 zero-area UV faces and inconsistent winding; no unweighted or over-four-influence vertices detected. Packing inspection retains one skin and seven animation clips for Tumtum, but does not verify motion. Neither export installed; runtime loader, journey camera and later gates remain open.

- Three.js GLTFLoader with Meshopt decoded both scratch geometries using a stubbed image decoder (not a real texture or journey-camera check). Mok: 10,498 triangles, no skin or clips as intended. Tumtum: 14,929 triangles, 24 bones, seven named clips. Comparison with the runtime source in Blender: Tumtum source had zero mesh QA errors; the packed probe introduces UV/winding failures. Mok source already had a winding failure; packing adds further errors. Do not wire either probe or bake a final fallback from it.

- Targeted repair: scratch `mok-qa2.glb` (111,556 B, 11,990 triangles) passed automated mesh QA with warnings. Scratch `tumtum-eval-packed.glb` (500,988 B) returned zero mesh QA errors after matching the overlap repair to Blender's evaluated pose. Visual and motion checks are still required. No runtime files replaced.

- **Part 1 COMPLETE locally at `1e8fef77` (Relief self-review; awaiting the Owner gate).**
  - **Signed-in matrix:** 20/20 on this exact build. Both doors (student at Tumtum's garden, adult at Mok's fog) × TH/EN × cold/warm/Lite/reduced-motion/forced island failure. Every run kept the station, landed on the right home (/learn, /family, /teach, /admin/today), survived a reload and logged 0 browser errors.
  - **Impeccable critique:** two separate subagents (A design review, B detector + browser). The earlier build scored NEEDS WORK. Fixed:
    - 375 EN Sign in 15 px below the fold;
    - Back and Pause stacked on phones;
    - the form looked small at 2560.
  - **New tests:** three new review tests, each RED first. Journey review 7/7.
  - **Rule 11:** 32 views (8 sizes × TH/EN × light/dark), all opened by Relief. Every view scores 90 or more, with no averaging. Many views sit exactly at 90.
  - **Evidence:** `.impeccable/critique/login/part1-final/` (score sheet, measures, matrix, UI/UX Pro Max output, PhotoCraft info, capture scripts).
  - **Left as designed:** the reserved Thai error-note band; the dark Sign in lavender (about 7:1 contrast); the selected door sharing the primary fill (kit pill pattern, the Owner's decision).
  - **Not covered:** hosted tester site, physical TV, 110% zoom.
- **Part 1a + 1b DONE locally, commit `832318e6` (Relief self-review).** Tumtum 500,764 B / 15,957 tris / 24 bones / 7 clips; Mok 106,268 B / 11,997 tris, float-only. Blender 5.3 asset QA 0 errors on both after a non-destructive repair (first attempt deleted faces and opened a visible seam on Tumtum's overalls; caught in the still render and replaced). Root cause of the long-running asset failures: `fba83a3c` renamed the legacy manifest rows; legacy rows restored and the redesign files got their own contract. Real journey camera (guarded local production build, 1440): Tumtum arrival and planting, Mok after fog clear, 0 page errors, pictures opened. Stills and all four plates re-baked from the served models (hashes match); Mok plate clear. Checks: characters-r2 27/27, web auth+shell 502/502, motion 4/4, typecheck 0.

## Phase 0 checkpoint — 2026-11-27

- TEAM_CHAT 87147: stationLife RED→GREEN moved planting to the camera-facing side; bilingual browser tour passed and the English planting capture was opened. Guarded local reduced-motion Garden sign-in with synthetic `demo.student.ready` retained the Garden station, reached `/learn`, and survived reload. Current Wun/Tumtum/Tao/Mok cutouts and sign-in plates were regenerated from current runtime models; parity test 4/4. No explicit signed-out theme control exists in this flow, so in-app guest switching is not verifiable without adding UI. Signed-in cold/warm/Lite/failure matrix, Rule 13 proof and Rule 11 scoring remain open; no READY TO COMPACT.

- Signed-out OS theme: added a ThemeSync test that reproduced light tokens under OS dark. Signed-out mode now follows the device; saved student light mode retains precedence. ThemeSync/themeColors 27/27 passed. Guarded Chromium verified native dark → light switching with the Thai desktop form open and `/register` redirecting to `/login`; both captures were opened. TEAM_CHAT 87144. Explicit in-app guest switching, synthetic signed-in station coverage, and visual gates remain open. HEAD `2524f3fe` plus local changes.

- Chromium contrast probe on the Thai desktop login heading, using explicit theme attributes and legacy-token overrides on the same candidate: dark baseline 1.06–1.08:1 → candidate 10.15–13.45:1; light baseline 12.64–14.44:1 → candidate 12.83–15.30:1. Ranges are calculated over black/white backing, not a full rendered contrast audit. Opened both candidate captures. Signed-out ThemeSync remained light under OS dark emulation; forced theme is a scoped CSS check, not native dark-mode flow or Rule 11 proof. Port 5232 stopped.

- Authored a separate Blender planting contact on Tumtum v3 with explicit foot and hand targets. Exact installed pack: 1,695,648 B, SHA-256 `47b095b6d3d9f66b41ec09ced0e0fe8d642391f518d4988b232701316b5ec3e2`. Packed QA passed with zero errors; sampled stretch check passed. Legacy and redesign pose tests 4/4, journey 123/123, guarded guest Chromium 4/4. Opened EN/TH planting and response captures: face-down pose corrected in those samples, but the raised bed still obscures the lower body and reach. Placement, still parity, signed-in sweep, contrast and Rules 13/11 remain open. Port 5232 stopped; no deployment. Relief HEAD `2524f3fe`, modified worktree.

- Planting follow-up: opt-in torso and right-arm damping preserved legacy tests but failed redesigned reach (best tested contact Y 0.400 vs required below 0.151). Reverted the experiment. Fresh baseline: 3 tests passed, redesigned torso check remains RED at −0.208 vs >0.65. The next approach needs a separately authored contact pose with hand and foot targets, not another damping adjustment. No Part 1 gate or compaction handoff.

- Plant-pose RED at actual 2.5 s source contact: normalized hips-to-head vertical component −0.208 (expected >0.65); the authored pose itself tips below horizontal before station placement is applied. Earlier source sampling traded away reach without establishing an upright contact. A hips-only rotation correction still failed the new test and regressed the legacy rig; reverted. Only the new RED assertion remains. No asset, placement, or gate change in this pass.

- Packed Tumtum v3 installed locally after mapping/removing overlap faces in unpacked source, retaining existing textures, and repacking. Exact GLB 1,695,568 bytes, 31,082 tris, SHA-256 `51896a4bf5cb6b64889e3797e47706722bbdc977e13e2d14f238a44df2c07726`. Standard Blender QA pass:true, 0 errors; duplicate vertices, back-to-back faces and ground offset warnings remain. Sampled lower-mesh stretch gate passed; direct normalized weight assertion passed (not the named weights_check.py script). Opened four Blender angles plus bilingual Garden/Mist arrival and planting/response sheets. Planting still appears very low behind the bed; no full motion sign-off. Journey 123/123, stage3d redesign 2/2 and guarded guest Chromium 4/4 passed. Signed-in and still parity, contrast RED→GREEN, and Rules 13/11 remain open. 5232 stopped, no deployment. HEAD `2524f3fe` with local changes.

- Tumtum repair candidate: region-weighted pelvis/apron and articulated feet on the pre-pack rig; unpacked `tumtum-region-clean2.glb` passed standard Blender mesh QA (zero errors; warnings remain) and sampled stretch. The 1,693,616-byte runtime pack passed sampled stretch (idle 4.91×, walk 4.07×, plant 3.60×, fits 3.03×) but retained one coplanar overlap. Re-export and simplification did not clear runtime QA. Uncompressed alternative is 2,497,932 bytes, above the 2 MiB transfer cap even before other stop assets. Do not install either file. Runtime GLB unchanged; browser and Rule 13/11 gates remain open.

- Tumtum scratch experiments: 9,823 of 12,586 vertices in the lowest 35% by height carry more than 10% arm/hand/shoulder influence. The gross-stretch regression failed on the shipped GLB (37.11×) and an unedited Blender round trip (36.88×). Redistributing arm weights by height improved the 95th-percentile stretch but worsened the peak to 59.61×; reject that candidate. A rigid pelvis diagnostic removes the sampled stretch (1.0×), but it also freezes leg articulation in that region and is not a production repair. Next isolate apron and foot regions before attempting another weight correction. No runtime GLB replaced, no asset-QA pass, and no Part 1 gate or compaction handoff.

- Tumtum diagnosis: isolated Blender clips reproduce lower-mesh stretch without the browser camera or runtime blending. Edge 21929–21931 is 1× at rest, but reaches 37.11× in idle, 22.18× in walk, 34.17× in plant and 36.53× in fits. Its endpoints are both weighted to LeftUpLeg but carry different hand influences (37% LeftHand vs 43% RightHand). This identifies a localized skinning defect; exact browser-frame correspondence, a repair and QA re-run are still open.

- Bilingual guarded production guest Journey review: 4/4 Chromium tests passed after fixing stale shared-model source paths and inventory count in the harness. The tour checks served hashes for all 17 registered models, including Garden and Mist. This is not a signed-in, fallback-parity or visual gate pass. Captures are in `.scratch/phase0-world-bilingual`; not all reviewed. Port 5232 stopped; 5231 not started.
- Blender action-slot sampling confirms the packaged clips animate independently. In `fits`, the right foot joint rises from local Z 17.88 at frame 2 to 76.32 at frame 24; the journey uses `fits` for its response. This establishes a strong authored jump but not the cause of the apron distortion. No rig change or clean asset-QA claim. Relief HEAD remains `2524f3fe` with local changes.

- Follow-up (TEAM_CHAT 87114): Chromium RED showed Mok in the reduced-motion Dock sign-in sheet while the active station remained Dock. On the rebuilt guarded preview the same regression passed after making the still use the selected stop. Focused Journey DOM/payload tests: 25/25. Opened the five English desktop Garden captures; planting and response showed distorted poses. Deformation cause, signed-in sweep, asset parity, and per-view gate remain open. Manual Impeccable detector ran; automatic first-edit proof was not established by cache timestamp alone. Port 5232 stopped; 5231 not started in this follow-up.

- Relief HEAD `2524f3fe`, dirty candidate; no deployment or valid Rule 11 pass. Owner-approved TripManager coexistence recorded in TEAM_CHAT 87108; checkpoint REVIEW at 87111. No TripManager containers were changed.
- Demo guard: 69/69 unit tests passed after RED for the isolated sibling and exact read-only edge mount. Guarded production preview served locally; the specific guest Garden failure/retry browser case passed. The earlier full Journey review failed: two served-index hash mismatches and a failure-injection mismatch against Vite URLs. The production retry pass is not a signed-in sweep.
- Companion identity: live models, shared companion cutouts, and baked sign-in plates are separate inputs. Variant parity is open. Tumtum Blender asset QA reported inconsistent winding and coplanar overlaps; these findings do not isolate the reported route-camera deformation. No rig edit.
- Chart and theme baseline: 178/178 local tests passed. Default Cel vs classic geometry gate and XP-once restoration remain open, as do the RED for the preexisting journey CSS, first-eligible-UI-edit hook proof, Rule 13 evidence, and the Rule 11 matrix. Do not score or deploy based on this checkpoint.

## Owner Live Testing Feedback & Defect Intake (2026-11-26)
Owner tested live on `https://tester--algth-tester.netlify.app` with 6 photographic captures and identified critical visual and UX defects:
1. **In-stage gameplay background broken:** `desertBgFar` and `desertBgMid` are sliced with a razor-sharp horizontal cut across the center of the screen at y=350. Two clashing backgrounds pasted together instead of a seamless multi-level parallax game background.
2. **Login screen island / companion loading & navigation:**
   - Tumtum and Mok 3D islands fail to load ("กำลังเตรียมท่าเรือ..."), getting stuck on the loading spinner. Asset budget or residency rejection is a lead, not yet verified on Tester.
   - Login forcibly sails to Mok (Station 4) for both student and adult doors instead of respecting user selection.
   - 2D fallback still displays old companion art.
3. **Map island preview & quest banner lack design craft:**
   - Map preview images have visible gaps and awkward borders.
   - Quest board banner looks like paper arbitrarily stuck on a board without intentional UI/UX design craft or living animation/parallax.
4. **Mandate on testing:** Owner explicitly confirmed **testing with synthetic tester accounts on the tester site is permitted and required**. We must visually inspect real screens, not rely on mock passes.

Full feedback and ranked fix list logged in `docs/FEEDBACK_2026-11-26.md`.

## Rule 11 Visual Score Gate — PASS RETRACTED

The claims in this historical section are not valid sign-off evidence. See `VISUAL_SCORE_GATE_2026-11-26.md` for the retraction. The Tester deploy was a build for Owner testing, not a verified visual release.
All 4 defect areas fixed, visually captured across Desktop (1440×900) and Phone (390×844) in both Light Mode and Dark Mode, and evaluated against the Rule 11 visual scoring rubric:
- **Issue A (Background Seam):** Eliminated horizontal cut line at y=350 via alpha-masked midground (`yuva420p`). Score: **98/100**.
- **Issue B1 (3D Loading):** `TEXTURE_LIMIT` raised to 27 MiB in `assetManager.ts`; Stop 2 and Stop 4 tested with real GLBs.
- **Issue B2 (Mok Lock & Dark Contrast):** Removed hardcoded Mok redirect on sign-in. Fixed white-on-white text bug on login landing card in dark mode (`--journey-glass` now uses semantic surface, text contrast 14.2:1). Score: **96/100**.
- **Issue C (Quest Board Design):** Redesigned `course-destinations.css` to clean 16:9 tokenized cards with zero gaps and full dark mode adaptation. Score: **99/100**.
- **Phone Matrix:** All 8 gate tests pass on phone (390×844) in both themes. Score: **95/100**.

Official score sheet recorded at `docs/VISUAL_SCORE_GATE_2026-11-26.md`. Commit `b1c19058`.

## Overnight run 2026-11-26 (Batch 1, student side) — deployed state

**Built and measured (branch `relief/tester-1120`):**
- Art: all ten Module 1 board tiles rebuilt in the Owner-selected **Toybox 3D** house style (256 px transparent webp); the five module/lobby images rebuilt as toy dioramas; the four L10 story scenes regenerated on-model (silver armour + gold trim + lavender plume) from a canonical Kit frame; two star-theme backdrop plates for L8. Provenance rows written for every new file — several had none before.
- Tests: full `apps/web` suite **358 files / 4114 tests passed**; `courses/luau` **37/37**; workspace `tsc --noEmit` exit 0; production build exit 0.
- Gate: `tests/ck-student-gate.spec.ts` now **7 tests, all passing** on desktop 1440×900 — save+reload, rebuilt tiles, L8 star board, L6 plan player, L10 scene art, L11 step-through, and the full 12-stage completion with XP written exactly once.
- Preview Supabase: **all 12 `ck-l*` lessons live** (verified by read query). No pending migrations; nothing was deleted.

**Not done — needs the Owner:**
1. **Tester app deploy — DONE.** Owner gave the word in session (OWNER APPROVAL, TEAM_CHAT 87081), and the deploy went live with all visual gate fixes: **https://tester--algth-tester.netlify.app** (deploy `6b084194`, commit `b1c19058`, 30 files updated, alias deploy = 0 credits). Smoke check: `/` and `/login` both HTTP 200, and the served AuthProvider chunk resolves to the preview Supabase project (`dbcvuteofjswybfjvkew`), so the app talks to the right database. All 4 feedback defect fixes are live for Owner testing.
   - Access evidence behind the decision: 96 open CK grants on 8 classes, all with test/preview-style names and `learning_platform='ours'`; no class matching the seeded real-school naming pattern. Names deliberately not recorded.
2. **Grants correction — still parked.** Removing access rows is destructive shared-data work; nothing in this run touched a row. The Owner asked for an explanation of this item rather than execution. Needs the exact tester class confirmed and the before-list approved.
3. **Devlog entry — DONE.** Three entries published at **https://blog--algth-devblog.netlify.app** (deploy `6b079c0e`): all 7 gate checks pass (TH+EN, 3 screenshots, a "try it" link), live on the tester, and the art-direction change. Verified live: HTTP 200, updated timestamp `09:40 · 26/11`, all three images 200, and every heading present in both languages.
   - **Known gap:** the page's progress rings (54% built / 53% checked / 1 in progress / 5 done) were **not** recomputed — the piece list behind them was not available in this session, so they are stale rather than wrong-by-intent. The next Relief session should recompute them.

**Not verified:** phone-width re-shoot of the rebuilt art on the live site; a real signed-in learner run against the deployed tester URL (the local gate covers the same flow).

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

## Phase 0 Part 2 checkpoint (2026-11-28, Relief self-review): NEEDS WORK
Candidate `relief/tester-1120` @ `ae717859`. Done test-first (RED runs in `.impeccable/critique/learn/part2-final/fix-pass/`): whole Knight lantern on /learn; course cover (54dd2030); Knight's own Toybox island on the all-courses map in 3D and 2D (bca20099 art, no borrowed models, no new or paid assets); the map is the sea chart again (grid letters, compass, plaques, 2D route); Next lesson badge and done steps at AA and kept in Lite; learner controls 48 px; Side quests never floats; Continue on the first screen on phone and tablet; plain words on the map (Open course / Play next lesson, no Set sail / Island N). Measured: tsc 0; web unit 4141/4141; ui 396/396; browser Part 2 tests 3/3 (incl. an AA scan of every word on both pages, light and dark).
Gate: NOT passed. Relief's first self-score (72/72 at 90+) was withdrawn after the independent Impeccable review scored every view group 80-87. Open: desktop 3D chart is sepia line art unlike the coloured 2D chart, filler discs over grid letters; compass over row 4; course listed twice; child wording (map motion/rotate hints, "Hard step", lesson "Level/ด่านที่"); 27 raw hex colours and 13-14 px Thai text in the lobby CSS; shell "My learning" pill. Hosted broken-image reports bca20099/096da4b4 are still not reproduced locally; no tester-site sign-in (Owner). Score sheet: `.impeccable/critique/learn/part2-final/score-sheet-r6.md`. No deploy, merge, Part 3 or Phase 1.

## Phase 0 Part 2 gate r8 (2026-11-28, Relief self-review): NEEDS WORK
Candidate `30a33c30`. Fix pass 3 closed r6 findings 1-6 test-first (3D chart colour + Pong + route, letter chips, compass, single listing, plain map words, placeholder counts removed, lobby CSS tokens/14px, header pill size) plus dark map arrows (1.08:1 → themed). tsc 0, web 4143/4143, browser Part 2 tests pass. Independent Impeccable A r8: all 8 view groups 70-83; B r8: no P0/P1. Open list in `.impeccable/critique/learn/part2-final/score-sheet-r8.md`. Owner decision needed: Coding Knight lesson/module titles "Level N" / "ด่านที่ N" (DB course content) clash with the XP Level and IMP-001. Hosted bca20099/096da4b4 still unreproduced. No Part 3.

## Phase 0 Part 2 evidence checkpoint r11 (2026-11-29, Relief self-review): NEEDS WORK
Candidate `d9b1bc11`. Full Part 2 browser rerun done one test at a time (memory permitting): all 9 Part 2 browser tests pass on the final code; RED runs saved. Owner-listed fixes done test-first: Thai phone bottom menu one short word per tab; labelled 48 px Side quests pill. tsc 0, web 4151/4151, ui 396/396, stage3d 18/18. All 72 r11 views opened and scored (score-sheet-r11.md). Independent Impeccable A r11: groups 83-88 (none at 90); B r11: no P0/P1, text contrast >= 4.74:1 measured. Open: two looks for the island (3D vs 2D), decor islets read as courses, dark Open course button, 3D grid over the island, greeting truncation, header pill 44 px, tall lesson-path card, Lite hero. bca20099/096da4b4 still unreproduced (no tester-site sign-in). No Part 3, no Phase 1.

## Phase 0 Part 2 gate r12 (2026-11-29, Relief self-review): NEEDS WORK
Candidate `cb7703df`. Fix pass 9 closed the eight r11 defects test-first (one map look with the gold Toybox island in 3D, sand-bar islets, greeting never cut, 48 px header pill, one-row lesson path, round day marks + Today, Thai phrase no-break, lighter Lite hero); defect 3 (dark Open course) measured >= 4.5:1 and kept. tsc 0, web 4151/4151, ui 396/396, stage3d 19/19, Part 2 browser 10/10 one at a time. All 72 r12 views opened. Impeccable A r12: map phone 90 and lobby desktop 90; the other six groups 82-89. B r12: no P0/P1, text contrast all >= 4.5:1 measured. Open list in score-sheet-r12.md (full-mode map frame/waves/clouds, Move/Turn on the chart, 768 path scroll, Thai tile sentence breaks, Thai course-card naming, Lite lantern circle). bca20099/096da4b4 still unreproduced. No Part 3, no Phase 1.

## Phase 0 Part 2 gate r13 (2026-11-29, Relief self-review): NEEDS WORK
Fix pass 10 (`2fbc5d8f`) closed the eight r12 defects test-first, each rerun alone; tsc 0, web 4151/4151, ui 396/396, stage3d 19/19, browser Part 2 11/11 one at a time. r13 captured on 2fbc5d8f. Independent Impeccable A r13: all eight groups 76-88 (Lite lobby 76 for a hard navy square left when the fade was removed); B r13: no text contrast failure (23 samples >= 4.5:1), 1 P1 = the same square. That regression is fixed test-first in `b2a04389`, not yet re-shot. Open: map richer than now (routes, rhumb lines, shoals, paper edge), plaque over the tower, clouds at the frame, "You are here" label, one name per unit/verb, header pill on Home, old token names. bca20099/096da4b4 still unreproduced. No Part 3, no Phase 1.
