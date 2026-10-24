# Bounded class search: proposal for Owner approval

No migration or RPC has been implemented by this proposal.

## Problem verified in source

`OperationsFields` calls `useOpsData` even for the register view. `loadOpsBase`
loads 19 table collections (audit is capped). `loadClassRegister` separately
reads all classes, membership and course links. `filterBrowserClasses` and
`registerRows` search/sort in memory, then presentation pages the result.
Displaying 25 rows does not bound the downloaded records.

The new room board uses the existing range-limited calendar service. It does
not require a new database endpoint.

## Proposed class-list contract

Approve a dedicated read endpoint and only indexes justified by its query plan.
Inputs: organization from the signed-in profile, existing branch/teacher/course/
platform/status filters, search text up to 60 characters, stable sort and page
cursor. Output: at most 25 class summaries plus next-page cursor and filtered
status counts. Return only list columns: identifier, code/name, branch, teacher
label, weekly pattern, lifecycle dates/status and membership count. No pupil
names, account credentials, lesson progress, pay or audit rows.

Preserve current search semantics (code/name/teacher/course), review-first order,
and current/past year-month grouping. Use ID as a final tie-breaker. Define how
counts and pagination handle concurrent edits; invalidate after writes. Fetch
the selected class's roster and actions separately through existing services.
Never supply an empty success result if the endpoint is unavailable.

Prefer an RLS-respecting invoker function. If a definer is necessary, Relief must
verify explicit organization/role checks, fixed search_path and execution grants.
Teacher access is not widened by an admin UI feature. Reject excessive page
sizes and invalid filters server-side. Index choice waits for EXPLAIN evidence;
do not preemptively add an extension or a stack of speculative indexes.

## Acceptance and owners

GPT: final endpoint/UI contract and implementation after approval. Coordinate
any Claude search work before claiming overlapping files. Relief: synthetic
1000+ class fixtures, cross-organization authorization tests, pagination/search
parity and response plus browser timing. Target: list/search under one second;
measure cold/warm conditions and state the local-machine limits.

Until this gate passes, the new table is a presentation improvement only. It
does not satisfy the scale target and is not a release-ready performance fix.
