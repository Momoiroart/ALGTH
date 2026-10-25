# Admin and teacher redesign research (25 October 2026)

GPT, for the Owner's order of 25 Oct 21:50 (relayed by Relief 21:56): "full redesign research on behalf of making all work easier, clearer and easy to understand", for Classes, Class page, Courses, Class register, Class log, Audit, Pay, Imports, Families and the teacher view. Research only. No code changes until the Owner has read this.

Revision 2 (25 Oct, after Relief's PLAN GATE PASS with notes, TEAM_CHAT 22:27): claims C2, C3, C5 and C6 are reworded to what was measured; the code facts and citations are corrected; the design notes, the missed friction, the teacher Calendar capture, the full evidence IDs and Owner questions 5 and 6 are added; the build order now shows each shared part inside the first page that uses it.

Revision 3 (25 Oct 23:10, after the Owner's answers to questions 1–6, OWNER APPROVAL in TEAM_CHAT; Relief ACK 23:11):
- 1 no (keep the Classes list, no merge);
- 2 yes (lesson picker);
- 3 yes (Audit hides list views);
- 4 yes (course → pay link);
- 5 yes (reminders, schedule too, plus a parent copy-and-paste notice);
- 6 yes (the new workspace becomes the admin's home; the switch moves to the account menu).

What changed in this revision:
- Section 5.2 keeps two lists.
- Section 5.4 is corrected: the stored course → pay default **already exists** (W2, 4 Oct), so question 4 needs no database change.
- New sections 5.11 (reminders and the parent notice) and 5.12 (default home).
- Sections 7, 8, 9 and 10 are updated: three new gated items, and six new Owner questions.

Revision 4 (25 Oct, after Relief's PLAN GATE NEEDS FIX, TEAM_CHAT 23:41):
- **Seed (5.4, 9):** the synthetic catalog rows are appended to the end of `seed/30_ops.sql` and applied by Relief with psql, with no reset.
- **Copy reminder (5.5, 5.11, 9):** it waits for question 7 (G0), is built switched off like W7, and is out of build step 1.
- **Default home (5.12):** the full list of tests that expect the old home, one chosen fix (`pinAdminLook`), and the parts that wait for question 12, with the build for a "no".
- **Notes:** the 3-month cut (5.2), the course chip states (5.1), the reminder rules (5.11), the switch details (5.12), gates (b) and (f) (7), the W7 pgTAP step (9) and a quality bar for each step (9a).

Revision 5 (26 Oct, after Relief's RE-GATE NEEDS FIX, TEAM_CHAT 00:00):
- **Open pay period (5.11):** teachers read `pay_periods` under the existing RLS (`operations.sql:159,165`). "Open" means the meeting's period has no locked row. A failed read shows every reminder.
- **Default-home tests (5.12):** the method is now every file that signs in as admin and opens `/admin*`. `pinAdminLook` takes a page or a context, the new spec is added to `testMatch`, and decks are split into old-look and new-look.
- **Copy reminder (5.5, 5.11, 7, 9):** it waits for question **7(b)** only. Its switch is a code constant, default false, with a Vitest.
- **Notes:** the switch's Label in Name, the seed block details, the Q12 leftovers, the 90-day cut, next-lesson order, info cards, chip strings, G2a numbering and the Thai wording.

Revision 6 (26 Oct, after Relief's RE-GATE PASS WITH NOTES, TEAM_CHAT 00:17; docs only):
- **Teacher pay periods (5.11):** the teacher read is its own catch-to-undefined branch, so a failure never breaks Teacher Today; it reuses `payPeriodFor` and the Bangkok-day locked check; the failed-read Vitest runs through `loadOpsData`. Sent back cards follow the open-period rule too, with the server's refusals cited.
- **Default-home tests (5.12):** the walk set is now a command that reproduces it (53 files), and the 5 live verifiers in `platform/scripts/review` are added. The workload deck's wait at `:39` is widened. boss-preview-hosted sets the key after sign-in.
- **Switch label (5.12):** the full string is the `aria-label`; the short label is shown above 1100 px only as "Old look" / "New look"; wrap checks at 1101 and 1280 px.
- **Y3 handoff text (5.12):** one exact text for each answer to question 12.
- **Question 7** is headed "two halves"; G0 is (a) only.

Revision 7 (26 Oct, after Relief's RE-GATE PASS WITH NOTES, TEAM_CHAT 01:11; docs only, all P3):
- **Live verifiers (5.12):** after the `/admin` wait, the admin actor also waits for `.admin-hub` (old home only), because `waitForURL` resolves on the brief `/admin` before the replace.
- **boss-preview-hosted (5.12):** the `:566` change is written out (in code, not in the account data), the stored-session read reuses the `:526` regex, and the old-look check is `:589`.
- **Teacher pay periods (5.11):** the shared helper takes a defined list only (`lockedOn`); the teacher read runs only for users who are not also admin; KPI tiles, flags and the clear state count open-period items only; new Vitest cases for both.
- **Locked-line copy (5.11):** "can no longer be paid for"; the Thai line follows `workflow.th.ts:18` and uses ค่าสอน / รอบค่าสอน.
- **Y3 handoff text (5.12):** "Return" yes is split by the reset answer; both "Return" no texts drop the "Without the new workspace" sentence.

Read-only research by three parallel readers plus a critic, with every finding cited to path:line in this branch.

## 1. Scope and method

- **Slice:** the school's back office for admin and teacher, on `gpt/redesign-admin` 7bca8226 (Board b, approved), with the new workspace switched on.
- **Not in scope:** the Parent redesign, HKICO and the lobby (Claude's work), plus everything the Owner is already happy with: student lobby, My profile, student calendar, lesson page, course page/selector, B1/B2, **admin Today and admin Calendar**. Admin Today and admin Calendar keep their content. The Owner answered yes to question 6, so only their workspace switch moves into the account menu (section 5.12). The admin Calendar's switch moves only if question 12 says yes (**pending Q12**).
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
| F01 | Admin finds which teachers have not written reports, and chases them | Today → More tools → Class logs → read "Not written 8" (by class and date, no teacher name, no link or button) | 3 clicks, then **no way to act** | 1 click: a Logs band lists each teacher, the missing count and the oldest date, with "Open their class" ("Copy reminder" only after question 7(b)) |
| F02 | Admin approves a clean report | Today/Queue → Class logs → Waiting → open → Approve | 4 | 2 (approve in the row; a send-back still needs a reason) |
| F03 | Admin gives a class its course and pay | Class → Overview → course dropdown → Save, then version dropdown → Add, then the pay course is per meeting elsewhere | ~7, 2 dropdowns, 3 ideas | 3: one "Course" card with a search list; it shows the lessons and the pay rate together |
| F04 | Teacher writes the 4 missing reports | Today → Write reports (the Today link preselects one day) → "Select every session this month" (opens all 4) → for each: **type a lesson code**, Submit (Present is already ticked) | ~10 steps plus 4 typed codes | ~6 taps, no typing: the Today link opens all missing meetings, and the lesson is picked from the course with the next one already chosen |
| F05 | Admin runs pay for 16–31 Oct | More tools → Pay → 2 date fields → review → Lock (another date field) → Download | 6 + 3 typed dates | 4: period chips, steps that tell the truth for that period ("4 not written, 2 not yet due"), a table per teacher |
| F06 | Admin finds who changed a pay rate | More tools → Audit → 30-option dropdown → Apply → scroll through "registration.listed" rows | 4 + scrolling | 2: subject chips (Accounts, Rates and pay, Reports, Classes, Lesson access); list-view rows hidden unless asked for |
| F07 | Admin helps a parent who lost a password | Families → search → New card | 3 | 3 (keep), plus a band for parents with no child linked or an invite still open |
| F08 | Admin finds a class that closed last year | Classes → Class database → status button → search | 4, on a second list | 4 (Owner question 1: no merge); the shared search makes it quicker |
| F09 | Admin stages a CSV | Imports → choose file → stage → review rows | 3 | 3 (keep), plus problems grouped by type with "fix" or "skip all like this" |

## 5. Page by page: goal, friction, redesign, what stays

Every page uses the grammar already agreed (figcraft README 16-33): Head → Attention band (at most 4 cards, oldest first, a calm line when empty) → Toolbar → list → Go-to tiles. Tap targets are 44px. Every function, data call and deep link stays. Each page's strongest visual and how it shows attention are named under "Look"; section 6b holds the keyboard, focus, contrast and layout targets.

### 5.1 Shared parts (fix once, used everywhere)

- **Course chip.** A single plain-language chip, such as "Robotics · lessons Robotics v1 · pay Regular 600/90 min". Used on Classes, the Class page, Pay, Income and Logs.
  - **Pay rule (one rule, rev 4).** The pay part is the class's catalog course default (W2, section 5.4). When upcoming meetings already loaded on the page carry a different per-meeting choice, the chip adds "pay differs on N meetings" and opens a list of those meetings. It never says "mixed" and never rewrites anything.
    - "Differs" shows only where the class's upcoming meetings are already loaded (the Class page, Pay, Income). The Register loads no meetings, so its chip never shows it.
    - A multi-level regular default shows its highest rate.
  - **Copy for each state (EN / TH):**

    | State | EN | TH |
    |---|---|---|
    | Default with a confirmed rate | "Regular · ฿600 / 90 min" | "ปกติ · ฿600 / 90 นาที" |
    | Default chosen, rate not confirmed | "Regular · rate not confirmed" | "ปกติ · ยังไม่ยืนยันอัตรา" |
    | No default | "No pay default" | "ยังไม่กำหนดค่าตอบแทนเริ่มต้น" |
    | Upcoming meetings differ | "pay differs on {n} meetings"; singular "pay differs on 1 meeting" | "ค่าตอบแทนต่างจากค่าเริ่มต้น {n} คาบ" |
    | No pay rate | "no pay rate" | "ยังไม่มีอัตราค่าตอบแทน" |
    | No lessons | "no lessons" | "ยังไม่มีบทเรียน" |
    | More courses | "+ {n} more" | "อีก {n} คอร์ส" |

  - **At 375 px.** The chip wraps onto its own line, and never truncates the pay part. The lesson version moves into the opened list, and the visible text keeps the course name, the pay part and any warning.
  - **Keyboard.** The chip is a Tab stop (a button) only when it opens something: the "+ N", "differs" or warning list. Otherwise it is plain text.
  - A class can have several courses (Demo Other Class has 6): the chip shows the first plus "+ N", and "+ N" opens the full list (not hidden).
  - Missing parts show as a warning in the chip itself, with an icon and words: "no pay rate", "no lessons".
  - Plain names come from a label map in i18n (English and Thai). Raw codes such as `python-pro` and `luau-2026-09-v1` never appear on screen, including on the class page and lesson access. They remain in tooltips and exports.
- **Who-chip.** A teacher's name with a small count (classes, missing reports). Tapping it filters the page to that teacher. This answers the Owner's "all teachers or one teacher" (TEAM_CHAT 7817) on every page.
- **Period chips.** "1–15 Oct", "16–31 Oct", with back and forward buttons. Used on Pay, Income, Logs and Audit, instead of typing dates. Every count on a page with period chips is counted for that period only.
- **Search with suggestions.** Replaces long dropdowns (teacher, class, course, change type). Typing narrows the list, and recent choices come first.
- **Workspace switch.** One switch, in the account controls, on every `/admin` page; the new workspace is the default (Owner question 6, section 5.12). Removing the admin Calendar's own switch, the one-time reset and the "Return" label are **pending Q12**. Today's Families tile links to `/admin/classes#families` (`AdminToday.tsx:69`). That link keeps working, so Today's file is edited only for its switch.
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
  - **No merge (Owner question 1: no).** Classes stays one list of running classes plus classes that ended but are not yet archived (under 3 months old). The Class register ("Class database") stays its own list, and `?view=register` opens it as today. Both lists get the same band, rows and search, so they read alike.
  - **The 3-month cut is new logic, and a must (rev 4).** Today Classes shows every status, including archived and declined, with no cut (`ClassBrowser.tsx:81`, `classRegister.ts:18-25`).
    - **The new rule:** Classes shows a class unless it is declined, archived, or more than **90 days** past its end date, counted in Bangkok dates.
    - **"Ended" date:** `ends_on` when it is set. Otherwise it is the Bangkok date of the class's last scheduled meeting; cancelled meetings do not count. A class with neither counts as running.
    - **Everything else** is only in the register, which keeps every status.
    - **Where it lives:** in the browser, next to `classLife` (`classRegister.ts:18`), with a Vitest test for each edge: no `ends_on`; ended 89 and 91 days ago; archived; declined.
  - The band names real problems with one fix each: "no teacher → Assign", "no weekly time → Set times", "no course or pay rate → Fix course", "no pupils → Add pupils".
  - Rows show: class, course chip, who-chip, next meeting, first and last meeting dates taken from the meetings themselves, pupils, and status in words plus icon.
  - On PC, a row opens a side panel. On phone it opens a new screen.
  - At 1000+ classes, both lists need the QUERY_PROPOSAL class-list endpoint (section 7, gated item c).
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
- **Course → pay link (Owner question 4: yes). Correction: the stored link already exists**, so the earlier "database change" was wrong.
  - **Stored default.** `operational_courses.default_pay_kind` and `default_course_levels` (`20261004110000_operational_course_pay.sql:3-9`). The admin RPC `set_operational_course_pay` sets them: it has an allow-list of 7 codes, compare-and-swap on the revision, and writes the audit event `operational_course.pay_defaults_changed` with the values from before (`20261004133000_course_pay_default_choice.sql:145-174`).
  - **Inherited when a meeting is created.** The default is applied only when a meeting is inserted, by the trigger `aa_new_session_course_pay` (`20261004110000_operational_course_pay.sql:86-89`). Owner rule of 4 Oct: "catalog pay is a default, never an override" (`course_pay_default_choice.sql:1-5`).
  - **Tested.** pgTAP covers it in `relief_w2_course_pay.test.sql`.
  - **Editor.** The Courses page already has a "Pay defaults" editor (`CourseCatalogWorkspace.tsx:92-97`, `CoursePayEditor.tsx:25-87`).
  - **Why it looked missing.** The demo seed has no `operational_courses` rows (0 matches in `supabase/seed/*.sql`), so the page says "0 courses" and the class page says "No course assigned". "Luau Lab · Robotics" on the class page is the lesson courses (`class_courses`), not the catalog course. A class has exactly one catalog course (`20261004101500_operational_courses.sql:21-26`).
  - **Why "I set the class to the python rate, but nothing" can happen.** A changed default never reprices meetings that are already booked (`relief_w2_course_pay.test.sql:78-83`). Pay always reads the meeting's own inputs (`operations.sql:108-129`).
  - **Build (UI, copy and synthetic seed only; no migration):**
    - each Courses row shows the existing pay label and confirmed rate as the course chip, plus the number of classes using it;
    - the class page shows its catalog course's pay label and rate next to the course name. When the class has none, it shows "No pay default" / "ยังไม่กำหนดค่าตอบแทนเริ่มต้น", with an icon and a link to Courses;
    - the chip shows "pay differs on {n} meetings" (section 5.1) when loaded upcoming meetings carry a per-meeting choice. It never rewrites them;
    - **Seed (rev 4; no reset, TEAM_SETUP §10.5).** 2–3 synthetic catalog courses go in one block appended to the **end** of `seed/30_ops.sql`, so the pages can be judged.
      - **IDs:** fixed, with the prefix `00000000-0000-4000-8c25-` that no test uses. Every insert has `on conflict do nothing`.
      - **Names:** never used by any test, for example "Seed Demo Catalog A/B/C". The unique `(org_id, lower(name))` index means a name like "Coding Knight" or "Python Start Y1-2" would break `relief_w1_operational_courses`, `relief_w2_course_pay` and `relief_import_run_metadata`.
      - **Pay shape:** each row passes `operational_course_pay_shape`. A regular course has 1–4 levels, for example `regular {python-pro}`; an IL or CUD course has none; one course has no default, to show that state.
      - **Kind:** every catalog row is `kind='local'` (the column is NOT NULL, `20261004101500_operational_courses.sql:7`).
      - **Classes:** they link only to **new** seed-only classes in the same block, never to existing demo classes. `relief_import_run_metadata.test.sql:259-262` expects 0 links there, and the insert trigger would set the pay of every later meeting booked on a linked demo class.
        - Each seed class has `teacher_id` NULL, status `active` and `code` NULL, with no `class_courses`, members or sessions. So no teacher, pupil or parent view changes.
        - `migration_runs.test.sql:231` will now pick a seed class first. It still passes.
      - **Apply:** Relief applies only that block with `psql -v ON_ERROR_STOP=1 -1`, then checks the fixed IDs. A full reset needs the Owner's own word.
  - **Owner questions 9 and 10:**
    - should a changed default also move already-booked upcoming meetings (a gated RPC)?
    - should the band flag courses with no default? That reverses the deliberate rule at `courseAttention.ts:11-12`.

### 5.5 Class logs, admin (S06)

- **Goal:** the Owner's words: "all teacher have to post by them self and admin check who didn't so work load is massive" (TEAM_CHAT 18681-18686). Show only the exceptions.
- **Friction:**
  - The teacher's writing form and "My logs" are still on the admin page (third, after Waiting and the monitor).
  - "Not written 8" splits by class and date but names no teacher and has no link or button.
  - The day picker says "0 sessions" on every day for the admin.
  - The waiting list is empty in the demo, so its states are unproven.
- **Redesign:**
  - Band 1: "Waiting for you (n)", oldest first. A clean report can be approved in its row. "Send back" opens a reason box, which is required. "Approve all clean (n)" covers only reports with no warnings.
  - Band 2: "Not written". One row per teacher, with the missing count, the oldest date and "Open class". The teacher also sees in-app reminders (section 5.11), which need no gate.
    - **"Copy reminder" waits for question 7(b) only.** The text would go into LINE with the teacher's label, the class and the dates, and DATA_RULES rule 5 forbids real data in LINE until the Owner gives the word (Relief 23:41). It does not wait for W7 or question 7(a).
      - **Its switch:** a code constant `COPY_REMINDER_ENABLED = false` in the Logs feature, flipped by a one-line change after 7(b). W7's own switch (`schedule_export_private.settings`) cannot be read by the browser, so it is not reused, and no new setting or schema is added.
      - A Vitest checks that the button is absent while the constant is false.
      - It is not in build step 1.
    - When it is switched on, the text holds only the teacher's label, the class code, the dates and a `/teach/logs` link. No pupil names, roster or comments (rules 27 and 28). The app sends nothing.
  - Band 3: "Sent back, waiting for the teacher" (stored status `rejected`, shown as "Sent back" / "ถูกส่งกลับ", as in `teacher-today.i18n.ts:21,27`; `imported` is shown as "History" / "ประวัติ"). For leavers it shows the days left in the 3-day fix window (rule 27). **The countdown is new logic**: a pure function of the frozen date and today, with a Vitest test at days 0, 3 and 4.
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
  - **Today:** keep its shape (it already works). "Write reports" opens all missing meetings. The reminder cards and the "Next:" line from section 5.11 go in its existing band.
  - **Write reports:**
    - A list of cards, oldest first: date, class and room.
    - The lesson is picked from the course's list, with the next lesson after the last report already chosen.
    - The next lesson is computed in the browser from the class's `teaching_logs` (`useOps.ts:17-20`), so it needs no gate. Lessons are ordered by module `sort_order`, then lesson `sort_order`. A log's `lessons[]` entry matches a lesson by its id or its slug. The next lesson is the first one after the highest matched lesson.
    - Attendance is **confirmed, never silent**: the teacher confirms the count ("6 of 8 present") before Submit. Suggesting who was present from lesson activity is **gated (f)**: `lesson_progress` overwrites its times, so there is no history per meeting today (section 7). Until (f) is approved, nothing is suggested.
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

### 5.11 Reminders and the parent notice (Owner question 5: yes)

- **Goal:** teachers are reminded in the app about reports and about the schedule, and parents who do not check the platform can be told by a copy-and-paste text. Nothing is sent outside the app (`DATA_RULES.md:147`: "No automatic LINE integration or message sending is authorized").
- **What exists:**
  - **No notification store.** There is no notification store, unread state or nav badge (nav items are `{to,label,icon,end?,active?}`, `PlatformApp.tsx:113`).
  - **Report reminders.** Teacher Today already shows computed report reminders: the "past meetings have no report" and "sent back" cards (`TeacherToday.tsx:29-36`).
  - **Schedule changes are in the audit only.** They are recorded only in `audit_log`, which teachers cannot read (`20261010130000_audit_admin_read_initplan.sql:6-10`). `sessions` has no change time (`operations.sql:16-35`).
  - **Parent copy feature.** W7 "Copy schedule" for parents is built and switched off: admin only, in Class details (`ClassDetailsPanel.tsx:138`, `ScheduleCopyPanel.tsx`, `20261005083000_schedule_copy.sql`). It needs the Owner to adopt the LINE schedule policy draft plus private enable rows (`platform/docs/SCHEDULE-COPY.md:3,15`). That policy is not adopted.
- **Teacher reminders:** computed only, with no stored read state. They sit in the existing Teacher Today band, at most 4 cards, oldest first. Each card has an icon, a whole-phrase count with a singular form, one detail line and one named 44 px link. A card goes away when the work is done or its window ends, so there is no dismiss button and no read-state table.

  | Card | Rule | Shows until | EN (one / many) | TH | Link → route | Gate |
  |---|---|---|---|---|---|---|
  | To write (exists) | `workflowModel.ts:15-16`, limited to meetings in an **open** pay period (rev 5) | written | existing (`teacher-today.i18n.ts:4-6`) | existing (`:18-20`) | Write reports / เขียนรายงาน → `/teach/logs?class=` (oldest class, `TeacherToday.tsx:32`) | none |
  | Sent back (exists) | my logs with a `review_reason` shown as `rejected` or `draft` (`TeacherToday.tsx:24`), limited to meetings in an **open** pay period (rev 6) | sent again (leavers: 3 days, rule 27) | existing | existing | Fix and send again / แก้ไขแล้วส่งอีกครั้ง → `/teach/logs` (`:36`) | none |
  | Drafts not sent (new) | my `draft` logs, meeting ended, not cancelled, no `review_reason`, in an open pay period. Today these are never reminded, because any log of mine hides the meeting (`workflowModel.ts:16`) | submitted | "1 report is saved as a draft, not sent" / "{n} reports are saved as drafts, not sent" | "มีรายงานฉบับร่าง {n} รายการที่ยังไม่ได้ส่ง" | Send reports / ส่งรายงาน → `/teach/logs?class=` (oldest class) | none |
  | Schedule changes (new) | (i) my meetings with `status='cancelled'` starting within the next 14 days; (ii) moved, room changed, given to me or taken from me by someone else in the last 7 days | (i) the meeting starts; (ii) the meeting starts or 7 days pass, whichever is first | "1 of your meetings changed" / "{n} of your meetings changed", with lines "Cancelled: …", "Moved: … → …", "Room: … → …", "New for you: …", "Given to another teacher: …" | "คาบเรียนของคุณมีการเปลี่ยนแปลง {n} คาบ", with lines "ยกเลิก: …", "เลื่อนวันเวลา: …", "เปลี่ยนห้อง: …", "คาบใหม่ของคุณ: …", "ย้ายไปให้ครูท่านอื่น: …" | Open calendar / เปิดปฏิทิน → `/teach/calendar` | (i) none; (ii) gated G1 |

  - **Who sees them:** the signed-in teacher, about their own meetings only.
  - **Tasks versus information:** schedule-change cards are information, not tasks. They are **not** counted in "N things need you", and they do not hide the "up to date" state. Today any card hides it (`TeacherToday.tsx:38,47-50`), so the count and the clear-band test read task cards only.
  - **Open pay period (rev 5):**
    - **A meeting's period** is `pay_period_for(bangkok_date(starts_at))`, that is 1–15 or 16–end in Bangkok dates, computed in the browser.
    - **"Open"** means there is no `pay_periods` row for that period with `locked_at` set. "Current" is not the same as "open": `lock_pay_period` refuses until `end_date < today` (`operations.sql:345`), so on 16–20 Oct a missed 14 Oct meeting is still payable and stays a card.
    - **No new date logic (rev 6):** the build reuses the Bangkok day and the locked-row check already in `payRecoveryModel.ts:17-19` (`new Date(start + 7 * 3600_000)…slice(0, 10)`, then a `locked_at != null` row whose `start_date`…`end_date` holds that day), and `payPeriodFor` (`packages/pay/src/index.ts:119`) where a period start is needed. The check moves into one shared helper that both callers use, so the two rules cannot drift. **Its contract (rev 7):** `lockedOn(periods: PayPeriodRow[], day: string): boolean` takes a defined list only. Each caller handles `undefined` itself, because they need opposite answers: pay recovery refuses (`payRecoveryModel.ts:18`), and reminders show every card (below).
    - **The read:** teachers may already read `pay_periods` (RLS `period_read`, `operations.sql:159`; select granted at `:165`). Today `useOps.ts:72-86` loads them only for admins, which is a client choice. The build also loads them for teachers under the same RLS. No new RPC.
    - **The teacher read is caught on its own (rev 6).** The admin branch must not be copied: there, `pay_periods` is a core read inside `Promise.all` (`useOps.ts:75`, `:84-86`), so any failure rejects `loadOpsData` and the whole page fails. Teacher Today gets its data from the same loader (`OperationsHome.tsx:29` via `useOpsData`), so a copied branch would turn a failed `pay_periods` read into a failed Today. The teacher branch is a separate read with `.catch(() => undefined)`, and `undefined` means "unknown, show every card". This is the opposite of `payRecoveryModel.ts:18`, where a missing list refuses pay recovery; the two are kept apart on purpose (recovery must never act on an unknown lock state; a reminder may always show).
    - **Admin and teacher in one account (rev 7):** such a user sees Teacher Today at `/teach` (`PlatformApp.tsx:184`; `OperationsHome.tsx:29` branches on the route, not the role), and `useOps.ts:111` passes all roles to `loadOpsData`. So the separate teacher read runs only when `!roles.includes('admin')`. An admin already gets `pay_periods` from the core read, and a failed teacher read must not leave `pay_periods` undefined and so hide pay recovery for that admin.
    - **If that read fails,** every reminder shows as a card, and no line is folded.
    - **Locked periods:** unwritten, draft and sent-back meetings in a locked period become one line under the cards, with no link, because the report can no longer be paid: "1 meeting from a closed pay period has no approved report. It can no longer be paid for." / "{n} meetings from closed pay periods have no approved report. They can no longer be paid for." / "มี {n} คาบที่ยังไม่มีรายงานที่อนุมัติอยู่ในรอบค่าสอนที่ปิดแล้ว จึงไม่สามารถรับค่าสอนของคาบดังกล่าวได้แล้ว" (rev 7: the Thai follows the word order of `workflow.th.ts:18`, so "no approved report" cannot be read as describing the period, and it reads the same when n = 1; it uses ค่าสอน / รอบค่าสอน, the app's usual words, not ค่าตอบแทน). (Rev 6: "no sent report" became "no approved report", because a sent-back report was sent once.)
    - **Why sent-back reports fold too (rev 6):** the server refuses to send any report again in a locked period. Saving the edit already refuses (`save_teaching_log`, `ops_settings_switches.sql:76`); `submit_teaching_log` calls `require_open_pay_period` (`report_end_boundary.sql:15`; the rule is at `operations.sql:170-177`); and review refuses a locked period (`report_end_boundary.sql:35-36`; the current review body is `mixed_booking_pay.sql:75-76`). So "Fix and send again" would only lead to an error.
    - **Where a locked-period draft with a `review_reason` goes:** the `sentBack` filter at `TeacherToday.tsx:24` counts it (it accepts `draft` with a reason), and "Drafts not sent" excludes it (`no review_reason`, table above). In a locked period it leaves the Sent back card and is counted once, in the line.
    - **KPI tiles, flags and the clear state (rev 7):** the To write and Sent back tiles (`TeacherToday.tsx:58`, `:60`), their `data-issue` flags and the Reports jump flag (`:38`) count open-period items only. When every item is locked there are no cards, so the band shows the "up to date" heading (`:49-50`) and the locked line sits under it, like the Schedule changes card.
    - **Vitest (model):** a draft in a locked period gives the line, not a card; a missed meeting in the previous, unlocked period stays a card; a `rejected` log and a `draft` with a `review_reason` in a locked period each give the line, not a Sent back card, and are counted once; `pay_periods` undefined shows all of them as cards; when every item is locked, the band is clear, both KPIs are 0 and the line shows (rev 7).
    - **Vitest (loader, rev 6):** `loadOpsData(client, ['teacher'])` with a fake client whose `pay_periods` read fails resolves (it does not throw) with `pay_periods` undefined, and that result run through the reminder model shows every card. It uses the fake-client pattern of `personRefs.test.ts:28`. A second case checks that the admin branch still throws on the same failure. A third (rev 7) runs `['admin', 'teacher']`: the separate teacher read is not made, and `pay_periods` comes from the admin read.
  - **Card order and cap:** task cards (To write, Sent back, Drafts not sent) come first, at most 4. The one Schedule changes card is information: it renders below the task cards, or below the "up to date" heading when there are none, and it does not count toward the cap.
  - **Upcoming meetings:** one line under Today's panel: "Next: {weekday date time} · {branch / room}" / "คาบถัดไป: …". It looks 30 days ahead and links to `/teach/calendar` ("Open calendar" / "เปิดปฏิทิน"). No gate. The `.ics` alarm the day before stays as it is (`domain.ts:21-25`).
    - Empty: "No meetings booked in the next 30 days" / "ไม่มีคาบเรียนใน 30 วันข้างหน้า".
    - Failure: the existing Today load error covers it; the line is not shown with stale data.
  - **G1 states:** while it loads, the cancellations half shows on its own. If G1 fails, the card shows the cancellations plus one line: "Other changes could not be loaded. Open your calendar to check." / "โหลดการเปลี่ยนแปลงอื่นไม่ได้ เปิดปฏิทินเพื่อตรวจสอบ". With no changes, there is no card.
  - **What the cards never show:** reason text, pupil names or who made the change.
  - **"To write" rule:** "ended" (as in the teacher list), applied the same way in both counts.
- **Admin:** the Logs band "Copy reminder" (section 5.5) **waits for question 7(b)** and is built switched off by a code constant. The browser would build it from data already loaded.
- **Parent notice (admin only; sends nothing):**
  - **Step 1, no new code:** after a change, the admin presses W7 "Copy schedule" and pastes the updated full round. Only a help line is added: "Updated schedule" / "ตารางเรียนที่อัปเดต". This works only after Owner question 7(a) (G0), and after Relief writes the `class_schedule_copy` pgTAP (`SCHEDULE-COPY.md:29-36`), which was never committed.
  - **Step 2, gated G2 (question 11).** Without it, a cancelled meeting simply drops out of the full-round copy (`SCHEDULE-COPY.md:20`), so the parent is never told that it was cancelled. Two options, smaller first:
    - **G2a (smaller):** the W7 copy keeps a cancelled meeting in its list, marked "Cancelled" / "งดเรียน". The cancelled row has **no meeting number**, so the other meetings keep the numbers the parent already has. This is a change to `class_schedule_copy` (it selects scheduled meetings only, `20261005083000_schedule_copy.sql:67-70`), so it is still gated.
    - **G2b:** a "Copy change notice" button on each changed future meeting, built by the server under W7's approvals and audit.
  - **G2b text EN** (it leads with the date, because meeting numbers change after a cancellation):
    ```
    {code} · Round {r} · Thailand time (UTC+7)
    Sat 01/11/2026 10:30–12:00: moved
    Now: Sun 02/11/2026 10:30–12:00 · Pinklao / PK3
    ```
    Other changes: "Sat 01/11/2026 10:30–12:00: no class (cancelled)"; "Sat 01/11/2026 10:30–12:00: now in Pinklao / PK3".
  - **G2b text TH:**
    ```
    {code} · รอบที่ {r} · เวลาไทย (UTC+7)
    ส. 01/11/2026 10:30–12:00: เลื่อนวันเวลา
    ใหม่: อา. 02/11/2026 10:30–12:00 · Pinklao / PK3
    ```
    Other changes: "ส. 01/11/2026 10:30–12:00: งดเรียน"; "ส. 01/11/2026 10:30–12:00: ย้ายไปเรียนที่ Pinklao / PK3".
  - **Never in it:**
    - pupil names or nicknames, class display names (the approved code only), teacher names;
    - free-text reasons (Owner 8 Oct, `FamilyCalendar.tsx:24`);
    - contacts, LINE, LMS or meeting links (rules 26 and 37; `DATA_RULES.md:45`);
    - fees, attendance, comments (rule 28) and unapproved room labels.
  - **GPT's defaults:** teacher swaps are left out of parent notices, and teachers get no copy button (W7 is admin only). The Owner may change either.
  - **Keyboard and fallback:** reuses ScheduleCopyPanel's focus, status and alerts, its "Select text instead" fallback, and clear-on-hide.
- **Parents in the app:** the parent calendar is Claude's (`features/family`, not edited by GPT). It already shows cancelled meetings in black, with a word. Any in-app parent reminder is a note to Claude, not GPT's build.

### 5.12 Default admin home (Owner question 6: yes)

- **Today:**
  - **Sign-in.** It sends an admin to `/admin` (`LoginPage.tsx:42`, `AuthProvider.tsx:20`). `/admin` forwards to `/admin/today` only when the flag is on (`features/school/Overview.tsx:10`). Otherwise it shows the old home, `OperationsHome` with `AdminHub` (`OperationsHome.tsx:32-39`).
  - **The flag.** It lives in localStorage under `algorithmics:admin-workspace:v2:{userId}`. Only `'on'` means new; missing, bad or blocked storage means old (`admin-v2/preference.ts:1-14`, `useAdminWorkspace.ts:4-15`).
  - **Four switches.** `AdminToday.tsx:44`; `OperationsPage.tsx:103-108` on every `/admin/*` page; `OperationsPage.tsx:119-122` under the Calendar; `AdminHub.tsx:44` on the old home.
- **Change** (parts 2, 4c and the "Return" half of 3 are **pending question 12**; see "If question 12 is no" below):
  1. **New by default.** `preference.ts:7` reads `!== 'off'`; `preference.ts:8` (catch) and `useAdminWorkspace.ts:6-7` (blocked storage) also fall back to new. No route changes.
  2. **Old choices reset once (pending Q12).** The key moves from `v2` to `v3` (`preference.ts:2`), so every admin starts on the new workspace once. A later choice is remembered.
  3. **One switch in `AccountControls`** (`features/shell/AccountControls.tsx:23`):
     - **Where:** it shows for an admin on `/admin*` only. It is hidden on `/account/password` (`STAFF_PASSWORD_PATH`, `AuthProvider.tsx:63`) and during the forced password step (`flagged`, `:19-20`). It is held while saving, like its neighbours.
     - **Label (rev 5, Label in Name, WCAG 2.5.3):** the label names the look the button goes to, and it starts with the short visible text, so the accessible name always starts with what is on screen.
       - On the new look (pending Q12): "Old look: return to the old admin workspace" / "แบบเดิม: กลับไปใช้พื้นที่ผู้ดูแลแบบเดิม".
       - On the old look: "New look: try the new admin workspace" / "แบบใหม่: ลองใช้พื้นที่ผู้ดูแลแบบใหม่".
       - Both name the **admin workspace**, so they never read like the role switcher, whose links name a role ("Teacher", "Admin") under `aria-label` "switch role" (`RoleSwitcher.tsx:4`).
     - **Icon:** Lucide `LayoutDashboard` (new) and `History` (old), `aria-hidden`, 18 px like its neighbours.
     - **Visible label (rev 6):** the full label above 1100 px (from 1101 px); at 1100 px and below only its first words, "Old look" / "แบบเดิม" or "New look" / "แบบใหม่", because the breakpoint is `@media(max-width:1100px)` (`platform-shell.css:1`, where the role switcher hides); below 768 px the icon only, with `font-size:0` like the password link (`platform-shell.css:15`). The full label stays the accessible name at every width, and at every width it starts with the visible words. A Vitest checks that the accessible name starts with the short label in EN and TH.
     - **How the rest is hidden (rev 6):** the button carries `aria-label` with the full string, so the name never depends on CSS. The visible text is a short span plus a suffix span; at 1100 px and below the suffix is clipped with the existing visually-hidden rule (`position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap`, as at `platform-shell.css:20`). **Never `display:none` or `visibility:hidden` on label text.** A clipped span alone is not enough for the name: an absolutely positioned span may add a space in Chrome's name ("Old look : return"), so the `aria-label` carries it. jsdom ignores media rules, so the Vitest checks only the `aria-label`; Relief's deck asserts `getByRole('button', { name: /^Old look: return/ })` (and `/^New look: try/`, `/^แบบเดิม:/`, `/^แบบใหม่:/`) at 1024 and 375 px.
     - **Wrap checks (rev 6, Relief's deck):** EN and TH at 1101 and 1280 px, for both labels. The longest is the 43-character "Old look: return to the old admin workspace" on the new-look default, in the 76 px top bar (`platform-shell.css:1`) beside the role switcher. Each must stay on one line, the top bar must stay 76 px high, and nothing may overlap or scroll sideways. If the full EN or TH label does not fit at 1101 px, the build moves the breakpoint for the suffix only (not the role switcher) and says so in the handoff.
     - **Note:** the old paragraph ("Your records and calendar stay the same…") becomes the button's accessible description, not a paragraph.
     - **Status:** after the toggle, one polite status: "Now showing the new admin workspace" / "กำลังแสดงพื้นที่ผู้ดูแลแบบใหม่", or "Now showing the old admin workspace" / "กำลังแสดงพื้นที่ผู้ดูแลแบบเดิม".
     - **One-time hint:** on the first new-look visit, a small line under the top bar: "The workspace switch is now in the top bar." / "ปุ่มสลับพื้นที่ทำงานย้ายไปอยู่ที่แถบด้านบนแล้ว", with "Got it" / "เข้าใจแล้ว". It is stored in localStorage per admin (`algorithmics:admin-switch-hint:{userId}`). If storage is blocked, "Got it" is held in memory, so the hint stays hidden until the page is reloaded.
     - **Size:** 44 px, 8 px from its neighbours.
     - **Keyboard:** Tab order runs role switcher → password link → switch → Sign out. Focus stays on the button, because the top bar does not remount.
     - **CSS:** scoped under `.account-controls .admin-look-switch`, so the student, parent and teacher top bars are unchanged. Relief's deck checks one teacher and one parent top bar at 375 px.
  4. **The other three switches are removed:**
     - a. `AdminToday.tsx`: line 44 (the switch and its note) is deleted. Lines 11 and 33 are **partial edits**: only the `adminV2En, adminV2Th` import names and the `previewCopy` binding go. Its content and its guard at line 36 stay.
     - b. `OperationsPage.tsx:17,57,103-108`.
     - c. `OperationsPage.tsx:119-122`, the switch under the Calendar (**pending Q12**). The Calendar's content is not touched.
     - d. `AdminHub.tsx`: lines 10, 15, 17-22 and 44. Line 16 (`workspace`) stays, because the Fees access at :24 and :27 still reads it.
     - e. The dead parts go in the same step: the `.admin-v2-switch` rules (`workspace.css:1-3`) once no element uses them, and the `tryView`/`currentView`/`note` strings in `i18n/admin-v2.ts` move to the auth copy for the new switch.
  5. **Old pages stay reachable.** `/admin` on the old workspace, every `/admin/*` link, hash and `?view=register` keep working.
- **If question 12 is no** (each part is separate):
  - **No reset:** keep the `v2` key. An admin who once pressed "Return" stays on the old look; everyone else lands on the new one.
  - **No "Return" button:** the account switch shows on the old look only ("New look: try the new admin workspace"). Once on the new look, there is no way back. In this variant `admin-default-home.spec.ts` checks that the switch is absent on the new look and that "New look" from a pinned old look brings the new look; the `AccountControls` Vitest checks the same absence.
  - **Calendar switch stays:** `OperationsPage.tsx:119-122` stay as they are, so the Calendar shows two switches.
  - **Y3 is held until question 12 is answered.** Y1 and Y2 do not wait for it.
- **Tests that expect the old home (inventory, rev 5):**
  - **Why so many:** with new as the default, every admin page in a browser with no stored choice shows the new look. So any spec that checks an old-look part fails, not only the 8 lines listed in rev 3.
  - **Method (rev 6):** every file under `platform/tests` that reaches an `/admin` route and signs in by any means is in scope, whatever it asserts. The rev 4 grep (`waitForURL(/\/admin$/)`, `toHaveURL(/admin$/)`, `.ops-tabs`, `.admin-hub-groups`, `.ops-home`, `adminTitle`; 40 files) missed files that check an old-look page by other means. Rev 5's "63 files sign in as `demo.admin`" was the wrong set: about 22 of those only name the account in handoff tables, and files that sign in through `demo.${role}`, `'demo.' + actor` or helpers were missing. The walk set is what this command prints, run from `platform/` (53 files at 43923505):
    ```sh
    comm -12 <(git grep -l -E "[\`'\"]/admin|\\\\/admin" -- tests | sort) \
             <(git grep -l -E "#login-identifier|demo\.(admin|\\\$\{)|signIn[A-Za-z]*\(|login(Admin|AsAdmin|Payroll)\(" -- tests | sort)
    ```
    The first list is files that name an `/admin` route as a string or a regex; the second is files that sign in (the login field, a demo account, or a sign-in helper). The 53 are the specs and decks named below plus 3 more, which are recorded now: `review/boat-journey-p1.review.ts:378` and `review/garden-v3-p4.review.ts:129` wait on the unanchored `/\/admin/`, which `/admin/today` also matches, and `support/ops-measurement.test.ts:79-84` only classifies URLs, so all 3 are "no change". `phase0.spec.ts` names `/admin` but does not sign in, so it is out. At Y3, GPT goes through all 53 and records for each one: pin `'off'`, pin `'on'`, or no change, with the reason, and reruns the command on the Y3 head to catch new files.
  - **Live verifiers outside `platform/tests` (rev 6):** 5 scripts in `platform/scripts/review` sign in as admin and wait for the exact path `/admin`, which `Overview.tsx:10` replaces with `/admin/today` on the new default:
    - `verify-calendar-views-live.mjs:29` (the actor row) and `:73` (`url.pathname === actor.path`);
    - `verify-edit-session-live.mjs:29+73`;
    - `verify-mixed-booking-live.mjs:29+73`;
    - `verify-ops-workflow-live.mjs:26+67`;
    - `verify-payroll-deck.mjs:48+124`.

    They then open old-look pages (`/admin/calendar`, `/admin/class-database`, `/admin/courses`, `/admin/classes`, `/admin/pay`), so they are pinned `'off'`, like the old-look specs. They are `.mjs` and cannot import `tests/support/admin-look.ts`, so each one calls `context.addInitScript` after its `browser.newContext` (`:38`, `:38`, `:38`, `:35`, `:69`) to set `algorithmics:admin-workspace:{v2|v3}:00000000-0000-4000-8000-000000000001` (the seeded admin id, as at `class-setup.review.ts:14`) to `'off'`, with a one-line comment naming `preference.ts:2` as the source of the key. **The check for a wrong pin (rev 7):** the existing `pathname === actor.path` wait is not a designed check, because `waitForURL` resolves on the first matching navigation, and `LoginPage.tsx:42` lands on `/admin` before `features/school/Overview.tsx:10` replaces it. So right after that wait, for the admin actor only, each script adds `await page.locator('.admin-hub').waitFor({ timeout: 20_000 })`. `.admin-hub` is drawn only by the old home (`AdminHub.tsx:42`); the new Today draws `.admin-v2.school-today` (`AdminToday.tsx:38`). These are Relief's verifier tools, so GPT makes the edit in the Y3 branch and Relief runs them.
  - **Why other files break, too:** on the new look the admin Calendar opens on the day view, not the month (`CalendarWorkspace.tsx:28`, `preview ? 'day' : 'month'`), and the Pay, Classes and Logs pages have their own new-look renders (`ClassesTab.tsx:320`, and the same `preview` switch in `PayTab` and `LogsTab`).
  - **Added in rev 5:**
    - `foundation.spec.ts`: the admin home row at `:19`, checked by the URL and h1 asserts at `:59-60`, and `new RegExp(\`${adult.base}$\`)` at `:271` and `:297`;
    - `payroll-export.spec.ts:21` (`/admin/pay`);
    - the decks polish, showcase, calendar-views, crowded-phone, edit-mixed-session, mixed-booking, ops-pay-recovery and payroll-export.
  - **Specs:**
    - `calendar-cancel:27`, `calendar-errors:15`;
    - `calendar-navigation` (lines 36, 79, 107, 142, 188, 299, 362, 394);
    - `class-browser:19`, `class-decline-live:82`, `class-decline:32`, `class-review:29`;
    - `core-followup-integration:57`, `dense-calendar:78,81`, `import-staging:123`;
    - `measure/operations.measure:129`, `operations-navigation:7,42`, `operations:20,41,44,139`;
    - `ops-first-w4:36,234,265,321`, `recovery-focus:20`, `staff-password-w4:60,178,236`;
    - `support/payroll-export:159`, `teacher-account:12`;
    - `urgent-class-options:54`, `urgent-new-class-live:57`, `urgent-new-class:93`, `workflow:13,23`.
  - **Review decks:**
    - boss-preview-hosted (4 lines), class-setup (3), candidate (3), admin-queue (3);
    - ops-workflow, manual, gate2b-looks, fees, admin-slice3 and admin-branches (2 each);
    - week-calendar, ops-feedback, decline-focus, class-monitoring, class-browser, calendar-review-helpers and auth-signout (1 each).
  - **Chosen fix: old-look specs pin the look.**
    - A new `tests/support/admin-look.ts` exports `pinAdminLook(target: Page | BrowserContext, look: 'on' | 'off')`. It calls `target.addInitScript` to set the workspace key for the seeded admin id(s) before sign-in, the same way the 6 decks that set `v2` `'on'` do today (`admin-branches`, `admin-queue`, `admin-slice3`, `class-setup`, `fees`, `gate2b-looks`). It takes a context too, because `measure/operations.measure.ts:151` and `auth-signout.review.ts:436` make their own contexts. It builds the key with `preferenceKey` from `admin-v2/preference.ts:1`, so the key name lives in one place.
    - **Only where the switch is never pressed:** `addInitScript` runs again on every load, so a pinned page would undo a press after a reload. Today no spec presses the switch (a grep of `platform/tests` for its labels finds only `generate-admin-workload-deck.mjs:43`, below), and the new `admin-default-home.spec.ts` does not pin.
    - Each old-look spec above calls `pinAdminLook(page, 'off')` first, so old-look coverage is kept with no selector rewrite. `ops-first-w4`'s print checks keep the `'off'` pin, and one new print check runs on the new look (side menu hidden in print).
    - **Decks, split in two:**
      - **Keep the old look on purpose** (pin `'off'`): the decks in the list above that show old-look pages, plus the 8 decks added in rev 5, unless the Y3 walk-through finds one that shows a new-look page.
      - **Move to the new look** (pin `'on'`): the 6 decks that set `v2` today, so they follow the key (`v3`, or `v2` if question 12 is no), and `generate-admin-workload-deck.mjs`.
      - **generate-admin-workload-deck (rev 6):** its press of "ลองใช้พื้นที่ผู้ดูแลแบบใหม่|Try new admin" (`:43-44`, guarded by `count() > 0`) is **not** dead today: the app opens in Thai, so the Thai name matches in both the TH and the EN pass. Once the deck is pinned `'on'` the press is deleted. The wait at `:39`, `waitForURL(/\/(teach|admin|family|learn)$/)`, is anchored with `$`, so on the new look it races the `/admin` → `/admin/today` replace (`features/school/Overview.tsx:10`). It is widened to `/\/(teach|admin(\/today)?|family|learn)$/` in the same edit.
      - **boss-preview-hosted (rev 6):** `pinAdminLook` cannot be used before sign-in here, because the key holds the user id and the hosted admin's id is unknown until the Owner signs in (`signIn`, `:532`; the existing `context.addInitScript` at `:131` is only a CSP listener). Chosen: after `signIn` returns for the admin, the deck reads the stored session with `page.evaluate`: the one localStorage key matching `/^sb-.+-auth-token$/` (the regex already at `:526`; `lib/backend-client.ts:16-24` sets no `storageKey`, so supabase-js keeps its default name), then `JSON.parse(value).user.id`, then `localStorage.setItem(<workspace key for that id>, 'off')`, then `page.goto('/admin')`. This keeps its admin old-look checks (`.ops-home h1` at `:588`, `.ops-home header .eyebrow` at `:589`; `:722` is the teacher's, in `teacherChecks` from `:718`). The landing check at `:566` changes in code, because `account.home` is one string (`hosted-deck.ts:113`) and `landed` can be `/admin` or `/admin/today`: `landed === account.home || (role === 'admin' && landed === '/admin/today')`. The other choice, moving this deck to the new look, would rewrite every admin check in it, so it is not taken.
      - **The handoff text for Y3 (rev 6),** written now, one exact text per answer to question 12. GPT uses it at Y3 in `class-setup.review.ts:42`, `fees.review.ts:90` and in every later TEAM_CHAT handoff, in place of "press Try the new admin workspace first":
        - **"Return" yes, reset yes:** "Admin lands on the new look. To compare, press Old look / แบบเดิม in the top bar; New look / แบบใหม่ brings the new look back."
        - **"Return" yes, reset no:** "Admin lands on the new look, unless this browser kept an earlier old-look choice; then press New look / แบบใหม่ in the top bar. To compare, press Old look / แบบเดิม; New look / แบบใหม่ brings the new look back."
        - **"Return" no, reset yes:** "Admin lands on the new look. There is no button back to the old look."
        - **"Return" no, reset no:** "Admin lands on the new look, unless this browser kept an earlier old-look choice; then press New look / แบบใหม่ in the top bar. There is no button back to the old look."
        - **Add when the Calendar switch stays** (Calendar question no): "The Calendar keeps its own switch under the calendar."
        - On phone width the top-bar button shows its icon only, so the 375 px handoff adds: "(on a phone it is the icon button next to Sign out)".
        - The class-setup row becomes "/admin/classes: Create a class. …" and the fees row drops "Press "Try the new admin workspace"."; both keep the rest of their text. With either "Return" no answer, the class-setup row also drops "Without the new workspace, Create a class is unchanged (date inputs, one button).", because a fresh browser cannot reach the old workspace to check it (rev 7).
    - **testMatch:** `platform/playwright.config.ts:9` lists specs by name, so `**/admin-default-home.spec.ts` is added to it, or the new spec never runs.
    - `.ops-home` is shared with `TeacherToday.tsx:44`, so a teacher spec that matches it is left alone, and admin specs scope the selector to the admin page.
    - A new `admin-default-home.spec.ts` covers the change itself. With no stored choice, sign-in lands on `/admin/today`. The account switch goes to the old look and announces its status. A reload stays old. "New look" brings the new look back. The spec is added to `testMatch` (below).
  - **Who does what:** GPT writes `admin-look.ts`, the `pinAdminLook` calls and the new spec in the Y3 branch (static edits, no run). **Relief runs every admin e2e spec and deck at Y3**, not only the lines above.
  - **Vitest (GPT updates and runs):**
    - `preference.test.ts:5-21`
    - `useAdminWorkspace.test.ts:25-46`
    - `school-shell.test.ts:19,58-63`
    - `AdminHub.test.ts:21-31`
    - `auth/StaffPasswordPage.test.ts:584-591` (nav class)
    - a new `AccountControls` test: EN/TH labels, each accessible name starting with its short visible label; shown for an admin on `/admin*`; hidden for a teacher, on `/teach`, on `/account/password` and while `flagged`; in the no-"Return" variant (question 12 no), absent on the new look;
    - a hint test: with storage blocked, "Got it" hides the hint for the rest of the page's life.
- **Risks:**
  - An admin who is also a teacher, with `roles[0]` = teacher, still lands on `/teach` (`LoginPage.tsx:42`, unchanged).
  - The 375 px top bar gains one 44 px button; Relief checks 375 and 389 px for wrapping.
  - Every landing on admin Today now loads the registrations list, which writes `registration.listed` (existing behaviour). The Audit filter from question 3 hides those rows.
- **No gate:** no table, column, RPC or query. Y3 waits only for question 12.

## 6. Components (from the captures)

| Component | Variants and states | Used on |
|---|---|---|
| Attention band | 0-4 cards; calm line when empty; doing/done/undo | all |
| Segment with count | pressed or not; count 0 dims but stays | Classes, Courses, Logs |
| Course chip (new) | complete / rate not confirmed / no pay default / pay differs on N meetings / first + N / no lessons (copy in 5.1) | Classes, Class, Courses, Pay, Income |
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
| Course chip | a Tab stop only when it opens something ("pay differs on N meetings" or "+ N"); Enter opens the list; Esc closes. Otherwise it is plain text | back to the chip |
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
| Report (`teaching_logs`) | meeting, lessons, present, guests, English, TA, note, status `draft`/`submitted`/`approved`/`rejected` ("Sent back")/`imported` ("History") (`operations.sql:66`) | S11, migration | high |
| Audit row | actor, action key, entity, entity_id, detail JSON | migration, S07 | high |
| Family link | parent, child, current/past, verified or not | FAMILY_DELIVERY | medium |

The redesign reads these as they are, with no schema change. **Queries the build may need, each gated for the Owner's word before it is built** (or the page stays within the existing bounded contracts):
- (a) missing reports grouped by teacher across all classes, if the class monitor data cannot be grouped in the browser within the 1 s limit;
- (b) ~~the next lesson after a class's last report~~ **no gate (rev 4):** it is computed in the browser from `lessons.sort_order` and the class's `teaching_logs`, which are already loaded (`useOps.ts:17-20`);
- (c) the QUERY_PROPOSAL class-list endpoint, so the Classes and Register lists stay under 1 s at 1000+ classes;
- (d) a bounded Families attention query (open invites, children with no parent, parents with no child, unverified links);
- (e) the Audit default filter: a change to the existing `loadAuditPage` read (exclude `*.listed` unless switched on), not a new RPC;
- (f) **gated (rev 4):** pupils' lesson activity per meeting, to suggest attendance. No existing read can give it: `lesson_progress` overwrites its times, so there is no history per meeting. It needs a new query plus Relief's pgTAP. Until then, attendance is confirmed by the teacher with no suggestion (section 5.6);
- **G1** `my_schedule_changes()`, read-only (question 8). It is security definer, for an active teacher. It reads `audit_log` rows from the last 7 days through `audit_log_org` for the actions `session.rescheduled`, `session.moved`, `session.edited`, `session.cancelled` and `class.teacher_swapped`, where the caller is the session's current or former teacher (or a swap's from/to teacher) and the actor is someone else.
  - It returns only `session_id`, `class_id`, `kind`, the old and new start, the old and new `room_id`, and `changed_at`, up to 50 rows. It never returns the reason, the actor or the detail JSON.
  - It must merge an admin's `session.edited` with the matching `session.rescheduled` row (the pattern at `auditHistory.ts:60-64`).
  - Relief's pgTAP checks role isolation and that no reason or actor leaks.
- **G2** the parent change notice (question 11), built only after G0. Two options, smaller first:
  - **G2a:** `class_schedule_copy` keeps cancelled meetings in the list, marked "Cancelled" / "งดเรียน" (today it selects scheduled meetings only, `20261005083000_schedule_copy.sql:67-70`).
  - **G2b:** a per-meeting notice: a `p_session` argument on `class_schedule_copy` or a sibling function. It keeps W7's three private approvals and its audit-before-release, with a new action key `schedule.notice_released` holding IDs only. The "Was" time comes from the latest `session.rescheduled`/`moved` row.
- **W7 pgTAP first:** the `class_schedule_copy` pgTAP was never committed. Before G0 or G2 opens, **Relief writes the class_schedule_copy pgTAP** (`SCHEDULE-COPY.md:29-36`).
- **G0 (not code)** the Owner adopts the LINE schedule policy draft (`docs/proposals/LINE_SCHEDULE_POLICY_DRAFT.md` on `gpt/ops-w7-fee-plan` 14c87562) and approves the W7 enable rows (question 7(a)). The admin "Copy reminder" waits separately for question 7(b), because DATA_RULES rule 5 covers any real data in LINE.
- Question 4 needs none of these: the stored course pay default exists (section 5.4).

## 8. What we cannot or should not do

- No messages sent outside the app (`DATA_RULES.md:147`). "Copy reminder" and the parent notice only copy text: the parent notice waits for question 7(a), the Copy reminder for 7(b). The in-app teacher reminders are computed (section 5.11).
- No automatic teacher reassignment (TEAM_CHAT 34855).
- No real data, no production import while rule 36 holds.
- No database reset without the Owner's own word (TEAM_SETUP §10.5). The seed rows are an appended block applied with psql (section 5.4).
- Any new table or RPC needs the Owner's word. The course → pay default already exists.
- Admin Today and admin Calendar are not redesigned. Only the workspace switch moves off them (section 5.12; the Calendar switch is pending question 12).
- The parent view is Claude's (out of scope here).

## 9. Size and build order (after the pause lifts)

Size: **M**.
- 14 screens, 9 flows, 4 new shared components.
- No schema change. Up to 5 gated queries ((a), (c), (d), (e), (f)) plus G1 and G2 (section 7); (e) is a change to an existing read. G0 is an Owner policy decision, not code.
- The hardest parts:
  1. the course chip, which joins three course ideas without changing the database and handles per-meeting pay courses;
  2. "Not written by teacher" and the Classes and Register lists at 1000+ classes within 1 s;
  3. the teacher lesson picker and the reminder rules (pay period, tasks versus information).

Each step is a separate branch, with builder checks only (Vitest, tsc, build), then Relief's gate, then the Owner's marks. **Merges are made only by the Owner, after Relief's APPROVED.** Each shared part is built inside the first page that uses it, so every step is something the Owner can judge on a real page. The TEAM_CHAT posts use these same step numbers.

0. **Owner's "yes for both" first:**
   - (Y1) Fees Withdraw asks inside the row instead of a browser pop-up (`AdminFees.tsx:116`), as in M6b.
   - (Y2) The Filters panel closes on Escape from anywhere.
   - (Y3) the default admin home and the single account-menu switch (section 5.12), on its own branch. It has no gate, but **waits for question 12**. Relief runs every admin e2e spec and deck on it.
1. **Class logs (admin) + teacher Write reports**:
   - introduces the who-chip, the period chips and the in-row approve;
   - the lesson picker (question 2), with the next lesson computed in the browser;
   - the leaver countdown (new logic, with its Vitest test);
   - the ungated teacher reminder cards (drafts, cancellations, "Next:"), with the pay-period rule and its Vitest tests.
   - **Not in this step:** "Copy reminder" (waits for question 7(b)) and suggested attendance (gated (f)).

   This step is the biggest saving in daily work.
2. **Courses + the Course card on the Class page**, introducing the course chip on the existing W2 pay default (section 5.4). The synthetic catalog rows are an **appended block at the end of `seed/30_ops.sql`**, with fixed IDs and `on conflict do nothing`; Relief applies only that block with psql, with no reset.
3. **Classes and Register** (two lists, the same band, rows and search), with the new 3-month cut and its Vitest tests (section 5.2).
4. **Class page** (tabs including Meetings and the one-save Lessons list) and the teacher Calendar report states.
5. **Pay (admin) + Income (teacher)**, reusing the period and who chips.
6. **Audit**, with the server-side default filter (question 3).
7. **Families** as its own page, with the new navigation (old links kept).
8. **Imports** (light).
9. **After the Owner's word only:**
   - Relief writes the `class_schedule_copy` pgTAP before G0 or G2 opens;
   - after question 7(a) (G0): W7 switched on;
   - after question 7(b), separately: `COPY_REMINDER_ENABLED` set to true (the "Copy reminder" button);
   - G1, the schedule-change reminders (moved, room, swap);
   - G2a or G2b, the parent change notice;
   - (f) suggested attendance.

### 9a. Quality bar for every build step (Owner 23:23, relayed by Relief)

Each step's handoff reports every line below, with what was found and fixed:
- **UI/UX Pro Max:** a check of the changed pages against priorities 1–10 (accessibility, touch, layout, type and colour, motion, forms, navigation), plus the section 6b targets.
- **Impeccable:** `detect` on the changed files, and a critique of each changed page at 375, 768 and 1280 px, in both EN and TH (Thai labels are longer and wrap differently).
- **Replica:** a `replica-diff` of the step against `features.csv`; the rows it builds move from `no` to `yes` or `partial`, with a reason.
- **Motion:** only state changes move (filters open and close, a row's confirm, a reminder card in and out, the switch's status). Shared tokens: 150–200 ms ease-out on enter, about two thirds of that on exit, transform and opacity only, and **instant under `prefers-reduced-motion`**.
- **Blender (9876): not used.** These are admin and teacher forms, tables and lists, with no 3D or rendered illustration need; icons come from Lucide, already installed. The Owner can overrule this for any step.
- **Checks:** Vitest, tsc and build by GPT. DB, pgTAP, e2e and the review deck by Relief.

## 10. Questions for the Owner (yes or no)

Answered 25 Oct 23:10: 1 no, 2 yes, 3 yes, 4 yes, 5 yes (schedule too, plus a parent copy-and-paste notice), 6 yes (the new workspace is the default home). The questions are kept below for the record. New questions 7–12 follow them.

1. Make Classes and "Class database" **one list**, with "Ended and closed" as a choice on it?
2. Teachers **pick the lesson from a list** (next lesson already chosen) instead of typing its code?
3. Audit **hides "someone opened a list" rows** unless you switch them on? They stay recorded either way, and contact reveals and slip views are never hidden.
4. Should GPT research a **stored link from each course to its pay rate**? This would be a database change, and it would come to you first.
5. Should the app **remind teachers itself** (inside the app, not by LINE) about reports they have not written? Today only "Copy reminder" is planned.
6. May the **workspace switch move off admin Today** into the account menu? If no, admin Today keeps its switch and note exactly as they are.

New questions (revisions 3 and 4):

7. **Question 7, two halves** (only (a) is G0):
   - (a) **G0:** adopt the LINE schedule policy draft and approve the W7 enable rows? Without them, the parent copy-and-paste stays off.
   - (b) **Not G0:** may the admin "Copy reminder" text for teachers (teacher label, class code, dates, a link) be pasted into LINE? DATA_RULES rule 5 needs your word for any real data in LINE. Until then it is built switched off.
8. **G1:** build the read-only `my_schedule_changes()`, so teachers are also reminded about moves, room changes and teacher swaps, not only cancellations?
9. When a course's pay default changes, should already-booked upcoming meetings follow it (a new gated RPC with the same locks and an audit row per meeting)? If no, the chip's "pay differs on N meetings" is the whole answer.
10. Should the Courses band flag an active course with no pay default? Today this is deliberately not flagged.
11. **G2** (after G0): so a parent who pasted the old schedule hears about a cancellation or a move, which option?
    - (a) the smaller one: the copied schedule keeps a cancelled meeting, marked "Cancelled" / "งดเรียน";
    - (b) a per-meeting "Copy change notice".

    GPT's defaults: teacher swaps stay out of the notice, and only admins can copy it.
12. **Default home (Y3 waits for this):** keep a "Return to the old admin workspace" button? Reset everyone's earlier choice once (the v3 key)? May the switch under the admin Calendar move too (the switch only, not Calendar content)? The build for each "no" is in section 5.12.

Not asked, routed instead:
- **In-app reminders for parents** go to Claude, because the parent calendar is in Claude's lane.
- **Attendance "no pre-tick"** is dropped from this list unless you raise it (Relief 23:11).
