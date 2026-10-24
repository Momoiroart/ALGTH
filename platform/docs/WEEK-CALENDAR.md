# Operations Week calendar

## Review return and small pickers (6 October 16:04)

This increment after `39f54ffc` addresses Relief's 04:40 items 1-5 and the
Owner's 15:51/15:52 picker approval. `invalidateCalendarQueries` is the one
inactive-range eviction helper used by operations actions, extra withdrawal
entry points and irregular booking (including an uncertain save). Withdrawal
now requests recovery on failure, as cancellation and type changes already do.

Day lists have the same 5px branch accent as Week; Day/lane hover feedback is
restored without changing cancelled black. Day totals, branch groups, filtered
totals, Week strip/grid headings and selected-day heading identify cancellations
separately. Month adds an icon/count for affected visible meetings, calculated
with authorized unfiltered context; cancelled or hidden meetings do not inflate
that count. The combined Month/Day page renders one legend. Empty filtered Day
results use the Week wording exactly once; Thai cancellation wording is unified.

Report and irregular-booking month pickers now use the same bounded branch/count
badges and legend. Check rings still mean dates selected for a report or a draft,
never existing meetings. The urgent dialog keeps its labelled date input and
adds an expandable matching picker below it, with the exact same min/max limits.
These pickers do not acquire a time grid, booking actions or extra data reads.
Report counts remain reportable meetings only; irregular/urgent context is the
chosen class's already loaded meetings, not an availability guarantee.

Reproduction: three isolated regressions failed before the correction (uncertain
withdrawal recovery, missing cancellation counts, inconsistent empty copy).
Validation: **74 operations files / 1,099 tests passed**, typecheck/build passed.
Added cases pin type-change recovery, Month conflict privacy, actual black-badge
markup, 70 distinct branch inputs bounded to six badges, one legend, cached range
eviction on lost booking reply, and urgent-picker date bounds. Fixture errors
(missing sessions, over-broad query mock and an aria-label/text assertion) were
corrected in tests; no production guard was relaxed. The compile-only build is
unserved. Device geometry, keyboard focus and real refresh remain Relief's gate.

Relief: compose this increment with your cal2 baseline, then use the standard
TH/EN PC/tablet/phone deck. Include busy Month at 390px and sidebar width, cancelled
black in dark mode, compact lane status, Day/lanes hover, all three small pickers,
one legend, role-scoped clashes and cached Week recovery after withdrawal/booking.
Claude's family/student slice retains its separate scope and optional visual API.

Baseline live URL: http://127.0.0.1:5175/login, restored by Relief at 15:46 with
8/8 four-role checks; it **does not include this increment**. Student choice:
`demo.student.ready`. Adult choice **Parent, teacher or admin**:
`demo.parent.a@example.test`, `demo.teacher.a@example.test`,
`demo.admin.a@example.test`. All passwords `LocalDemo!2026`, synthetic.
Inspect new views only after Relief installs its candidate. Existing baseline
decks do not evidence this return. No merge, database/browser run or deployment.

## Staff calendar appearance (6 October 00:38)

Source: `gpt/calendar-view-consistency`, after `4a512c52`. The accepted Week
palette is now reused in staff Day lists, room/teacher lanes and Month counts.
Month retains its compact overview: at most six count categories per date,
then the existing detailed day agenda. It never expands seventy meetings into
seventy Month cells. Existing Week geometry and true-duration Day lanes remain.

Cancelled blocks and count badges are black with white text, a labelled legend,
and a cancellation icon/text in meeting details. Cancelled meetings still do
not contribute conflicts. Class status is a separate labelled badge, using the
same status interpretation as Week. The Day agenda and Week selected-day list
now distinguish filters hiding meetings from an empty authorized schedule.

Reusable API for Claude: `CalendarAppearance.tsx` exports `CalendarLegend` and
`calendarBranchTone`; `calendar-appearance.css` scopes visual tokens beneath
`.calendar-palette`. Blocks use `data-calendar-block`, `data-branch` (samyan,
pinklao, eakamai, online, other) and `data-cancelled`. Family/learner wrappers
can reuse those visual pieces with their own authorized data. They must not
reuse staff class-status/conflict/actions/export controls. No shared-package
move or student/parent route changes are included here.

