# W3 quick class and round details

Dependent on W2 `e419412` and Claude's requested nullable `classes.teacher_id` foundation companion. This branch changes no foundation schema or policy. It is not independently mergeable before W1/W2 and their foundation gates.

## User flow

- Admin > Classes > Create class: name is the only required field. Optional teacher, code, branch, learning location and descriptive start/end dates are behind one disclosure. The pupil-name warning remains beside the name. On success, open the created class and refresh the workspace.
- A client UUID is held across uncertain creation replies. Retry checks that exact class before inserting. The pending payload is immutable until the result is confirmed or PostgreSQL definitely rejects it. No local storage of the payload. A definite rejection permits editing; an uncertain reply keeps the form and offers Retry.
- Class details: the core Manage form now edits name, optional teacher and descriptive dates. Optional course assignment remains in W1's picker. Room, current round and colour use a separate audited, versioned operations record. These descriptive dates do not book calendar meetings.
- The same details component appears inside a calendar meeting. The round's full meeting list is read separately from the visible calendar month, in keyset pages; display pages contain 20 rows. Each row shows Bangkok weekday/date/start/end, teacher, actual room and status. Historical meetings without a round remain visibly unnumbered. Teachers see their own meetings; admins see all authorized class meetings.
- The class summary includes code/name/course/branch/teacher/default room and the colour marker. Names remain visible without colour. No parent contact, teacher phone or LINE field exists.
- New weekly bookings require an actual teacher and start time. A chosen class's active default room is selected until the user overrides it; a failed default-room read prevents booking until Retry succeeds. Existing booking RPCs still enforce active teachers and conflicts.

## Database contract (not executed by GPT)

`20261004120000_class_operations_details.sql` creates `class_operations_details` with a composite org/class key, composite org/room FK, optional positive round (1..9999), optional hex colour, revision and timestamp. Authenticated reads use W1's admin/current-or-historic-teacher helper. No direct caller writes.

`set_class_operations_details(class, revision, room, round, colour)` is admin-only, rechecks identity under the org schedule lock, validates class and active room, permits retaining an existing inactive room, supports identical retries, rejects stale revisions with 40001, and audits IDs/round/colour rather than names. Editors keep their draft on failure and provide focused Reload recovery on revision conflicts.

Sessions gain nullable `round_number` / `round_meeting_number`. INSERT-only `ab_number_new_class_meeting` takes the existing org lock, derives the current class round if not explicitly supplied, and allocates the next number under a unique org/class/round/number index. Historical rows are not backfilled. Moving or cancelling does not renumber; cancelled numbers are not reused. W4 may explicitly select a round. No pay input or approved snapshot changes.

Claude's companion must allow a null class teacher for admins without granting teacher/student access or relaxing non-null teacher validation. On an older backend the UI reports the missing name-only capability if the NOT NULL constraint rejects creation. Missing operations detail table is an explicit unavailable state; other read failures are errors, not empty data.

## Builder evidence

- Full isolated unit run: **4,112 passed, 1 failed, 1 known skip** (132 files). The only failure is the existing W1 dependency: `features/auth/LoadFailed.test.ts:331` needs Claude's three-selector focus inventory update, requested in canonical TEAM_CHAT at 11:05. No new W3 failure.
- Operations checks before the final four added tests: **47 files / 787 passed**; final full run includes those four new cases.
- Typecheck and production compilation pass, using a process-only synthetic key/local URL. This is compile evidence, not an authenticated preview. Existing Luau externalization / large-chunk warnings remain.
- Tests cover immutable retry payload/UUID, lost replies, code conflict, nullable teacher, valid dates, malformed optional details, conflict reload, duplicate submit, missing/denied reads and complete round paging.
- No GPT database reset, migration application, pgTAP, browser, hosted or physical-device run.

## Relief acceptance

1. Review with the W1/W2 + Claude companion chain; all suites green before approval. Add pgTAP for the new table/function/session fields: admin/current/historical teacher, other teachers/schools, frozen/learner/parent/anon and denied direct writes. Check class/room FK scope and invalid dates/round/colour.
2. Prove name-only creation saves with no invented teacher, is admin-only, can later assign an eligible teacher, and cannot book without an actual teacher/date/time. Check empty organization and all retained class decline/approval/account flows.
3. Round numbers: parallel insert allocation, same-round uniqueness, cancelled gaps, cross-class/org separation, changing current round versus insertion, old rows unchanged, move/status/pay correction unchanged. Existing session conflict and pay suites must pass.
4. Lost response after class insertion: Retry returns one class; no duplicate. Details save lost response is idempotent; stale revision Reload works; failed Reload preserves the editor/draft. Test errors, keyboard focus, unmount/account switches and double taps.
5. Class/calendar presentation: more than 20 meetings across months, cancelled sessions, unknown historic numbering, mixed room/teacher/time, unassigned/paused teachers and archived room. Switching class must not carry the previous room override; choosing a room manually must survive background refresh.
6. Standard numbered TH/EN PC/tablet/phone deck, correct theme contrast and 44px controls. Provide candidate URL and verified all-role accounts. No preview/physical-device claim from builder evidence.

## Baseline only / local synthetic accounts

Live baseline: http://127.0.0.1:5175/login — does **not** contain W1/W2/W3. GPT has not reverified the running server or these flows. Relief supplies the tested candidate URL.

| Role | Login choice | Username / email | Password | Candidate inspection |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Existing learning, no operational class editing |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Existing linked-child view, no operational class editing |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Own class/meeting details; no admin fields |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Name-only creation, details, rounds, booking and retry recovery |

Separate gate: Relief approval and Owner merge. Contact-policy adoption and deployment remain separate decisions.
