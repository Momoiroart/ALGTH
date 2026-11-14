# BeBetter deep study, teacher side (T1, T3, T7, T2, T4)

Date: 9 November 2026. Author: Relief research helper. Status: docs only, nothing built.

Scope: the five teacher ideas the Owner approved in OWNER APPROVAL 2123801d (TEAM_CHAT 23:31) for after
tonight's HKICO set. Earlier work: GPT's study `docs/proposals/2026-11-09-bebetter-study-teacher.md`
(e4ade5d1). This doc goes one level deeper: how each idea works on their public page, and what our
version looks like in our files. Building still needs a plan and the Owner's go.

Clean-room note: we copy mechanisms, not their product. No text, art, colours, fonts, layouts or brand
are taken. Thai wording below is our own, written for our screens.

File paths: short paths in this doc are under
`platform/apps/web/src/features/operations/` (for example `admin-v2/AdminToday.tsx`), except
`i18n/...` files, which are under `platform/apps/web/src/`. All existing files named here were checked
on 9 November. Files marked "new" do not exist yet.

---

## 1. Sources and method

Pages visited (public, no login):

| URL | What it showed |
| --- | --- |
| https://bebetter.education/ | Home page. Teacher feature tiles with live demos, role tabs, a first-visit promo dialog. |
| https://bebetter.education/guide | Guide index. |
| https://bebetter.education/guide/teacher | Teacher guide. Chapters 3 (Today), 4 (Assign) and 5 (Results) opened and stepped through. |
| https://bebetter.education/preview/teacher and /preview/teacher/assign | 404 on direct load. Not studied. |

Not done, by rule: no login, sign-up, trial, form or paid step. No typing into any field. The only
clicks were: the promo dialog's "later" button, demo tiles, role tabs, guide chapter buttons and the
guide's next-step button. No scripts, CSS, images or fonts were saved. No code snippets are quoted in
this doc. Screenshots were decoded to a temp folder outside the repo for inspection, then deleted.

Tools:

- REA `inspect_web_page`: accessibility tree (2294 nodes) and DOM (3364 nodes) of the home page.
  Scripts were filtered out by policy.
- REA `capture_web_screenshot`: desktop 1440x900 and phone 390x844, both with and without
  reduced motion.
- REA `inspect_web_event_listeners` on the assign demo button: one click listener on the React root.
  Nothing more was useful, and bundle reading stopped there (Replica rule).
- REA `capture_browser_scenario` failed (the provider was closing). In its place: an isolated
  headless Chromium (temp profile, no extensions, its own port) driven over CDP
  `Runtime.evaluate`. This read computed styles, the CSS rules that apply, ARIA state, and state over
  time (sampled every 60 to 200 ms) to time the motion.
- Replica recon steps 2 to 5 (sources, screens, flows, components), kept as notes only. No replica
  folder was written.
- ui-ux-pro-max checklist for our versions: focus, 44 px targets, never colour alone, live regions,
  reduced motion.

Widths: 1440 desktop, 390 phone. Locale: Thai (their default).

---

## 2. The five ideas

Order follows the Owner's ranking: T1, T3, T7, T2, T4.

### T1. First-week list (TeacherToday empty, AdminToday first run)

**(a) What it does.** A new user does not see an empty screen. They see a short list of first jobs,
grouped by how often each job comes up, with a "start" button and a count of what is done.

**(b) How it works on their page.**
- The teacher guide groups 12 chapters by how often you need them: once at the start (2), every
  day (4), every week (2), when needed (4). The groups are headings over numbered chapter buttons.
- A counter reads "0 of 12 read". Progress is saved in `localStorage` under one guide key, so it is
  per browser and is lost on another device.
- One primary button starts chapter 1. Each chapter has prev/next, a step player with
  "previous step / next step", and the current step marked with `aria-current="step"`. The
  chapter list uses `aria-current="step"` and the breadcrumb uses `aria-current="page"`.
- An autoplay toggle is a button with `aria-pressed` (false by default). Autoplay never starts on
  its own.
- Step change motion: the picture fades in about 0.45 s (ease). Two side panels slide in from left
  and right in about 0.8 s on a spring curve with a small overshoot. No live region announces the
  step. Focus stays on the next button.
