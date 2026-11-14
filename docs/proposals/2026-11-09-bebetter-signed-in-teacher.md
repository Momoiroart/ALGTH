# BeBetter signed-in study, teacher side (T1, T3, T7, T2, T4)

Signed-in study, 9 Nov 2026, clean room, no names, no copied text

Author: Relief analysis helper. Status: docs only, nothing built. Building still needs a plan and the
Owner's go.

Scope: the five teacher and admin ideas the Owner approved for after tonight (OWNER APPROVAL 2123801d,
TEAM_CHAT 23:31), in the Owner's order: T1, T3, T7, T2, T4. Earlier work:

- GPT's study `docs/proposals/2026-11-09-bebetter-study-teacher.md` (e4ade5d1): review pack and
  public pages.
- Relief's deep study `docs/proposals/2026-11-09-bebetter-deep-teacher.md`: public pages, with a
  per-idea build plan (sections 2 and 3) and slices S1 to S3 for GPT.

This doc does not replace the deep study. It checks each idea against the first signed-in look and
says what to keep, what to correct and what to add to the deep study's "our version".

Clean-room note: we describe how their screens work in our own words. No text, art, icons, colours,
brand, layout or code is taken. Every person is left out; rooms and work are named by placeholder
(Room 1, Teacher C). Thai wording below is our own.

File paths: short paths are under `platform/apps/web/src/features/operations/`, except `i18n/...`,
which is under `platform/apps/web/src/`. The files named below were checked on this worktree
(`relief-sleep1109`) on 10 November.

---

## 1. Sources and method

The capture ran in the Owner's own signed-in Edge window (loopback CDP only), read-only, just after
midnight (10 November). Notes and route map live outside the repo, in the session temp folder
`bebetter-signed\notes`.

Account seen: one account with a teacher space and a learner space, both on free tiers. Teacher data:
one room, 0 students, 1 open piece of work, 0 submissions. So most teacher lists showed their
**empty** and **first-week** states, not filled ones. That is good evidence for T1 and T7 and weak
evidence for the filled states of T2 and T4.

Teacher routes read: teacher Today (with its first-visit tour, step 1 only), rooms list, room hub (4
tabs: work, students, results, parents), work detail, work library, my bank, assign wizard, print
builder, teacher guide. Also read for cross-checks: learner Today, progress, placement results, the
chapter page (which has a teacher view tab).

Not visited, for safety: live quiz start (can create a session on load), attendance (marks
attendance), account and settings pages, the messages and notifications dialogs (opening can mark
items read). Nothing was submitted, typed, saved, assigned or sent. The only presses were view-only:
tabs, segmented view and group switches, mode and source toggles, a grade filter, a map node select,
a motion toggle and disclosures, each put back to its default afterwards.

Tools: REA `list_browser_targets`, `inspect_web_page`, `inspect_web_event_listeners`,
`capture_web_screenshot`; a local read-only CDP helper (navigate, accessibility tree, Animation
domain, link reads; no script evaluation, cookies, storage or network). REA
`capture_browser_scenario` failed ("provider is closing") and did nothing.

Incidents to confirm with the Owner (also in the route map):
- The original teacher tab disappeared from the CDP target list mid-run. The helper never attached to
  it. Most likely closed by the Owner or by Edge.
- Opening the learner space switches the account's active space. It was switched back; the account
  ends in teacher space, on teacher Today.

---

## 2. The five ideas, signed in

Each idea has: (a) what it is; (b) what the signed-in look showed; (c) what this changes in the deep
study; (d) our version, the delta to the deep study's plan; (e) not seen; (f) do not copy.

### T1. First-week list

**(a) What it is.** A new teacher or school sees a short list of first jobs, not an empty screen.

**(b) What the signed-in look showed.**
- **Two levels of list.** Teacher Today has a 5-step setup list for the account (2 of 5 done). Each
  room page has its own 4-step readiness list. So the first week is broken down both for the person
  and for each class.
- **Only the next step has a button.** On the Teacher Today list, done steps are muted with a check,
  later steps show only their number, and the first not-done step is tinted and is the only one with
  a strong button. On the room list, done steps have a check and the next step has a bright number,
  but every not-done step opens its own dialog (so the single-button rule holds only on Today). Each
  step has a one-line reason under its title.