Builder evidence: 74 operations files / 1,089 tests pass; subsequent focused
appearance/theme checks pass 21/21, including the new 70-meeting bounded-count
case. Typecheck/build pass. Initial Thai fixture expected a shortened label;
corrected to the actual localized text. The theme guard caught a decorative
swatch outline; changed it to a border without weakening the guard. Palette
checks prove black/white 21:1 and branch-count text >=4.5:1 in both themes.
These are synthetic unit/render/static checks, not measured browser contrast.

Relief review: light/dark TH/EN PC/tablet/phone; especially Month badge wrapping
at 390px and busy dates, no hidden labels behind fixed navigation, keyboard
date selection, black cancelled blocks in every staff view and no extra clash
warnings. Check role scope and filtered-empty recovery. Use the standard dated
deck, all-role account card, manifest and evidence verification.

Live URL/accounts and baseline-only packs are below; the new compile-only
build is unserved. No database, booking, pay, private-data or cloud change.

## Cache and dialog recovery return (6 October 00:26)

Increment after `1ad0f1ee`, addressing Relief's 00:08 required A and P3s 1/3.
Inactive calendar ranges and metadata are now removed after a write or recovery;
active observers keep their existing refresh. Invalidation alone was insufficient
with production's default staleTime: reopening a range rendered its old clickable
meeting while fetching. Dialog moves, cancellations and type changes now request
recovery on failure, including an uncertain response after a committed write.
Picking a room also records its displayed automatic branch as an explicit choice.

Evidence: five failing assertions across cache/room/dialog reproductions before
the correction. The first corrected run caught a harness expectation (`find`
returns null, not undefined); corrected without weakening the no-button check.
Final **73 operations files / 1,084 pass; typecheck and build pass**. QueryClient
uses production stale-time defaults, a deferred fetch proves the old button is
absent until replacement data arrives, and the real CalendarTab cancellation
path reaches useOpsAction recovery. No live network, database or browser used.
The deferred Week case is an isolated query/render harness, not device evidence.

Relief: compose this increment after `1ad0f1ee`; confirm cached Week reopening,
timeout recovery, and room/branch continuity in the standard device deck. The
filtered-empty Day/day-list wording follows the separate all-calendar visual work.
The live baseline, four-role accounts and baseline-only packs below are unchanged;
Relief closed its DB window at 00:03. This compile-only build is not served.

## Calendar follow-up return (5 October 23:58)

Source: `gpt/calendar-followups`, based on `4d246d35`. This follow-up fixes
Relief's four 23:34 P3s and the earlier cache-invalidation P3. The accepted
Week appearance is unchanged; the newly approved all-calendar visual scope is
separate work.

- Week distinguishes an empty authorized scope from user filters hiding meetings.
  Explicit scope IDs precede class/course/teacher/status filtering; standalone
  callers keep their existing teacher-scope behavior.
- An automatic lane branch stays local to Day. Only deliberate selections carry
  between Day and Week. Day export uses the effective displayed branch; Week
  export uses the user's shared filters.
- Lane defaults are derived when data arrives, including after an initially
  empty/loading date. An explicit All branches or room choice remains respected.
- Roomless Online meetings are searchable by their visible Thai branch label
  as well as the canonical English label; no private fields enter search.
- Successful writes and uncertain-write recovery invalidate every cached calendar
  range and metadata before the existing active-view refresh. Refused writes
  without recovery do not invalidate unrelated caches.

Evidence: fail-first 8 failures / 26 passes across four files; one new empty-copy
selector needed narrowing to a paragraph before it reproduced the actual text
failure. The broader run then caught the historical standalone teacher-scope
contract, which was preserved. Final operations units: **72 files / 1,081 pass**;
**typecheck and build pass**. Build uses loopback/dummy publishable configuration
and is compile-only, unserved. Luau externalization/chunk-size warnings remain.
An initial build configuration was correctly refused for a non-Supabase domain;
no code or validation was weakened to build.