- Their Today chapter describes a home page that opens with one big total, a board split into done /
  today / can wait, and a "start the first task" button.

**(c) Our version.**

Teacher (`TeacherToday.tsx`, line 72 today shows only `t.noClasses`):
- When the teacher has no classes, or has never written a report, the "My classes" panel becomes
  a "Your first week" panel. It replaces the empty line. It does not add a second band.
- Four steps. Each one is worked out from data the page already has, not from ticks the teacher
  makes, so it is right on every device:
  1. You have a class: done when `classes.length > 0`. Not done: "The office adds you to a class.
     You will see it here."
  2. Look at your next meeting: link `/teach/calendar`. Done when the teacher has any session at all.
  3. Write your first report: link `/teach/logs`. Done when `mine.length > 0`.
  4. Your first report is checked: done when any of `mine` has status `approved`.
- Line at the top: "2 of 4 done". Each step is an `li` with a check icon and the word "Done" for
  done steps, so done is never shown by colour alone. The first step that is not done has the
  one primary link. All other links are plain.
- The panel goes away for good once all four are done. Nothing is stored in the browser.
- New files: `teacherFirstWeek.ts` (pure function, unit tested) next to `TeacherToday.tsx`. Copy goes
  in `teacher-today.i18n.ts`, styles in `teacher-today.css`.

Admin (`AdminToday.tsx`): a first-run view when the school has no active classes (`classes === 0`).
- It sits in place of the issue band, not under it, because there can be no issues yet.
- Steps, each worked out from loaded data: rooms set up, teachers added, classes made (import or one
  by one), meetings in the calendar. Each step's link goes to where that work lives
  (`/admin/classes#class-setup` for setup and import, `/admin/calendar` for meetings). Check the
  exact links against `SetupDraftsCard`, `ImportWorkspace` and `QuickClassCreate` before building.
  GPT's study cites the lines.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| firstWeek | Your first week | สัปดาห์แรกของคุณ |
| firstWeekCount(d, n) | {d} of {n} done | ทำแล้ว {d} จาก {n} |
| stepClass | You have a class | คุณมีชั้นเรียนแล้ว |
| stepClassWait | The office adds you to a class. You will see it here. | ผู้ดูแลจะเพิ่มคุณเข้าชั้นเรียน แล้วชั้นเรียนจะขึ้นที่นี่ |
| stepMeeting | Look at your next meeting | ดูคาบเรียนถัดไปของคุณ |
| stepReport | Write your first report | เขียนรายงานแรกของคุณ |
| stepChecked | Your first report is checked | รายงานแรกของคุณได้รับการตรวจแล้ว |
| stepDone | Done | เสร็จแล้ว |
| adminFirstRun | Set up your school | เริ่มตั้งค่าโรงเรียน |
| adminFirstRunHint | Do these once. Today fills in when classes have meetings. | ทำครั้งเดียว เมื่อชั้นเรียนมีคาบเรียน หน้านี้จะแสดงงานของวันนี้ |

States:
- Loading: the teacher page gets its data from the parent, so there is no own loading state. Admin
  keeps `TodaySkeleton`.
- Error: the admin keeps the `role="alert"` and retry. The teacher list hides itself if data is
  missing. It never shows a false "0 of 4".
- Empty: this list is the empty state.
- Done: the panel is gone and the normal "My classes" list shows.

Reduced motion: no motion is needed. If a step turns done while the page is open, the check icon may
scale in 150 ms, under `@media (prefers-reduced-motion: no-preference)` only.

Accessibility: a `section` with `aria-labelledby` its `h2`, an `ol` (the order matters), done steps
carry visible text. The count line is plain text, not a live region, because it changes only on
reload.

**(d) Effort and risks.** Teacher S. Admin M (four data checks, links to check). Risk: the admin
first-run could hide real issues if `classes === 0` while sessions still exist from old data. Guard:
show it only when there are no active classes and no sessions today.

**(e) Do not copy.** The 12-chapter guide, the menu map with numbered hot spots, the step player,
autoplay, their grouping names, the per-browser progress key, and their promo dialog on first load.

