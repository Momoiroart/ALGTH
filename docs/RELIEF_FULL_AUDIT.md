# Relief audit and proposed next phase

**Window:** 12–26 November 2026 (Bangkok dates). **Evidence baseline:** Relief `2524f3fe` plus an uncommitted `journey.css` change; main `3d21570f`; last recorded Tester deploy `6b084194` from `b1c19058`. These are different snapshots. This is a repository and historical evidence audit, not a fresh hosted product gate. `PLAN_NOW.md` remains the active queue and was not edited.

## Coverage and limits

Reviewed the tracked feature and route inventory, Git/worktree state, the existing Graphify map for navigation, relevant source, `PLAN_NOW.md`, `CLAUDE.md` Rules 9/11/13, `TEAM_HANDBOOK.md`, `SUPERVISOR_UPDATE.md`, `FEEDBACK_2026-11-26.md`, the retracted visual score, the workspace inventory, and selected dated TEAM_CHAT and conversation evidence. Graphify returned a truncated result; source wins where the graph is stale. **The feedback ledger below is a reviewed subset, not an exhaustive transcription:** the broad TEAM_CHAT header search alone found 161 matches from Nov 10–29, including approvals, duplicates and non-feedback. Unreviewed posts and any private/offline feedback cannot be counted as addressed. No current authenticated hosted run, full role sweep, comprehensive repository test rerun, or workspace-wide content/credential scan was performed. No private data, exam content, credentials, or raw review archives were copied into this report.

Status key: **Observed** = specific runtime evidence, with date/surface; **Implemented** = source/commit evidence only; **Partial** = some paths passed; **Open** = defect or explicit missing gate; **Unknown** = insufficient evidence, not a failed feature.

## Element-by-element inventory

