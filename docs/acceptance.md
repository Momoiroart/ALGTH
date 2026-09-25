# Prototype acceptance and QA contract

> Revision note: this is the original prototype checklist. The later ages 8-12 request supersedes the square/pixel-only visual rules. Current UI and lesson acceptance evidence is in `design-kids.md`, `qa-kids.md`, and `qa-lessons.md`.

Status updated after independent source review and the 27-test Chromium run recorded in `docs/qa-report.md`. A checked item has the evidence stated below. An adaptation is a documented scope decision, not a claim that the original reference product was cloned exactly.

## Intent and source precedence

Build a local learning platform that turns the two supplied PDFs into useful lessons, using learner and teacher behavior from `design.md` and `designlearningplatform.md` and the Momoiro teaching visual system.

1. `design.md` and `designlearningplatform.md` define primary product behavior; the latter repeats the six admin screens and adds the learner course screen.
2. The Momoiro brand specification defines visuals and voice. Its teaching exception wins over general dark-first styling: light paper surfaces, Pixelify Sans 700 headings, hard borders, rose/violet palette.
3. `Algonova Demo UI Spec.md` supplies supporting accessibility/demo guidance. Its unrelated purple/yellow style, avatar, sales, laboratory, and block-coding features are not required.
4. Actual PDF curriculum replaces observed Scratch/Python/C++ labels, seven-level inventory, and fixed sample counts. No real school/student records or plaintext passwords are copied.

## Foundation

- [x] Git repository initialized. Verified with `git -c safe.directory=D:/prototype1 status --short`.
- [x] Existing primary design documents and both PDFs are present. PDF resources resolve to actual PDF bytes in browser tests.
- [x] **Source provenance recorded:** the supplied `momoiro-brand-spec.md` was read at the start but was absent at final filesystem inspection. No agent action removed it. Its applied tokens, teaching intensity, typography, and decisions are preserved in code and `docs/implementation.md`; the original file is not claimed to be included in this Git checkpoint.
- [x] **Delivery README:** `README.md` documents install/start/build/test commands, routes, deployment fallback, and browser-local limitations.
- [x] **Production build:** final `npm run build` passed (3.67 seconds); `npm audit --omit=dev` found zero vulnerabilities.
- [x] Learner/teacher navigation is discoverable and explicitly marked LOCAL DEMO. Deep-link loads and browser-history behavior are exercised by the route/admin tests.
- [x] Nine learner/admin routes and lesson/help surfaces render without uncaught JavaScript errors in automated QA. Invalid unit links and negative saved lesson steps recover.

## Curriculum and learner workflow

- [x] Both PDFs contribute source-grounded curriculum: 12 lessons, 3 units, 48 learning steps, and 12 quizzes. Evidence: `src/data/lessons.json`, `docs/content-sources.md`, and content-agent structure/Python syntax validation.
- [x] Lessons have objectives, teaching steps, source filenames/pages, a knowledge check, feedback, and completion behavior. Added learning activities are adaptations, with hardware differences explicitly recorded.
- [x] Source-document limitations and ambiguous APIs are disclosed in `docs/content-sources.md`; no browser robot execution is implied.
- [x] Course view exposes class/unit selectors, identity, progress summaries, cards, progress bars/counts, and Start/Continue/Revisit/locked states. Source trace: `src/App.jsx`.
- [x] Selecting a class with assigned `Unit N` selects and restricts that unit; cards/counts update. Verified by class-scope regression test and `classUnit`/`availableUnits` source trace.
- [x] Unit selection survives URL reload. Invalid unit values normalize to Unit 1.
- [x] Locked lessons explain the prerequisite and cannot be started by ordinary lesson deep links. This is a learning progression feature, not an authorization boundary.
- [x] Learner steps are sequential, Continue retains state, wrong answers can be retried, correct answers complete the lesson and unlock the next. Complete journey and reload verified in tests.
- [x] Notes persist and appear in My notebook; completed filtering reflects the completed lesson.
- [x] Teacher preview can continue across lessons without changing learner progress. Preview next/back flags and mutation guards are source-audited and regression-tested.
- [x] Both source PDFs open from Resources. Mobile source filename/page references remain visible after the final CSS fix.

## Teacher workflow

