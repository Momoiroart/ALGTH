# Operations Week calendar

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
available. On screens below 768px Week shows the selected day's readable list
instead of seven cramped time columns. The branch/room filters persist when
leaving and returning to Week; the existing teacher filter stays above the view.

## Behavior

1. Use Bangkok dates, Sunday-first to match the existing Month calendar. One
   seven-day read spans month/year boundaries through the existing calendar RPCs;
   never extend a month request beyond their 32-day limit. Preserve current
   organization/user query isolation and teacher context. Unsupported days at
   the existing 1970–2100 bounds remain unavailable.
2. Add Day / Week / Month navigation with previous, next and Today. A week date
   header opens that date's Day view. Keep selection and filters while switching.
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
8. Reuse the existing native meeting dialog/actions. All new labels go into
   TH/EN dictionaries. Rule 27 applies: no pupil names in calendar labels; the
   model reuses W9's administrative-label-only projection and omits notes and
   attendance. No scheduling, pay, import or database policy changes.

## Builder checks and Relief gates

GPT: isolated model/query tests, typecheck and build. Regression cases include
cross-month/year and leap weeks, bounds, adjacency, nested and chained overlaps,
70 concurrent sessions, sub-minute geometry, overnight clipping, filtered-away
conflicts, sharing/cancellation, safe projections and user/org query keys.

Results: **101 tests across 7 affected files pass; typecheck and build pass**.
After the final Week-to-Day keyboard-focus adjustment, the 20 affected CalendarTab
and WeekCalendar cases, typecheck and build passed again.
Build used explicit synthetic compile-only credentials; its bundle must not be
served. The existing Luau externalized-module/large-chunk build warnings remain.
No live HTTP, database, browser, screenshot or physical-device test was run.

The one intermediate UI-test failure was in a test selector: it called the
harness's `reactProps` on the non-React mount container. An independent assertion
proved the icon existed before reproducing the same lookup failure. Restricting
the lookup to the warning span made all 8 Week interaction cases pass; no
component or shared harness change was required for that failure. The first
unit command ran before offline dependency setup finished and could not find
Vitest; all reported passes are from the completed install.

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
visible meetings, not pairs. Teacher warnings are limited to authorized,
teacher-view-scoped meetings; this is not a global availability check.

## Current demo, separate from this checkpoint

Live URL: http://127.0.0.1:5175/login. It serves Relief's existing operations
candidate, **not this Week feature**. All accounts below are local synthetic;
password for each is `LocalDemo!2026`. No new login verification in this task.

| Role | Login choice | Username/email | Inspect now / after Week is installed |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | Existing learning; no operations calendar access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Existing linked-child view; no staff Week access |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Current calendar; later, own authorized Week and meeting details |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Current calendar; later, Week timing, filters, warnings, legend and Day navigation |

The existing `review/2026-10-05_1341_ops-workflow` pack is partial desktop
evidence for earlier operations work, not evidence for this checkpoint. Owner
merge and cloud/private-data decisions remain separate.
