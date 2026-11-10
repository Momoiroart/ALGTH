# G9 pre-flight: the nine admin workflows (gate checklist)

Branch `gpt/sleep1109-g9` from Sleep1109 `68d35991`. Written by GPT, 10 November 2026, for Relief's browser pass.
Contract: `docs/proposals/2026-11-09-sleep1109-admin-gaps.md` (A1-A3 do not replace this nine-workflow gate).
Builder checks only: operations units 165 files / 1949 tests passed, `pnpm typecheck` clean, web build OK. No browser, DB, pgTAP or e2e run by GPT.

## How to use this list

- URL: http://127.0.0.1:5178/login. Password for every account: `LocalDemo!2026`.
- Admin: "Parent, teacher or admin", `demo.admin.a@example.test` (admin + teacher, Org A "Demo School A").
- Teacher: `demo.teacher.a@example.test` (Demo Class A); `demo.teacher.other@example.test` (Demo Other Class).
- Parent: `demo.parent.a@example.test`. Student: "Student", `demo.qa.all` or `demo.student.ready`.
- Cross-school check: `demo.admin.b@example.test` (Org B) must see none of Org A's rows.
- `demo.teacher.new` is **not seeded**.
- Run each area in EN and TH (language switch in the top bar). "New look" means the shared admin workspace is on (the default for admin v2).
- The seeded day: the 10 November build day is a Tuesday. The seed's classes meet on Saturdays 10:30-12:00, from three weeks back to two weeks ahead, so weekday pages show no classes today. Pick a Saturday on the calendar to see meetings.

## Seeded synthetic data (Org A), what exists and what does not

| Data | Seeded | Not seeded |
|---|---|---|
| Courses | 7 published: Luau Lab (18 lessons), Robotics (12), POSN tracing, POSN Python, HKICO Python / Blockly / Scratch | draft or archived course |
| Classes | Demo Class A (Teacher A, Student A, room PK3); Demo Other Class (Teacher Other, Student Ready, PK4) | class with no course |
| Lesson access | Class A Luau: lesson 1 locked, lesson 2 hidden, lesson 3 open from now + 30 days | |
| Rooms | 18 per school | |
| Meetings | Saturdays 10:30-12:00, three weeks back to two weeks ahead | two classes in one room at one time |
| Pay | `pay_rates` only | payouts, locked periods |
| Families | Parent A linked to Student A (verified) and Student Ready (unverified); two pending parent invites | |
| Reports, audit rows, import batches, queue registrations, history, fees | none | all of them |

So most areas open on their **empty state** with the seed. A gate that wants the full state must create it first (submit a teacher report as Teacher A for a past Saturday, stage an import file, etc.) or use Relief's QA restore.

---

## 1. Reports: `/admin/logs`

- Roles: admin (review). A teacher writes reports at `/teach/logs`; a parent or student is sent away.
- Gate must see:
  1. Header "Waiting for review" / "รอตรวจ"; filter All / Ready to approve / Check first.
  2. With the seed (no reports): "Nothing waiting for review." / "ไม่มีบันทึกที่รอตรวจ".
  3. After Teacher A submits a report for a past Saturday: the report appears with its class, date and teacher; opening it shows the evidence card.
  4. Approve one report: it leaves the queue; the count in the header drops by one.
  5. Teacher A signs in: `/admin/logs` is refused (sent to the teacher home).
- Seed needed: none for the empty state; one submitted `teaching_logs` row for the full state.
- Tests: empty state (existing). Bulk approve unit-tested on the full queue.
- Gaps / questions:
  - **Q1 (open):** the bulk button "Approve clean reports ({n})" counts and approves every clean report in the whole queue (`LogsTab.tsx:163` builds `clean` from `queue`), not only the rows the teacher/date filter shows (`queueShown`, `LogsTab.tsx:196`; button `:240-241`, header line `:239`). Each report is rechecked before approval, so nothing unsafe is approved, but an admin who filtered to one teacher may approve other teachers' reports too. Should the bulk button follow the filter? Not changed.
  - Nit: the evidence card says "Loading school operations…" while one report loads (`LogsTab.tsx:653`).

## 2. Courses: `/admin/courses`

- Roles: admin only (teacher is refused).
- Gate must see:
  1. The seven seeded courses listed, with their lesson counts (Luau Lab 18, Robotics 12).
  2. Opening one course shows its versions and lessons in EN and TH titles.
  3. Course load error shows the operations error with Try again (unit-tested).
  4. Teacher A at `/admin/courses`: refused.
- Seed needed: the 7 published courses.
- Tests: load error and all-clear exist. Denied and unavailable states are **not** unit-tested.
- Gaps: loading text "Course catalog…" (`CourseCatalogWorkspace.tsx:115`) is a nit.

## 3. Classes and the school register: `/admin/classes`, `/admin/classes?view=register`

