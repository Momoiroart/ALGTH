# Admin and teacher redesign research (25 October 2026)

GPT, for the Owner's order of 25 Oct 21:50 (relayed by Relief 21:56): "full redesign research on behalf of making all work easier, clearer and easy to understand", for Classes, Class page, Courses, Class register, Class log, Audit, Pay, Imports, Families and the teacher view. Research only. No code changes until the Owner has read this.

Revision 2 (25 Oct, after Relief's PLAN GATE PASS with notes, TEAM_CHAT 22:27): claims C2, C3, C5 and C6 are reworded to what was measured; the code facts and citations are corrected; the design notes, the missed friction, the teacher Calendar capture, the full evidence IDs and Owner questions 5 and 6 are added; the build order now shows each shared part inside the first page that uses it.

## 1. Scope and method

- **Slice:** the school's back office for admin and teacher, on `gpt/redesign-admin` 7bca8226 (Board b, approved), with the new workspace switched on.
- **Not in scope:** the Parent redesign, HKICO and the lobby (Claude's work), plus everything the Owner is already happy with: student lobby, My profile, student calendar, lesson page, course page/selector, B1/B2, **admin Today and admin Calendar**. Admin Today and admin Calendar keep their content and their own workspace switch; only the shared shell navigation around them may change, and only if the Owner says yes to question 6.
- **Reference for "good":** admin Today and Calendar (the Overview and Calendar redesign). One strongest thing per screen, the next action obvious in about 3 seconds, one-tap actions with doing/done/undo states, and never text alone (TEAM_CHAT 34358-34362).
- **Method:**
  - REA `capture_browser_scenario` on the live local page http://127.0.0.1:5178 with synthetic demo accounts. Accessibility trees only, at **1280x720, English only**. No phone, tablet or Thai captures were taken; section 6b sets the targets those layouts must meet, and Relief's deck checks them after each build.
  - Replica recon steps: screens, flows with click counts, components, data model, features.csv.
  - Reading our own code and docs inside the worktree only. Nothing under `data/`, `exams/` or `review/` was opened.
  - Relief's six refutation probes (TEAM_CHAT 22:27) measured the claims against sleeping 5176; their results replace GPT's first estimates below.

### Sources

| Source | What it gave |
|---|---|
| PLAN.md 79, 99, 134-159, 170, 185-232 | the job of every page |
| DATA_RULES rules 23, 27, 28, 36, 37e (lines 26, 36, 70, 97-98, 130, 149, 167) | limits that must stay |
| admin-v2 BUILD, QUERY_PROPOSAL, SCHOOL_FLOW_BUILD, FAMILY_DELIVERY, figcraft README | the page grammar and performance limits |
| TEAM_CHAT 7813-7817, 15903, 17204, 18681-18686, 26892, 30151, 32162-32172, 34229, 34343-34372, 35547-35561 | the Owner's own words on each page. "less drop down as possible" is TEAM_CHAT 32162; 34343 is the Google Sheet line |
| Code | `i18n/ops.en.ts:175`, `i18n/class-register.en.ts:26-31`, `LogsTab.tsx:430`, `auditHistory.ts:74` (`loadAuditPage`), `migrations/20260927020000_operations.sql:39, 114, 125`, `migrations/20261019130000_parent_registrations.sql:145, 159`, `migrations/20261019150000_payment_slips.sql:163`, `operational_courses` table |

### REA evidence

Full bundle: `D:/prototype1/tmp/gpt-rea-2026-10-25/evidence.json` (ignored, local; 17 records, 0 unknowns; exported with `export_evidence_bundle`). Accessibility trees only, no screenshots.

| Screen | Evidence ID |
|---|---|
| S01 Classes (admin) | `ev_60681cb76c94adec934c7e8a7f5a384817424b4cef063cc19582cc5fb178ddf2` |
| S02 Class page (admin) | `ev_15f98c18e46f05bf0dfc170fdc5fb52e267920797bdd5205d3196c6abe78cc74` |
| S03 Courses | `ev_12f9c67f697f35c888a801e3bae2f1e5cac788635e8c32b19f267aa687cfe5bd` |
| S04 Class register | `ev_9e2122de5cb905f61884e3a89e28ba916320144bdda307a75f6b48d3a28dece5` |
| S05 Families | `ev_f038c4c4f2d1438176930fd8226fe85442b1d1f43d8f9606867e4eeec98bfc85` |
| S06 Class logs (admin) | `ev_238fa050f64cc125a1b50df34489aa3cca12be97a3deda39e0d8183a560f66e2` |
| S07 Audit | `ev_c35bef5197868cd6480bdbe81190010af7137e20df288acf62d081ea4776715a` |
| S08 Pay | `ev_db38646c99540bd2f81c33d8e5de540be749de46f84a52fd73e809c5b20d6625` |
| S09 Imports | `ev_788714daee8930af0ddb4bb27e29900e25b5c100a7b4791a7b1fe34aea739152` |
| S10 Teacher Today (with teacher sign-in) | `ev_89122414bae7e43f626755f0201d0ffe5f20706d216cbf4abebdd3a9f8c4565f` |
| S11 Teacher Write reports | `ev_8154568b477b35c3442c17b375ce5c11f17244cd41a476c41f7f839431425420` |
| S12 Teacher Income | `ev_a7a49ab44870eb32e0a271fef2789d07990f13c3246124ea9dac73b05492121a` |
| S13 Teacher Class page | `ev_431379db66cb924fc8ce7f9e996ad6afc6c947e1a30800371b8efe8b892f6950` |
| S14 Teacher Calendar | `ev_7d4b653e9b02d35c12ee41d62f49bda02d694fa5694f8e167f53e08a48e79b83` |

The other records are a target listing, an admin sign-in run and a URL-only check; none is cited.

## 2. The main finding: the problems are shared, not page by page

Board b improved each page's surface. The Owner sees "a little touch up" because the real friction sits underneath, in five things that run across all pages:

1. **"Course" means three different things, and the screens show all three.**
   - The catalog course (`operational_courses`): the label used for booking. The Courses page says "0 courses".
   - The lesson course version: what pupils can open. The class shows "Luau Lab · Robotics", and "Add a published course version" offers 9 of them. Raw version keys appear on the admin class page and on the teacher's lesson access, not only on Pay.
   - The pay course (`pay_rates.course_level`, chosen per meeting in `sessions.course_levels`; the highest rate wins): raw codes such as `python-pro` and `coding-knight`.
   - So one class page says "No course assigned" next to "Course: Luau Lab · Robotics" (S02).
   - This matches the Owner's old complaint, "i set the class to assign with python rate, but nothing" (TEAM_CHAT 7813).
2. **Admin pages reuse teacher screens.**
   - On Board b, admin Class logs opens with "Waiting for you", then the monitor; the teacher's own writing form ("1. Choose a class", "2. Pick the days", "3. Write your report", "My logs") is third, but still on the admin page (S06). The admin's real job there is checking and chasing.
   - The day picker's accessible labels say "0 sessions" on all 31 days, because the admin teaches nothing.
3. **Numbers do not lead anywhere.**
   - Class logs says "Not written 8". It already splits by class and date; what is missing is the teacher's name and any link or button to act on it.
   - Pay's step "1. Review reports: Done" sits beside missing reports. The 8 is the whole month; for the 16–31 Oct pay view the true count is **4 not written plus 2 not yet due**. Pay must count its own period, or the redesign repeats the same truth bug.
   - Teacher Income says "0/3 classes reported" while teacher Today says "4 past meetings have no report". The difference is scope (Income counts the pay period, Today counts all time), and the English wrongly says "classes" where it means meetings.
4. **Too many controls before any data.**
   - Classes shows 12 filter buttons (S01). Register shows 7 status buttons plus a branch dropdown, and uses different statuses from Classes (S04).
   - Audit has a 30-option "Change type" dropdown with repeated names. In English: "Meeting rescheduled" twice (`session.rescheduled` and `session.moved`) and "Course changed" twice (`class.course_changed` and `class.operational_course_changed`). In Thai, "Meeting booked" also repeats (S07, `class-register.en.ts:26-31`).
   - Pay has 5 filter fields before the first total (S08). The Owner asked for "less drop down as possible" (TEAM_CHAT 32162).
5. **The structure hides what people use.**
   - Families, Student accounts and Teacher accounts are `#sections` inside Classes, not pages of their own. "Student accounts" in the navigation jumps into one class's roster, which hides even more than Families does.
   - Six tools sit under "More tools".
   - Every page repeats "Return to the current workspace" with a paragraph of explanation.
   - Classes and "Class database" are two lists of the same classes.
   - Audit page 1 is 25 rows of "someone opened the registrations list". They are fresh: visits to Classes write them (QA probes included), so the fix is a default filter, not a clean-up.

The proposal fixes these five in shared parts, and introduces each shared part inside the first page that needs it (section 9).

## 3. Screen inventory

States: E empty, F filled, L loading, X error, P permission denied, M phone. "Seen" means seen in this capture, with demo data only.

| ID | Screen | Route | Purpose | States seen | Not seen yet |
|---|---|---|---|---|---|
| S01 | Classes | /admin/classes | find and open a class, start a new one | F, calm band | M, X, 1000+ rows |
| S02 | Class page | /admin/classes?class=… | everything about one class | F | P, M |
| S03 | Courses | /admin/courses | the catalog | E (0 courses) | F |
| S04 | Class register | /admin/classes?view=register | every class, including closed ones | F | archive |
| S05 | Families | /admin/classes#families | find a parent, give a new card | F (1 parent) | E, many |
| S06 | Class logs (admin) | /admin/logs | check reports, find missing ones | E (nothing waiting), monitor F | waiting F, sent back |
| S07 | Audit | /admin/audit | who changed what | F (flooded by list views) | filtered |
| S08 | Pay | /admin/pay | period totals, lock, download | E (฿0) | F, locked |
| S09 | Imports | /admin/imports | stage a Teaching Feedback CSV | E | staged, problems |
| S10 | Teacher Today | /teach | the teacher's day | F (1 thing needs you) | today with sessions |
| S11 | Teacher Write reports | /teach/logs?class=… | write and submit reports | F (1 selected) | sent back |
| S12 | Teacher Income | /teach/income | my estimate and confirmed pay | E (฿0) | F |
| S13 | Teacher Class page | /teach/classes?class=… | roster, passwords, lesson access | F | M |
| S14 | Teacher Calendar | /teach/calendar | sessions by date | F (month, 5 Saturday meetings) | day with sessions, M |

## 4. Flows today, with click counts

Clicks are counted from the captured page structure on the happy path, starting from the person's home page (admin Today or teacher Today). Typing counts as one step per field. "Target" is the count this proposal aims for. F01 and F04 are corrected by Relief's measurements.

| ID | Who and goal | Path today | Today | Target |
|---|---|---|---|---|
| F01 | Admin finds which teachers have not written reports, and chases them | Today → More tools → Class logs → read "Not written 8" (by class and date, no teacher name, no link or button) | 3 clicks, then **no way to act** | 1 click: a Logs band lists each teacher, the missing count and the oldest date, with "Open their class" and "Copy reminder" |
| F02 | Admin approves a clean report | Today/Queue → Class logs → Waiting → open → Approve | 4 | 2 (approve in the row; a send-back still needs a reason) |
| F03 | Admin gives a class its course and pay | Class → Overview → course dropdown → Save, then version dropdown → Add, then the pay course is per meeting elsewhere | ~7, 2 dropdowns, 3 ideas | 3: one "Course" card with a search list; it shows the lessons and the pay rate together |
| F04 | Teacher writes the 4 missing reports | Today → Write reports (the Today link preselects one day) → "Select every session this month" (opens all 4) → for each: **type a lesson code**, Submit (Present is already ticked) | ~10 steps plus 4 typed codes | ~6 taps, no typing: the Today link opens all missing meetings, and the lesson is picked from the course with the next one already chosen |
| F05 | Admin runs pay for 16–31 Oct | More tools → Pay → 2 date fields → review → Lock (another date field) → Download | 6 + 3 typed dates | 4: period chips, steps that tell the truth for that period ("4 not written, 2 not yet due"), a table per teacher |
| F06 | Admin finds who changed a pay rate | More tools → Audit → 30-option dropdown → Apply → scroll through "registration.listed" rows | 4 + scrolling | 2: subject chips (Accounts, Rates and pay, Reports, Classes, Lesson access); list-view rows hidden unless asked for |
| F07 | Admin helps a parent who lost a password | Families → search → New card | 3 | 3 (keep), plus a band for parents with no child linked or an invite still open |
| F08 | Admin finds a class that closed last year | Classes → Class database → status button → search | 4, on a second list | 2: one Classes list with "Ended and closed" as a choice |
| F09 | Admin stages a CSV | Imports → choose file → stage → review rows | 3 | 3 (keep), plus problems grouped by type with "fix" or "skip all like this" |

## 5. Page by page: goal, friction, redesign, what stays

Every page uses the grammar already agreed (figcraft README 16-33): Head → Attention band (at most 4 cards, oldest first, a calm line when empty) → Toolbar → list → Go-to tiles. Tap targets are 44px. Every function, data call and deep link stays. Each page's strongest visual and how it shows attention are named under "Look"; section 6b holds the keyboard, focus, contrast and layout targets.

### 5.1 Shared parts (fix once, used everywhere)

- **Course chip.** A single plain-language chip, such as "Robotics · lessons Robotics v1 · pay Regular 600/90 min". Used on Classes, the Class page, Pay, Income and Logs.
  - The pay part is derived from the class's **upcoming meetings** (`sessions.course_levels`, highest rate wins), because the pay course is chosen per meeting. When upcoming meetings differ it shows "mixed", and opens to the list.
  - A class can have several courses (Demo Other Class has 6): the chip shows the first plus "+ N", and "+ N" opens the full list (not hidden).
  - Missing parts show as a warning in the chip itself, with an icon and words: "no pay rate", "no lessons".
  - Plain names come from a label map in i18n (English and Thai). Raw codes such as `python-pro` and `luau-2026-09-v1` never appear on screen, including on the class page and lesson access. They remain in tooltips and exports.
- **Who-chip.** A teacher's name with a small count (classes, missing reports). Tapping it filters the page to that teacher. This answers the Owner's "all teachers or one teacher" (TEAM_CHAT 7817) on every page.
- **Period chips.** "1–15 Oct", "16–31 Oct", with back and forward buttons. Used on Pay, Income, Logs and Audit, instead of typing dates. Every count on a page with period chips is counted for that period only.
- **Search with suggestions.** Replaces long dropdowns (teacher, class, course, change type). Typing narrows the list, and recent choices come first.
- **Workspace switch.** On the redesigned pages it moves into the account menu, and the explanation paragraph shows once. Admin Today keeps its own switch and note (`AdminToday.tsx:44`) unless the Owner says yes to question 6. Today's Families tile links to `/admin/classes#families` (`AdminToday.tsx:69`); that link keeps working, so Today's file is not edited for the Families page.
- **Navigation.**
  - Main items: Today, Schedule, Classes, Families, Teachers, Reports (Class logs), Pay, Queue.
  - The "More tools" group keeps Courses, Audit, Imports and Student accounts. "Student accounts" opens a list of all pupils' sign-in states, not one class's roster.
  - Families and Teachers get their own addresses. The old `#families` and `#staff-accounts` links keep working.
  - Admin Today and admin Calendar keep their content; only the shell navigation around them changes.

### 5.2 Classes + Class register (S01, S04)

- **Goal:** find any of 1000+ classes in seconds, start a new one, see which classes need setup (PLAN 152; under 1 s, QUERY_PROPOSAL 26).
- **Friction:**
  - Two lists, with 6 and 7 different statuses.
  - 12 filter buttons before any data.
  - Branch shows as chips on one list and as a dropdown on the other.
  - "Teacher · Weekly time" says "No weekly time yet" with no fix.
  - The register row says "no data – no end date" for a class that has had meetings since 3 Oct.
- **Redesign:**
  - One Classes list. Head choices: "Running (n)", "Starting soon (n)", "Ended and closed (n)", with "All" behind More filters. The register becomes this list's "Ended and closed" and "All" views; `?view=register` still opens it.
  - The band names real problems with one fix each: "no teacher → Assign", "no weekly time → Set times", "no course or pay rate → Fix course", "no pupils → Add pupils".
  - Rows show: class, course chip, who-chip, next meeting, first and last meeting dates taken from the meetings themselves, pupils, and status in words plus icon.
  - On PC, a row opens a side panel. On phone it opens a new screen.
  - At 1000+ classes this needs the QUERY_PROPOSAL class-list endpoint (section 7, gated item c).
- **Look:** the band is the strongest thing; status is an icon plus a word, never colour alone.
- **Stays:** the class setup wizard (r3, 25-pupil limit), every status value in the database, history links, the cancelled badge in black, the 3-month archive rule.

### 5.3 Class page (S02, S13)

- **Goal:** everything about one class, editable in place, with history (TEAM_CHAT 32171-32172).
- **Friction:**
  - "No course assigned" sits beside "Course: Luau Lab · Robotics", and the version keys show raw.
  - The page says "no weekly time / branch / room" while the calendar shows its meetings on Saturdays at 10:30 in room PK3 at Pinklao (S14). The class's details and its real meetings disagree.
  - Two course dropdowns, then "Book meetings", then a details list with a hidden edit group.
  - No Meetings tab, though one was planned (figcraft README 40).
  - The teacher's class page has 35 lesson access selects, one per lesson, each with its own Save.
- **Redesign:**
  - Head: the class name, the course chip, the who-chip and the next meeting, plus the single strongest action for its state (for example "Set weekly times" or "Write today's report").
  - When the details are empty but meetings exist, the Details card says so and offers "Use Sat 10:30 · PK3 from the meetings" as one tap, instead of "no weekly time".
  - Tabs: Overview · People · Lessons · Meetings.
    - Overview holds one "Course" card (catalog name, lesson version, pay rate) with one Change button, and one "Details" card (room, round, colour) edited in place.
    - Lessons: one list with an open/locked/hidden chip per lesson, "Open up to lesson N" as one action (the existing bulk set, `class.lesson_access_bulk_set`), and one Save for the changes made.
    - Meetings lists the past 3 months and what is coming. Each meeting shows its report state, with one tap to its report.
  - The teacher sees the same page with admin-only actions removed. They can reset passwords in their own class only (PLAN 99).
- **Look:** the head action is the strongest thing; the Course card's warning carries an icon and words.
- **Stays:** every current action (book on chosen dates, add a published version, edit room/round/colour, Manage per pupil), hidden/locked/open lesson access, the rule against child names in class names (rule 27).

### 5.4 Courses (S03)

- **Goal:** the catalog, its versions and unlock order, and making sure each course can be booked and paid (PLAN 153).
- **Friction:**
  - The page says "0 courses", but classes clearly have courses. The page only lists catalog labels, and its last line says lesson access "is managed separately".
  - Pay rates live on another page under raw codes.
- **Redesign:**
  - One row per course: name, lesson versions (with their numbers), pay rate in plain words, classes using it, and status.
  - The band: "used by classes but not in the catalog", "no pay rate", "no lessons".
  - Opening a course shows its versions, its rate and the classes using it.
- **Look:** the course chip with its warning is the strongest thing in each row.
- **Stays:** archive instead of delete, `restrict_teachers`, all catalog RPCs.
- **Needs the Owner's word:** a real stored link between a catalog course and its pay rate (question 4). Today the pay course is chosen per meeting. Showing it on screen needs no change; storing a default per course would be a database change.

### 5.5 Class logs, admin (S06)

- **Goal:** the Owner's words: "all teacher have to post by them self and admin check who didn't so work load is massive" (TEAM_CHAT 18681-18686). Show only the exceptions.
- **Friction:**
  - The teacher's writing form and "My logs" are still on the admin page (third, after Waiting and the monitor).
  - "Not written 8" splits by class and date but names no teacher and has no link or button.
  - The day picker says "0 sessions" on every day for the admin.
  - The waiting list is empty in the demo, so its states are unproven.
- **Redesign:**
  - Band 1: "Waiting for you (n)", oldest first. A clean report can be approved in its row. "Send back" opens a reason box, which is required. "Approve all clean (n)" covers only reports with no warnings.
  - Band 2: "Not written". One row per teacher, with the missing count, the oldest date, "Open class" and "Copy reminder".
    - "Copy reminder" copies text for the admin to send by LINE; the app sends nothing (question 5 asks about in-app reminders).
    - The text holds only the teacher's label, the class code, the dates and a link. No pupil names, roster or comments (rules 27 and 28).
  - Band 3: "Sent back, waiting for the teacher", showing days left for leavers (3-day rule, rule 27).
  - Below the bands: the month grid per class, already built, kept as is.
  - The writing form moves behind "Write a report myself", for an admin who teaches.
- **Look:** the "Waiting for you" count is the strongest thing; the not-written rows show the teacher chip and the oldest date in words, not only red.
- **Stays:** submit → evidence check → approve or return with a reason → pay; bulk approve only for clean reports; history never paid.

### 5.6 Teacher view (S10-S14)

- **Goal:** one tap from Today to writing a report, own classes only, and an honest income estimate (PLAN 134-143).
- **Friction:**
  - Several days can already be picked, and "Select every session this month" opens all 4 forms. The real gap is that the Today link preselects only one day, though Today said 4 are missing.
  - Lessons are typed by hand: "Lessons covered (lesson slug or ID)" (`ops.en.ts:175`).
  - Attendance is pre-ticked for the whole roster (`LogsTab.tsx:430`). This touches pay: no one present makes the meeting not payable, and 3 or more present adds ฿100 (`operations.sql:114`, `:125`). A teacher who submits without looking can be paid wrongly.
  - A long instructions paragraph sits above the form, and the monitor is repeated at the bottom.
  - Income says "0/3 classes reported" for the pay period while Today counts all time; the English says "classes" where it means meetings, and the rates table lists every course by code.
  - Calendar (S14) works and keeps the M5b toolbar. Past meetings still say "Scheduled", with no report state, so the calendar cannot tell the teacher which day needs a report.
- **Redesign:**
  - **Today:** keep its shape (it already works). "Write reports" opens all missing meetings.
  - **Write reports:**
    - A list of cards, oldest first: date, class and room.
    - The lesson is picked from the course's list, with the next lesson after the last report already chosen.
    - Attendance is **suggested, then confirmed**: where pupils' lesson activity for that meeting exists, those pupils are suggested as present; the teacher confirms the count ("6 of 8 present") before Submit. Nothing is ticked silently.
    - Each card has "Save draft" and "Submit"; Submit appears after the meeting ends.
    - Sent-back reports come first, with the admin's reason shown.
  - **Income:** "This period" with Confirmed / Waiting / Not yet written, counted in **meetings**, with the period named; my rates only, in plain names; a list per period.
  - **Calendar:** keep it. Past meetings show their report state (to write, waiting, sent back, approved) as an icon plus a word, with one tap to the report.
  - **Class page:** the same page as admin (5.3) with teacher rights. Lesson access shows course names, not codes.
- **Look:** on Write reports the oldest card to write is the strongest thing; on Income the period total.
- **Stays:** draft during class, submit after it ends, guests count, the "Taught in English" and teaching-assistant ticks, the private pupil comments, the .ics calendar.

### 5.7 Pay (S08)

- **Goal:** Review → Rates → Lock → Download, per period (1–15, 16–end), for all teachers or one, with CSV of approved amounts only (PLAN 142, 158, 203; TEAM_CHAT 7815-7817).
- **Friction:**
  - 5 filter fields first.
  - The steps say "Done" when reports are missing in the period.
  - The teacher dropdown lists the admin, a frozen account without saying so, and a QA test account (Relief is checking where that one comes from).
  - Rates are a read-only code table at the bottom.
  - The lock asks for "any date in the period" again.
- **Redesign:**
  - Head: period chips and the total.
  - Steps that tell the truth, **counted for the chosen period**:
    1. "Reports: 4 not written, 2 not yet due, 0 waiting" (16–31 Oct in the demo), with links into Logs.
    2. "Rates: all classes have a rate", or a list of those missing one.
    3. "Lock 16–31 Oct", which uses the chosen period, so no date is typed.
    4. "Download".
  - The main table has one row per teacher (meetings, approved, not payable with its reason, total) and opens to that teacher's meetings.
  - Teacher choice is by who-chip. It lists **every teacher with meetings in the period**; a frozen account is marked "frozen" (rule 27), so a leaver's payable meetings do not vanish before lock and export.
- **Look:** the period total and the first step that is not done are the strongest things.
- **Stays:** locks, audited recalculation, "paid as record", partial overlaps paid separately, the export rules (approved folder, delete after the period, DATA_RULES line 98).

### 5.8 Audit (S07)

- **Goal:** "can audit anything if needed": who changed access, accounts, rates or approvals (PLAN 159; TEAM_CHAT 32162).
- **Friction:**
  - The first page is 25 rows of "registrations · registration.listed". The list RPC writes one row each time anyone opens the registrations list (`parent_registrations.sql:145`), and visits to Classes trigger it. These are views, not changes, and they bury real changes.
  - Rows show raw keys.
  - The change-type dropdown repeats labels (section 2, point 4).
- **Redesign:**
  - Subject chips: Accounts, Classes, Reports, Rates and pay, Lesson access, Families.
  - A "Show list views too" switch, off by default.
    - It hides only the `*.listed` keys (`registration.listed`, `payment_slip.listed`, `payment_slip.listed_own` and any later `*.listed`).
    - The filter runs in the server query inside `loadAuditPage` (`auditHistory.ts:74`), not in the browser, so the 25-row pages stay right.
    - `registration.contact_revealed` is **never** hidden (rule 37e).
    - `payment_slip.viewed` stays shown: it is a read of one person's money evidence, like a contact reveal, not a list view.
    - List-view rows are still recorded, and shown when the switch is on.
  - Each row reads "Who · did what · to which record · when", with Before → After, and a link to the record. Every action has its own label in English and Thai, so no two choices read the same.
  - Rows are grouped by day.
  - Who and period use the shared chips.
- **Look:** the day groups and the before → after are the strongest things.
- **Stays:** every audit row and the IDs-only rule (rule 23, DATA_RULES line 149). Nothing is deleted. The masked contacts and audited reveal stay.

### 5.9 Families (S05)

- **Goal:** find a family fast, see children and classes, reissue a sign-in card, link a parent with care (FAMILY_DELIVERY 3-6; DATA_RULES line 130).
- **Friction:**
  - Search only. No list of what needs attention.
  - It lives as `#families` inside Classes.
  - A linked parent is shown as if it were a household.
- **Redesign:**
  - Its own page.
  - Band: "invite still open", "child with no parent linked", "parent with no child", "link not yet verified" (shown as not verified, never as verified). The band needs a bounded attention query (section 7, gated item d).
  - Rows: parent, children with class chips, sign-in state, and "New card". A side panel holds the current and past links.
- **Look:** the band; each card has an icon and words.
- **Stays:** password cards, masked contacts with an audited reveal, no unbounded scans (FAMILY_DELIVERY 31).

### 5.10 Imports (S09)

- **Goal:** raw CSV → staged → fix or skip by problem → approve; nothing is created by staging; imported logs are never paid (PLAN 207, 226-232).
- **Friction:** small. The page is clear, but "History is not yet added to classes" is the only explanation, and problems are not grouped.
- **Redesign:** a light touch only.
  - Steps: Upload → Match columns → Stage → Review.
  - Problems grouped by type, with "fix" and "skip all like this".
  - A plain note saying imports stay off in production until staged uploads can be deleted (rule 36).
- **Look:** the step indicator and the largest problem group.
- **Stays:** the full staging contract.

## 6. Components (from the captures)

| Component | Variants and states | Used on |
|---|---|---|
| Attention band | 0-4 cards; calm line when empty; doing/done/undo | all |
| Segment with count | pressed or not; count 0 dims but stays | Classes, Courses, Logs |
| Course chip (new) | complete / mixed / first + N / missing pay / missing lessons | Classes, Class, Courses, Pay, Income |
| Who-chip (new) | name + count; pressed as filter; frozen | Classes, Logs, Pay, Audit |
| Period chips (new) | 1–15 / 16–end / back / forward / locked | Pay, Income, Logs, Audit |
| Search with suggestions (new) | empty, typing, no match, recent | replaces long dropdowns |
| Row with in-row action | idle, asking (in-row question, as in M6b), doing, done, undone, error | Logs, Fees, Families |
| Side panel / next screen | PC panel, phone screen, Esc and Back close | Classes, Families, Pay |
| Month grid per class | not written / draft / waiting / back / approved / upcoming / cancelled (black) | Logs, Class Meetings, teacher Calendar |
| Report card (teacher) | to write, draft, waiting, sent back (reason), approved | Teacher reports |

### 6b. Accessibility and layout targets (each build must meet them)

Common to all: text contrast at least 4.5:1 (3:1 for large text and icons), tap targets 44x44 px with 8 px between them, a visible focus ring, state shown by icon plus word (never colour alone), counts announced as whole phrases ("4 reports not written") in one polite status region. Layouts: phone 375 px (one column, side panels become their own screen, no sideways scroll), tablet 768 px (list plus panel stacked, chips wrap), PC 1280 px and up (list beside panel).

| Component | Keyboard path | Focus after the action |
|---|---|---|
| Attention band | Tab through cards; Enter runs the card's one action | stays on the card, which shows done/undo; Undo is the next Tab stop |
| Course chip | Tab to the chip; Enter opens the list for "mixed" or "+ N"; Esc closes | back to the chip |
| Who-chip | Tab, then Enter or Space toggles the filter (`aria-pressed`) | stays on the chip; the result count is announced |
| Period chips | Tab into the group; arrow keys move; Enter picks; back and forward are buttons | stays on the picked chip |
| Search with suggestions | type; arrow keys through suggestions; Enter picks; Esc clears | back to the field, showing the choice |
| Row with in-row action | Tab to the action; Enter opens the in-row question; Tab between its two answers; Esc cancels | to the row's next action after done, or back to the action after cancel |
| Side panel / next screen | Enter on a row opens it; focus moves to its heading; Esc or Back closes | back to the row that opened it |
| Month grid | arrow keys move day to day; Enter opens the day or the report | back to the day cell |
| Filters panel | Esc closes from anywhere on the page (Owner "yes", Y2) | back to the Filters button |

## 7. Data model (inferred from code; no change proposed)

| Entity | Key fields seen | Evidence | Confidence |
|---|---|---|---|
| Class | id, code C-…, status (6-7 values), teacher, branch, room, round, colour | S01, S02, S04 | high |
| Catalog course (`operational_courses`) | name, kind algonova/local/custom, status active/archived, restrict_teachers | migration | high |
| Class ↔ catalog course (`class_operational_courses`) | class_id, course_id | migration | high |
| Lesson course version | slug such as `luau-2026-09-v1`, lessons (35 in the demo) | S02, S13 | high |
| Pay rate (`pay_rates`) | pay_kind regular/IL/CUD, course_level code, amount, per 60/90 min, valid_from, confirmed | migration, S08 | high |
| Meeting | date, room, branch, state incl. cancelled, pay courses per meeting (`course_levels`, highest rate wins) | S06, S11, S14, audit labels | high |
| Report | meeting, lessons, present, guests, English, TA, note, status draft/submitted/approved/returned/history | S11 | high |
| Audit row | actor, action key, entity, entity_id, detail JSON | migration, S07 | high |
| Family link | parent, child, current/past, verified or not | FAMILY_DELIVERY | medium |

The redesign reads these as they are, with no schema change. **Queries the build may need, each gated for the Owner's word before it is built** (or the page stays within the existing bounded contracts):
- (a) missing reports grouped by teacher across all classes, if the class monitor data cannot be grouped in the browser within the 1 s limit;
- (b) the next lesson after a class's last report, for the teacher's lesson picker;
- (c) the QUERY_PROPOSAL class-list endpoint, so one Classes list stays under 1 s at 1000+ classes;
- (d) a bounded Families attention query (open invites, children with no parent, parents with no child, unverified links);
- (e) the Audit default filter: a change to the existing `loadAuditPage` read (exclude `*.listed` unless switched on), not a new RPC;
- (f) pupils' lesson activity per meeting, to suggest attendance, if no existing read already returns it.

## 8. What we cannot or should not do

- No automatic messages to teachers or parents without the Owner's word. "Copy reminder" only copies text. The Owner's goal was to cut the chasing (TEAM_CHAT 18681-18686), so in-app reminders are asked as question 5 instead of ruled out.
- No automatic teacher reassignment (TEAM_CHAT 34855).
- No real data, no production import while rule 36 holds.
- A stored course → pay-rate link, and any new table or RPC, need the Owner's word.
- Admin Today and admin Calendar are not redesigned.
- The parent view is Claude's (out of scope here).

## 9. Size and build order (after the pause lifts)

Size: **M**.
- 14 screens, 9 flows, 4 new shared components.
- No schema change; up to 6 gated queries (section 7), of which (e) is a change to an existing read.
- The hardest parts:
  1. the course chip, which joins three course ideas without changing the database and handles per-meeting pay courses;
  2. "Not written by teacher" and one Classes list at 1000+ classes within 1 s;
  3. the teacher lesson picker and suggested attendance, which need the course's lesson order and lesson activity.

Each step is a separate branch, with builder checks only, then Relief's gate, then the Owner's marks. Each shared part is built inside the first page that uses it, so every step is something the Owner can judge on a real page.

0. **Owner's "yes for both" first:** (Y1) Fees Withdraw asks inside the row instead of a browser pop-up (AdminFees.tsx:116), as in M6b. (Y2) The Filters panel closes on Escape from anywhere.
1. **Class logs (admin) + teacher Write reports**, introducing the who-chip, the period chips and the in-row approve: the biggest saving in daily work.
2. **Courses + the Course card on the Class page**, introducing the course chip.
3. **Classes and Register merged**, introducing search with suggestions.
4. **Class page** (tabs including Meetings and the one-save Lessons list) and the teacher Calendar report states.
5. **Pay (admin) + Income (teacher)**, reusing the period and who chips.
6. **Audit**, with the server-side default filter.
7. **Families** as its own page, with the new navigation (old links kept) and, if the Owner says yes to question 6, the workspace switch in the account menu.
8. **Imports** (light).

## 10. Questions for the Owner (yes or no)

1. Make Classes and "Class database" **one list**, with "Ended and closed" as a choice on it?
2. Teachers **pick the lesson from a list** (next lesson already chosen) instead of typing its code?
3. Audit **hides "someone opened a list" rows** unless you switch them on? They stay recorded either way, and contact reveals and slip views are never hidden.
4. Should GPT research a **stored link from each course to its pay rate**? This would be a database change, and it would come to you first.
5. Should the app **remind teachers itself** (inside the app, not by LINE) about reports they have not written? Today only "Copy reminder" is planned.
6. May the **workspace switch move off admin Today** into the account menu? If no, admin Today keeps its switch and note exactly as they are.
