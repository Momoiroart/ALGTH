# W1 operational course catalog

Builder: GPT. Independent review, SQL/pgTAP, browser and review deck: Relief.
This is the W1 source contract, not a claim of database or browser acceptance.

## What changes

- `/admin/courses`, reached by the **Course catalog / รายการหลักสูตร** operations tab: searchable list, active/archive filter, 25 rows per page, add/edit form, Algorithmics/Algonova, local and custom categories.
- Name suggestions use only the Owner's 14 supplied labels. Nothing is automatically created in any organization. No pay amount or eligibility is inferred from a name.
- A course is open to any active teacher by default. An admin can explicitly restrict it to selected teachers. Newly chosen teachers must be active teachers in the same organization. Previously selected paused or former teachers remain visible so a rename does not silently drop them; existing session guards still prevent inactive teachers booking.
- Class detail has a **Class course** section. Save a class first, then assign/change/remove its operational course. W3 will address name-only creation and optional setup in the create flow.
- The course name is searchable in the branch class browser and visible on each row, teacher class detail, calendar agenda and meeting detail. Calendar's existing course filter also includes operational courses, with namespaced IDs. If a class has an operational course, its name is the main calendar label; otherwise existing published-course labels remain.
- Archive removes a course from new assignments while retaining the label on existing classes and allowing their scheduled teaching to continue. There is no hard delete. Labels represent the class's current course, not a per-meeting historical snapshot.
- Algonova receives only operational labels; no published learning course, local lesson access or pupil data is created. Pay behavior stays unchanged until W2.

## Database contract

Migration `20261004101500_operational_courses.sql` adds three GPT-owned operations tables, all with RLS:

| Table | Read access | Mutation |
| --- | --- | --- |
| `operational_courses` | Same-org admin; teacher only for current or historically assigned classes | Admin RPC only |
| `operational_course_teachers` | Same-org admin only | Admin RPC only |
| `class_operational_courses` | Same-org admin; current or historically assigned teacher | Admin RPC only |

Students, parents, other organizations, anonymous and frozen accounts receive no rows or mutation privileges. No service key or privileged client is used by the UI. Helpers derive actor/org from the authenticated identity. Composite FKs keep course, class and teacher references in one organization. The RPCs write only IDs, revisions, category/status and counts to the audit log, never names or contacts.

- `save_operational_course(id, revision, name, kind, status, restrict, teachers)` creates/updates the course and its eligibility list atomically. Client-generated stable UUID + identical payload makes uncertain-response retries a no-op. A different stale revision returns `40001`. Names are trimmed, 1–120 characters, no controls, case-insensitively unique per org including archived courses. No automatic overwrite by a second admin.
- `set_class_operational_course(class, course, expected_course)` assigns or clears a course. The expected course is captured when editing begins. A conflicting edit returns `40001`; an identical replay is a no-op.
- Both functions take the existing `lock_room_schedule(org)` first and recheck the admin after waiting. The forward review migration `20261004112500_operational_course_review_guards.sql` refuses changes that would leave an assigned class's non-null default teacher or an ongoing/future scheduled meeting ineligible (`55000`). Past completed meetings are retained.
- An insert/update trigger on GPT's `sessions` validates course eligibility for new or changed teacher/class/time/status bookings, including backdated inserts. Time-only corrections with both old/new end times in the past and the same org/class/teacher/status preserve historical eligibility. Moving a meeting into the future, restoring a cancellation or changing the teacher/class still checks. Unchanged pay/report updates and cancellations do not re-check eligibility. Other session guards still apply.
- **Required companion from Claude:** a foundation guard serializes changes to the default class teacher on the same org lock and checks the linked course; the pupil purge refuses a profile referenced by the new eligibility table. The assignment RPC no longer takes `FOR SHARE` on classes after the org lock, avoiding a lock inversion with a direct class update whose BEFORE trigger waits for that lock. Relief must check the races with the companion migration; this branch alone is not merge-ready.
- No Claude-owned table, RLS helper or global navigation is changed. Existing `/admin/*` wildcard route hosts the new operations tab.