### T3. Actions that name their reach

**(a) What it does.** A button says how much it will touch before you press it.

**(b) How it works on their page.**
- In the assign demo, ticking topic rows changes the send button's label right away. The count
  rose 4, 7, 10 as rows were ticked. After sending, the label changes to "assign again".
- Under a grid of 24 dots, a polite live line counts "N of 24 sent". The count climbs to 21 in about
  1.4 s, fast at first and then slower (2, 10, 14, 18, 20, 21). It holds about 2 s, then resets.
- A hint line under the grid tells what to do first (tick, then send).
- The tick: background and colour change in 0.25 s (ease) with a 0.4 s spring "pop". The button lifts
  1 px on hover and shrinks to 96 % while pressed (0.35 s spring).
- The guide's assign chapter offers to remind only "those who have not sent", so the reach is part
  of the choice.

**(c) Our version.** Three places, words only:
- `RemindInApp.tsx`: today the label is "Remind in app" and the number shows up only after the
  press (`remindDone`). Add an optional `missing?: number` prop. When the caller knows the count
  from data it already has, the label reads "Ask for 3 reports". When it does not know, the old label
  stays. The server still decides the real total, and `remindDone` still reports it after the press.
  If the two numbers differ, the result line wins and nothing else changes.
- `TeacherToday.tsx` cards: "Write reports" becomes "Write 3 reports" on the to-write card, and
  "Fix and send again" becomes "Fix 1 report" on the sent-back card. The "asked" card says "Write
  the 2 asked reports".
- `AdminToday.tsx` `IssueCard`: the action names its target: "Fix overlap at 14:00", "Assign cover
  for {class}". The `/admin/calendar?class=` link stays as it is.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| remindReach(n) | Ask for 1 report / Ask for {n} reports | ขอรายงาน {n} รายการ |
| writeN(n) | Write 1 report / Write {n} reports | เขียนรายงาน {n} รายการ |
| fixN(n) | Fix 1 report / Fix {n} reports | แก้รายงาน {n} รายการ |
| writeAsked(n) | Write the asked report / Write the {n} asked reports | เขียนรายงานที่ถูกขอ {n} รายการ |
| fixOverlapAt(time) | Fix overlap at {time} | แก้เวลาซ้อนตอน {time} |
| assignCoverFor(cls) | Assign cover for {cls} | จัดครูแทนให้ {cls} |

States: busy keeps `aria-busy` and the "Sending the reminder…" label. Errors keep their codes
(55000 off, 42501 denied). Zero: when `missing === 0`, the button does not show at all. A note says
"Nothing is missing now" (the existing `remindNone` copy), so no one presses a button that does
nothing.

Reduced motion: none needed. Do not animate the count up. On an ops screen the right number at once
is better than a moving one.

Accessibility: the number sits inside the button's own text, so screen readers hear it. Keep
`aria-describedby` for the teacher's name. The result stays in `role="status"` or `role="alert"`.

**(d) Effort and risks.** S. Risk: the count on the label can be stale if another admin asked a
moment ago. That is fine because the result line reports the server's number. Thai plural is one
form, so no plural rule is needed.

**(e) Do not copy.** The count-up animation, the dot grid, "assign again", the press-shrink effect.

### T7. Gates with the right button

**(a) What it does.** When something cannot be done yet, the screen says why and gives the one
button that fixes it, not a dead grey button.

**(b) How it works on their page.**
- The assign demo has a hint line ("tick, then send") under the grid in place of a silent disabled
  state.
- The phone carousel's "previous" button is `disabled` at the start and has a clear label. The
  guide's next button stays live on every step.
- The Today chapter's empty days show the done list and a start button, not a blank board.
- They also gate paid features behind an upgrade prompt. That is out of scope, see (e).

**(c) Our version.** A short audit, then fix each gate in place:
- `RemindInApp` off (55000) today says "Ask the school owner to turn it on". Keep it, and when the
  viewer is the owner, add a link to the settings page that turns it on (check which page owns that
  flag before building).
- `ClassMonitor` empty (`monitorEmpty`): add "Open calendar" (`/admin/calendar`, or `/teach/calendar`
  for a teacher) so the empty list leads somewhere.