| Element | Works / evidence | Broken, in development or marked for rework | Before → after |
|---|---|---|---|
| Tester delivery | HTTP 200 at `/` and `/login` and Preview target confirmed on Nov 26 deployment | Signed-in hosted path and exact deployed visual gate not established | Earlier batch → feedback candidate shipped for Owner testing, not acceptance |
| Login form and role doors | Form rendered in real local Chromium; local signed-in student gate exercised; auth unit suite previously 378 passed | Hosted synthetic sign-in/reload and role variants need fresh proof. Direct-link, navigation-in-flight, and fallback still need browser coverage | Both doors forced Mok → source now cancels travel and keeps the station; companionless still paths may still default to Mok |
| Login journey loading | Local real-GLB payload regression passed for Garden/Mist; prior 123 journey tests passed | Nov 26 #26–27 showed missing companions/loads. #35–36 show scenes later rendered; neither proves reliable cold/warm loading or correct assets across all states | 24 MiB decoded texture cap → 27 MiB after measured stop+core+FX rejection; 2 MiB transfer and 32 MiB decoded total unchanged |
| Companion identity | `models.ts` selects optimized Mok/Tumtum; existing Wun/Tao retained | Owner #34/#36 reports old versions. Exact intended reference and displayed variant unresolved. `BoatJourney` uses separate sign-in plates; `RevisedFriendArt` uses shared stills. No assumption all old reports are cache | Runtime file switch did not simultaneously prove/update all still and fallback consumers |
| Tumtum animation | Candidate contains seven clips; local motion sampling and loader checks reported | Nov 26 #35: lower body/apron appears stretched toward camera. Exact clip, pose, blend, transform or weight cause not yet isolated | Static candidate → rigged/packed with name-mapped walk and plant contact timing. Clip presence is not animation quality |
| Mok animation | Whole-group float exists in `stationLife.ts` | New cloud-cat identity across paths still open; no request to redesign/rig again | Cloud → accepted cloud-cat; float retained |
| Signup, onboarding, invites | Registration component and onboarding/invite routes exist | Public `/register` intentionally not registered in production-like builds (`PlatformApp.tsx:51–52,220`, Rule 38h). End-to-end consent/validation/success and existing first-password/invite flows not freshly verified. Not a mandate to expose signup | Dev-only signup remains behind Owner gates; production absence is intentional |
| Student Home, navigation, rewards and schedule | Nov 26 local capture showed Home/sidebar, course progress and next quest | First-visit tour can obscure task, especially phone. Schedule/world/profile/reward transitions not freshly tested | Earlier shell → new rendered learner home; no gate claim for every state |
| Default Learn sea map | `/learn/courses` rendered default Cel map in local Chromium Nov 26 | Owner #32–33 reports broken picture/gaps/marker/banner. Need exact route and state; ResizeObserver warning was seen in the local route probe, causality unknown | Default `CourseChart` and classic `CourseDestinations` remain separate branches in `StudentHome.tsx:79–83` |
| Classic quest board | Local `/learn/courses?look=classic` rendered revised card | The fix targeted this route, not default. Light capture was faded, dark capture shows poorly legible accent and clipped-looking progress detail; verify stable render and actual CSS conditions | Tilted paper and framed inset → flush 16:9 tokenized CSS card on classic route only |
| 2D map previews / markers | Fallback has per-course WebP, trail, and marker positions | Reported gaps and broken visual continuity remain open; check alpha padding, crop, transforms and anchors in actual fallback. Living depth/reduced-motion gate missing | Art replacement and classic hover shift do not implement or verify default 2D parallax |
| CK L1–L3 grid | Local gate demonstrated L1 save/resume; mechanics and art implemented for lanterns, planting and cave | Re-test full path on current candidate. Board legibility and tour overlap open; L2/L3 end-to-end not newly demonstrated | Toybox assets replace flat tile renders; Kit animation strips preserved |
| CK L4–L8 plan player | L6 queue interaction and L8 board captured; repeats, retries, finale lock covered by historical tests | Actual full program execution, dark-state legibility and finale motion on deployed build unverified | Repeat blocks editable in place; short runs preserve queue; star backdrop added |
| CK L9–L12 worksheets | L10 art and L11 step-through rendered in local gate | Need complete current signed-in progression, responsive art/tour and answer/focus contrast | L10 navy off-model illustrations replaced with canonical silver Kit; L11 inline program example |
| CK stage backgrounds | Former hard Desert cut absent in inspected local L1 capture | Frost inset frame and Star layer boundary remain visible in Nov 26 local captures; motion extremes and reduced motion not passed | Opaque rectangular overlap → alpha composites; not all source plates form one coherent scene |
| CK completion and XP | Historical L1 suite completed twelve stages locally | Current gate spec lost XP-once case when visual capture cases were added. Restore from `a4d49f3e`; assert a positive award as well as no duplicate | Seven-test functional gate → eight-test capture suite without original completion test; test count misleading |
| Dark mode, focus and tour | Landing white-on-white captured, local `journey.css` change improved appearance in a later capture | That CSS is still dirty and cannot be attributed to deploy `6b084194`. White-on-cream chips/actions and low-contrast controls visible in local gameplay captures. No measured full matrix | Partial theme token correction, not WCAG or release sign-off |
| Other course families / shared UI | Luau historically 37 tests passed; POSN/HKICO/robotics and shared kit exist | No fresh runtime sweep. HKICO Python 29 games and broad tranche work are deferred; Mars remains later | Do not infer parity or completion from CK changes |
| Family, parent invite, teacher, school, operations, slips, schedule | Tracked features and historical handoffs exist | No current functional/visual finding established by this audit. Class editing/pairing and course selector feedback unresolved for this scope; CK staff assignment lane excluded | Historical work remains preserved; no blanket pass or regressions attributed |
| Preview DB / access | Historical read-only check found twelve CK lessons; dry-run showed no pending migrations | No fresh learner-by-learner access matrix; class names do not verify memberships. Grant deletion explicitly dropped | No access row deleted during this work |
| Devlog and QA | Devlog deployed previously; TEAM_CHAT records deploy separately | 97.3 score invalid. Later score post was not published in the blocked Devlog deploy; 80% rings are not proof of release readiness | Selected captures passed narrow checks → score retracted after Owner findings |
| Workspace | Only `gpt-ck-admin` checkout retired with exact-commit bundle restore; branch retained. Three CK non-ignored ZIPs hash-verified | Ignored files / full restore rehearsal open; one pending Relief CSS edit. Remaining worktrees not cleared | PLAN_NOW now points to one active Relief queue; preservation is not retirement |

## Dated feedback ledger (reviewed entries)

Quoted excerpts are exact where shown; TEAM_CHAT relays are distinguished from direct user messages. Status applies to the stated request, not adjacent features.