Cause: scope counts were computed after display filters; lane click handling
persisted an implicit default and ran only once; search omitted the translated
fallback label; write refresh only refreshed the active cache key. Existing
explicit-filter, role-isolation and refused-write cases act as controls. No
browser debugger/DB was used; reproduction is real React plus synthetic DOM
and QueryClient, with source tracing of those state/query paths.

Relief: independently check Day/Week exports, loading-to-loaded lane defaults,
Thai search, role-empty copy and returning to a previously cached range after
writes; create the standard TH/EN PC/tablet/phone evidence after composition.

Live baseline: http://127.0.0.1:5175/login, Relief `fae71291`, asset
`index-jOGe_jhY.js`, four-role desktop/phone 8/8 at 23:41. It does **not** include
this follow-up. Relief opened a separate DB window at 23:54; GPT makes no DB or
browser claim. Existing packs `review/2026-10-05_1837_week-calendar/index.html`
and `review/2026-10-05_1853_ops-workflow/index.html` are baseline evidence only.

All accounts are local synthetic, password `LocalDemo!2026`:

| Role | Login choice | Username/email | Inspect after composition |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | Existing learning unchanged |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Existing linked-child view unchanged |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Own scope, Day/Week filters and export |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Filters, Thai Online search, loading defaults, cache refresh |

The material below records earlier checkpoints and their historical evidence.

Owner scope: Relief's 5 October 2026 14:58 approval relay. Branch
`gpt/ops-week-calendar`, based on the unmerged operations candidate `fa7a39d9`.

## Builder handoff

The Week screen, date/layout model and bounded week read are implemented. The
served demo has not changed; Relief's independent review/device deck is pending.
The Owner answered the colour question: "it nomally one but there for the color.
devide by branch class status and online class". Blocks use branch/Online colours,
with separate labelled class-status badges and conflict icons/borders. They do
not use room palettes or imported class colours.

Find it after candidate installation at **Admin or Teacher → Calendar → Week**.
Month stays the initial view. A date heading opens Day view; Month remains
available. On screens below 768px Week shows a seven-day count/conflict strip
and the selected day's readable list instead of seven cramped time columns.
The strip wraps to four then three dates below 421px to preserve touch targets.
Branch, room and search filters are shared by Day and Week, including exports;
Month retains its existing independent agenda filters. The teacher filter stays
above the view. Day has previous, Today and next controls with bounded dates.

## Behavior

1. Use Bangkok dates, Sunday-first to match the existing Month calendar. One
   seven-day read spans month/year boundaries through the existing calendar RPCs;
   never extend a month request beyond their 32-day limit. Preserve current
   organization/user query isolation and teacher context. Unsupported days at
   the existing 1970–2100 bounds remain unavailable.
2. Add Day / Week / Month navigation with previous, next and Today. A week date
   header opens that date's Day view. Keep selection and Day/Week filters while
   switching. Loading hides stale meetings/counts but retains day-list navigation
   nodes so crossing a week edge does not discard focus.
3. Desktop: seven columns and an hour axis, with exact start/end placement.
   Overlaps share horizontal space within each connected overlap group; a later
   isolated meeting recovers full width. Never stretch an individual event to a
   minimum height or zoom the entire week for a tiny overnight tail.
4. Branch, room and teacher filters reduce density. Keep class code, room,
   teacher and time readable in the selected day's companion list/detail view;
   extremely short or crowded blocks remain exact time markers. A normal-sized
   list action must expose the same meeting without relying on hover or a tiny
   target. Every meeting remains represented, including cancellations.
5. Compute warnings against all authorized meetings in each day before display
   filters. Teacher or prohibited room overlaps use an icon and warning border;
   permitted shared-room use stays calm. The header count is **visible meetings
   affected by a conflict**, not conflict pairs. This does not promise knowledge
   of rows hidden by authorization; booking rules remain authoritative.
6. Phone: one selected day/agenda, with accessible date controls and no sideways
   page scroll. Preserve a full week's navigation without seven cramped columns.
7. A labelled branch legend covers Samyan, Pinklao, Eakamai, Online and unknown
   branches, with separate light/dark palette tokens. An explicit class branch
   is used only when no room branch is available, supporting Online classes
   without a room. Never infer branch from names or arbitrary stored colours.
   Class-status badges and warning icons carry meaning independently of colour.
   Active and Awaiting review use defined foreground/background pairs in both
   themes. Both teacher and room clashes are named when present. Warning icons
   are separate overlays outside clipped secondary text; the time rectangle's
   geometry remains exact even for a one-minute meeting.