## Builder verification and failure handling

The new isolated tests use synthetic fetch responses and the existing React DOM test harness. They cover capped API paging, missing-migration compatibility, denied reads, teacher-only profile reads, distinct filter IDs, branch search, draft validation, retry payload stability, duplicate submissions, CAS on an assignment that changed while editing, archive options, role presentation, and keyboard focus after a rejected save.

Debug ledger: initial editor run reproduced two failures. The error text rendered, but an inline animation-frame callback ran before the error DOM existed; waiting another turn did not restore focus. Focus now follows the committed error/busy state in an effect. The second failure was a test-harness property/attribute mismatch, confirmed by reading the actual React props; selecting and filtering a teacher then passed without product changes. The same property mismatch in option assertions was corrected with positive active-option assertions. These isolated checks do not prove native modal focus trapping or browser layout.

Confirmed RPC writes update the local query cache before reloading. Read failure cannot resend the mutation. Uncertain writes retain the draft and stable UUID/revision; failures use localized messages, never server text. Missing catalog migration disables catalog functionality while preserving existing operations; other read failures fail closed. Loads read all authorized pages, not only the API's first page.

### Review return, 4 October

Relief's 10:50 report reproduced as 15 failing isolated units / 35 passing in the two affected files. The new catalog requests were rejected by the measurement collector's closed table list; accepting only those two tables and updating explicit page totals repaired its 14 failures. Two 501-row fixtures also verify their terminal pages and numeric-only report output. Catalog reads now run concurrently with base operations/calendar reads; settled results preserve failure reporting.

Conflict recovery tests cover a failed read followed by a successful Reload, with no automatic write retry, focused recovery button, refreshed revision/expected assignment and editable controls afterward. Reloading a catalog edit explicitly replaces unsaved fields with the latest version. Paused/former teacher options remain after unticking. Pagination focuses its page indicator. Initial read failure does not show a fabricated zero-count/empty state. Assignment errors, singular/plural copy, search hints and theme focus/ink tokens were corrected.

Full builder unit result: **4,075 passed, 1 failed, 1 known skip (127 files)**. The sole failure is Claude's `features/auth/LoadFailed.test.ts` selector inventory, requested at 11:05; W1's three local rules now use the standard 3px primary ring and 4px offset. Typecheck and synthetic local-config production compilation pass. Relief still owns SQL/race/browser/device proof and the final green gate; no DB commands were run by GPT.

## Optional recovery/focus return, 4 October

The separate `gpt/ops-catalog-polish` branch preserves the stable W1-W4 review heads. It addresses Relief's 12:21 P3 items 1-5 and 7: pagination keeps focus on usable navigation buttons, editor callbacks no longer steal focus, cancelling a conflicting edit refreshes the catalog, reloaded assignments follow later cache changes, and assignment errors describe available recovery. Per-role measurement tests pin both catalog reads and exclude the restricted teacher-list read.

Three isolated regressions failed before the changes and pass afterward. The cancel-after-conflict case also checks that a failed refresh disables stale edits. Builder checks: 44 affected unit files / 799 passed; typecheck passed. These are synthetic component/model checks, not native browser, keyboard-trap or device acceptance. Relief retains browser measurement harness item 6 and its existing W1 foundation/SQL/device gates.

## Relief acceptance request (required before merge)

### 10 October 15:25 P3 follow-up

The approved `4f7d24c7` remains the base of the separate `gpt/ops-catalog-followup` candidate. The page indicator has an explicit padded, vertically centred 44px box, so its existing focus ring has space around the text. Relief must verify the actual Thai/English layout at page boundaries, phone sizes and 200% text.