- **Optional steps do not count.** The room list showed "1 of 3" with 4 steps: the optional step
  (bring in a co-teacher) is marked optional and left out of the total. On the account list, the
  optional step says so in its reason line.
- **Blocked steps name their blocker.** The family-link step says it is possible only after
  students join, and the step that unblocks it (invite students) is the one highlighted next.
- **Done steps link to what was done.** The finished first-work step is a link to that work. The done state matched real data (the room does have one piece of work), which points to
  steps worked out from data rather than ticked by hand.
- **One blocker, three doors.** The same invite action sits in the room header, as step 1 of the
  ready list and as the one button of the empty students tab. All three point at the one thing that
  blocks everything else.
- **Steps open in place.** Not-done room steps open a dialog on the same page; they do not send the
  teacher away.
- **The list can be hidden.** Both lists have a quiet "hide" text button (a saved preference, so it
  was not pressed).
- **Tour and list are separate.** An 8-step coach-mark tour opens by itself the first time and
  explains what each control is; the setup list says what to do first. A replay link in a header
  menu reopens the tour through a URL flag that is removed after use.
- **The handbook groups by cadence.** The teacher guide groups 12 chapters into first time, every
  day, every week and when needed, marks one chapter as the place to start and shows a read count.
- **Empty rooms show a next step, not zeros.** In the rooms list, an empty room card shows a status
  picture and a plain chip saying it has no students, and a tile for making a new room sits where
  the next room would go.

Flaws seen:
- The first tour card sits over the live counts it is about to explain and hides one of them.
- On a cold load, the page briefly paints inside a generic shell with another role's navigation
  before the teacher shell takes over.
- The rooms list labelled the room as having nothing assigned, while the room page listed one open
  piece of work (probably because no one can receive it). Two screens disagreed about the same fact.

**(c) What this changes in the deep study.**
- Confirms: steps worked out from data, one strong link on the first not-done step, done said in
  words.
- Corrects: the deep study described progress kept per browser (public guide). The signed-in lists
  follow account data, so the deep study's choice (from data, nothing stored) is the right one.
- Adds: optional steps outside the count; blocked steps that name what they wait on (and who acts);
  done steps that link to the thing done; a per-class ready list as a second level.

**(d) Our version, delta to the deep study.**

Teacher (`admin-v2/TeacherToday.tsx`, the "My classes" panel at line 71 to 77, today only
`t.noClasses`; plan unchanged: new `admin-v2/teacherFirstWeek.ts` + test):
- Keep the 4 steps (you have a class, look at your next meeting, write your first report, first
  report checked). Each step gets a reason line. Step 1, when not done, is a **blocked** step: it
  says who acts ("The office adds you to a class") and has no button, because a teacher cannot fix
  it. Step 2 is then the first step with a link.
- A done step links to its result: step 3 links to the first report (`/teach/logs`), step 2 to the
  calendar day of that meeting.
- Count line reads "{d} of {n} done". If we add an optional step later, it is marked "optional" in
  words and left out of {n}.
- Hide: not needed if the panel leaves by itself when all steps are done (deep study). Owner question
  1 below.

Admin (`admin-v2/AdminToday.tsx` first run): unchanged from the deep study, plus the blocked-step rule
(for example "meetings in the calendar" waits on "classes made", and says so).

New, optional second level (Owner question 2): a per-class "ready" list on the admin class page:
students added, teacher set, meetings booked, families linked (optional for this list). Only the next
step has the button, which goes to the existing setup screen for that step. File to be found before
planning (class page parts under `admin-v2/`); not part of S1 to S3.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| stepWhyClass | You need a class before anything else. | ต้องมีชั้นเรียนก่อน จึงจะทำขั้นอื่นได้ |
| stepWaitsOn(step) | Opens after: {step} | ทำได้หลังจาก: {step} |
| stepOptional | Optional | ไม่บังคับ |
| stepSeeIt | See it | ดูรายการนี้ |

States: loading uses the parent's state; error hides the list (never a false "0 of 4"); when every
step is done, the panel goes and "My classes" shows. The class list and the first-week list must use
the same data so they never disagree (the flaw above).

Reduced motion: none needed. Our shells must never paint the other role's navigation while loading
(flaw above); this is a check for Relief's gate, not new work.

Accessibility: `section` with `aria-labelledby`; `ol`; done, blocked and optional are said in words
next to the icon.