| Date / source | Feedback | Disposition |
|---|---|---|
| Nov 12, TEAM_CHAT around 84245, later relay | “left too empty, middle crowded” | P1 layout feedback; current non-CK gate unknown |
| Nov 13, TEAM_CHAT 78905–78909, Owner verbatim | “Move old design out. and make all of agent reach to the plan and put that in to claude .md too re organize make it less file to read and make sure all agent will reach the real plan” | PLAN_NOW single queue committed; old worktrees still require preservation/reconciliation |
| Nov 13, same source | “yes add the asset kit re set up the plan” | Shared kit exists; no evidence each affected screen used it properly |
| Nov 13, same source | “everytime when you hit end of any trench tell me to gate it after it pass your gate. also for all agent make them all score then self before hand it to you too. so now we have multiple gate of scoring.” | Not satisfied for the feedback build; score retracted |
| Nov 20, TEAM_CHAT 00:17 approval | “continue the workflow with no mistake till Tranch 1 ready wiiht 90%score on all then we'll check before push it” | Wider tranche not signed off |
| Nov 20, TEAM_CHAT 05:36 approval | “the class wizard for calss creating is greate. but the real class setup, the editing part lesson to add stdent account to make parent account to paor those old one is super confusing” | Class setup/pairing deferred, no current acceptance proof |
| Nov 20, TEAM_CHAT 05:41 approval | “corse selecter is a most confusing 1 in current Class wizard” | Deferred from current student work |
| Nov 20, TEAM_CHAT 84995, approval relay | “speed super matter” | Partial: optimization and tests; cold-load performance not signed off |
| Nov 20, TEAM_CHAT 08:50 approval | “when starting some task post start working too” | Posting exists; continued boundary coverage required |
| Nov 21–24, TEAM_CHAT 85929/86216/86237, builder notes | “The landscape is still plain flat dunes.” | Partial: new plates, but Frost/Star framing and in-motion continuity open |
| Nov 25, TEAM_CHAT 86940, Owner verbatim | “the must we focus on CK first” | Scope followed; quality gate still open |
| Nov 25, release plan / TEAM_CHAT | “Toybox 3D” | Approved art direction implemented for CK tiles and dioramas; not in-context acceptance |
| Nov 26, direct user | “drop the DB deletation. it's ok.” | Dropped, no grant removal |
| Nov 26, direct user | “no mok redesign needed it new already what do you mean it came from just cloud to cat cloud.” | Design accepted, float retained; display identity still open |
| Nov 26, direct user, images 26–27 | “wont load companion and island is tum tum and mok.” / “login still bring you to mok only” | Local residency regression and route change; browser journey coverage incomplete |
| Nov 26, direct user, images 28–29 | “island image preview is brokens” / “image preview leave gaps” / “stick the paper to the board with no design purpose” | Classic CSS changed; default preview/banner defect still reported |
| Nov 26, direct user, image 30 | “two differ bg and put them together” | Desert partial; Frost/Star and parallax open |
| Nov 26, same message | “account test is permit.” / “it name tester!!! it for testing.” | Authorized; historical tool block and anonymous smoke do not establish hosted login |
| Nov 26, direct user | “check Dark mode visibility for all element and text too” | Partial, visible contrast failures and missing matrix |
| Nov 26, direct user, images 32–36 | “still like stitch paer with the banner no fill and broken island view pic?” / “old model” / “tumtum animation is bad. it like his underpart are poking the screen” / “still old one.” | Open; latest Owner acceptance evidence contradicts broad pass claims |
| Nov 26, direct user | “proper source of thruth file” | PLAN_NOW sole queue on Relief; audit is evidence only |

**Remaining ledger work before calling it exhaustive:** enumerate dated source posts including replies/duplicates and review decks, split compound feedback into distinct requests, transcribe verbatim with source anchors, and attach a reproduction, commit, gate or explicit unknown to each. Ask for any missing offline sources only if they are needed to make a completeness claim. No unlisted feedback is treated as closed.

## Proposed next phase (not the active spec)

**Approaches considered:** (A) isolated cosmetic fixes first, fast but repeats wrong-route and false-green risk; (B) full visual redesign/rebuild, expensive and throws away approved assets; (C) **one exact-build vertical slice from login → default Learn → CK completion**, then expand coverage. Recommend C; it preserves usable assets and puts verifiable failures first. Keep Lantern Isles and Toybox 3D, use approved comps and existing library/kit before any new generation. Estimates are focused engineering time, excluding approvals, long browser runs and additional repro rounds.

### 1. Login/signup: unblock entry, then validate the journey (P0, 1–2 days; Tumtum repair may add 1–2, high risk)

