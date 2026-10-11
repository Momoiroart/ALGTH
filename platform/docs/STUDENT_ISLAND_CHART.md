# Island chart and lesson path — approved motion piece 1c

Owner scope: Relief's 11 October 21:22 approval, after the login and lobby. Branch `gpt/student-island-chart` stacks lobby `b3e56092` and the own login return `5ddbcb95` (cherry-picked as `b1c7c763`). No Claude lesson runtime, original art, backend/access, auth, schema, data or paid asset changes.

The Learn page has a sea route above its lesson list. Real unit links carry the selected class and unit. The boat and friend mark the server map's next open lesson; choosing a different unit never changes that progress marker. A locked unit can be opened to read its list, but a locked lesson has only a focusable “Why is this locked?” explanation action, no lesson link or player preload. The ordered path retains every lesson. Practice scores and trap cards remain outside the unit region and keep their class-wide scope.

## Motion and resource contract

- Approved runtime island, boat, fog and one friend; the shared stage owns DPR, the page-wide ceiling, probe, hidden/offscreen pause, context loss and disposal. Character life uses the dock life kit. No new dependency.
- At most three decorative islands on Medium/High, one on Low; at most eight decorative stones around the real next lesson. Every unit/lesson stays available in DOM, including those outside the decorative window. No WebGL hit targets, canvas text, page-wheel capture or copied six-stop login rail. Unit changes use its shared easing curve over 600 ms.
- Immediate local still and real links; load after two animation frames. Reduced motion, Lite/page Lite, load failure and 20-second timeout retain the still. RM/Lite never request the scene or Three. Shared idle rate is at most 24 fps. The pause button stops life and pending beats.
- Finished lessons light the island lantern; the completion icon means the whole unit is complete. Locked units keep fog. A confirmed unlock lifts fog and a completion lights/scales its lantern once, at most 850 ms of active scene time. The DOM change motion ends at 900 ms; its status remains readable until the next map update.
- A bounded in-memory observer keeps one learner's IDs and two flags (finished/open), up to eight class scopes. It stores no titles, answers, marks, mastery, XP, correctness or persistent data. First load, new unknown lessons, unchanged refetch, mastery upgrade and removal never create beats. Another learner or an empty learner clears remembered scopes. There is no award write or invented progress.
- Thai/English controls, normal links/buttons, visible focus, 44 px minimum controls, winding DOM list, no colour-only state, no fixed overlay. Locked explanations remain readable without motion. No decorative audio is added.

Offline budget checks read and hash actual runtime GLBs against their manifest. Largest subset: 504,640 B; conservative subset + Basis 584,862 B + 800 KiB reserve = 1,908,702 B. Worst geometry estimate including three island/fog copies and character hulls: 50,158 triangles; worst draw estimate 41. Low: at most 30,990 triangles / 31 calls. Four shared 1024² RGBA atlases = 16 MiB. These are source estimates, not GPU/network evidence; Relief must measure the built candidate.

## Reproduce and gate

From `platform`, sequentially:

```powershell
pnpm exec vitest run apps/web/src/features/student/chart apps/web/src/features/student/practiceScorecard.test.ts apps/web/src/features/student/courseMap.test.ts apps/web/src/features/student/dock/dock.test.ts --maxWorkers=2
pnpm typecheck
pnpm build
node scripts/check-lesson-chunks.mjs
pnpm exec vitest run --maxWorkers=1
pnpm --filter @algorithmics/luau --filter @algorithmics/robotics test
```

Compilation uses synthetic build-only Supabase values, never cloud secrets. It proves compilation/chunk isolation, not authentication or hosting readiness. No GPT browser/DB/e2e/deck was run. Relief owns the accepted numbered EN/TH PC/tablet/phone review, actual framing/focus/contrast, controls at 390 px, true refresh/lesson-return changes, Low/Medium draw calls, texture/transfer measurements, load failure and five-entry cleanup.

Failure ledger: first focused run found one obsolete scorecard adjacency assertion, updated to accept the chart before the unit while retaining the scorecard outside it. Initial typecheck found two now-unused imports, removed. Change messages were separated from their short animation timer so the announcement remains readable. Full one-worker regression ran 244 files: 5,629 passed, 1 skipped, 4 compatibility failures in lessonNext/LoadFailed (644.27 s). The three class-link failures were the new image preload captured as a link; the test now counts actual anchors, preserving exact class/access expectations. The focus inventory failure was a new ancestor-scoped button ring; the ring now targets a named chart control directly. All four are included in the final affected rerun; the full suite is not represented as a clean pass. No check was represented as a browser pass.

Final checks: affected 10 files / 123 tests pass, including all four failures; typecheck, synthetic production build, isolated Luau/Robotics runtime checks and lesson-chunk isolation exit 0. Static Impeccable detection and whitespace check pass. The full suite was not repeated after the named-control/test-helper correction; Relief's composed release gate remains required.

Live review URL: `http://127.0.0.1:5230/login` belongs to Relief's login gate and is **not this chart candidate** until Relief rebuilds it. GPT previews 5251/5260/5261 remain stopped at Relief's memory request; no chart server is running. All chart role flows are unverified.

All credentials are local synthetic; password for every role: `LocalDemo!2026`.

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student → Sign in now | `demo.student.ready` | Learn unit route, lesson locks, class links, changes, calm/Lite, pause |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Family/calendar smoke check; unverified on this candidate |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Studio smoke check; unverified |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Operations smoke check; unverified |

Release still requires Relief's combined exact-SHA gate/rehearsal and the Owner's merge/upload. This branch does not deploy.
