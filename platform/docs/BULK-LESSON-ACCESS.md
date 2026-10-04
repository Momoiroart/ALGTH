# W5 bulk lesson access

## Implementation ready for Relief's integration gate

The course/version-scoped selection and TH/EN confirmation UI is now wired into ClassesTab through `BulkLessonAccessSection`. It calls Claude's `set_class_lesson_access_bulk` contract from `claude/w5-bulk-access a48b3d4c` (migration `20261004170000`). This GPT branch contains **no SQL**; Relief must compose the approved GPT chain/form companion with Claude's W1/W3/W5 migrations before runtime acceptance. Nothing is merged or deployed by this work.

Behavior:

- Explicit course choice; all same-school lessons of that linked course contribute, including older `content_version` values, matching the individual controls, RPC and pupil course map. The selected `version_id` pins the class-course assignment for concurrency; it does not filter lesson content. Claude agreed this rule at 01:34 on 5 October. Algonova and declined classes have no bulk choices.
- Select individual lessons, one module or all lessons in the selected course. An absent access row means Locked/null, matching the RPC. Keep the exact PostgREST `open_at` string, including microseconds; use Date only for the displayed Bangkok opening time. Even an equivalent reformat is treated conservatively as a change to review.
- Show the selected count, Open now / Hide, counted confirmation and opening-date removal warning. Completed work is preserved by the RPC. Individual scheduled controls remain in a labelled disclosure below the bulk panel and are disabled during its save/read.
- Each confirmed action gets one frozen request and random UUID. An uncertain result or database busy error offers **Retry the same change** using the same object/id; there is no automatic write retry. Course switching and individual edits stay disabled while the outcome is unknown; a visible announced warning explains that leaving the class/page discards the retry. A replay receipt reports that the earlier action was saved and does not imply current rows still equal its old target.
- A read during an unknown result keeps Retry visible and **Use latest values** disabled, including a handler guard. The list may show this very request's earlier write; it is not automatically attributed to someone else. A definitive stale refusal releases that request but requires another read before accepting new values. The refreshed review has a focused heading describing the required next step.
- `40001` keeps the selection, offers a fresh read, marks changed rows and counts removed rows. The user must explicitly accept refreshed values, then confirm a new action with a new UUID. Nothing automatically adopts new predecessor data or overwrites another person's edit. If the course/version itself disappears, its panel closes and a message requires choosing the current course again.
- `42501` requires a reload, `55000`/missing RPC means unavailable, `22023` means an invalid selection, and `40P01`/`55P03` offers safe same-action retry. A malformed receipt is uncertain, never success. Fixed translated messages never display raw database errors.
- Validated receipts must match class/course/version/target and exact selected count, with nonnegative integer changed/unchanged counts. After a confirmed receipt, a failed refresh offers read-only recovery and **never resends the known saved write**.
- Refresh uses the existing RLS-scoped operations loader, verifies completion, then publishes to the signed-in actor's operations cache. Failed or old-scope reads do not replace data. Actor/org/role/class authority generations are checked again after client acquisition and on receipt; the server remains authoritative for concurrent permissions.
- Selection above 500 is blocked with a request to deselect lessons. There is no invisible splitting into partially committed batches. Busy/double-click guards, visible labels, textual change marks and accessible confirmation/error/status focus are provided; Relief owns real-browser verification.

Recovery scope: the request lives in memory for the mounted course/action. Voluntary course switching is disabled during an unknown outcome. Leaving the class/page or reloading the browser still discards it, as the pending warning explains; there is no navigation dialog or durable cross-tab/offline request storage. Forced authority/course-assignment changes can close the panel. The server still checks current authority before replay, so losing access may prevent recovering a receipt; do not treat that as proof the original action never saved. The single-lesson path remains the existing upsert (server conflict handling protects the bulk path); no new audit claim is made for individual upserts.

## Follow-up to Relief's 5 October 01:30 review

Items 7-11: course-wide selection, retained retry during review, pending navigation warning/course lock, focused review instructions and singular English counts. Claude's corrected SQL is `9da4cac4`; its rule-35 companion was rebased to `25fa406b`. Relief applies/reviews those separately; this branch changes no SQL or shared course model.

Debug ledger: the first isolated run reproduced 7 failures / 10 passes (selection omissions, pending course lock, hidden retry, missing review heading, refresh-recovery lock and singular wording). Existing direct retry and confirmed-save/read-only recovery passed, ruling out request generation and receipt validation as the cause. Source tracing showed `!review` hiding Retry, `acceptLatest` clearing an unresolved request and the busy lock tracking only a network call; the version omission was a frontend-only filter. After the recovery fix, all 13 panel cases passed. The course-wide rule was then aligned with Claude's 01:34 response. Final affected tests: **30 passed in 3 files**, typecheck and build pass. The first typecheck found a nullable test heading (corrected); the first build refused the mistakenly supplied ANON_KEY variable, then passed with the approved PUBLISHABLE_KEY name and a synthetic placeholder. No environment file was read or changed.

These cases escaped the first unit set because it tested direct retry and definitive stale recovery separately, never a lost reply followed by a read; its version-filter assertion also pinned the wrong rule. Added tests combine lost reply/read/replay, failed reads, nonretryable stale refusal, disabled-handler bypass and review focus. Isolated DOM evidence does not establish real browser navigation or announcement behavior; Relief owns that gate.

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