- `TeacherToday` no classes: covered by T1 step 1, which says who acts (the office).
- `AdminToday` all clear: today's hint is fine. When there are no classes, T1's first-run view takes
  over.
- Rule for builders: never ship `disabled` with no reason next to it. Use `aria-disabled` plus a
  visible line that says why, the way `RemindInApp` already does with `aria-disabled={busy}`.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| turnOnHere | Turn it on in settings | เปิดใช้ได้ในหน้าตั้งค่า |
| monitorEmptyGo | No meetings this month yet. Open the calendar to add them. | เดือนนี้ยังไม่มีคาบเรียน เปิดปฏิทินเพื่อเพิ่มคาบ |
| openCalendar | Open calendar | เปิดปฏิทิน |

States: each gate is itself a state (off, denied, empty). The fix button follows the role:
an admin gets the link, a teacher gets "who to ask".

Reduced motion: none.

Accessibility: the reason line comes right after the control in the DOM. Errors use `role="alert"`,
plain info uses no live region.

**(d) Effort and risks.** S per gate. Risk: a link to a settings page the viewer cannot open.
Show the link only for the role that can use it.

**(e) Do not copy.** Their paid upgrade gates, quota counters, the pricing prompt.

### T2. One-line summary and ranked class list

**(a) What it does.** The top of the screen says in one sentence what is wrong and where to start.
The list under it is sorted so the class to fix first is at the top and marked.

**(b) How it works on their page.**
- The analysis demo has a room switch (`role="radiogroup"`, items with `aria-checked`). The thumb
  slides in about 0.55 s on a spring curve.
- Under it is an ordered list with an `aria-label` that names the room. Each row shows "missed N %"
  and a bar whose width moves in about 0.7 s on a spring curve. The top row has a `data-top`
  attribute and a short "start here" style tag.
- When the room changes, rows swap places with a FLIP move: each row slides by a multiple of its
  height (37 px steps), overshoots a little and settles in about 0.6 to 0.7 s. The top tag moves at
  once, with no motion.
- In the demo the room switches by itself about every 2.6 to 2.9 s. It pauses when the tile leaves
  the screen and starts again about 1.2 s after it comes back.
- The guide's results chapter puts a short verdict word and three counts (sent, average, not sent)
  at the top, then groups below it, then "who has not sent".

**(c) Our version.**

AdminToday band (`AdminToday.tsx` line 74 to 77): add one sentence under the `h2`, built in
`todayModel.ts` from `summary.issues` (pure, unit tested). It counts by kind and names the earliest:
"2 teacher overlaps and 1 class without a teacher. Start with 13:00 at {branch}." It replaces the
`oldestFirst` line when there are issues. The list order stays earliest first, which matches
"start with".

ClassMonitor (`ClassMonitor.tsx`): rank the rows. Today rows come in model order. Add a
`rankMonitorRows` in `classMonitorModel.ts`: sent back first, then waiting for review, then missing,
then drafts (the same order as `NEXT`). Ties go to the oldest meeting. The top row that needs work
gets a "Do this first" tag in text plus an icon. A summary line goes under the `h2`: "3 classes need
reports. Start with {class}."

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| todayWhy | {parts}. Start with {time} at {place}. | {parts} เริ่มที่ {time} {place} |
| part clash(n) | 1 teacher overlap / {n} teacher overlaps | ครูเวลาซ้อน {n} รายการ |
| part room(n) | 1 room overlap / {n} room overlaps | ห้องซ้อน {n} รายการ |
| part teacher(n) | 1 class without a teacher / {n} classes without a teacher | คาบที่ยังไม่มีครู {n} คาบ |
| monitorWhy(n, cls) | {n} classes need reports. Start with {cls}. | มี {n} ชั้นเรียนที่ต้องจัดการรายงาน เริ่มที่ {cls} |
| doFirst | Do this first | ทำอันนี้ก่อน |

States: loading and error stay as they are. All clear: no sentence and no tag; the existing
`allClear` / `monitorDone` text shows. One issue only: the sentence still names it, which is fine.