- **Root cause / unknown:** production signup is deliberately dev-only, not an outage. Local stop failures proved a texture residency threshold issue; whether each hosted failure still has that cause is unknown. Still assets have distinct selectors. Tumtum deformation is observed, not yet diagnosed.
- **Files:** `platform/apps/web/src/PlatformApp.tsx`, `features/auth/LoginPage.tsx`, `features/auth/journey/{BoatJourney,RevisedFriendArt,models,assetManager,stationLife,scene}.*`, `features/registration/RegisterPage.tsx`, shared lantern-art revised stills and stage3d `character-motion.ts` (feature paths under web `src`, except shared packages).
- [ ] Write a red browser check for a selected-station login through role switching with the renderer ready and forced failure. Assert the form remains usable and displayed art matches the station. Record actual asset request, load state, scene camera and still identity for Garden/Mist at cold and warm starts. Fix only the path that reproduces the defect; keep size guardrails and the approved cloud-cat float.
- [ ] Capture Tumtum idle → walk → plant → recovery at actual camera; match the first bad pose in Blender. Measure lower-body bounds and ground contact through the bad transition. Isolate deformation vs scale/root motion/blend before changing the rig or clip; retain the prior export for comparison. Gate real playback and the local payload test together.
- [ ] Add build-mode signup expectations: dev route renders the approved flow, production does not expose it. Test first-password/invite flows on appropriate synthetic fixtures; public rollout requires a separate Owner gate. Recheck hosted sign-in via permitted synthetic tooling; if unavailable, keep that gate open.

### 2. Student view: fix the route users actually see (P1, 1–2 days, medium-high risk)

- **Root cause / unknown:** classic CSS changes cannot affect the default Cel route. Specific cause of the default thumbnail gaps/anchors still needs rendered measurement; do not infer it from the classic screenshot.
- **Files:** `StudentHome.tsx`, `chart/{CourseChart,CourseDestinations,ModuleIslandScene}.tsx`, `chart/{course-sea,course-destinations,lesson-journey}.css`, stage3d `pageLook.ts`.
- [ ] Write signed-in reproduction for default and classic routes plus 2D fallback. Assert art decodes and isolate preview frame/image/marker bounds at narrow and wide widths with first visit and tour dismissed. Confirm user-reported route per screenshot.
- [ ] Compare approved mock and actual layout, fix owning route only, reuse approved crop/asset and design tokens. Check parallax edges and reduced motion without moving hit targets. Tests assert clipping/overlap and correct destinations; opened screenshots and video establish framing and motion.

### 3. Coding Knight: restore functional protection, then fix visual defects (P0 tests / P1 visual, 1–2 days, medium-high risk)

- **Root cause:** visual captures replaced the completion regression. Background layers were authored as separate scenes; alpha does not remove inset framing or every seam. Dark token pairings over fixed light fills are visibly problematic; measure individually.
- **Files:** `platform/tests/ck-student-gate.spec.ts`, `platform/packages/ui/src/{gameZone.tsx,gameZone.css,grid.css,art/}`, web `features/student/players/{grid.css,knight/worksheet.css}`, `features/shell/page-tour.css`.
- [ ] Restore the historical L1 completion case alongside the capture cases; assert completed status, a positive single lesson award and no second award after reload. Use isolated synthetic fixtures and verify policies before shared DB tests. Run dedicated CK desktop and phone projects; preserve lesson resume and program queue coverage.
- [ ] Capture Desert/Frost/Star at still and movement extremes and worksheet first-visit interactions. Recompose with existing source artwork; check panel/chip/control contrast on actual backgrounds, target sizes, and tour obstruction in both themes. Use browser evidence to choose changes rather than buying more art.

### Release rules and first three code changes

**First three:** (1) restore XP-once functional regression; (2) add actual-browser login station/asset and fallback regression with diagnostics; (3) add default Learn map preview geometry and image-decode regression. Confirm each historical failure before changing product behavior.

Before UI edits confirm the Impeccable hook resolves Lantern Isles. Use Systematic Debugging and TDD for failures, Impeccable + UI/UX Pro Max and applicable Craft proof for interfaces, and Blender rigging/animation/asset QA for deformation. Open current and approved references for every required Rule 11 row: 1920/1440/1366/768/375, Thai and English, product checks at 1440×900 and 390×844, and both themes for affected surfaces. Record measured contrast and in-motion evidence, every view ≥90, code checks green, no unresolved review defects. Use one exact candidate, label Relief self-review, and retain Owner sign-off. Post START/HANDOFF/REVIEW/BLOCKED and update supervisor evidence when executing. No spec edit, public signup enablement, deletion, retirement, product merge or deployment in this audit.
