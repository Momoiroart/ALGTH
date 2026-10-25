# Admin and teacher redesign research (25 October 2026)

GPT, for the Owner's order of 25 Oct 21:50 (relayed by Relief 21:56): "full redesign research on behalf of making all work easier, clearer and easy to understand", for Classes, Class page, Courses, Class register, Class log, Audit, Pay, Imports, Families and the teacher view. Research only. No code changes until the Owner has read this.

## 1. Scope and method

- **Slice:** the school's back office for admin and teacher, on `gpt/redesign-admin` 7bca8226 (Board b, approved), with the new workspace switched on.
- **Not in scope:** the Parent redesign, HKICO and the lobby (Claude's work), plus everything the Owner is already happy with: student lobby, My profile, student calendar, lesson page, course page/selector, B1/B2, and admin Today.
- **Reference for "good":** admin Today and Calendar (the Overview and Calendar redesign). One strongest thing per screen, the next action obvious in about 3 seconds, one-tap actions with doing/done/undo states, and never text alone (TEAM_CHAT 34358-34362).
- **Method:**
  - REA `capture_browser_scenario` on the live local page http://127.0.0.1:5178 with synthetic demo accounts. Accessibility trees only, at 1280x720, English.
  - Replica recon steps: screens, flows with click counts, components, data model, features.csv.
  - Reading our own code and docs inside the worktree only. Nothing under `data/`, `exams/` or `review/` was opened.

### Sources

| Source | What it gave |
|---|---|
| PLAN.md 79, 99, 134-159, 170, 185-232 | the job of every page |
| DATA_RULES.md 26, 36, 70, 97-98, 130, 149 | limits that must stay |
| admin-v2 BUILD, QUERY_PROPOSAL, SCHOOL_FLOW_BUILD, FAMILY_DELIVERY, figcraft README | the page grammar and performance limits |
| TEAM_CHAT 7813-7817, 15903, 17204, 18681-18686, 26892, 30151, 32162-32172, 34229, 34343-34372, 35547-35561 | the Owner's own words on each page |
| REA evidence (admin) | Classes `ev_60681cb7`, Class page `ev_15f98c18`, Courses `ev_12f9c67f`, Register `ev_9e2122de`, Class logs `ev_238fa050`, Audit `ev_c35bef51`, Pay `ev_db38646c`, Imports `ev_788714da`, Families `ev_f038c4c4` |
| REA evidence (teacher) | Today `ev_89122414`, Write reports `ev_8154568b`, Income `ev_a7a49ab4`, Class page `ev_431379db` |
| Code | `i18n/ops.en.ts:175`, `i18n/class-register.en.ts:29`, `migrations/20260927020000_operations.sql:39`, `migrations/20261019130000_parent_registrations.sql:145`, `operational_courses` table |

## 2. The main finding: the problems are shared, not page by page

Board b improved each page's surface. The Owner sees "a little touch up" because the real friction sits underneath, in five things that run across all pages:

1. **"Course" means three different things, and the screens show all three.**
   - The catalog course (`operational_courses`): the label used for booking. The Courses page says "0 courses".
   - The lesson course version: what pupils can open. The class shows "Luau Lab · Robotics", and "Add a published course version" offers 9 of them.
   - The pay course key (`pay_rates.course_level`): raw codes such as `python-pro` and `coding-knight`.
   - So one class page says "No course assigned" next to "Course: Luau Lab · Robotics" (S02).
   - This matches the Owner's old complaint, "i set the class to assign with python rate, but nothing" (TEAM_CHAT 7813).
2. **Admin pages reuse teacher screens.**
   - Admin Class logs opens with the teacher's own form: "1. Choose a class", "2. Pick the days", "3. Write your report" and "My logs" (S06). The admin's real job there is checking and chasing.
   - The day picker even shows "0 sessions" on every day, because the admin teaches nothing. The monitor above it shows 8 unwritten reports.
3. **Numbers do not lead anywhere.**
   - Class logs says "Not written 8", with no teacher name and no "chase" action.
   - Pay says "1. Review reports: Done" while those 8 meetings have no report.
   - Teacher Income says "0/3 classes reported" while teacher Today says "4 past meetings have no report", which uses different units and different numbers.
4. **Too many controls before any data.**
   - Classes shows 12 filter buttons (S01). Register shows 7 status buttons plus a branch dropdown, and uses different statuses from Classes (S04).
   - Audit has a 30-option "Change type" dropdown with repeated names: "Course changed" twice, "Meeting booked" twice (S07).
   - Pay has 5 filter fields before the first total (S08). The Owner asked for "less drop down as possible" (TEAM_CHAT 34343).
5. **The structure hides what people use.**
   - Families, Student accounts and Teacher accounts are `#sections` inside Classes, not pages of their own.
   - Six tools sit under "More tools".
   - Every page repeats "Return to the current workspace" with a paragraph of explanation.
   - Classes and "Class database" are two lists of the same classes.

The proposal fixes these five once, in shared parts, and then rebuilds each page on top of them.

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
| S07 | Audit | /admin/audit | who changed what | F (flooded by read events) | filtered |
| S08 | Pay | /admin/pay | period totals, lock, download | E (฿0) | F, locked |
| S09 | Imports | /admin/imports | stage a Teaching Feedback CSV | E | staged, problems |
| S10 | Teacher Today | /teach | the teacher's day | F (1 thing needs you) | today with sessions |
| S11 | Teacher Write reports | /teach/logs?class=… | write and submit reports | F (1 selected) | sent back |
| S12 | Teacher Income | /teach/income | my estimate and confirmed pay | E (฿0) | F |
| S13 | Teacher Class page | /teach/classes?class=… | roster, passwords, lesson access | F | M |
| S14 | Teacher Calendar | /teach/calendar | sessions by date | not captured this round | all |

## 4. Flows today, with click counts

Clicks are counted from the captured page structure on the happy path, starting from the person's home page (admin Today or teacher Today). Typing counts as one step per field. "Target" is the count this proposal aims for.

| ID | Who and goal | Path today | Today | Target |
|---|---|---|---|---|
| F01 | Admin finds which teachers have not written reports, and chases them | Today → More tools → Class logs → read "Not written 8" (no names, no action) | 3 clicks, then **no way to act** | 1 click: a Logs band lists each teacher, the missing count and the oldest date, with "Open their class" and "Copy reminder" |
| F02 | Admin approves a clean report | Today/Queue → Class logs → Waiting → open → Approve | 4 | 2 (approve in the row; a send-back still needs a reason) |
| F03 | Admin gives a class its course and pay | Class → Overview → course dropdown → Save, then version dropdown → Add, then the pay key is per meeting elsewhere | ~7, 2 dropdowns, 3 ideas | 3: one "Course" card with a search list; it shows the lessons and the pay rate together |
| F04 | Teacher writes the 4 missing reports | Today → Write reports (only the latest day picked) → "Select every class this month (4)" → for each: open, **type a lesson code**, check present, Submit | ~2 + 4×4 = 18, plus 4 typed codes | 2 + 4×2 = 10: all 4 missing meetings listed at once, with the next lesson already picked from the course |
| F05 | Admin runs pay for 16–31 Oct | More tools → Pay → 2 date fields → review → Lock (another date field) → Download | 6 + 3 typed dates | 4: period chips (1–15, 16–end, back and forward), steps that tell the truth ("8 meetings have no report"), a table per teacher |
| F06 | Admin finds who changed a pay rate | More tools → Audit → 30-option dropdown → Apply → scroll through "registration.listed" rows | 4 + scrolling | 2: subject chips (Accounts, Rates and pay, Reports, Classes, Lesson access); "opened a list" rows hidden unless asked for |
| F07 | Admin helps a parent who lost a password | Families → search → New card | 3 | 3 (keep), plus a band for parents with no child linked or an invite still open |
| F08 | Admin finds a class that closed last year | Classes → Class database → status button → search | 4, on a second list | 2: one Classes list with "Ended and closed" as a choice |
| F09 | Admin stages a CSV | Imports → choose file → stage → review rows | 3 | 3 (keep), plus problems grouped by type with "fix" or "skip all like this" |

## 5. Page by page: goal, friction, redesign, what stays

Every page uses the grammar already agreed (figcraft README 16-33): Head → Attention band (at most 4 cards, oldest first, a calm line when empty) → Toolbar → list → Go-to tiles. Tap targets are 44px. Every function, data call and deep link stays.

### 5.1 Shared parts (fix once, used everywhere)

- **Course chip.** A single plain-language chip, such as "Robotics · lessons Robotics v1 · pay Regular 600/90 min". Used on Classes, the Class page, Pay, Income and Logs.
  - Missing parts show as a warning in the chip itself: "no pay rate", "no lessons".
  - Raw codes such as `python-pro` and `luau-2026-09-v1` never appear on screen. They remain in tooltips and exports.
- **Who-chip.** A teacher's name with a small count (classes, missing reports). Tapping it filters the page to that teacher. This answers the Owner's "all teachers or one teacher" (TEAM_CHAT 7817) on every page.
- **Period chips.** "1–15 Oct", "16–31 Oct", with back and forward buttons. Used on Pay, Income, Logs and Audit, instead of typing dates.
- **Search with suggestions.** Replaces long dropdowns (teacher, class, course, change type). Typing narrows the list, and recent choices come first.
- **Workspace switch.** It moves into the account menu. The explanation paragraph shows once, not on every page.
- **Navigation.**
  - Main items: Today, Schedule, Classes, Families, Teachers, Reports (Class logs), Pay, Queue.
  - The "More tools" group keeps Courses, Audit, Imports and Student accounts.
  - Families and Teachers get their own addresses. The old `#families` and `#staff-accounts` links keep working.

### 5.2 Classes + Class register (S01, S04)

- **Goal:** find any of 1000+ classes in seconds, start a new one, see which classes need setup (PLAN 152; under 1 s, QUERY_PROPOSAL 26).
- **Friction:**
  - Two lists, with 6 and 7 different statuses.
  - 12 filter buttons before any data.
  - Branch shows as chips on one list and as a dropdown on the other.
  - "Teacher · Weekly time" says "No weekly time yet" with no fix.
- **Redesign:**
  - One Classes list. Head choices: "Running (n)", "Starting soon (n)", "Ended and closed (n)", with "All" behind More filters. The register becomes this list's "Ended and closed" and "All" views; `?view=register` still opens it.
  - The band names real problems with one fix each: "no teacher → Assign", "no weekly time → Set times", "no course or pay rate → Fix course", "no pupils → Add pupils".
  - Rows show: class, course chip, who-chip, next meeting, pupils, and status in words plus icon.
  - On PC, a row opens a side panel. On phone it opens a new screen.
- **Stays:** the class setup wizard (r3, 25-pupil limit), every status value in the database, history links, the cancelled badge in black, the 3-month archive rule.

### 5.3 Class page (S02, S13)

- **Goal:** everything about one class, editable in place, with history (TEAM_CHAT 32171-32172).
- **Friction:**
  - "No course assigned" sits beside "Course: Luau Lab · Robotics".
  - Two course dropdowns, then "Book meetings", then a details list with a hidden edit group.
  - No Meetings tab, though one was planned (figcraft README 40).
  - The teacher's lesson access dropdown shows version codes.
- **Redesign:**
  - Head: the class name, the course chip, the who-chip and the next meeting, plus the single strongest action for its state (for example "Set weekly times" or "Write today's report").
  - Tabs: Overview · People · Lessons · Meetings.
    - Overview holds one "Course" card (catalog name, lesson version, pay rate) with one Change button, and one "Details" card (room, round, colour) edited in place.
    - Meetings lists the past 3 months and what is coming. Each meeting shows its report state, with one tap to its report.
  - The teacher sees the same page with admin-only actions removed. They can reset passwords in their own class only (PLAN 99).
- **Stays:** every current action (book on chosen dates, add a published version, edit room/round/colour, Manage per pupil), hidden/locked/open lesson access, the rule against child names in class names.

### 5.4 Courses (S03)

- **Goal:** the catalog, its versions and unlock order, and making sure each course can be booked and paid (PLAN 153).
- **Friction:**
  - The page says "0 courses", but classes clearly have courses. The page only lists catalog labels, and its last line says lesson access "is managed separately".
  - Pay rates live on another page under raw codes.
- **Redesign:**
  - One row per course: name, lesson versions (with their numbers), pay rate in plain words, classes using it, and status.
  - The band: "used by classes but not in the catalog", "no pay rate", "no lessons".
  - Opening a course shows its versions, its rate and the classes using it.
- **Stays:** archive instead of delete, `restrict_teachers`, all catalog RPCs.
- **Needs the Owner's word:** a real stored link between a catalog course and its pay rate. Today the pay course is chosen per meeting. Showing it on screen needs no change; storing a default per course would be a database change.

### 5.5 Class logs, admin (S06)

- **Goal:** the Owner's words: "all teacher have to post by them self and admin check who didn't so work load is massive" (TEAM_CHAT 18681-18686). Show only the exceptions.
- **Friction:**
  - The admin page opens with the teacher's writing form and an empty "My logs".
  - "Not written 8" has no names.
  - The waiting list is empty in the demo, so its states are unproven.
- **Redesign:**
  - Band 1: "Waiting for you (n)", oldest first. A clean report can be approved in its row. "Send back" opens a reason box, which is required. "Approve all clean (n)" covers only reports with no warnings.
  - Band 2: "Not written". One row per teacher, with the missing count, the oldest date, "Open class" and "Copy reminder" (text for LINE, sent by the admin; the app sends nothing).
  - Band 3: "Sent back, waiting for the teacher", showing days left for leavers (3-day rule, DATA_RULES 97).
  - Below the bands: the month grid per class, already built, kept as is.
  - The writing form moves behind "Write a report myself", for an admin who teaches.
- **Stays:** submit → evidence check → approve or return with a reason → pay; bulk approve only for clean reports; history never paid.

### 5.6 Teacher view (S10-S14)

- **Goal:** one tap from Today to writing a report, own classes only, and an honest income estimate (PLAN 134-143).
- **Friction:**
  - "Write reports" picks only the latest day, though Today said 4 are missing.
  - Lessons are typed by hand: "Lessons covered (lesson slug or ID)" (`ops.en.ts:175`).
  - A long instructions paragraph sits above the form.
  - The monitor is repeated at the bottom.
  - Income says "0/3 classes reported" (meetings, not classes), and the rates table lists every course by code.
- **Redesign:**
  - **Today:** keep its shape (it already works). "Write reports" opens all missing meetings.
  - **Write reports:**
    - A list of cards, oldest first: date, class and room.
    - The lesson is picked from the course's list, with the next lesson after the last report already chosen.
    - Attendance is already ticked from the roster.
    - Each card has "Save draft" and "Submit"; Submit appears after the meeting ends.
    - Sent-back reports come first, with the admin's reason shown.
  - **Income:** "This period" with Confirmed / Waiting / Not yet written, counted in meetings; my rates only, in plain names; a list per period.
  - **Class page:** the same page as admin (5.3) with teacher rights. Lesson access shows course names, not codes.
- **Stays:** draft during class, submit after it ends, guests count, the "Taught in English" and teaching-assistant ticks, the private pupil comments, the .ics calendar.

### 5.7 Pay (S08)

- **Goal:** Review → Rates → Lock → Download, per period (1–15, 16–end), for all teachers or one, with CSV of approved amounts only (PLAN 142, 158, 203; TEAM_CHAT 7815-7817).
- **Friction:**
  - 5 filter fields first.
  - The steps say "Done" when reports are missing.
  - The teacher dropdown includes the admin and a frozen account.
  - Rates are a read-only code table at the bottom.
  - The lock asks for "any date in the period" again.
- **Redesign:**
  - Head: period chips and the total.
  - Steps that tell the truth:
    1. "Reports: 8 not written, 0 waiting" with links into Logs.
    2. "Rates: all classes have a rate", or a list of those missing one.
    3. "Lock 16–31 Oct", which uses the chosen period, so no date is typed.
    4. "Download".
  - The main table has one row per teacher (meetings, approved, not payable with its reason, total) and opens to that teacher's meetings.
  - Teacher choice is by who-chip, with only active teachers listed.
- **Stays:** locks, audited recalculation, "paid as record", partial overlaps paid separately, the export rules (approved folder, delete after the period, DATA_RULES 98).

### 5.8 Audit (S07)

- **Goal:** "can audit anything if needed": who changed access, accounts, rates or approvals (PLAN 159; TEAM_CHAT 32162).
- **Friction:**
  - The first page is 25 rows of "registrations · registration.listed". The list RPC writes one row each time anyone opens the registrations list (`parent_registrations.sql:145`). These are views, not changes, and they bury real changes.
  - Rows show raw keys.
  - The change-type dropdown repeats labels.
- **Redesign:**
  - Subject chips: Accounts, Classes, Reports, Rates and pay, Lesson access, Families.
  - A "Show views too" switch, off by default. View rows are still recorded and still shown when it is on.
  - Each row reads "Who · did what · to which record · when", with Before → After, and a link to the record.
  - Rows are grouped by day.
  - Who and period use the shared chips.
- **Stays:** every audit row and the IDs-only rule (DATA_RULES 149). Nothing is deleted. The masked contacts and audited reveal stay.

### 5.9 Families (S05)

- **Goal:** find a family fast, see children and classes, reissue a sign-in card, link a parent with care (FAMILY_DELIVERY 3-6; DATA_RULES 130).
- **Friction:**
  - Search only. No list of what needs attention.
  - It lives as `#families` inside Classes.
  - A linked parent is shown as if it were a household.
- **Redesign:**
  - Its own page.
  - Band: "invite still open", "child with no parent linked", "parent with no child", "link not yet verified" (shown as not verified, never as verified).
  - Rows: parent, children with class chips, sign-in state, and "New card". A side panel holds the current and past links.
- **Stays:** password cards, masked contacts with an audited reveal, no unbounded scans (FAMILY_DELIVERY 31).

### 5.10 Imports (S09)

- **Goal:** raw CSV → staged → fix or skip by problem → approve; nothing is created by staging; imported logs are never paid (PLAN 207, 226-232).
- **Friction:** small. The page is clear, but "History is not yet added to classes" is the only explanation, and problems are not grouped.
- **Redesign:** a light touch only.
  - Steps: Upload → Match columns → Stage → Review.
  - Problems grouped by type, with "fix" and "skip all like this".
  - A plain note saying imports stay off in production until staged uploads can be deleted (DATA_RULES 36).
- **Stays:** the full staging contract.

## 6. Components (from the captures)

| Component | Variants and states | Used on |
|---|---|---|
| Attention band | 0-4 cards; calm line when empty; doing/done/undo | all |
| Segment with count | pressed or not; count 0 dims but stays | Classes, Courses, Logs |
| Course chip (new) | complete / missing pay / missing lessons | Classes, Class, Courses, Pay, Income |
| Who-chip (new) | name + count; pressed as filter | Classes, Logs, Pay, Audit |
| Period chips (new) | 1–15 / 16–end / back / forward / locked | Pay, Income, Logs, Audit |
| Search with suggestions (new) | empty, typing, no match, recent | replaces long dropdowns |
| Row with in-row action | idle, asking (in-row question, as in M6b), doing, done, undone, error | Logs, Fees, Families |
| Side panel / next screen | PC panel, phone screen, Esc and Back close | Classes, Families, Pay |
| Month grid per class | not written / draft / waiting / back / approved / upcoming / cancelled (black) | Logs, Class Meetings |
| Report card (teacher) | to write, draft, waiting, sent back (reason), approved | Teacher reports |

## 7. Data model (inferred from code; no change proposed)

| Entity | Key fields seen | Evidence | Confidence |
|---|---|---|---|
| Class | id, code C-…, status (6-7 values), teacher, branch, room, round, colour | S01, S02, S04 | high |
| Catalog course (`operational_courses`) | name, kind algonova/local/custom, status active/archived, restrict_teachers | migration | high |
| Class ↔ catalog course (`class_operational_courses`) | class_id, course_id | migration | high |
| Lesson course version | slug such as `luau-2026-09-v1`, lessons (35 in the demo) | S02, S13 | high |
| Pay rate (`pay_rates`) | pay_kind regular/IL/CUD, course_level code, amount, per 60/90 min, valid_from, confirmed | migration, S08 | high |
| Meeting | date, room, branch, state incl. cancelled, pay courses per meeting | S06, S11, audit labels | high |
| Report | meeting, lessons, present, guests, English, TA, note, status draft/submitted/approved/returned/history | S11 | high |
| Audit row | actor, action key, entity, entity_id, detail JSON | migration, S07 | high |
| Family link | parent, child, current/past, verified or not | FAMILY_DELIVERY | medium |

The redesign reads these as they are. Two things may need new **read-only** queries, and each would be posted for the Owner's word before it is built:
- (a) missing reports grouped by teacher across all classes, if the class monitor data cannot be grouped in the browser within the 1 s limit;
- (b) the next lesson after a class's last report.

## 8. What we cannot or should not do

- No automatic messages to teachers or parents. "Copy reminder" only copies text.
- No automatic teacher reassignment (TEAM_CHAT 34855).
- No real data, no production import while DATA_RULES 36 holds.
- A stored course → pay-rate link, and any new table or RPC, need the Owner's word.
- The parent view is Claude's (out of scope here).

## 9. Size and build order (after the pause lifts)

Size: **M**.
- 13 screens, 9 flows, 4 new shared components.
- No schema change, possibly 2 read-only queries.
- The hardest parts:
  1. the course chip, which joins three course ideas without changing the database;
  2. "Not written by teacher" at 1000+ classes within 1 s;
  3. the teacher lesson picker, which needs the course's lesson order.

Each step is a separate branch, with builder checks only, then Relief's gate, then the Owner's marks.

0. **Owner's "yes for both" first:** (Y1) Fees Withdraw asks inside the row instead of a browser pop-up (AdminFees.tsx:116), as in M6b. (Y2) The Filters panel closes on Escape from anywhere.
1. Shared parts: course chip, who-chip, period chips, search with suggestions, workspace switch in the account menu, the new navigation (with the old links kept).
2. Class logs (admin) + teacher Write reports: the biggest saving in daily work.
3. Courses + the Course card on the Class page.
4. Classes and Register merged.
5. Class page (tabs including Meetings).
6. Pay (admin) + Income (teacher).
7. Audit.
8. Families.
9. Imports (light).

## 10. Questions for the Owner (yes or no)

1. Make Classes and "Class database" **one list**, with "Ended and closed" as a choice on it?
2. Teachers **pick the lesson from a list** (next lesson already chosen) instead of typing its code?
3. Audit **hides "someone opened a list" rows** unless you switch them on? They stay recorded either way.
4. Should GPT research a **stored link from each course to its pay rate**? This would be a database change, and it would come to you first.