Reduced motion: the order is set when data loads. Do not animate a reorder. If a later refetch
changes the top row, the tag moves with no motion. No autoplay, ever.

Accessibility: the rows stay a `ul` of classes. The sentence is a `p` under the `h2`, not a live
region, so a background refetch does not read the band again. "Do this first" is text, so it is not
colour alone.

**(d) Effort and risks.** M. Risk: the sentence and the list can disagree if they are worked out in
two places. Build both from one model function and test them together. Thai joins parts with a
space, English with "and" and commas. Keep the joining in the i18n file, not the component.

**(e) Do not copy.** "Missed %" bars, the room switch, the autoplay demo, the overshoot reorder,
their verdict words, and the wording of their top-row tag (ours says "Do this first").

### T4. Status chips with counts and an expandable monitor row

**(a) What it does.** A row of chips, one per status, each with its count. Pressing a chip filters
the list. Each class row opens to show what needs doing.

**(b) How it works on their page.**
- The question bank demo runs three checks in a row. Each shows "checking" and then turns into a
  chip that names a count ("found N"). They come about 0.6 to 1.2 s apart in a polite live list.
  The loop is about 6 s.
- The guide's results chapter shows counts at the top and a list of "who has not sent" that you
  can open.
- On a phone their tiles become a sideways scroll with snap points, prev/next buttons and dots.

**(c) Our version** (`ClassMonitor.tsx`):
- The legend (lines 29 to 33) already shows each state's total. Turn it into toggle chips:
  `button` with `aria-pressed`, inside a `div role="group"` labelled "Show". The label reads
  "Sent back 2". Pressing a chip shows only the classes that have at least one cell in that state.
  Pressing it again clears it. One chip at a time. "Approved" and "Upcoming" stay as plain legend
  items, because nobody needs to act on them.
- A chip with count 0 is still shown but has `aria-disabled` and the line "None". It does not
  vanish, so the row does not jump.
- A `role="status"` line under the chips says how many classes are shown: "Showing 3 of 12
  classes". It changes only when a chip is pressed.
- Each class row gets a "Show what to do" button with `aria-expanded` and `aria-controls`. The open
  part lists the cells in the chosen state (or in the `NEXT` state when no chip is on) by date. Each
  item has the same link or button the cell has today (`?report=` for admin, `onPick` for teacher).
- For an admin view, the open row can hold `RemindInApp` with its T3 count, for the class's
  teacher.
- On a phone the chips wrap onto two lines. No sideways scroll, so the counts are never hidden.
- The filter lives in component state. It may also sit in the URL (`?show=rejected`) so a link
  from AdminToday can open the monitor already filtered. Keep this optional.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| showGroup | Show | แสดง |
| chip(state, n) | {state} {n} | {state} {n} |
| chipNone | None | ไม่มี |
| showing(a, b) | Showing {a} of {b} classes | แสดง {a} จาก {b} ชั้นเรียน |
| openRow | Show what to do | ดูสิ่งที่ต้องทำ |
| closeRow | Hide | ซ่อน |
| clearFilter | Show all classes | แสดงทุกชั้นเรียน |

States:
- Loading: the parent page's loading state (no change).
- Error: the parent page's error state (no change).
- Empty after filter: "No class has this status now." plus `clearFilter`.
- Done: all chips at 0, the existing `monitorDone` row text, and the list unfiltered.

Reduced motion: open and close are instant. With no-preference, the opened part may fade and slide
4 px in 150 ms (ease-out). Do not animate height.

Accessibility: chips at least 44 px tall. The count is part of the accessible name. Focus stays on
the chip after pressing. The row button keeps focus. The opened items are reached next by Tab. Each
state keeps its icon (`ICONS`), so state is never told by colour alone.

**(d) Effort and risks.** M. Risk: the month grid gets busy on a phone with chips plus open rows.
Allow one open row at a time on narrow screens. Risk: the teacher view (`teacherId`) and the admin
view need the same chips with different links. Test both.

**(e) Do not copy.** The "checking then found" chip animation, the carousel with dots, their chip
shape and colours.

---

## 3. Build order

