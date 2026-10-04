# W3 quick class and round details

Dependent on W2 `e419412` and Claude's requested nullable `classes.teacher_id` foundation companion. This branch changes no foundation schema or policy. It is not independently mergeable before W1/W2 and their foundation gates.

## User flow

- Admin > Classes > Create class: name is the only required field. Optional teacher, code, branch, learning location and descriptive start/end dates are behind one disclosure. The pupil-name warning remains beside the name. On success, open the created class and refresh the workspace.
- A client UUID is held across uncertain creation replies. Retry checks that exact class before inserting. The pending payload is immutable until the result is confirmed or PostgreSQL definitely rejects it. No local storage of the payload. A definite rejection permits editing; an uncertain reply keeps the form and offers Retry.
- Class details: the core Manage form now edits name, optional teacher and descriptive dates. Optional course assignment remains in W1's picker. Room, current round and colour use a separate audited, versioned operations record. These descriptive dates do not book calendar meetings.
- Nullable-teacher UI companion: the admin Manage form requires a teacher while `needs_admin_review` is true and disables the unassigned choice, so removing the teacher does not hide a pending decision from them. Once reviewed, the existing optional choice remains. Linked TH/EN helper text explains that removing the class teacher leaves booked meetings, their teachers and the pupil list unchanged. This is a form safeguard, not a new database restriction or a claim that reassignment preserves the previous teacher's access. The existing browser filter already excludes null-teacher rows from a specific teacher filter and shows the existing no-teacher fallback; no browser-model change was needed.
- The same details component appears inside a calendar meeting, with a short round/meeting number/default room/colour summary above a **closed** round disclosure. The full list is fetched only when opened, independently of the visible calendar month, in keyset pages; display pages contain 20 rows. An unnumbered class or meeting never falls back to loading all class history. Teachers see their own meetings; admins see all authorized class meetings.
- The class summary includes code/name/course/branch/teacher/default room and the colour marker. Names remain visible without colour. No parent contact, teacher phone or LINE field exists.
- New weekly bookings require an actual teacher and start time. A chosen class's active default room is selected until the user overrides it; a failed default-room read prevents booking until Retry succeeds. Existing booking RPCs still enforce active teachers and conflicts.

## Database contract (not executed by GPT)

`20261004120000_class_operations_details.sql` creates `class_operations_details` with a composite org/class key, composite org/room FK, optional positive round (1..9999), optional hex colour, revision and timestamp. Authenticated reads use W1's admin/current-or-historic-teacher helper. No direct caller writes.

`set_class_operations_details(class, revision, room, round, colour)` is admin-only, rechecks identity under the org schedule lock, validates class and active room, permits retaining an existing inactive room, supports identical retries, rejects stale revisions with 40001, and audits IDs/round/colour rather than names. Editors keep their draft on failure and provide focused Reload recovery on revision conflicts.

Sessions gain nullable `round_number` / `round_meeting_number`. INSERT-only `ab_number_new_class_meeting` retains the locked insertion ordinal as legacy booking metadata. **It is not the displayed meeting number.** W4 may explicitly select a round. No history is backfilled or rewritten, and no pay input or approved snapshot changes.

Review correction `20261004153000_class_round_review.sql` adds `class_round_meetings(class, round)`: active admin/teacher only, same-org class authorization, safe search path, no anon/service-role grant. It ranks scheduled, non-unscheduled meetings by start time then ID across the entire round. Regular, make-up and catch-up meetings count; cancellations and teacher extras return no displayed number. Ranking happens before the teacher's own-row filter. A moved/backdated/inserted/cancelled meeting therefore changes subsequent displayed labels without writing historical rows. The closed panel requests only the selected meeting's label. A missing/denied read never falls back to stored ordinals. Operations refresh invalidates these labels and any open list; closed lists remain unfetched.

The same correction replaces import undo with its original lock/refusal/audit/retry contract plus one predicate: do not delete an imported room still used as a surviving class's default. Defaults belonging to classes removed by that undo cascade away first. Referenced rooms remain available; no default is silently cleared.