- [x] All six prioritized destinations exist and pass route/axe checks: Teaching Dashboard, Class Management, Assignment Evaluation, Course List, Account Management, Account Status Tracker.
- [x] Dashboard includes four metric concepts, course/grade/class/unit controls, completion-time table, test-score panel, and class-completion panel. Honest no-data states replace unavailable class telemetry.
- [x] Course filtering changes local curriculum and aggregates; all-course classes remain included consistently. Verified by source trace in `src/Admin.jsx`.
- [x] Class creation validates names/teacher and duplicate names, persists after reload, and supports cancellation/search. Verified in browser tests.
- [x] Catalog filters by real curriculum unit, shows source-based descriptions/provider, previews lessons, and opens Create class with course preselected. Source trace verifies callback and draft state.
- [x] Assignment class selection and all three categories work; expandable extra/creative homework panels expose honest empty states. Browser tests cover category changes.
- [x] Account search/selection and batch open/close update local rows, survive reload, and agree with tracker totals. Browser tests trace the complete mutation/aggregation path.
- [x] Tracker exposes created/active/frozen/not-activated/pending totals and teacher/class search. These are clearly labeled demo accounts.
- [x] Pagination/page-size code slices filtered records, clamps pages, resets filters to page 1, and disables unavailable previous/next controls. Source-verified; exhaustive multi-page browser cases are not claimed.
- [x] Dashboard/catalog subject choice updates `tab` query state and reads it on navigation. Source-verified.

## Brand, accessibility, and layout

- [x] Product identity is Momoiro's Workshop/Momoiro with short teaching copy, light paper, wine headings, ink borders, mauve/blush surfaces, and original robotics motifs.
- [x] Pixelify Sans teaching text/headings, Silkscreen short labels, and readable monospace code are configured. Captions are at least 11px; admin minimum is 13px. No Press Start 2P teaching copy.
- [x] No gradients, glass, blur, soft shadows, or broadly rounded cards. Main cards/panels use hard 2px borders and solid offset shadows. Source audit and desktop/mobile screenshot inspection support this.
- [x] Text/status is not color-only. Automated axe WCAG 2 A/AA and 2.1 AA rules pass on audited routes plus lesson/help. This is automated coverage, not a complete accessibility certification.
- [x] Buttons/inputs use minimum 44px targets, icon controls have accessible names, keyboard focus is visible, and scrollable tables are focusable named regions. Checkboxes were enlarged to 44px.
- [x] Skip link, help Escape/focus return, and closed mobile navigation focus behavior pass keyboard tests.
- [x] No document overflow at 375, 768, and 1440px in tested main routes; desktop/mobile screenshots were inspected. This covers a narrower mobile width than the requested 390px.
- [x] Mobile source references remain visible; reduced-motion CSS disables animation/transitions.
- [x] **Final visual review:** desktop and 375px mobile screenshots inspected; mobile hero caption overlap fixed. The affected screenshot/accessibility check passed again after the CSS change. See `docs/qa-report.md`.

## Explicit scope adaptations

- Browser-local prototype only: no production authentication, school integration, shared accounts, messaging, scheduling, grading backend, or multi-user synchronization. Demo role switching is not access control.
- Personal learning progress is shared across locally created classes. Class assignment scopes displayed curriculum, not independent learner histories.
- Class-completion/timing analytics and assignment evaluations are empty because no class submissions exist. The UI does not fabricate scores or chart series.
- The account table omits passwords and some reference-product timestamps; tracker row selection with no observed follow-on action is omitted. These changes preserve useful local workflows without inventing credential handling or meaningless controls.
- Original mascot/texture assets were not supplied. A typographic lockup and original geometric robot artwork are used; no official face mark or exact pixel-sprite scaling claim is made.
- Eight-pixel spacing is the dominant layout rhythm, with smaller typographic/optical offsets. A literal all-values-multiple-of-eight check is not claimed.
- English is the only supported interface language; there is no nonfunctional language selector. There is no fake logout for the unauthenticated local workspace or remote customer-service contact.
- Local navigation is adapted to a persistent app sidebar and responsive drawer. The observed learner screen's absence of a sidebar is not treated as a prohibition.
- No automatic onboarding modal, video dependency, unrelated Laboratory/avatar flow, or sales-enrollment control.

## Evidence and completion rule

`docs/qa-report.md` records **27 passed** in Chromium (22.7 seconds), route/axe checks, keyboard flows, full learner/admin transitions, and responsive evidence. `docs/spec-audit.md` records the independent event-to-state-to-render traces and resolved findings. `docs/content-sources.md` records PDF provenance and hardware/API distinctions.

The remaining unchecked delivery items above must be resolved or explicitly reported before handoff. Do not convert unverified items into passes, omit known caveats, delete tests, or weaken assertions to manufacture a green result.
