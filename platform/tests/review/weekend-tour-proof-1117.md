# Local weekend tour — evidence and limitations

17 November 2026. Product source candidate: `ff6c7838` on `relief/combined-review-1117`. This is a local evidence presentation, NOT a final product gate or a working all-role demo.

## Results actually obtained

- Typecheck and production build: exit 0 at `cb3cfa69`; subsequent `ff6c7838` changes only the explicit focus-ring test inventory. Build not rerun after that test-only change. Build warnings retained.
- Final focused Vitest run: 11 files, 351/351 passed, 7.48 seconds. Not a full suite, authenticated e2e or pgTAP run.
- Browser smoke: gallery filter returned 20 game/375 media; reset showed 1520 media (1515 pictures, 5 clips), 10 explicitly named historical packs, 11 inline DeckCraft slides. Counts include contact sheets and incomplete attempts, not unique accepted views.
- Both production sign-in doors exercised without submitting credentials. Student username/password and adult email controls rendered.
- Existing KIT wizard Next reached step 2. Synthetic calendar rendered. No protected class, teacher, parent, pay or attendance workflow verified.
- Backend deliberately disconnected. Network guard blocked `http://127.0.0.1:59999/rest/v1/rpc/platform_health`; one associated console ERR_FAILED retained. No database access/reset, no real data, no authentication bypass.
- Restricted tour server smoke: GET / 200; .env/data/traversal examples 404; POST 405; PowerPoint HEAD 200 (2291226 bytes); image range 0–99 returned 206 and 100 bytes. Not an exhaustive security audit.

## UI/UX Pro Max checklist — local presentation only

| Check | Observed result | Limit |
|---|---|---|
| Responsive | scrollWidth equals 1920, 1440, 1366, 768, 375 respectively | Does not certify every archived picture or product screen |
| Images | Hero and inline slides corrected with height:auto; tablet stacks at <=900px | Historical product pictures retain original defects |
| Personal inspection | Opened corrected checked-tour-1920/1440/1366/768/375.png, final-tour-dark-375.png and final-craft-inline.png | Not the required target/live TH/EN product matrix |
| Typography | Body 17px, line-height 29.75px (1.75), self-hosted Sarabun/Nunito | No screen-reader or full text-scaling audit |
| Targets | Top action links 49.75px high; theme 47.75px | Staff 44px floor; not learner product certification |
| Contrast, light | body 14.44, note 12.06, primary HOVER 14.44, muted 5.75, status 7.49, secondary action 7.03 | Selected pairs only |
| Contrast, dark | body 15.06, note 9.18, primary HOVER 15.06, muted 9.48, status 11.08, secondary action 8.51 | Selected pairs only; primary measurement is hover |
| Keyboard | PowerPoint link accepted programmatic focus; source has visible focus style | Full keyboard traversal and focus indicator contrast not checked |
| Motion | Reduced-motion computed scroll-behavior:auto | Product animations not audited by this smoke |
| Performance | Archive images lazy-load; videos preload none | 1520 figures remain in DOM; no performance score/CLS measurement |
| Scope clarity | Historical pins, missing P3 media, simulation limits and unavailable backend shown | All-role working demo remains incomplete |

## Impeccable evidence — NOT green

Hook enabled in the combined worktree; design.md identity Lantern Isles verified. Actual detector exit 2: six anti-patterns and three advisories. No suppression or config drift repair added.

Raw reported categories: four low-contrast groups (black on dark sand; dark accent/muted/pine on white), top wrapper bottom padding, details top padding. Advisories: inherited h1 black, dark sand and dark accent outside palette.

Browser computed evidence contradicts those particular contrast/padding combinations: h1 inherits Ink, paired dark surfaces are not white, top inner wrapper bottom padding is 30px and details top padding 18px. Selected measured ratios are above. This is a measured manual adjudication, not a successful detector run or complete Impeccable critique. Dark palette advisory reconciliation remains unapproved/unresolved.

Formal dual-assessment critique and final product target/live score sheet were NOT completed for this combined candidate. No visual score, code-100% gate, Relief PASS or Owner tranche approval is asserted.

Setup warning retained: “Impeccable found setup issues in your project. Run `/impeccable doctor` to see them. Fixing them lets Impeccable catch design problems as you build.” Drift not repaired as a side effect.

## Craft / kit proof

DeckCraft CLI generated local `weekend-tour.deckcraft` and `weekend-tour.pptx`; 297 commands retained in `craft-commands.txt`. Eleven rendered slides were personally opened during preparation; corrected HTML inline slide also opened. `craft-output.txt` is blank: it is not a useful success transcript. Export existence, size, rendered slides and download HEAD are the available proof. No PhotoCraft output claimed in this task.

Kit: presentation itself is standalone local review tooling, no product kit import. Existing in-memory samples use the integrated P2 game and P4 wizard pieces; this tour does not approve those pieces or their final wiring. Product code was not repaired by Relief.

## Where to inspect / accounts

- Tour, historical media, inline Craft slides and local download links: http://127.0.0.1:5180/
- Combined production frontend: http://127.0.0.1:5176/login
- Existing in-memory kit: http://127.0.0.1:5181/kit.html?lang=th#p4a (also lang=en)
- Invented calendar: http://127.0.0.1:5181/synthetic-calendar-demo.html
- Invented room week: http://127.0.0.1:5181/week-rooms-demo.html (not interaction-tested)

Availability of all accounts UNVERIFIED; backend unavailable. Password for every listed role: `LocalDemo!2026`.

| Role | Login choice | Username/email |
|---|---|---|
| Student | Student | demo.student.ready |
| Parent | Parent, teacher or admin | demo.parent.a@example.test |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test |
| Admin | Parent, teacher or admin | demo.admin.a@example.test |