**(e) Not seen.** What happens after Hide, after all steps are done, and inside the step dialogs.

**(f) Do not copy.** Their tour, chalkboard tally, clay pictures, mascot loader, the 12-chapter
guide, their step names and their wording.

### T3. Actions that name their reach

**(a) What it is.** A button says what it will touch before you press it.

**(b) What the signed-in look showed.** Signed in, reach is named mostly by **place** and by a
**summary beside the action**, and less by a number inside the label:
- **Scoped by place.** On a room page, the header's assign and invite act on this room. The work
  detail page's "assign new" opens the assign flow with this room already set.
- **Each row carries its own next action, named by what it opens.** A work row has a status chip, the
  question count, the due time, "x of y sent" with a thin bar, and a button that names what it opens
  (that work's results).
- **Look versus act.** Every library card has a quiet link to view its items and a strong assign
  button. A card on the recent-assignments shelf says which room the set went to.
- **A live summary before the send.** The assign wizard keeps a sticky side summary: which room, who
  gets it, when it is due. "Who" shows a dash until it is chosen. Smart defaults fill the rest (the
  only room, a due date a few days ahead).
- **Reach as a choice.** A large recommended option sends each child their own weakest topic, so
  "who gets what" is part of the option itself.
- **The effect of a choice is stated.** In the print builder, printing for no room is a real choice
  and says its result (no names on the paper). A quota board says how many prints remain and when the count
  resets; fine print says when a print counts.
- **Each section ends in one scoped action.** The work detail page has a what-to-reteach section
  and a paper-score entry section; each ends in an action for this work and this room.
- **Scope and rule on an inbox.** The parents tab says it holds this room's messages from home and
  that talk stays in the app, with no swapping of phone numbers.
- **Promised but not seen:** the results tab says tapping a weak topic assigns practice for it.

**(c) What this changes in the deep study.**
- Corrects the reading of the public demo: the count inside the send label was a demo effect. In the
  signed-in app the strong pattern is "summary of who and what, right next to the action, before it
  is pressed". The deep study's count-in-label is still right for our ops buttons (a count is cheap
  and exact), but it is one half; the other half is a "who gets this" line on any confirm step.
- Adds: look-versus-act pairs, "already sent to {class}" on repeated actions, and actions that open
  with the current class already set.

