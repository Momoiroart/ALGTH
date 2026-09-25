# Walnut EduTech School Admin — UI and Functional Design

**Observed entry point:** `https://login.walnutedutech.com/admin/school`  
**Scope:** Authenticated school administration portal, inspected in the visible browser on 2026-09-25. This document describes observed interface structure and available controls. It does not include copied student or staff records.

## Product shell

- Persistent left navigation with six destinations: Teaching Dashboard, Class Management, Assignment Evaluation, Course List, Account Management, and Account Status Tracker.
- Header contains two `Partner` combo boxes, a school-code/validity indicator, Help, signed-in account menu, a globe/language control, and a menu-fold control for the navigation rail.
- Help opens a customer-service contact panel labeled “Scan to contact customer service” (WhatsApp).
- Tables and lists use page-size selectors (20 per page was visible) and previous/next pagination controls. Controls are disabled when there is no additional page.
- Observed page routes:
  - `/admin/school` — Teaching Dashboard
  - `/admin/school/class` — Class Management
  - `/admin/school/homework` — Assignment Evaluation
  - `/admin/school/course` — Course List
  - `/admin/school/student` — Account Management
  - `/admin/school/account` — Account Status Tracker
- Dashboard and Course List tabs update a `tab` query parameter when selected.

## Teaching Dashboard (`/admin/school`)

### Structure

1. Greeting and school code.
2. Course-family tabs: Scratch, Python, C++.
3. Four summary metrics: Total classes, Total students, Completed classes, and In-class-test average score.
4. “Trend Chart to the End of Class” with four cascading selectors: Grade, Course, Class, Level/Unit. A no-data empty state is shown when no series is available.
5. “Top 10 Students in Completion Time” table with columns No., Name, Completion duration, Learning times.
6. “Students’ test scores” chart panel.
7. “Completion of Class Dimensions” chart/panel.

### Course-family states observed

- Scratch: metrics and a completion-time table may contain student-level results; chart panels can display “No data.”
- Python: same dashboard structure, with a completion-time result observed.
- C++: same dashboard structure; zero-valued metrics and no-data states were visible.

### Interactions

- Selecting a course-family tab changes the displayed dashboard dataset.
- Grade/Course/Class/Level-Unit selectors filter the end-of-class trend view.

## Class Management (`/admin/school/class`)

### Structure and controls

- Page heading: Class Management.
- Filters: Grade, Course type, Class type, plus a free-text field and Search button.
- “Create new class” action.
- Class content list with total count and pagination/page-size selector.
- Empty state observed: Total classes 0.

### Intended workflow inferred from labels

Choose filters and/or enter a search term, then Search to narrow the class list. “Create new class” begins class setup. The creation flow was not opened, so its fields and subsequent steps are not documented.

## Assignment Evaluation (`/admin/school/homework`)

### Structure

- Class Name selector, initially “Please select.”
- Assignment category tabs: Core Course, Extra Content, Creative Project.
- “Assignment List” section.

### Category states and interactions

- Core Course: empty state “No Assignment Evaluation” was visible.
- Extra Content: an expandable “Extend Homework” section is present.
- Creative Project: an expandable “Creative Homework” section is present.
- Selecting a category swaps its panel. Expandable homework rows can be opened for detail; the detail contents were not expanded during inspection.

## Course List (`/admin/school/course`)

### Structure

- Tabs: All Courses, Scratch, Python, C++.
- Card/list results show course cover, course title, author/provider label, description, and a “Create class” action.
- Total course count and pagination/page-size selector appear below results.
- Observed count: 12 courses in All Courses; 10 in Scratch. Course cards include introductory/advanced variants and course descriptions.

### Interactions

- Selecting a course-family tab filters the catalog and updates the URL query parameter.
- “Create class” on a course card is the shortcut to class creation for that course. The action was not activated.
- Pagination and page-size selector navigate the catalog.

## Account Management (`/admin/school/student`)

### Structure and controls