Teacher and admin slices go to GPT. Student slices (M1 to M10) go to Claude and touch no file under
`platform/apps/web/src/features/operations/`. Each GPT slice below has its own files. The one
shared file is `school-today.css`, which only S1 edits; S2 uses `teacher-today.css`.

Gate setup for every slice: live URL http://127.0.0.1:5178/login, password `LocalDemo!2026`.
Student: login choice "Student", `demo.qa.all`. Parent, teacher, admin: login choice "Parent, teacher
or admin", `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`.
Relief checks EN and TH, at PC, tablet and phone, with reduced motion on and off.

**S1 (GPT). Admin Today: T3 action reach, T2 summary line, T1 admin first run (T7 on this screen).**
Files: `admin-v2/AdminToday.tsx`, `admin-v2/todayModel.ts` (+ `admin-v2/todayModel.test.ts`),
`i18n/admin-today.ts`, `admin-v2/school-today.css`. Read-only for link checks:
`admin-v2/SetupDraftsCard.tsx`, `imports/ImportWorkspace.tsx`, `QuickClassCreate.tsx`.
Done when: as `demo.admin.a`, /admin/today shows one sentence under "N need you now" that names the
counts by kind and the earliest time and place. Each issue button names its time or class. The
sentence's numbers match the cards. EN and TH both read naturally. Unit tests cover 0, 1 and mixed
issues. A component test shows the first-run list (not the issue band) when there are no active
classes and no sessions today, and each step's link opens the right page.

**S2 (GPT). Teacher Today: T1 first week, T3 reach on cards.**
Files: `admin-v2/TeacherToday.tsx`, new `admin-v2/teacherFirstWeek.ts` (+ test),
`admin-v2/teacher-today.i18n.ts`, `admin-v2/teacher-today.css`.
Done when: as `demo.teacher.a`, the cards read "Write N reports" and "Fix N reports" with the right
N. A teacher with no classes and no reports sees "Your first week" with "0 of 4 done" and the office
line. Done steps show the word "Done", not only a colour. EN and TH both read naturally. Unit tests
cover each of the four steps. The live check of the empty case needs a synthetic
teacher with no classes (see question 3).

**S3 (GPT). Report monitor: T4 chips and open row, T2 ranking, T3 on RemindInApp, T7 empty gate.**
Files: `ClassMonitor.tsx`, `classMonitorModel.ts` (+ `classMonitorModel.test.ts`),
`i18n/reports.en.ts`, `i18n/reports.th.ts`, `admin-v2/RemindInApp.tsx`, `admin-v2/log-audit.i18n.ts`,
and the `.report-monitor` rules in `reports.css` (and `admin-v2/log-audit.css` only if the rule to
change lives there).
Done when: as `demo.admin.a` on the reports page, the chips show counts that add up to the old
legend. Pressing "Sent back" shows only those classes and the status line updates. A row opens and
shows its items with working links. The top class has "Do this first". The remind button says "Ask
for N reports", and shows no button when nothing is missing. An empty month shows the "Open
calendar" link. When reminders are off, only the owner sees the settings link. As
`demo.teacher.a`, the same monitor works with the teacher's own links. EN and TH both read
naturally. Keyboard only: every chip and row can be reached and worked. With reduced motion on, a
row opens with no motion.

Order: S1, then S2, then S3. S1 and S2 are small and show the idea fast. S3 is the biggest and
gains from the copy patterns set in S1 and S2.

---

## 4. Open questions for the Owner

1. **First-week steps: worked out from data, or ticked by hand?**
   Recommended: from data only. It is right on every device and cannot be ticked by mistake.

2. **Should the remind button show the count before it is pressed?**
   Recommended: yes, from data the page already has. The result line after the press still shows
   the server's number.

3. **May we add one synthetic local teacher with no classes (for example `demo.teacher.new`) to the
   seed, so Relief can gate the first-week view live?**
   Recommended: yes, local seed only, `@example.test`, no real data. The admin first-run view is
   checked by a component test, not a live empty school.

4. **How much motion on ops screens?**
   Recommended: almost none. No autoplay, no count-up, no reorder motion. Only a 150 ms fade when a
   monitor row opens, and only when reduced motion is off.