8. Reuse the existing native meeting dialog/actions. All new labels go into
   TH/EN dictionaries. Rule 27 applies: no pupil names in calendar labels; the
   model reuses W9's administrative-label-only projection and omits notes and
   attendance. No scheduling, pay, import or database policy changes.

## Builder checks and Relief gates

### Required A/B return (5 October 17:10)

Relief reproduced a full-suite failure in the shared theme gradient contract.
On the builder branch the same file failed 1 / passed 14: the hour-line gradient
used `--color-border`, which is not a verified focus-ring backdrop. The ordinary
border is not the failing path. Substituting only the gradient stops with
`--color-primary-soft` makes all 15 cases pass without changing shared tests,
exceptions or focus rings. This token already has the theme's contrast sweep.
Both Thai empty-state dictionaries now say the selected day instead of today.

Final A/B checks: full `pnpm test` with `VITEST_MAX_WORKERS=1` passes all 159
Vitest files (4,430 passed, 1 skipped), plus Luau 27/27 and Robotics 35/35.
Typecheck and build also pass. The build uses synthetic compile-only credentials
and must not be served. No shared test, browser evidence or database was changed;
Relief retains the affected deck rerun and independent review.

At the A/B checkpoint, Relief's six further P3s were scheduled: Day conflict totals should reflect
visible rows; teacher-empty Week should use role-scoped rows; controlled Day
lanes need the documented branch default; roomless Online search needs the
fallback in its search text; short warning overlays can cover adjacent blocks;
and Thai strip/earlier-later accessible names need the visible labels. Earlier
cache invalidation and wide-screen side-list items also remain. This narrow
return changes only A/B so the current deck candidate can be updated precisely.

### Remaining P3 return (after 58171186)

The six 17:10 findings are now addressed. Day calculates its warning count from
the displayed rows but retains every authorized row as conflict context. Week
empty-state counts apply the caller's visible IDs/teacher scope before local
branch/room/search filters. The first controlled Rooms/Teachers selection picks
one branch only if no branch choice has been made; an explicit All branches key
stays all, including a choice carried from Week. Search includes the final safe
branch and localized missing-room label, so roomless Online classes stay found.

The separate warning marker is capped to both dimensions of its own event;
its SVG scales inside the cap. Tiny events keep their exact time rectangle,
border and complete accessible/list warning. The Thai weekday abbreviations
and the visible earlier/later text are included in accessible names; desktop
day headings receive the same abbreviation. Day's singular conflict copy is
corrected. The 18:02 picture finding (codes breaking in narrow overlap columns)
is included in this return: one line with an ellipsis, complete code in the
accessible name/title and readable day list.

Initial isolated run: five new cases exposed the source/CSS issues and two
had test-harness selector errors (a synthetic container lacks React props).
After narrowing those selectors, the remaining assertion exposed the existing
Day singular/plural wording, corrected with the scoped count. Typecheck also
required non-null assertions at the synthetic find helpers; no production
null handling was removed. These are builder checks, not browser proof.
Full `pnpm test` passes 159 Vitest files (4,438 passed, 1 skipped), Luau 27/27
and Robotics 35/35. The final narrow-code styling and explicit-room-preservation
follow-up then passes all 104 affected cases across 8 files, including the theme
contract and cross-view interactions. Final typecheck/build pass; the bundle
uses synthetic compile-only credentials and must not replace the live demo.
Existing Luau externalization/large-chunk warnings remain.

Relief still verifies marker bounds on 5-minute/narrow/dense events, exact
accessible names and code ellipses in the numbered TH/EN device pack. Earlier
cache invalidation and a wide-screen selected-day side list remain separate.

GPT: isolated model/query tests, typecheck and build. Regression cases include
cross-month/year and leap weeks, bounds, adjacency, nested and chained overlaps,
70 concurrent sessions, sub-minute geometry, overnight clipping, filtered-away
conflicts, sharing/cancellation, safe projections and user/org query keys.