- Page heading: Account Management.
- Batch Open and Batch Close actions.
- Search inputs: student names and class name, with Search button.
- Summary line for active accounts under the teacher and total active school accounts.
- Student list with selection checkbox and columns: User Name, Password, Account Status, Classes number, Class Name, Service End Time, Time to Activate, Account create time.
- Pagination/page-size selector. Empty state “No data” was visible at inspection time.

### Interactions and impact

- Search filters student accounts by name/class.
- Row selection and batch controls expose account open/close operations. These controls affect account access and should be treated as consequential admin actions.
- Password is a displayed table column; this design document intentionally does not reproduce any account values.

## Account Status Tracker (`/admin/school/account`)

### Structure

- Search inputs for teacher names and class name, with Search button.
- Aggregate status summary: Created Accounts, Activated Accounts, Frozen Accounts, Not Activated Accounts, Pending Activation Accounts.
- Informational/exclamation icon near the summary.
- Paginated class-level table with selectable rows and columns: ID, Class Name, teacher, Parent School Name, Activated Accounts, Frozen Accounts, Not Activated, Pending Activation Accounts, Student Accounts.
- Ten classes were reported in the visible page state; the table exposes class-level account counts.

### Interactions

- Search filters the tracker by teacher and/or class.
- Select-all and row checkboxes allow selecting class rows. Any follow-on bulk action was not visible in the inspected state.
- Pagination and page-size selector navigate the results.

## Shared interaction and visual notes

- The interface is a data-oriented admin console: persistent navigation, compact filters, summary metrics, tabs, card lists, and paginated tables.
- Empty states are explicit (“No data” / “No Assignment Evaluation”), while selectors and pagination remain visible where applicable.
- Search actions are explicit; filters do not appear to auto-submit from the inspected accessibility state.
- Several controls are labeled by visible text, while some are icon-only (globe, menu fold, chart illustrations, expand/collapse icons).

## Inspection limits

- This specification covers all six visible top-level routes and the visible dashboard/catalog/assignment tabs.
- Create-class forms, class detail pages, homework detail panels, user-menu options, language options, and any responsive/mobile layouts were not opened, so their controls and behavior remain unknown.
- Content can vary by school, permissions, selected filters, and account data. Values shown during inspection are not treated as design constants.

---

# Smart Classroom — Learner Course UI

**Observed entry point:** `https://app.walnutedutech.com/courses`  
**Observed as a signed-in learner view.** This screen is separate from the school-admin console described above. The document records UI labels and aggregate state, but omits the learner's account name and numeric account ID.

## Page map

The inspected Smart Classroom experience has one primary route, `/courses`, with page content switched in place by the Class and Unit selectors. No additional site-wide navigation rail was visible. The course cards expose lesson entry points; opening a lesson was not part of this inspection because Start/Continue may begin or resume tracked coursework.

## Shared page structure

1. **Title and instruction:** “My Courses” and “Choose a course to start learning.”
2. **Class selector:** labeled Class; a dropdown with the current class selected. Only one class option was available in this signed-in state.
3. **Unit selector:** labeled Unit; dropdown options Level 1 through Level 7.
4. **Progress summary pills:** Total, Learning, Completed, Locked. Counts update when a different level is selected.
5. **Learner badge:** avatar, learner name, and account ID. These are per-user values and intentionally not copied here.
6. **Utility controls:** language selector (“EN” selected), Refresh, Log out.
7. **Lesson grid:** seven lesson cards for each level. Each card includes an illustration/thumbnail, lesson title, progress bar and completed/total step count, and a Start or Continue button. Locked lessons show a lock/status and disabled Unavailable button.

## Controls and behavior

- **Class dropdown:** selects the class whose course content and progress appear. Only the current class was offered in the inspected account.
- **Unit dropdown:** switches the lesson-card dataset. Available choices are Level 1–Level 7.
- **Language:** opens options 中文 and EN. EN was selected; the alternate language was not selected.
- **Refresh:** refreshes the current course/unit data; a loading indicator appeared briefly after switching levels.
- **Start:** opens an unstarted course/lesson; this button was present on available lessons.
- **Continue:** resumes a lesson with existing progress; this button appeared on completed lessons in the inspected Level 1 state.
- **Unavailable:** disabled for a locked lesson.
- **Log out:** ends the learner session. Not activated.