Pay edits now share catalog edits' conflict-close recovery. After a revision conflict, Cancel, the header close action and Escape close the draft and refresh the list. A failed read disables Add, Edit and Pay defaults until Reload list succeeds; it never retries the mutation. Successful in-dialog Reload clears the pending-conflict flag. An ordinary cancelled edit does not request a refresh or write.

Debug evidence: new synthetic interaction tests reproduced missing refresh after both Cancel and Escape. Sharing the close path exposed a second failure: the query promise settled before the error/retry DOM committed, so its inline focus callback left focus on body. Recovery now waits for committed query state and only restores focus if it is still lost; a delayed failed read leaves a focused search filter alone. Existing catalog cancellation also checks recovery focus. A synthetic input locator was corrected to read the React type property rather than an unmodelled attribute; no product behavior was changed for that harness issue. These are React unit checks, not native browser, DB or device proof.

Relief owns and supplies pgTAP coverage for every new table and the independent SQL/browser gate. GPT has not run migrations, DB reset, pgTAP or Playwright.

1. Apply/reset in Relief's claimed local synthetic DB window. Check migration syntax, grants, fixed search paths, composite FKs and policy recursion. Add pgTAP for admin CRUD/RPC-only writes, current/historic/unrelated teacher, learner/parent/anon/frozen and cross-org cases on all three tables and RPCs.
2. Check trimmed/case-insensitive duplicate names, invalid/blank/control names, null arguments, empty restricted list, foreign/inactive new teachers, retained former teachers, stale revision, no-op retry and atomic audit counts. Failure must leave no partial catalog/teacher/assignment state.
3. Race catalog eligibility edits and class assignment against regular/urgent/new-class bookings, rescheduling and teacher changes. Confirm the org lock serializes writes, without deadlock or a newly invalid booked meeting. Recheck cancellations, approved logs, period locks and shared rooms.
4. Verify archive retention, no Algonova `class_courses`/lesson writes, published courses still accessible only by existing rules, teacher metadata for historical meetings, and unaffected pay amounts. Recheck teacher restriction after archive, unassign, role removal and course edits.
5. Browser PC/tablet/phone, TH/EN: empty/custom catalog; name suggestions; long labels; >25 courses and >100 classes; restricted-teacher selection across search; archive/reactivate; assign/clear; course-name class search and calendar filter/detail; back/forward and teacher deep-link redirect.
6. Inject write errors, a lost save response, a successful write followed by failed refresh, and concurrent edits. Check retained fields, one submission, Retry read-only behavior, focus restoration/error focus, Escape/Tab, no horizontal overflow, light/dark contrast and 200% text.
7. Produce the accepted numbered review deck, its manifest and all-role accounts page. The candidate needs this migration; the current demo does not contain W1 until the separate gate and Owner merge.

## Local synthetic handoff

Current polish candidate: `gpt/ops-catalog-current`, on S3 return `6d27082b`, reapplying the final approved `49f61cd7`. Its base already includes W1 and the earlier review migration as `381ca113`. This reapply adds no SQL. It preserves current course-pay editing and the full selected-course label while fixing pagination focus, Cancel after a conflict, assignment Reload and access-denied wording. The source commit and verified local URL are in the master DONE; hosted preview is unchanged. The historical `5175` baseline is unverified now.

| Role / login choice | Username or email | Password | Inspect on the W1 candidate |
| --- | --- | --- | --- |
| Student | `demo.student.ready` | `LocalDemo!2026` | Existing courses and saves unchanged; no operational catalog access |
| Parent, teacher or admin → Parent | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing linked-child view unchanged; no operational catalog access |
| Parent, teacher or admin → Teacher | `demo.teacher.a@example.test` | `LocalDemo!2026` | Assigned class/calendar course labels; no catalog edit controls |
| Parent, teacher or admin → Admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Course catalog, optional teacher restriction, class assignment/search, calendar labels/filter |

All accounts above are local synthetic accounts. New database, browser, device, contrast and role acceptance remain unverified until Relief reports them. No hosted credentials or real school data belong in this handoff.
