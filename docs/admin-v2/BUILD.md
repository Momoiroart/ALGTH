# Admin v2 implementation

Owner approval: TEAM_CHAT 20 October 2026, 04:05 (Relief relay).

## P0: separate presentation, shared records

PlatformApp Shell owns the shared opt-in state. Only a signed-in admin on an admin
route sees the control. The default is off; the browser preference is keyed to
the account. Switching keeps the child workspace mounted, its route, query,
hash, pending form values and existing authorization. Blocked storage permits a
session-only choice. Teacher routes cannot enable the shell.

The overview offers an entry to the calendar preview. Cross-tab
preference synchronization is not implemented; reloading reads the saved choice.
If browser storage is blocked, the shared context retains the choice when the
overview navigates to operations. The v2 primary navigation includes all operations
destinations; its phone disclosure replaces the crowded bottom strip. Current
admin, teacher and student navigation retain their original structure.
Browser focus and draft preservation need
Relief verification; unit tests alone do not establish them.

## Current query inventory and performance gate

- `OperationsPage`: courses, registrations, imports and calendar already mount
  separate workspaces. Other tabs use `OperationsFields` and `useOpsData`.
- `useOps.ts`: `loadOpsBase` enumerates 19 tables. Most use `readAllRows`;
  audit is capped at 200. Pagination in transport is not bounded screen loading.
  Do not reuse this composite loader for new list/search views.
- `CalendarWorkspace`: uses `useCalendarData` with selected month/week. Preserve
  its range loading, retry behavior and existing write invalidation.
- Class register is independently mounted, but the parent still calls
  `useOpsData`. Inventory register dependencies before removing that read.

Target: list/search below one second at 1000+ synthetic classes. This has not
been measured. First map existing server filters, ordering, counts and joins;
reuse bounded existing queries where possible. Any new RPC/index/schema change
must be a separate Owner proposal with RLS, sorting and pagination contracts,
not silently added during the visual build. Relief owns scale fixtures and
browser/database verification. No production or private data is needed.

## Delivery order

1. P0 opt-in shell and complete route/action inventory (GPT).
2. P1 branch-grouped room board, attention-first class table, booking (GPT).
3. P2 records, Today, family/payment presentation (GPT; Claude's bounded
   presentation/data-contract help follows character P1 and HKICO M2).
4. P3 unit/type/build checks (GPT), review and numbered bilingual/device deck
   (Relief), then Owner merge/release decisions.

Preserve current admin access throughout. No schema, merge or deployment is
authorized by the design/build approval alone.

## Board follow-up (20 October)

Secondary class/course/teacher/status filters and ICS export are retained behind
an explicit disclosure in the opt-in view. Its active-filter count stays visible;
closing it does not clear filters. Teacher/current view retains visible controls.
The extra-today reporting link moves below the calendar in the preview.
Room labels reuse the saved room colour with the existing contrast-aware badge;
text remains the identifier. The timeline minimum is 09:00-18:00 and expands
for earlier/later or overnight meetings. Horizontal scrolling remains necessary
on narrow desktop/tablet layouts; phones use the chronological agenda.

Relief still owns visual acceptance of toolbar height, short meeting readability,
keyboard disclosure and the combined navigation. Branch order remains alphabetical
until school ordering is specified; the suggested Samyan-first order was not
treated as a product requirement.

## Booking orientation

The opted-in chosen-date form uses its existing draft state for a three-stage
indicator, date count/span and honest booking status. Checked is not booked;
uncertain outcomes explicitly retain the existing retry path. No step gating,
new booking RPC, changed request identifiers or draft remount is introduced.

## Record and Today presentation

The opted-in audit event list renders existing readable changes in a semantic
Field / Before / After table, retaining actor/time, reason, legacy warning, raw
details, filters and pagination. Dossier reuse keeps the current paragraph view.
The overview Today list adds the already-loaded teacher, room colour, class code,
start and end times. Missing assignments are explicit; cancelled meetings stay.
No data loader, history query, authorization, booking or payment write changes.
The pre-existing overview/full-data reads still need the separate scale proposal.
