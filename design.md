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
