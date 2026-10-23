# Approved school-flow implementation

Source direction: `gpt/admin-figcraft` at `6b12306a`, approved by Owner in Relief's session and relayed on 20 October at 07:55. Implementation starts from the preserved integrated build `49c2ea9f`.

## Direction contract

THESIS: Coordinators scan a real school day, identify a collision and inspect the affected bookings together. The timetable leads; summary cards do not replace it.

OWN-WORLD: Restrained green ink and light neutral surfaces, with a matching dark theme. Saved room colours remain authoritative; labels, outlines and icons carry meaning independently of colour. Existing Lucide icons and Thai/English typography remain consistent.

STORY: Choose the date and branch, switch Rooms/Teachers without losing the issue, inspect the overlap, then open the existing booking workflow. Missing evidence never becomes a claim of safety or payment.

FIRST VIEWPORT: Narrow shared navigation, date controls and segmented view switches above a full-day timeline. One lane per room with stacked simultaneous bookings. Issue details sit beside the timeline on desktop and below it on narrow screens.

FORM: Owner-selected concept B with the Rooms lens from A; no new concept seed is required for this already-approved direction. Preview OFF preserves the current admin experience.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Delivery boundaries

First slice: shared shell, day overview, room/teacher lenses, issue selection, existing saved room badges, family navigation and loading presentation. Existing data contracts only. Compare ghost bars, richer inbox/detail work and full visual acceptance remain subsequent work. No schema, deployment or master merge is authorized.

Builder checks are unit tests, typecheck and build. Relief owns browser, accessibility, role parity and the numbered EN/TH desktop/tablet/phone deck, including comparison to the approved FigCraft frames. No new raster assets are shipped by this slice.

## Builder evidence and review access

- Full unit run: 343 files, 6689 passing tests, one skipped, two focus-style guard failures. Both failures were corrected without widening the guards; all 89 tests across the 14 affected files then passed. Initial artwork failures came from a missing local React peer link, confirmed by module resolution and fixed in ignored local dependency links; isolated artwork tests passed afterward.
- Isolated course runtimes: Luau 37 and Robotics 35 passing tests.
- Typecheck and production build/postbuild passed with synthetic, nonfunctional build configuration. This is compilation evidence, not a connected preview.
- Impeccable mechanical scan: no findings. Visual verification remains Relief-owned.
- Candidate URL: not served yet. Hosted baseline remains `https://algth-preview.netlify.app/login`; it does not contain this candidate.
- Local synthetic access for Relief's candidate: student `demo.student.ready` through **Sign in now**; parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test`, admin `demo.admin.a@example.test` through **Parent or teacher**. Password for all: `LocalDemo!2026`. All candidate browser role flows remain unverified until Relief serves and checks this head.
- Inspect preview ON/OFF, primary/secondary navigation, Families disclosure, the date and Rooms/Teachers lenses, saved room colours, hidden conflict counterparts, approved sharing exceptions, empty/error/loading states, Thai text, dark theme, keyboard and touch layout.

Compact pointer-fine rows are 28px high; coarse pointers expand rows to give 44px booking targets. Phone uses the list/detail presentation. Dense full-day visibility versus readable text must be evaluated in Relief's actual viewport deck; no no-scroll acceptance is claimed yet. Comparison ghosts, richer inbox and detail layout are still pending, and this first slice is not the full Admin v2 delivery.
# Second slice: comparison and inbox details

## Relief 08:53 correction record

`gpt/admin-school-review-fixes` reproduces the P1 with a synthetic session course containing a pupil label: the original board returned that string. Cause: the new board used `buildDenseDay` directly and the component preferred an unchecked resolver result, bypassing the existing administrative projection. The board, comparison and cover models now use `buildSafeDay`; the component resolver uses `safeCourseName`. Regression tests prove session pupil/notes fields are excluded and unrecognized resolver text is not rendered. Previous tests covered layout/conflicts but lacked an adversarial label fixture.

P2 changes compact the preview controls and branch rows, with a selected-detail side column at desktop widths. Relief must confirm actual crowded-day fit. Permitted teacher overlaps and shared rooms are retained as neutral review items, not unresolved errors.

P3 corrections: Thai axis/heat 13px, coarse-pointer controls 44px, detail region/live announcement, active More tools destination visible, correct AdminHub preview toggle, month-loading skeleton, Thai inbox term. Shared staff theme/RoleGate request sent to Claude. Families hierarchy, automatic Day switch, grouped collision counting/singular copy, booking-live status, class-table selection/review-status cues and repeated overlap-computation performance remain open. Do not treat this return as full acceptance.

Validation: original synthetic repro failed before correction and passes after; 115 focused units pass. Browser/DB/deck remain Relief-only. No production-data exposure was tested or claimed.

## Third slice: class and cover details

`gpt/admin-school-records` extends the second slice. Class details now group actual course/teacher/status and selected-meeting identity separately from defaults. Preview OFF and teacher presentation remain unchanged. Cover issues show active teachers' loaded booking overlaps and adjacent cross-branch gaps, with explicit qualification, working-availability and travel limits. The existing booking editor remains the only edit path. No teacher is automatically assigned and no availability guarantee is made. Missing schedule/teacher inputs display an unavailable state.

