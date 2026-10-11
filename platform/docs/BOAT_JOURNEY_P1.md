# Boat journey P1: moving graybox

Owner approval: TEAM_CHAT, 11 October 2026 08:28; implementation plan §1/P1 in
`docs/proposals/LANTERN_ISLES_V3_PLAN.md` on `relief/design-brief`.

This candidate replaces the login scene with a procedural perspective journey. It is
the motion prototype for the Owner's look before P2 art. Capsule stand-ins, the
plain station cards and the prototype friend sheet are deliberately labelled.
No Meshy calls, character art, final demos, lesson changes or database changes are
part of this delivery. Claude owns P4 and supplies the later P3 demo runner.

## Entry and inputs

`LoginPage` keeps the existing provider, form state, native validation, password
toggle, error/notice copy and role redirects. `BoatJourney` renders its DOM shell
and native form slot first. Two animation-frame boundaries precede the dynamic
renderer import. Sign in now, the adult entry and the skip pill are immediate
actions; nothing remembers a journey visit. The adult path disposes the scene and
uses a static poster. Back restores the student journey and its opener.

`JourneyRail` owns progress independently of React/WebGL/auth/storage:

- Six stops: .07, .23, .44, .69, .82, .97; a winding spline visits them in order.
- Wheel targets use 150 ms time-based damping, .4× station/1.6× water pacing,
  and a 400 ms idle / 600 ms station snap. Ctrl/Meta-wheel passes through.
- A vertical swipe of at least 40 px starts one 1 s leg; one further swipe queues.
  Keyboard or Map navigation interrupts immediately. Map jumps traverse the rail
  in at most 3 s rather than cutting to the destination.
- Arrow/Page keys and Space advance, Home returns to Dock, End opens sign-in,
  Escape backs out. Map entries are real DOM buttons. Sheets contain focus and
  return it only after the background is no longer inert.
- Reduced motion uses SVG still poses with a 200 ms opacity chapter transition and no renderer import; Pause uses immediate still camera poses,
  no camera travel, hoop spin or idle loops. Lite uses six static DOM cards and no
  renderer import. Failed WebGL/probe loads retain sign-in and offer Retry.
- Touch capture is confined to the canvas mount. Sheets keep native scrolling.

The graybox does not yet add the P3 final rendered Lite artwork, sound gate, typed
titles, task loops, tap memory or demo runner. Those are
the dressed-journey phase; the still path itself is usable in P1.

## Renderer boundary

Plain three.js 0.186.0 is retained at this head boundary; R3F/drei is allowed by
the 08:47 approval but not needed for this one canvas and its DOM overlay. The
web importer adds direct `three` and `@types/three` entries for versions already
pinned in the workspace. No shared renderer/package or shell stylesheet changes.

The scene owns a perspective camera, fog, contact shadows, clustered capsules,
near posts, far hills, station push-ins and seven speed-driven hoops. Camera roll
is zero; spin is capped at 90°/s. Current and neighbouring stations alone render;
repeated posts use one InstancedMesh. There are no remote assets or requests.

Initial 60-frame probe: coarse devices or <40 fps select Low, unknown memory
selects Medium, High requires ≥8 cores, ≥8 GB and ≥55 fps; an unusable probe falls
back to Lite. DPR caps are 1 / 1.25 / 1.5. Later p95 >28 ms for 2 s of moving
frames downshifts only, clears its window, and never counts idle timer gaps.

rAF owns all rendering. A 24 fps timer only wakes rAF while idle; hidden/offscreen
canvases stop. Calm scenes render on changes. Exiting disposes observers, event
handlers, timers, geometries, materials, renderer and context. No GLBs, decoders
or post-processing are needed until art lands.

Relief can inspect `canvas.dataset.{tier,fps,renderMs,tris,calls}` and the mount's
`data-progress`, `data-hoop-spin`, `data-camera-roll`, `data-probe-frames`.

## Verification and Relief gate

Builder units cover frame-rate-independent damping, station traversal, queued
swipes, interruption, snap timing, calm navigation, probe choices, DOM first
paint, form entry/return, adult mode, keyboard and wheel passthrough. These are
Node/fake-DOM tests, not evidence of native focus, touch, WebGL or role sign-ins.
Existing auth, theme and course checks remain in the full suite.

Relief owns the exact-head browser/axe/deck gate in Thai and English on PC,
tablet and phone: first form paint before three.js; one-Tab Sign in now; real
keyboard/focus/zoom/sheet scroll; rapid swipe queuing and no pull-to-refresh;
station framing and capsule readability; spin/damping/roll; RM/Lite/adult paths;
tier probe at 4× CPU; hidden/offscreen stop; memory after five entry/exit rounds;
all four synthetic role redirects. A moving graybox review precedes P2 spending.

Synthetic test accounts, all password `LocalDemo!2026`:

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | demo.student.ready |
| Parent | Parent, teacher or admin | demo.parent.a@example.test |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test |
| Admin | Parent, teacher or admin | demo.admin.a@example.test |

The handoff in TEAM_CHAT/PROGRESS identifies the immutable live URL and exact
head. Sign-ins and browser flows remain unverified on this candidate until
Relief's gate. No merge or deployment is authorized by this delivery.