Never substitute a real account. Calendar/wizard saves are not real persistence; sample pay is not SalaryRevision calculation. Historical P3 22-view media absent and not substituted. Full HKICO, automatic parent delivery, live Sheets sync and redesigned P7/P8/P11/P12 wiring are not established.

## Evidence-browser refinement — 17 November, after Owner feedback

Scope: replace the bottom evidence wall only. Plan UI, Craft slides and product code unchanged in this refinement. Owner requested screen-selectable evidence and compact phone viewing. Local URL: http://127.0.0.1:5180/#evidence (no login).

- Choose screen → subject → device → capture language. Advanced disclosure contains type, historical pack, filename search and previous-grid comparison. Its active settings remain visible outside the disclosure, with a Clear advanced action.
- Up to 12 thumbnail choices per page, one selected inline capture. All 1520 original files retained. Duplicate basenames include pack/path; full game pack is default, incomplete attempt is explicitly selectable and labelled PARTIAL.
- Phone outer frame is at most 352px (343px at viewport375). Fit whole capture keeps the image compact. Read at full width explicitly expands within that frame with an above-frame scrolling hint. Original opens only on explicit action. Historical image text can be too small in fit mode; read mode/original is the intended inspection path.
- Reset returns to initial screenshot defaults. Missing Parent Invite media is an honest empty state. No unrelated picture substituted. Native video controls, no autoplay. Selecting a thumbnail focuses the viewer heading; DOM and visual mobile order now agree.

### Checks actually run

`weekend-tour-evidence-test-1117.cjs`: successful run `bl3fhqx4p`, exit0, capturedAt `2026-11-17T09:46:16.287Z`; module SHA256 `c7ce34345e55d1d431229dffc2e5dbf36c7803f9435555374c6d437846f3a36f`. 23 metadata assertions, original inventory1520, browser filters/reset/empty/search recovery/pagination/previous-grid/original links/selection focus/next/fit-read/native-video checks. Exact tour-origin allowlist, service workers blocked; zero recorded console/page errors and zero attempted off-origin requests. No auth/backend access.

Five viewport checks:1920×1080,1440×900,1366×768,768×1024,375×812. scrollWidth equals viewport at each. Visible tested buttons/selects all at least44px high;375 previous/next77.5px and aligned. Body17px/29.75px line-height. Ten TH/EN captures plus375dark personally opened. TH captures show filters; EN captures show selected viewer; these are not full-page images or exhaustive combinations. Advanced was open in that run because search had been tested; default disclosure is closed. This is not a fully monolingual page toggle: controls remain bilingual, TH/EN selection changes the archived capture.

Final expanded rerun `b7n7hswdx` exit0, capturedAt `2026-11-17T09:51:07.722Z`, same module SHA256. Repeated all checks and added actual read-mode overflow assertion plus `browser-1440-read.png` and default-closed advanced `browser-375-simple.png`; both personally opened. Read-width content remains inside the352px frame and580px scroll area; mobile primary filters and View capture fit375×812. No UI source changed between the two successful runs.

Preserved failure: `b0sblo0so` exit1 timed out on disabled capture-next. Widening TH→all retained the selected last capture, correctly disabling Next. Test incorrectly assumed first selection. Corrected by choosing first thumbnail, asserting Next enabled, then asserting original href changes. No product behavior weakened to make the test pass.

Syntax checks for generator/module/test and git diff --check passed (LF→CRLF warning only). No new product Vitest/typecheck/build/DB/pgTAP/authenticated e2e claimed. Existing historical results above remain historical.

### Independent assessments and design-tool limits

A (`a4e4729ffe2331634`) read source plus first-revision1920EN/375EN/dark375 only. It did not run a browser/detector/test. Findings addressed: duplicate labels, phone viewing/scroll hint, unequal mobile navigation heights, hidden advanced constraints, inconsistent Reset, and mobile visual/tab order. Nielsen severities1–2, not a numerical product score. Latest final pictures personally checked by Relief, not substituted by helper descriptions.

B (`acdccd1c85cecf884`) ran the exact-file detector once on the earlier browser revision: exit2,13findings (8warnings,5advisories;0error severity). Four contrast groups and four cramped-padding warnings reported line0; palette advisories plus radius6px at line9. Radius changed to14px afterward. Final detector NOT rerun; earlier contrast/padding adjudication does not automatically clear every new report. No suppression, drift repair or live overlay. Detector remains nongreen. Assessments A/B precede the final fixes and do not constitute independent final acceptance.

UI/UX Pro Max refinement checklist: native labelled filters; selected status announced atomically; visible focus implementation and thumbnail focus checked; minimum targets and responsive fit measured; bounded thumbnail DOM; clear reset/empty recovery; reduced-motion scroll auto; theme variants personally inspected. Full screen-reader traversal, focus-ring contrast, all theme contrast pairs,200%zoom/CLS and all1520file loads NOT checked. This standalone review browser has no approved product mock, so no product mock score or combined/tranche PASS is asserted.

Craft11slides/PPTX/source remain the earlier DeckCraft output described above; no new Craft execution or PhotoCraft output claimed for this browser-only refinement. Kit imports: none (standalone local review tooling, not a product screen).

## Reproduction sources

Sibling `weekend-tour-{gallery,presentation,server,smoke,measure}-1117.cjs` preserve the actual local scripts. They contain explicit local paths and fixed ports, intentionally remain local, and must not be externally published. The presentation generator reads only ten explicitly named historical packs, never scans review root. Review output stays ignored; these sources are committed separately with narrow pathspecs. Do not rerun Craft or start duplicate servers merely to inspect this report.