Final integrated builder checks: 106 tests across 19 files, typecheck, build/Python postbuild and diff check pass. Impeccable detector reports no findings. Relief must verify all visual, focus, device and role behavior. The candidate URL and synthetic account instructions below apply; no new live candidate is claimed. No DB, merge or release action taken.

Branch `gpt/admin-school-details` builds on `6d0e161c`. Preview-only additions:

- Provisional same-branch room alternatives check loaded full booking intervals and existing sharing rules. A dashed labelled ghost shows the selected alternative; phone users get a textual summary. This does not save a booking or certify capacity, equipment, teacher qualification or consent.
- Registration list/detail uses existing records and actions, with labelled statuses, relative/absolute received dates, phone Back navigation and focus restoration.
- Session slip list/detail separates transfer evidence from the decision. Missing QR values and unavailable earlier-family provenance remain explicitly unavailable. Original file access remains an explicit audited action. Existing accept/reject/remove checks are unchanged.

Builder checks: 81 affected tests, 15 theme/focus guards, typecheck, build and Python postbuild pass. Impeccable detector reports no findings. Browser/device/focus acceptance belongs to Relief and is pending. No database, schema, merge or deployment changes.

Candidate is not served yet. Hosted baseline `https://algth-preview.netlify.app/login` is unchanged and does not show this slice. Relief must rebuild with local synthetic configuration; compile-only placeholder configuration is not an authenticated preview.

Local synthetic password for every role: `LocalDemo!2026`. Student uses **Sign in now**, username `demo.student.ready`; adult login **Parent or teacher** uses `demo.parent.a@example.test`, `demo.teacher.a@example.test`, or `demo.admin.a@example.test`. All candidate browser flows remain unverified. Inspect Admin preview ON/OFF, room comparisons with hidden overlaps and overnight sessions, registration busy/back behavior, slip missing evidence and explicit file access; check EN/TH, dark, PC/tablet/phone and adult/learner parity.

Remaining: Relief visual gate with busy-school fixture, subsequent cover/class detail treatment, teacher/time alternatives only where existing data supports honest checks, and outstanding broader 3D work. This is not full Admin v2 completion.

## Relief 09:28 crowded-day return

The follow-up uses active classes without an effective teacher for the cover queue; it does not invent null-teacher bookings. The queue opens the existing class route. Workload projections are indexed once by date/teacher, with candidate-to-peer comparisons and stable memoization. Meeting teacher absence stays distinct from the class default.

Inbox age uses Bangkok calendar dates, labels future timestamps explicitly, and offers All requests only in preview. Missing/invalid QR check dates display Unknown (the missing checked_at regression reproduced RangeError before the fix). Closing comparison clears its ghost; teacher-only clashes no longer offer a room comparison.

Validation: 117 focused tests passed, then all 19 CalendarTab tests passed including three added null-teacher Day/Week/Month regressions (120 affected cases total). Typecheck and build/postbuild passed. Browser geometry, clipping, touch, dark mode and all-role review remain Relief-owned and unverified on this head. Earlier open P3 workflow items remain tracked; this is not full Admin v2 completion.

## Relief 09:48 board return

Axis offset traced to an unscoped comma-separated selector: selected-state axis used68px only with selection, while rows/heat always did. One grouped selector now applies the same condition. Catalog titles are resolved from linked operational/learning catalog records, never raw session/class metadata; the legacy raw callback remains allowlisted. Arbitrary catalog-title and raw-label rejection tests cover both paths.

Shared/permitted items have neutral check icons, specific accessible kind labels, and shared entries name their room. Thai review wording is neutral; the live interval separator is restored. Preview note/return controls move below calendar; accessible h1 remains, board header/tools share a desktop row, overview22px retains comfortable64px/coarse48px. No content is clipped to pretend viewport fit.

Validation:108 affected tests with one test-order assertion corrected and all7 board tests rerun passing; helper18 shell/loading/model tests pass. Typecheck/build/postbuild/diff pass. Full-day1440x900 fit and tablet comparison proximity remain OPEN until Relief recaptures; this correction does not claim complete layout acceptance. Staff initial-theme flash belongs to Claude.

## Restart follow-through: full-day toolbar and date correctness

The day-only preview toolbar now lives inside RoomBoard beside branch/lens controls; redundant timeline subtitle is removed, heading remains accessible, and coarse-pointer targets keep their spacing and height. Failed-load navigation remains available while stale counts stay hidden. Phone codes/Thai badges use13px. Actual 1440x900 crowded-day fit and selected-sidepanel truncation require Relief's viewport gate; no acceptance claimed from CSS alone.

Date fixes: cover queue uses inclusive class date bounds; class default uses the selected meeting Bangkok date; inbox tolerates60 seconds clock skew; shared slip date formatting returns localized Unknown for invalid timestamps (including parent caller). Class code projection no longer falls back to raw names; opaque IDs preserve safe display/search.

Checks:113 focused units plus19 safe-code tests passed; typecheck and build/postbuild passed. No browser or DB runs by builders. Remaining: viewport fit/truncation/tablet comparison proximity, then Week/Month FigCraft and guided class setup.