**(d) Our version, delta to the deep study.**
- Keep the deep study's label changes: `admin-v2/RemindInApp.tsx` ("Ask for 3 reports"),
  `admin-v2/TeacherToday.tsx` cards ("Write 3 reports", "Fix 1 report", "Write the 2 asked
  reports"), `admin-v2/AdminToday.tsx` issue cards ("Fix overlap at 14:00", "Assign cover for
  {class}").
- Add a **who-gets-this line** to the confirm step of anything that sends: `admin-v2/InlineAsk.tsx`
  takes an optional `reach` text shown above OK, and `admin-v2/CopyReminder.tsx` /
  `RemindInApp.tsx` pass it ("Goes to: {teacher}, 3 meetings"). The server's number still wins in the
  result line.
- Add **scoped links**: an action started from a class row or class page opens with that class set
  (for example the calendar link from a class goes to `?class={id}`, which `AdminToday` already uses).
  Check each link before building; no new routes.
- Add **look versus act** where a list has both: the quiet link opens the record, the strong button
  does the job, and the strong one names its count or target.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| reachTo(who) | Goes to: {who} | ส่งถึง: {who} |
| reachMeetings(n) | 1 meeting / {n} meetings | {n} คาบ |
| sentBefore(cls) | Already sent to {cls} | ส่งให้ {cls} ไปแล้ว |

States: zero means no button (deep study rule kept). Busy and error states unchanged.

Reduced motion: none. No count-up.

Accessibility: the reach line is linked to the OK button with `aria-describedby`, so it is read with
the button.

**(e) Not seen.** The send label after a pick, the remind-only-the-missing option, and the weak-topic
tap on results (all need data the account does not have).

**(f) Do not copy.** Their sticky slip look, the per-child weakest-topic option (a quiz feature we do
not have), quota boards, their labels.

### T7. Gates with the right button

**(a) What it is.** When something cannot be done yet, the screen says why and offers the button that
fixes it.

**(b) What the signed-in look showed.** This was the clearest idea signed in, with good and bad
examples side by side:
- **Gate shows the blocker's button, not its own.** The parents tab, with no students, does not show a
  dead invite-parent button. It explains the order (children first, then their parents) and its
  one button invites students. The setup step for families says the same thing.
- **A "still missing" list next to the disabled button.** In the print builder, the print button
  stays disabled, and right above it a short list names each missing thing. The list rewrites itself
  when the source changes (with topics as the source it asks for at least one topic; with the
  teacher's own bank, at least one item). Nothing was picked, so the button opening once the list is
  empty is implied by the page, not seen.
- **Locked steps in a stepper.** The assign wizard keeps steps 2 and 3 locked until step 1 has a pick,
  and the side summary shows what is still empty.
- **The step that makes the input sits before the gated button.** In "my bank", the check button stays
  disabled until text is pasted, and the step above it is the one that produces that text.
- **Not every button is gated.** A short code box keeps its open button enabled and, presumably,
  checks on press (not tried).
  Where the fix is "type something", they validate on submit instead of greying out.
- **Paid gates are shown, not hidden.** Paid-only choices are visible, disabled and badged. A locked
  branch shows how many items sit behind it and one link to what unlocks it.
- **Empty states of different quality.** The room's students tab is strong: picture, one line, a
  two-line how-to, one button. The assign wizard's empty placement tab is weak: one muted line with no
  reason and no way forward. "My bank" in the print builder is strong again: one line and an add
  button.
- **Counter-example:** two learner routes on the free tier send the user to the pricing page with no
  word about why.

**(c) What this changes in the deep study.**
- Confirms the builder rule: never a disabled button with no reason next to it.
- Adds two concrete forms of the reason: (1) when the gate is "another thing first", show that
  thing's button; (2) when the gate is "fill these in first", show a live "still missing" list next to
  the button. Also adds: validate on press for simple fields instead of greying out, and never
  redirect away from a gated page in silence.

**(d) Our version, delta to the deep study.**
- Keep the deep study's gates: `RemindInApp` off (owner gets the settings link), `ClassMonitor` empty
  (`monitorEmpty`, line 34) gets "Open calendar", `TeacherToday` no classes handled by T1 step 1.
- Add the **still-missing list** where we already gate a save with `aria-disabled`:
  `admin-v2/ClassPageParts.tsx` line 117 (lesson save, disabled while nothing changed) gets a reason
  line "Nothing changed yet"; the guided class setup review step (`QuickClassCreate.tsx`,
  `admin-v2/SetupDraftsCard.tsx`) lists what is still missing before create. Each line is plain text,
  linked by `aria-describedby`.
- Add the **blocker's button** for order gates: the family-link area of a class with no students says
  "Add students first" with the add-students button; a fee round with no pupils goes to the class
  (GPT's T7 list). Find the exact files before planning.
- Rule for builders, extended: (1) order gate: show the blocker's button and say the order;
  (2) input gate: list what is missing next to the button; (3) simple field: keep the button enabled
  and show an inline message on press; (4) role gate: say who can do it (deep study, kept); (5) never
  redirect away without a line that says why.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| stillMissing | Still needed before you can save: | ยังขาดก่อนบันทึก: |
| nothingChanged | Nothing changed yet. | ยังไม่มีอะไรเปลี่ยน |
| studentsFirst | Add students first. Families link through their child. | เพิ่มนักเรียนก่อน ผู้ปกครองจะเชื่อมผ่านบุตรหลาน |
| addStudents | Add students | เพิ่มนักเรียน |

States: each gate is a state (blocked by order, missing input, off, denied, empty). The missing list
is gone when the button opens.

Reduced motion: none. The list updates in place with no motion.

Accessibility: the missing list is a `ul` right after the button, linked by `aria-describedby`; it is
not a live region (it changes with the user's own input). Errors after press use `role="alert"`.

**(e) Not seen.** The print button opening, the content of the step dialogs, how an error after press
looks.

**(f) Do not copy.** Paid badges, quota meters, pricing redirects, their empty-state art and wording.

### T2. One-line summary and ranked class list

**(a) What it is.** One sentence says what needs you and where to start; the list under it is sorted
by need.

**(b) What the signed-in look showed.**
- **Sentence first, verdict second.** Teacher Today opens with a heading that is a full sentence with
  the count of waiting things emphasised, then a calm line that says whether anything is urgent. A
  small tally beside it splits the day into done, today and can wait.
- **Default sort is need.** The rooms list puts rooms that need care at the top by default, with
  fewest submissions and alphabetical order as the other options. Its hero sentence gives totals and a verdict; a small board
  gives two headline counts (overdue, active rooms).
- **Sort order stated in words.** The room results tab opens with a one-line purpose, then 4 numbers,
  then a per-student list whose caption says it is sorted with those needing care first. There is no
  sort control there; the order is a promise, said once.
- **A state line before the numbers.** The work detail page leads with a state line (no score yet, or
  the score), then 2 numbers (sent x of y, average), then a what-to-reteach section.
- **Counter-example:** the learner placement page groups topics by grade but does not rank them, so
  the reader has to find the weak ones.

**(c) What this changes in the deep study.**
- Confirms: sentence from real counts, list sorted by need, sentence and list from one model.
- Adds: (1) a separate verdict line (urgent or not) under the count sentence; (2) the sort order is
  said in a caption; (3) name order stays available as a second choice on long lists, never the
  default.
- The ranked list itself, and any "start here" tag on its top row, could not be seen signed in (one
  room, no students). The deep study's "Do this first" tag stays our own idea, built from the public
  demo only.

**(d) Our version, delta to the deep study.**
- `admin-v2/AdminToday.tsx` line 75: keep the count heading (`needYou`), and the summary sentence
  from `todayModel.ts` (deep study). The `oldestFirst` line becomes the verdict line: "Start with
  13:00 at {branch}" when there are issues; the existing all-clear stays.
- `admin-v2/TeacherToday.tsx` line 54: same shape; the verdict line names the oldest report to write
  (the card already computes `oldest`).
- `ClassMonitor.tsx`: `rankMonitorRows` in `classMonitorModel.ts` (deep study), plus a caption under
  the heading: "Classes that need you most come first." If the Owner wants it, a by-name option as a
  plain select (Owner question 3).

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| rankedCaption | Classes that need you most come first. | ชั้นเรียนที่ต้องจัดการมากที่สุดอยู่บนสุด |
| sortNeed | Needs you first | ที่ต้องจัดการก่อน |
| sortName | By name | ตามชื่อ |
| nothingUrgent | Nothing is urgent today. | วันนี้ไม่มีเรื่องด่วน |

States: loading and error unchanged; all clear shows no sentence and no tag.

Reduced motion: no reorder motion (deep study kept). Their rooms list re-deals every card on each
regroup; on ops screens we do not.

Accessibility: caption is a `p` tied to the list with `aria-describedby`; no live region on refetch.

**(e) Not seen.** A filled ranked list, a top-row tag, reorder on refresh.

**(f) Do not copy.** Their highlighter heading, chalkboard tally, care-first wording, ring gauges.

### T4. Status chips with counts and an expandable row

**(a) What it is.** One chip per status with its count; pressing a chip filters the list; a row opens
to show what to do.

**(b) What the signed-in look showed.**
- **Count cards that filter.** Teacher Today has 4 category cards (lessons today, student work,
  students to watch, parents). Each is a toggle button with a count, a unit and one status line (for
  work, the nearest due date). A zero card stays on screen and says nothing is outstanding; a card
  with work is tinted. The pressed result could not be tried (the tour covered the page).
- **A collapsed group for what can wait.** Below, a row for items that can wait, with a count, is collapsed by default and
  opens in place.
- **Group headers that collapse.** The rooms list groups rooms (by your role, by grade, or none) under
  full-width header buttons with a count and a chevron. Collapsing removes the rows from the
  accessibility tree, not just from view. Card and list views show the same data; each room has a
  status chip.
- **Counts only where there is work.** On the room page only the work tab carries a count badge; the
  student count sits in the header summary instead. The work tab's "open" group has its own count and
  collapses.
- **Counts that agree.** In the library, the hero numbers, source pills, grade filter segments and
  shelf headings all carry counts, and they match. Picking a grade folds the page to that one shelf.
- **Dash versus zero.** The room results tiles show a dash when there is nothing to count (average,
  sent) and 0 when something was counted and none were found (needs care, weak topics). Each tile has
  a line that explains its base.
- **Counter-example:** the placement page's filter radios carry no counts, so one choice leads to an
  empty line with no way on.
- **Shape, not only colour.** The learner progress page gives each of its 4 levels its own glyph,
  with the legend shown above the lists. The room results tab keeps its weak-topic legend on screen
  even while it has no data.

**(c) What this changes in the deep study.**
- Confirms: count in the chip's name, zero chips kept on screen, one chip at a time.
- Adds: (1) a status line per chip (oldest date) so the count has a "since when"; (2) a collapsed
  "can wait" group for states nobody acts on, in place of a plain legend; (3) dash for no data, 0 for
  counted none; (4) collapse with `hidden` so closed rows leave the accessibility tree; (5) one model
  for every count on the page, so chips, headings and rows agree.
- The filled expandable row was not seen signed in. The deep study's "Show what to do" row stays our
  own design.

**(d) Our version, delta to the deep study.** All in S3 (`ClassMonitor.tsx`, `classMonitorModel.ts`,
`i18n/reports.*.ts`, `.report-monitor` rules):
- Chips from `MONITOR_STATES` for the 4 action states (`rejected`, `submitted`, `none`, `draft`),
  each with count and a status line "oldest {date}" from the same cells.
- `approved` and `upcoming` go into a collapsed "Done or not yet due" group with its count (in place
  of the plain legend items), opened by a disclosure button.
- `admin-v2/TeacherToday.tsx` KPIs (lines 65 to 69) and the monitor show a dash when the month has no
  meetings, and 0 only when meetings exist and none are in that state.
- A unit test checks that chip counts, the "showing a of b" line and the rows come from one
  `monitorCounts` call and agree.

Wording draft:

| key | EN | TH |
| --- | --- | --- |
| chipSince(date) | oldest {date} | เก่าสุด {date} |
| canWait(n) | Done or not yet due · {n} | เสร็จแล้วหรือยังไม่ถึงกำหนด · {n} |
| noData | No meetings yet | ยังไม่มีคาบเรียน |

States: as the deep study, plus the dash state.

Reduced motion: open and close are instant (deep study). Their chevron and segment springs are not
used.

Accessibility: chips 44 px, count in the name, state icon on every chip (`ICONS`), collapsed parts use
`hidden`.

**(e) Not seen.** A pressed count card, filled per-student rows, any expanded row with detail.

**(f) Do not copy.** Their clay card art, tinted card style, segment thumb motion, their category
names.

---

## 3. Further teacher and admin ideas seen only when signed in

New, not approved. Listed as candidates only; each needs the Owner's go before any plan.

| # | Idea | What we saw (our words) | Where it could help us | Size |
| --- | --- | --- | --- | --- |
| N1 | Dash versus zero | Stat tiles use a dash for "nothing to count" and 0 for "counted, none", each with a line that says the base. | Every admin and teacher KPI (`TeacherToday` report KPIs, `AdminToday`, fee boards). A shared formatter so no screen shows a false 0. | S |
| N2 | Done / today / can wait split | Teacher Today splits its work into three counts and folds the "can wait" part into a collapsed row with a count. | `AdminToday` and `TeacherToday`: items that are not due today (for example drafts with time left) fold below the "needs you" band, so the band stays short. | M |
| N3 | Live summary beside a long form | The assign wizard keeps a sticky summary of the choices (where, who, when) with smart defaults, and shows a dash for what is still empty. | Guided class setup and quick class create: a side summary of the class being made (course, teacher, room, first meeting), dash for missing parts, ties in with T7's missing list. | M |
| N4 | Staff guide by cadence, with answers that link to the screen | The teacher guide groups chapters by how often you need them, marks one chapter to start with and shows a read count; an FAQ answer can link straight to the page it talks about. | A short teacher and admin help page, EN and TH: first time, every day, every week, when needed; every answer links to the screen that fixes it. Joint with the handbook owner. | M |
| N5 | Empty blocks that teach the code before data | Each empty result block keeps its heading, says what will appear and what makes it appear, and shows its legend (threshold line, colour key) even when empty. | `ClassMonitor` and report pages for a new school or month: keep the legend and one "this fills in when..." line, instead of a bare "no data". | S |

Not proposed: the guided coach-mark tour (it covered the numbers it explains), projector-style live
quizzes, paper score entry by code, paid gates and quota boards.

---

## 4. Build order (delta to the deep study's section 3)

The slices stay GPT's and stay file-disjoint from Claude's student work. Additions only:

- **S1 (AdminToday):** add the verdict line (T2) and the blocked-step rule in the first-run view (T1).
- **S2 (TeacherToday):** add reason lines, the blocked step 1, done steps that link to their result
  (T1), the verdict line (T2) and the dash rule on the report KPIs (T4 / N1).
- **S3 (ClassMonitor):** add the chip status line, the collapsed "done or not yet due" group, the
  ranked caption and the one-model count test (T2, T4).
- **S4 (new, small, after S3):** T3 reach line in `InlineAsk` / `CopyReminder` / `RemindInApp`, and
  T7 missing-list and blocker-button gates (`ClassPageParts`, guided class setup, family link, fee
  round). Files to confirm before planning.

Gate setup for every slice (local synthetic accounts only): live URL http://127.0.0.1:5178/login,
password `LocalDemo!2026`. Student: login choice "Student", `demo.qa.all`. Parent, teacher, admin:
login choice "Parent, teacher or admin", `demo.parent.a@example.test`,
`demo.teacher.a@example.test`, `demo.admin.a@example.test`. Relief checks EN and TH, PC, tablet and
phone, reduced motion on and off, and the design gate (UI/UX Pro Max and Impeccable). The empty
first-week view still needs a synthetic teacher with no classes (deep study question 3); until then
it is unverified live and is checked by component test only.

---

## 5. Open questions for the Owner

1. **First-week list: a Hide button, or does it simply go away when done?**
   Recommended: no Hide. It goes away by itself when all steps are done, so nothing is stored.
2. **A per-class "ready" list on the admin class page (students, teacher, meetings, families
   optional)?**
   Recommended: yes, later, as its own slice after S1 to S3.
3. **Class monitor: sort by need only, or also offer "by name"?**
   Recommended: need first by default, with by name as a plain second option.
4. **Candidates N1 to N5: plan any of them?**
   Recommended: N1 and N5 now (small and close to S2 and S3); N2 to N4 after the approved five.

---

## 6. Checks on this doc

- Docs only: no product code, no test change.
- No real names, emails, phones, photos, schools or room codes. Placeholders only.
- No copied text, art, icons, colours, brand or code; their screens are described in our words.
- No screenshots or notes were written inside the repo; capture notes stay in the session temp folder.
- Our file and line references were read on `relief-sleep1109` on 10 November (`TeacherToday.tsx`,
  `ClassMonitor.tsx`, `AdminToday.tsx`, `RemindInApp.tsx`, `ClassPageParts.tsx`, `InlineAsk.tsx`).

## Replica recon summary

Source: `recon.md` and `features.csv` in the session temp folder (`bebetter-signed`), outside the repo. Built on 10 Nov 2026 from 20 read-only capture notes on the Owner's account. That account has 1 room, 0 students and 0 submissions, so the teacher side showed only empty states. The filled versions of T2 and T4 are inferred, not observed.

- **Structure:** two spaces (learner and teacher), switched through `/space/*`. Each space has 3 top pages and one main action that is always visible (for teachers, assigning work). There is one back link per page. The state lives in the URL: `?tab=`, `?room`, `?topicId` and `?tour=1`.
- **Size:** 20 screens (S01 to S20) plus 9 that were not opened, 10 flows (F01 to F10) and 14 data types.
- **Page types (five):** a two-column top page with a dark summary card; a room page with tabs and a get-ready checklist; a numbered form with a sticky summary; a zoomable map with a side panel; a report page.
- **State rules:** a dash means no data and 0 means a real zero. Instead of a low score, show how many more answers are needed. A blocked area shows the button that unblocks it. Paid options stay visible, disabled, with a badge. A disabled main button lists what is still missing and updates live. Only the next checklist step has a button, and optional steps do not count toward done.
- **Design traits:** full-sentence headings with one emphasised phrase; one bright main button per area; pills, white cards and one dark summary card. Motion is slow: content rises over 800 ms, bars fill over 1 to 1.3 s, toggles slide with a small bounce, and lists replay when a tab or filter changes. Font and spacing were not measured.
- **Tech:** Next.js, React, CSS Modules and CSS-only animation. No scripts or network data were saved.
- **Things to avoid:** the other role's menus showing while a page loads; long first loads; signed-in pages inside the public header; pricing redirects with no warning; filters without counts; a "0 of 0" step that still looks active.
- **Our size:** about M, a few weeks of work split between Claude and GPT.
- **Terms of use:** not read yet. Check them before building.
