# Admin class database — local candidate

7 October 2026. Application source `75290b38`, branch `gpt/admin-class-register`, based on the calendar candidate `106091fd`. Source is unmerged. No schema change or import is required.

## Open and use it

Local candidate: http://127.0.0.1:5179/login. Choose **Parent, teacher or admin**, sign in as the synthetic admin below, then select **Class database / ทะเบียนชั้นเรียน**. Direct route: http://127.0.0.1:5179/admin/class-database.

1. Choose a lifecycle group. Counts cover the whole school, including all branches.
2. Narrow the register by branch, teacher or course. Search code/name, course, branch and teacher together. Results appear 25 per page; on a phone each row becomes a readable card.
3. Open a class name. Its record shows creation date, start/end dates, current teacher, course, branch, weekly schedule and current roster count.
4. **Meetings & reports** includes recorded meetings across all dates and rounds, newest first. Cancelled meetings remain visible with their reason. Expand a teaching report for lessons, attendance totals, teaching notes and review reasons. A past scheduled meeting is not labelled “taught” just because its date passed.
5. **Recorded changes** shows the class's audit events and the events attached to its recorded meetings and reports. Report approval-state transitions and recorded meeting-time snapshots are shown where available. Years appear in historical dates.
6. **Manage class** opens the existing Classes screen for edits. **Back to class register** retains filters and page and restores keyboard focus to the class you opened. Refresh a record to reload both its current facts and its history.

## What the lifecycle groups mean

| Group | Existing facts used |
| --- | --- |
| Active | Active class, no future start and no past end date |
| Preplanned | Created class with a start date after today in Bangkok time, as clarified by the Owner |
| Paused | Saved status is paused |
| End date passed | Active class whose recorded end date is before today; no automatic archive or cancellation |
| Discontinued / archived | Saved status is archived |
| Declined | A recorded class-decline decision |

Declined, archived and paused states take precedence over date grouping. “Awaiting admin review” remains an additional label. Missing start dates say “Not recorded”; the app does not invent them. New draft planning is outside this request.

## History boundaries

This is a view of existing school records, not an import. It cannot reconstruct deleted data, earlier spreadsheets/paper records not imported, unaudited class/roster changes, or imported teaching reports with no linked meeting. The current roster count is not a historical enrolment count. Where an audit has no historical meeting-time snapshot, the UI explicitly labels its associated meeting time as current. Existing create/manage/decline/booking workflows remain the write paths.

The directory uses only class/course/room metadata, roster identifiers for counts and staff names. It does not preload every school's session, report, pupil profile, learning progress or payment amount. Opening a record uses class/org-scoped reads and at most 100 IDs per request batch. Keyset paging continues until an empty page, including when the backend caps responses below the requested page size. A failed page fails the record read rather than presenting partial history as complete. Existing session-authenticated RLS is unchanged; no privileged browser client is used.

## All-role synthetic accounts

Password for every account: `LocalDemo!2026`.

| Role | Login choice | Identifier | Inspect |
| --- | --- | --- | --- |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Class database, filters, lifecycle groups, record history, reports, manage/back and retry |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Existing operations/calendar. No Class database tab or direct-route access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Existing family view; admin route remains denied |
| Student | Student | `demo.student.ready` | Existing learner view; admin route remains denied |

The accounts were verified on the preceding calendar candidate at 5178. They have **not been reverified by browser on this 5179 build**. Only loopback HTTP responses and served HTML/JS/CSS byte equality are verified here. Existing 5178 calendar and 5175 master previews remain separate.

## Builder verification

- New lifecycle/query/interaction/route coverage: **27/27 pass** (DOM unit harness and synthetic SDK transport, not a real browser or database).
- Operations folder: first run **1,098 passed / 36 failed across 77 files**. Seven suites hit five-second timeouts under default parallel load and then cascading harness failures. Rerunning only those seven suites with two workers passed **57/57** with unchanged application source. This covers all 1,134 original cases across the runs; the two later additions bring the distinct covered total to **1,136**.
- Typecheck passes; production build passes. The existing large-chunk advisory remains.
- Preview: `/login`, `/admin/class-database`, entry JS, runtime JS and stylesheet return 200 and match local build bytes. Entry asset `index-286bAohl.js`; stylesheet `index-docLmmpE.css`.
- No database tests, browser tests, fixture writes, resets, original-data access, source merge or cloud action in this feature task.

Reproduce from this worktree's `platform` directory:

```powershell
pnpm exec vitest run --maxWorkers=2 apps/web/src/features/operations
pnpm typecheck
pnpm build
```

The build needs the normal **local public** Supabase browser configuration in ignored `apps/web/.env.local`. Never substitute a service-role key. Builder logs and the HTTP hash receipt are preserved separately under the dated, ignored `review/2026-10-07_0008_class-register-builder/checks` directory; this is not an approved visual deck.

## Relief return

Independent database/browser acceptance and the numbered TH/EN PC/tablet/phone review deck remain pending under TEAM_SETUP sections 9–10. The Owner's prior one-time GPT QA exception was used for the completed calendar task.

Use the existing standard review format, a preserved synthetic demo and an exclusive fixture window if writes are needed. Cover more than 100 classes in a branch, future start/today/end boundaries, paused/declined/archived classes, unassigned metadata, earlier years and rounds, cancellation reasons, report transitions, pagination and filter reset, keyboard open/back/Retry, light/dark and narrow screens. Validate actual PostgREST projections and RLS for all roles. Do not reset saved learning or code. Record actual four-role built-preview sign-ins and artifact hashes before presenting a merge decision. Current preview data may not contain every lifecycle example; this builder task added no fixtures.

Future imported history will appear only when it is applied and linked by the separately reviewed history pipeline. This feature does not approve that import, complete H0/H1 gates, or change the payroll rules.