- Roles: admin; a teacher sees only their own classes on `/teach/classes`.
- Gate must see:
  1. Demo Class A and Demo Other Class, each with teacher, room and next Saturday meeting.
  2. Register title "School class register" / "ทะเบียนชั้นเรียนทั้งโรงเรียน", listing both classes.
  3. The attention band: with the seed, no problem needs action.
  4. Register load error: error text with Try again (unit-tested).
  5. Teacher A at `/teach/classes` sees only Demo Class A.
- Seed needed: the two classes, their members and Saturday sessions.
- Tests: register load error. Band all-clear and the browser's empty state are not unit-tested.
- Gaps:
  - EN naming mix: the page says "Class database" (`class-register.en.ts:2`) where the nav and contract say "class register". Text question, not changed.
  - "Fix course" on the band opens the class again (`ClassAttentionBand.tsx:20-24`); a direct course fix is **not built**.

## 4. Class page: `/admin/classes?class=<id>`

- Roles: admin (all tabs, all meetings); teacher (own class, own meetings).
- Gate must see:
  1. Tabs Overview / People / Lessons / Meetings.
  2. Lessons tab on Demo Class A: Luau lessons 1-18; lesson 1 Locked, lesson 2 Hidden, lesson 3 Open; "Open up to lesson" + Apply; Save says "Save N changes" and counts only changed rows.
  3. Meetings tab: coming Saturdays under "Coming", past Saturdays under "Past", each with its report state; cancelled meetings are not listed.
  4. **New (G9, look change):** a class whose course has no lessons shows "No lessons yet" / "ยังไม่มีบทเรียน" instead of an empty picker, an empty list and a Save that does nothing. Seed has no such class; Relief needs a class with a course that has no lessons (or the unit test is the evidence).
  5. A meetings tab with nothing coming / nothing past says so (EN and TH, unit-tested).
- Seed needed: Demo Class A, its Luau access rows and sessions.
- Tests: new for empty Meetings (EN/TH), other-class and cancelled meetings left out, empty lesson list, full lesson list with Save.
- Gaps: the save-failure path of the lesson list is not unit-tested.

## 5. Pay: `/admin/pay`

- Roles: admin (whole school); a teacher sees their own pay summary.
- Gate must see:
  1. Steps "1. Reports", "2. Rates", "3. Lock pay period", "4. Download".
     **Fixed (G9, text only):** steps 3 and 4 used to read "3. 2. Lock pay period" and "4. 2. Download"; the section headings no longer repeat the old "2." in the new look.
  2. Rates: the seeded `pay_rates` per teacher.
  3. With no approved reports: "No reports match these filters." (not unit-tested).
  4. Lock confirm "Confirm and lock period" / "ยืนยันปิดงวดค่าแรง" (only when `pay_locks_enabled` is on).
  5. Teacher A: own summary only, no rates editing.
- Seed needed: pay rates; approved reports for a non-empty period (none seeded).
- Tests: step labels, unnumbered headings in the new look, old look unchanged.
- Gaps: the teacher summary load error has no Try again (`PayTab.tsx` near `:346`); locks are hidden while `pay_locks_enabled` is off.

## 6. Audit: `/admin/audit`

- Roles: admin only.
- Gate must see:
  1. With the seed (no audit rows): "No distinct changes on this page. Try another page or clear the filters."
  2. Load failure: "History could not be loaded. Try again." and Try again reloads.
  3. After one admin change (for example a lesson access Save), the change shows with who, when and a link to the record.
  4. **Fixed (G9, logic only):** Teacher A at `/teach/audit` is now sent to `/teach`; before, it showed a blank page.
- Seed needed: none for empty; one admin edit for a row.
- Tests: new, empty and failed-then-retry for both the new and old look; `/teach/audit` renders nothing in place (redirect).

## 7. Families: `/admin/families`

- Roles: admin only.
- Gate must see:
  1. "N parent accounts" with Parent A, linked to Student A (verified) and Student Ready (unverified).
  2. The two pending invites.
  3. Search with no match shows the no-match text.
  4. A school with no parents shows the page help and the no-parents line (unit-tested, new look; old look shows nothing).
- Seed needed: guardian links and the two invites.
- Tests: new no-parents test; `matchesParent` is model-tested; the no-match render is not.
- Gaps (not built): contacts are not stored; links cannot be edited here; expired invites are left out of the list.

## 8. Imports: `/admin/imports`

- Roles: admin only.
- Gate must see:
  1. Title "Import history"; steps Upload · Match columns · Stage · Review.
  2. With the seed: "No files staged yet." / "ยังไม่มีไฟล์ที่เตรียมไว้".
  3. Upload a **synthetic** CSV, match columns, stage it: the batch appears in history.
  4. A refused read (access denied) shows the reason with Try again (unit-tested).
- Seed needed: none; use a synthetic file only, never a real school file.
- Tests: new empty and access-denied-then-retry for both looks.
- Gaps: staging only stages; it creates no classes, students or accounts (by design so far).

## 9. Calendar and rooms: `/admin/calendar`

