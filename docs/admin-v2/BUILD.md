# Admin v2 implementation

Owner approval: TEAM_CHAT 20 October 2026, 04:05 (Relief relay).

## P0: separate presentation, shared records

OperationsPage owns the first opt-in shell. Only a signed-in admin on an admin
route sees the control. The default is off; the browser preference is keyed to
the account. Switching keeps the child workspace mounted, its route, query,
hash, pending form values and existing authorization. Blocked storage permits a
session-only choice. Teacher routes cannot enable the shell.

This first slice changes navigation layout, not the room board or class table.
Those are P1. The overview offers an entry to the calendar preview. Cross-tab
preference synchronization is not implemented; reloading reads the saved choice.
If browser storage is blocked, the destination offers its session-only switch.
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