## Level-by-level inventory

Every level displayed seven lesson cards. Progress values below are step counts shown on each card. The overall summary counts are the page's state after the respective level was selected.

### Level 1

- Summary: Total 7, Learning 0, Completed 6, Locked 1.
- Turtle Graphics — 11/11, Completed, Continue.
- Turtle Adventure — 12/12, Completed, Continue.
- print() Command — 0/18, Locked, Unavailable (disabled).
- Variable — 19/19, Completed, Continue.
- Input() Command — 22/22, Completed, Continue.
- if statement — 16/16, Completed, Continue.
- Q&A Program — 1/1, Completed, Continue.

### Level 2

- Summary: Total 7, Learning 5, Completed 2, Locked 0.
- for-if Nested Statements — 20/20, Completed, Continue.
- if-else Statement — 22/22, Completed, Continue.
- Logical Operator — 0/22, Start.
- Data type — 0/21, Start.
- Variable Modify — 0/25, Start.
- Loop Variable — 0/19, Start.
- Consolidation of Loop Variable — 0/26, Start.

### Level 3

- Summary: Total 7, Learning 7, Completed 0, Locked 0.
- if-elif-else Statement — 0/18, Start.
- Remainder and Division — 0/20, Start.
- Counter Variable — 0/17, Start.
- for Loop Accumulation — 0/20, Start.
- while Loop — 0/17, Start.
- break Statement — 0/19, Start.
- Revision — 0/17, Start.

### Level 4

- Summary: Total 7, Learning 7, Completed 0, Locked 0.
- Logical Operator — 0/20, Start.
- String index — 0/20, Start.
- String Slice — 0/23, Start.
- continue Statement — 0/26, Start.
- Nested if — 0/20, Start.
- for loop nesting (1) — 0/20, Start.
- for loop nesting (2) — 0/23, Start.

### Level 5

- Summary: Total 7, Learning 7, Completed 0, Locked 0.
- List creation and index — 0/20, Start.
- List traversal — 0/18, Start.
- append and remove — 0/20, Start.
- insert and pop — 0/23, Start.
- List slice — 0/23, Start.
- List counting and summation algorithm — 0/21, Start.
- Sum and maximum of list — 0/31, Start.

### Level 6

- Summary: Total 7, Learning 7, Completed 0, Locked 0.
- Function introduction — 0/16, Start.
- Define function — 0/22, Start.
- Function reinforcement — 0/17, Start.
- pygame introduction — 0/23, Start.
- Keyboard events — 0/19, Start.
- Mouse events — 0/19, Start.
- pygame advanced — 0/15, Start.

### Level 7

- Summary: Total 7, Learning 7, Completed 0, Locked 0.
- in and not in — 0/19, Start.
- Introduction to dictionary — 0/16, Start.
- Dictionary advanced — 0/19, Start.
- Introduction to Tuple — 0/17, Start.
- Variable Loop — 0/17, Start.
- Rock-Scissors-Paper — 0/14, Start.
- Zodiac Sign Query — 0/11, Start.

## Visual/layout notes

- Bright, playful learning interface with a warm orange gradient header, cyan/green gradient page background, rounded cream lesson cards, colorful illustrated thumbnails, and orange primary action buttons.
- Header content is grouped: title and class/unit selectors at left, learner badge at upper right, progress counts and utility controls below.
- Lesson cards use a four-column grid at the inspected desktop viewport, wrapping to a second row for seven lessons. Each card has a wide image area, title, slim progress bar/count, and bottom-left action button.
- Cards communicate completion through status text and full progress, not solely color. Locked state adds a lock indicator and disables the action.
- No mobile/tablet responsive state was inspected.

## Smart Classroom inspection limits

- The seven level lists and shared controls were inspected in the signed-in account state. Other accounts may have different classes, lesson availability, progress, or language defaults.
- Lesson detail/player screens and their in-lesson controls (coding/editor area, instructions, hints, submit/check, navigation, feedback, and completion behavior) were not opened. Start and Continue may update learning history, so those controls were not activated during this UI inventory.
- Refresh and Log out were documented from their visible controls; Log out was not activated.
