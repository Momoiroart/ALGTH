# Student lobby, transitions and class context

Approved piece 1b from Relief's 2026-10-11 21:22 Owner relay. Branch `gpt/student-lobby-3d`, stacked on login P3 `669e04224c778fc2d07e9a4b63d3ad4e37efcf09`. This is a student-shell delta, with no lesson renderer, schema, authentication, progress or paid-asset changes. The login review return is a separate prerequisite; this stack still contains the reviewed login head.

The dock paints its real heading, explorer and lesson links immediately. After two paints it loads only the approved dock, boat, selected course friend and corresponding island. Shared stage quality/visibility handling owns the renderer. Failed loading, context loss or the twenty-second deadline leave the still and real controls available. Reduced motion and Lite never mount the scene. The user's explorer appearance stays in the DOM.

Highlights are factual lines from the already loaded map and student highlights. One line changes every eight seconds, with Pause and Next controls. Hover and keyboard focus pause reading independently; hidden/offscreen pages stop highlights and scene life. Reduced motion/Lite show all lines without cycling. Breathing, blinking and small boat/camera movement are decorative only.

Home honors a known `?class=` selection, including progress, next/recent lessons, unit and course links. An unknown class does not create access. Home/Learn navigation retains the selection. Lesson links preload only the requested known player on focus/hover; calm mode loads the page shell only. Native React Router transitions use a single learner page snapshot; unsupported browsers and calm mode cut normally. Authentication and role gates remain in the existing routes.

## Reproduce and inspect

From `platform/`: `pnpm exec vitest run --maxWorkers=2`, `pnpm --filter @algorithmics/luau --filter @algorithmics/robotics test`, `pnpm typecheck`, `pnpm build`. Browser, database, visual deck and code review belong to Relief. Use the accepted numbered EN/TH PC/tablet/phone deck, not simulated screenshots.

Frozen source: full Vitest 238 files, 5606 passed and one skipped; typecheck and production build exit zero. Chunk checks preserve trace-player isolation (four static chunks, no Three.js/CodeMirror/Luau) and all 37 trace payloads stay under 640 KiB. Static Impeccable detection on the new dock/link files reports no findings. The first build command used the obsolete anon-key environment name and was correctly refused by the existing guard; the successful build uses only the allowed publishable-key name and a synthetic build-only value. The source dev server uses its separate guarded local configuration; HTTP `/login` returns 200.

Local source candidate: http://127.0.0.1:5260/login. All credentials below are public synthetic local accounts, password **LocalDemo!2026**. Role sign-ins on this candidate are unverified by GPT.

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student, then Sign in now | demo.student.ready | Dock, pause/next, keyboard reading, Home/course/lesson links and back |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Family/calendar entry unchanged |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Teaching studio entry unchanged |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Operations entry unchanged |

Relief: verify actual Low/Medium framing, load/failure fallback, CPU/GPU/network cost, disposal on five entries, hidden/offscreen pause, class B Home links and native transitions. Check pauses with focus inside and the pointer leaving. Check visible focus rings, narrow layouts, dark/custom themes and all four role entries. No physical-device, browser, database or hosted acceptance is claimed here.

## Budget evidence and limits

Offline runtime-manifest geometry, including the character outline and water:

| Friend/island | Packed model bytes | Triangles | Estimated draw calls |
| --- | ---: | ---: | ---: |
| Wun/Meadow | 145844 | 25874 | 17 |
| Tumtum/Garden | 516568 | 31646 | 9 |
| Tao/Train | 140948 | 20842 | 21 |

All are within Low's geometry/draw budgets. Four atlases at at most 1024 square give a conservative 16 MiB RGBA estimate. Largest model subset plus self-hosted Basis decoder (584862 bytes) and an 800 KiB JavaScript reserve fits 3.5 MiB. These are offline estimates, not measured browser memory, draw calls or transferred compressed JavaScript. The original approved GLBs and Claude's lesson cuts are untouched.

## Regression ledger

- A Home class-B regression failed against the original implementation, then passed after scoping lesson access and preserving class links. Unknown-class behavior is covered too.
- A focus-plus-pointer-leave regression restarted highlights before the fix. Separate focus/hover state keeps the pause until both are gone. Lifecycle tests cover two-frame startup, disposal, Lite/reduced motion, visibility, bounded life and factual EN/TH lines.
- Full unit checks identified old ticker/navigation source pins. They now check the dock art alone clips (control focus rings remain outside), the preserved class-query navigation, and removal of the ticker's obsolete whitespace rules. Recovery-control tests distinguish document transition snapshots from actual button styling; recovery appearance/ring pins stay intact.
- An intermediate test-string quoting error was corrected before the final checks. Cancelled runs are not passing evidence.

No merges or deployment. Final release still requires the corrected login, Claude's final Train, Relief's gates and the Owner's upload action.
