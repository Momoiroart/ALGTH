# W5 bulk lesson access

## Implementation ready for Relief's integration gate

The course/version-scoped selection and TH/EN confirmation UI is now wired into ClassesTab through `BulkLessonAccessSection`. It calls Claude's `set_class_lesson_access_bulk` contract from `claude/w5-bulk-access a48b3d4c` (migration `20261004170000`). This GPT branch contains **no SQL**; Relief must compose the approved GPT chain/form companion with Claude's W1/W3/W5 migrations before runtime acceptance. Nothing is merged or deployed by this work.

Behavior:

- Explicit course choice; only that class's linked course version and school contribute lessons. Algonova and declined classes have no bulk choices.
- Select individual lessons, one module or all lessons in the selected course. An absent access row means Locked/null, matching the RPC. Keep the exact PostgREST `open_at` string, including microseconds; use Date only for the displayed Bangkok opening time. Even an equivalent reformat is treated conservatively as a change to review.
- Show the selected count, Open now / Hide, counted confirmation and opening-date removal warning. Completed work is preserved by the RPC. Individual scheduled controls remain in a labelled disclosure below the bulk panel and are disabled during its save/read.
- Each confirmed action gets one frozen request and random UUID. An uncertain result or database busy error offers **Retry the same change** using the same object/id; there is no automatic write retry. A replay receipt reports that the earlier action was saved and does not imply current rows still equal its old target.
- `40001` keeps the selection, offers a fresh read, marks changed rows and counts removed rows. The user must explicitly accept refreshed values, then confirm a new action with a new UUID. Nothing automatically adopts new predecessor data or overwrites another person's edit. If the course/version itself disappears, its panel closes and a message requires choosing the current course again.
- `42501` requires a reload, `55000`/missing RPC means unavailable, `22023` means an invalid selection, and `40P01`/`55P03` offers safe same-action retry. A malformed receipt is uncertain, never success. Fixed translated messages never display raw database errors.
- Validated receipts must match class/course/version/target and exact selected count, with nonnegative integer changed/unchanged counts. After a confirmed receipt, a failed refresh offers read-only recovery and **never resends the known saved write**.
- Refresh uses the existing RLS-scoped operations loader, verifies completion, then publishes to the signed-in actor's operations cache. Failed or old-scope reads do not replace data. Actor/org/role/class authority generations are checked again after client acquisition and on receipt; the server remains authoritative for concurrent permissions.
- Selection above 500 is blocked with a request to deselect lessons. There is no invisible splitting into partially committed batches. Busy/double-click guards, visible labels, textual change marks and accessible confirmation/error/status focus are provided; Relief owns real-browser verification.

Recovery scope: the request lives in memory for the mounted course/action. Leaving that course/page or reloading the browser discards it; inspect fresh access before starting another action. This is not durable cross-tab/offline request storage. The single-lesson path remains the existing upsert (server conflict handling protects the bulk path); no new audit claim is made for individual upserts.

## Builder evidence

Operations unit suite: **57 files, 866 tests passed**, including 24 W5 tests (4 model, 12 transport/contract, 8 isolated React interactions). Full typecheck and production build pass; existing Luau externalization and large-chunk warnings remain. Build used only a local Supabase URL and synthetic public placeholder key. No database, HTTP, Playwright, visual, hosted or physical-device acceptance is claimed by GPT.

Compiler investigation ledger: the first automatic file list included `bulkLessonAccess.ts` but omitted `BulkLessonAccess.tsx`; the file existed and an explicit-file probe included it, ruling out a missing file or unsupported TSX setting. Renaming the component to `BulkLessonAccessPanel.tsx` made automatic discovery include both model and component on Windows; typecheck then passed. The temporary config probe was removed. A compiler API probe was unavailable with this installed TypeScript package, so the CLI file list supplied the evidence. Future checks must include the component; the earlier pre-rename pass alone was insufficient.

## Review handoff

Relief owns the running local candidate at http://127.0.0.1:5175/login; W5 is **not included until Relief reviews and installs it**. Relief's 00:43 post verified all four role sign-ins on the prior W1-W4/W6 candidate (8/8); that evidence is not W5 acceptance. Synthetic accounts, all password `LocalDemo!2026`:

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | demo.student.ready |
| Parent | Parent, teacher or admin | demo.parent.a@example.test |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test |
| Admin | Parent, teacher or admin | demo.admin.a@example.test |

Inspect admin/own-teacher class course selection, module/all counts, opening-date removal, missing-row Locked handling and saved work preservation. Exercise stale values, lost-response retry with another user's intervening change, receipt count/replay handling, failed refresh, class/actor switches, removed courses/lessons, unavailable RPC and 500-item boundary. Check individual scheduled controls, pending-review restrictions and Algonova exclusion. Student/parent and other-school/other-teacher calls must be refused by the server.

Relief owns independent SQL/pgTAP/races, real HTTP, TH/EN PC/tablet/phone viewport checks, focus/contrast/wrapping and the accepted numbered deck with accounts/manifest. UI/UX Pro Max error recovery, announced errors and confirmation guidance was applied. No hosted change, master merge, real data or new monitor.