Results after Relief's 16:09 return: **120 tests across 9 affected files pass;
typecheck and build pass**. The CSS unit measures the four status text/background
pairs at >=4.5:1; browser-computed styles and full-theme contrast remain Relief's gate.
Build used explicit synthetic compile-only credentials; its bundle must not be
served. The existing Luau externalized-module/large-chunk build warnings remain.
No live HTTP, database, browser, screenshot or physical-device test was run.

### Review-return diagnosis and checks (5 October 16:09)

Required 1-6 are fixed. Day used local filters and a room-only projection, and had
no arrow controls. Week's loading conditional removed the entire day list. Its
warning ternary hid the room reason when both flags were true; the icon also sat
inside clipped secondary text. Undefined status tokens fell back to identical
ink, Thai date copy said today, and the hidden phone grid held the only week counts.

Isolated reproductions initially failed in 6 new cases while 20 existing cases
passed. Source tracing and contrasting the passing background-focus case with a
Sat-to-Sun pending read narrowed focus loss to unmounting, not general rerendering.
The dual-clash fixture is unfiltered, ruling out missing filtered data as the
reason its visible room warning disappeared. Existing tests covered single-view
actions and accessible warning names, not cross-view state or both visible flags.

After fixes, 66 affected cases passed. Cross-view coverage then proved shared
filters and Day export, and exposed one fixture mistake: a supposedly other
teacher's class still belonged to the current teacher and correctly appeared in
its class selector. Correcting that fixture left 120/120 across all 9 affected
files. Typecheck caught only nullable test helpers, corrected before the final
passing typecheck/build. No production-data or browser repro was run by GPT.

Coupled P3s 7, 9, 10 and 11 are addressed: Day exports honor its shared resource
and search filters; CalendarTab memoizes derived filters/IDs and the course
resolver; accessible names include the visible course; Week/Day use all RLS-visible
meetings as conflict context while rendering only teacher-scoped/display-filtered
meetings. The unrendered substitute clash has an isolated regression case.

Deferred: P3 8 (invalidate overlapping month/week caches after a write) and P3 12
(a wide-screen side column for the selected-day list). Existing day-lane P3s are
unchanged. Relief retains browser proof of focus, overlay visibility on dense
short meetings, colours, phone strip sizes, exports and real query behavior.

Relief: independent review plus real query/loading/error/focus and mutation
refresh checks; PC/tablet/phone (390–2560 px), TH/EN, both themes, keyboard,
short events and dense days. Use the existing numbered review deck and pack
manifest/accounts. No database/browser/e2e/deck checks are performed by GPT.

Pay particular attention to very dense columns and short markers: the exact
time rectangles intentionally stay small, and the day list is their full-size
touch/keyboard alternative. Verify that selected-week reads never claim another
month's rows, both contexts use identical bounds, errors hide stale actions,
background refresh preserves focused list controls, and exports honor Week
branch/room plus the existing class/course/teacher/status filters. Check empty,
missing metadata, Online-without-room, cancellation, permitted sharing and
teacher conflicts hidden by a display filter. The warning count means affected
visible meetings, not pairs. Teacher warnings include other authorized meetings
as context without rendering those meetings; this is not a global availability check.

## Current demo, separate from this checkpoint

Live URL: http://127.0.0.1:5175/login. As Relief reported at 18:02, it serves
`relief/ops2 aba0727c` (asset `index-B3jDyn10.js`), including Week through
`a46f859c`, **not the A/B or remaining P3 return**. All accounts below are local
synthetic; password for each is `LocalDemo!2026`. Relief reports all four roles
signed in on desktop and phone; GPT has not repeated those live checks.

| Role | Login choice | Username/email | Inspect now / after Week is installed |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | Existing learning; no operations calendar access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Existing linked-child view; no staff Week access |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Current calendar; later, own authorized Week and meeting details |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Current calendar; later, Week timing, filters, warnings, legend and Day navigation |

Relief's `review/2026-10-05_1720_week-calendar/index.html` has 138 verified
pictures for Week through a46f859c, and `review/2026-10-05_1727_ops-workflow`
contains the completed ops rerun. These are earlier-candidate evidence, not
proof of this return. Owner merge and cloud/private-data decisions remain separate.
