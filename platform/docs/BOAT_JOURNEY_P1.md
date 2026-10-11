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
- A vertical swipe of at least 40 px starts one 1 s leg; one further swipe queues
  only behind another touch leg. A swipe interrupts a longer Map leg from the
  current position. Keyboard or Map navigation interrupts immediately. Map jumps traverse the rail
  in at most 3 s rather than cutting to the destination.
- Arrow/Page keys and Space advance, Home returns to Dock, End opens sign-in,
  Escape backs out. Map entries are real DOM buttons. Sheets contain focus and
  return it only after the background is no longer inert.
- Reduced motion uses SVG still poses with a 200 ms opacity chapter transition and no renderer import; Pause uses immediate still camera poses,
  no camera travel, hoop spin or idle loops. Lite uses six static DOM cards and no
  renderer import. Failed WebGL/probe loads retain sign-in and offer Retry.
- Canvas, Board and caption swipes bubble to one journey-root handler. Controls,
  scrollable panels and open sheets are excluded. Lite/Map/sheet panels keep
  native scrolling, including touch pan and pinch zoom. Ctrl/Meta-wheel passes
  through. html/body disable vertical overscroll only during the journey mount,
  then restore their previous inline styles along with page overflow.
- Calm wheel input accumulates at least 80 px and permits one step per gesture;
  a 220 ms quiet interval separates gestures, so a momentum tail cannot skip
  all six chapters. Travel key auto-repeat is ignored. Idle wheel travel always
  snaps to a station after 400 ms, with a 600 ms landing, including open water.
- Offline sign-out opens the same native form immediately, exposing the existing
  notice and its delayed live announcement. The regular entrance stays the boat.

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
The measured tier ceiling and completed initial probe survive scene disposal for
sign-in/adult sheets. Re-entry skips the probe and cannot raise the tier. Ongoing
samples use continuously requested rAF intervals, preserving busy samples across
short rests without counting the 24 fps scheduler's gaps. Resolution-media and
window resize listeners re-apply DPR even if the host size is unchanged.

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

## 11 October 09:14 review return

Relief's original c298f3c5 gate reproduced 164/172 browser checks passing and
eleven requested fixes. Those native results describe the original candidate,
not the return. The return is on `gpt/boat-journey-v3`, after c298f3c5.

The fail paths were separate: `step()` queued behind every leg rather than just
touch legs; swipes listened only on the canvas below the hinted cards; wheel
handling swallowed panel scrolling and treated each calm wheel event as a
chapter; a narrow snap threshold stranded the boat between named stops. The
modal disposal path also discarded the measured quality floor, and sign-out
notices were mounted inside a closed sheet. Symmetric tori made numerically
correct spin invisible. Key repeat was treated as repeated travel commands.

Builder reproduction ledger: six newly added rail/fake-DOM cases failed on the
original paths, while the fourteen existing cases passed. After fixing the
scoped paths, all twenty passed. Additional tests cover offline notice entry,
root overscroll restoration, disconnected modal openers, quality ceilings,
shared form entry and real three.js scene graphs with a renderer double (DPR
change, remount without a probe, continuous-vs-idle sampling, disposal and
asymmetric gate marks). They do not prove native touch, pixels, GPU, axe or
all-role sign-in behavior; Relief reruns those gates on the exact return head.

`tests/support/sign-in.ts` provides `openSignIn(page)` and
`revealSignIn(page)`: wait for the mounted identifier, click the stable
`data-journey-sign-in` control only if the form is hidden, then wait for the
visible identifier. It never changes auth/storage or waits for the scene and
also works with the older inline form. The 65 affected functional/review source
files use it (92 initial entries); sign-out re-entry uses the reveal helper.
Four obsolete foundation bridge/orbit assertions now cover the current journey
layout, calm chapters, Pause and retained form text. Historical review packs
that describe the old world remain historical; Relief owns new visual evidence.

Related P3 paths: the sign-in background is a static station poster and hides
stale world controls; friend sheets cannot receive a background swipe; Meet
controls retain their nodes across stations and move focus to Sign in now if
hidden/offscreen, with a stable fallback if a modal opener is disconnected.
Hoops and the moon gate carry asymmetric bright/dark tabs, without new assets
or dependencies. All original previews and dated review packs are preserved.

## 11 October 11:02 review return

Relief confirmed the first eleven fixes in native browser checks and attributed
21 of 23 functional failures to identical failures on master. The remaining
teacher-account re-entry missed `revealSignIn` after sign-out; the same omission
existed in the focus-ring review's local sign-in function. Both now use the
shared helper before accessing the hidden form. A separate signed-in foundation
test restores keyboard Skip to content coverage without replacing journey entry.

Two new fake-DOM tests reproduced the remaining input failures: a second swipe
before renderer creation stayed at chapter 1, and a still-panel swipe at its
scroll boundary was refused. No-scene go/step/wheel now use the immediate path,
so they cannot leave a touch leg waiting for unavailable scene ticks. The swipe
records its starting panel and yields only if that panel can scroll in the
requested direction. Still panels with overflow retain native vertical panning;
short panels accept chapter swipes and pinch zoom. A scoped ResizeObserver keeps
that touch-action choice current as content/viewport dimensions change.

Both reproductions pass after the fix, along with the existing shell/helper
tests. Native pointer cancellation, zoom, panel overflow and the functional
teacher-account/focus-ring/foundation reruns remain Relief's exact-head gate.
The full suite comparison does not imply that the pre-existing master failures
are fixed; those have a separate task and branch.
