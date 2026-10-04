# W5 bulk lesson access

## Checkpoint: frontend prepared, write contract pending

This branch prepares the course/version-scoped selection model and TH/EN confirmation UI. It is **not wired into ClassesTab**, has no RPC adapter, changes no lesson access and is not ready for a runtime review or inclusion in the morning candidate. Claude owns the atomic database contract on `claude/w5-bulk-access`; use its final signature, receipt and fixed errors when posted, never invent a parallel writer.

Prepared behavior:

- Explicit course choice; only that class's linked course version and school contribute lessons. Algonova and declined classes have no bulk choices.
- Select individual lessons, one module or all lessons in the selected course. The stored predecessor distinguishes an absent access row from an explicit Locked row and preserves its opening timestamp.
- Show the selected count, Open now / Hide, counted confirmation and opening-date removal warning. Preserve completed work. Existing individual timed controls remain a required integration constraint.
- A changed selected state/timer or missing lesson invalidates confirmation. Refresh failures block further writes. No silent recapture of changed predecessor data.
- Busy/double-click guard, explicit uncertainty after failed saves, course-change state isolation, and accessible confirmation/error/status focus. Relief still owns browser verification.

Remaining before DONE:

1. Use Claude's approved RPC shape, actual retry/concurrency rules, limits, return receipt and mapped errors. Ensure current class/org/actor scope before dispatch and ignore stale completions after scope changes.
2. Wire the component into the authorized local-learning section of ClassesTab. Preserve individual scheduled controls, pending-review permissions and Algonova exclusion. Verify refresh success instead of treating an error result as loaded data.
3. Test the adapter's successful/failed/uncertain/retry and permission/version/state-change paths. Run affected units, complete typecheck and build; hand the complete commit to Relief for SQL/races, TH/EN PC/tablet/phone and the standard numbered deck.

## Builder evidence so far

Four focused model tests pass: class/course/version/school boundaries, absent-versus-locked predecessor, module/all selection scope, immutable selection snapshots, timer/state/removal drift, and equivalent timezone representations. Typecheck passes with the component explicitly confirmed in the compiler file list. No runtime build/browser/database acceptance is claimed for this unwired checkpoint.

Compiler investigation ledger: the first automatic file list included `bulkLessonAccess.ts` but omitted `BulkLessonAccess.tsx`; the file existed and an explicit-file probe included it, ruling out a missing file or unsupported TSX setting. Renaming the component to `BulkLessonAccessPanel.tsx` made automatic discovery include both model and component on Windows; typecheck then passed. The temporary config probe was removed. A compiler API probe was unavailable with this installed TypeScript package, so the CLI file list supplied the evidence. Future checks must include the component; the earlier pre-rename pass alone was insufficient.

## Eventual review handoff

Relief owns the running local candidate at http://127.0.0.1:5175/login; it does **not** contain this W5 checkpoint. Roles are unverified by GPT during Relief's active DB window. Synthetic accounts, all password `LocalDemo!2026`:

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | demo.student.ready |
| Parent | Parent, teacher or admin | demo.parent.a@example.test |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test |
| Admin | Parent, teacher or admin | demo.admin.a@example.test |

After complete integration, inspect admin/own-teacher class course selection, module/all counts, timer clearing and saved work preservation; student/parent have no bulk controls. Relief supplies the actual reviewed build, live candidate/deck and verified role results. No hosted change, merge, real data or new monitor.