Claude's companion must allow a null class teacher for admins without granting teacher/student access or relaxing non-null teacher validation. On an older backend the UI reports the missing name-only capability if the NOT NULL constraint rejects creation. Missing operations detail table is an explicit unavailable state; other read failures are errors, not empty data.

## Builder evidence

W3 required review fixes 1-3: 5 failing disclosure/label tests reproduced before UI changes; corrected focused checks **31 passed**; operations **49 files / 803 passed**, typecheck and production build passed. Database behavior is a source implementation pending Relief's independent execution, not a builder SQL pass. Composed-chain checks: **52 files / 829 passed**, typecheck/build passed; final focused checks 31 passed after retaining W4's shared invalidation key. Optional review items 4-11 are outside this required-fix return.

Original W3 evidence (before the required-fix return):

- Full isolated unit run: **4,112 passed, 1 failed, 1 known skip** (132 files). The only failure is the existing W1 dependency: `features/auth/LoadFailed.test.ts:331` needs Claude's three-selector focus inventory update, requested in canonical TEAM_CHAT at 11:05. No new W3 failure.
- Operations checks before the final four added tests: **47 files / 787 passed**; final full run includes those four new cases.
- Typecheck and production compilation pass, using a process-only synthetic key/local URL. This is compile evidence, not an authenticated preview. Existing Luau externalization / large-chunk warnings remain.
- Tests cover immutable retry payload/UUID, lost replies, code conflict, nullable teacher, valid dates, malformed optional details, conflict reload, duplicate submit, missing/denied reads and complete round paging.
- No GPT database reset, migration application, pgTAP, browser, hosted or physical-device run.

## Relief acceptance

1. Review with the W1/W2 + Claude companion chain; all suites green before approval. Add pgTAP for the new table/function/session fields: admin/current/historical teacher, other teachers/schools, frozen/learner/parent/anon and denied direct writes. Check class/room FK scope and invalid dates/round/colour.
2. Prove name-only creation saves with no invented teacher, is admin-only, can later assign an eligible teacher, and cannot book without an actual teacher/date/time. Check empty organization and all retained class decline/approval/account flows.
3. Displayed round numbers: out-of-order and backdated insert, cross-month round, make-up/catch-up inclusion, cancelled/unscheduled exclusion, cancellation and move reordering, deterministic ties, cross-class/org separation, teacher own-row scope after ranking, dual-role teacher view, missing/denied RPC and legacy null rounds. Prove no pay/attendance/history mutation. Existing session conflict/pay suites must pass. Check import undo retains a room used as an outside class's default, deletes unreferenced imported rooms, preserves the report refusal and remains idempotent.
4. Lost response after class insertion: Retry returns one class; no duplicate. Details save lost response is idempotent; stale revision Reload works; failed Reload preserves the editor/draft. Test errors, keyboard focus, unmount/account switches and double taps.
5. Class/calendar presentation: short summary and closed disclosure on both pages; no list request until opened and no all-history fallback for null rounds; more than 20 meetings across months, cancelled sessions, unknown historic numbering, mixed room/teacher/time, unassigned/paused teachers and archived room. Cancel/move/book then verify refreshed numbers, including W4 batch invalidation. Switching class must not carry the previous room override; choosing a room manually must survive background refresh.
6. Standard numbered TH/EN PC/tablet/phone deck, correct theme contrast and 44px controls. Provide candidate URL and verified all-role accounts. No preview/physical-device claim from builder evidence.

## Baseline only / local synthetic accounts

Live baseline: http://127.0.0.1:5175/login — does **not** contain W1/W2/W3. GPT has not reverified the running server or these flows. Relief supplies the tested candidate URL.

| Role | Login choice | Username / email | Password | Candidate inspection |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Existing learning, no operational class editing |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Existing linked-child view, no operational class editing |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Own class/meeting details; no admin fields |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Name-only creation, details, rounds, booking and retry recovery |

Separate gate: Relief approval and Owner merge. Contact collection remains off behind its setup gates; deployment is separate.