- Roles: admin; a teacher sees their own meetings.
- Gate must see:
  1. Band "Needs action" / "All clear" / "Schedule check incomplete".
  2. A Saturday: Demo Class A in PK3 and Demo Other Class in PK4, 10:30-12:00.
  3. A weekday with no meetings: "No meetings match this day and these filters." (EN/TH, unit-tested new).
  4. Chips "Shared room · permitted" and "Cover gap" when they apply.
  5. Rooms list: 18 rooms.
- Seed needed: sessions and rooms. **No overlap is seeded**, so the clash and shared chips need a second meeting placed in the same room and time.
- Tests: new empty-day board test (EN/TH).
- Gaps / questions:
  - **Q2 (open):** the room board calls two classes in one room with different teachers "shared" whatever `room_shared` says (`roomBoardModel.ts:63`, locked by `roomBoardModel.test.ts:27-29`), while Today calls the same pair "Room clash". Which word is right when the room is not marked shared? Not changed.
  - The calendar workspace load error (`CalendarWorkspace.tsx:80`, `:86`) is not unit-tested.

---

## Appendix: other admin pages in the nav

| Page | Route | Seed state | Notes |
|---|---|---|---|
| Today | `/admin/today` | Tuesday: no classes today | **Fixed (G9, look change):** a failed sign-up check used to count as zero, so the band could say "All clear". Now it shows a card "New sign-ups could not be checked" / "ตรวจใบสมัครใหม่ไม่ได้" with "The inbox did not load. Nothing was changed." / "กล่องข้อความโหลดไม่สำเร็จ ข้อมูลไม่ได้เปลี่ยน" and Try again. Shown only on failure. |
| Queue | `/admin/queue` | nothing waiting | "Every linked pupil is in a class." / "นักเรียนที่เชื่อมบัญชีแล้วทุกคนมีชั้นเรียนแล้ว"; new tests for empty and load failure. Nit: the error text blames sign-ups even when the school data failed (`AdminQueue.tsx:35`). |
| History | `/admin/history` | no rows | The denied text says "Sign out, then sign in again" but the page offers a link. Load-error and empty states are not unit-tested. |
| Teachers | `/admin/classes#staff-accounts` | Teacher A, Teacher Other, Teacher First (must change password), Admin A | Account failure strings are not unit-tested. |
| Student accounts | `/admin/classes#accounts` | Student A must change password | |
| Fees | `/admin/fees` | none | The nav link shows only with the new look and finance access (off by default). |
| Refusal | any admin route as a non-admin | | "This space is not available" (`auth.en.ts:5` / `auth.th.ts:5`), not unit-tested. |

## Defects fixed on this branch

| # | Where | Before | After | Kind |
|---|---|---|---|---|
| 1 | `apps/web/src/features/operations/PayTab.tsx:41-42, :170, :278, :298` | Steps "3. 2. Lock pay period", "4. 2. Download"; headings kept the old "2." | "3. Lock pay period", "4. Download"; headings unnumbered in the new look (old look unchanged) | Text only |
| 2 | `apps/web/src/features/operations/OperationsPage.tsx:103-104` | Teacher at `/teach/audit` (and other admin-only tabs) got a blank page | Sent to `/teach` | Logic only |
| 3 | `apps/web/src/features/operations/admin-v2/ClassPageParts.tsx:105-106` | Course with no lessons: empty picker, empty list, Save that does nothing | "No lessons yet" / "ยังไม่มีบทเรียน" | **Look change: needs Old\|New** |
| 4 | `apps/web/src/features/operations/admin-v2/AdminToday.tsx:40, :54, :63-66`; `apps/web/src/i18n/admin-today.ts:16, :57` | Failed sign-up check counted as zero; band could say "All clear" | Alert card with Try again; band shows issues | **Look change (failure only): needs Old\|New** |

## Unit tests added or extended

- `PayTabV2.test.ts`: step labels have one number; headings "Lock pay period" and "Download"; old look keeps "2. Lock pay period".
- `r9Views.test.ts`: school data failure says so with Try again in EN and TH; `/teach/audit` renders nothing in place.
- `admin-v2/ClassPageParts.test.ts`: empty Meetings EN/TH; other class and cancelled meetings left out; empty and full lesson list.
- `admin-v2/AdminToday.test.ts` (new): failed sign-up card, All clear, school data failure, teacher refused; EN and TH.
- `admin-v2/AdminQueue.test.ts` (new): nothing waiting, load failure with Try again; EN and TH.
- `AuditHistoryPanel.test.ts`: empty and failed-then-retry, both looks.
- `imports/ImportWorkspaceV2.test.ts`: no batches, access denied then retry, both looks.
- `ParentPasswordCards.test.ts`: no parents, both looks.
- `admin-v2/RoomBoard.test.ts`: empty day EN and TH.

## Open questions for Relief / Owner

1. Reports: should "Approve clean reports" follow the teacher/date filter (Q1)?
2. Calendar: two classes, one room, different teachers, room not marked shared: "Shared room" or "Room clash" (Q2)?
3. Classes: "Class database" or "class register" as the EN name?
