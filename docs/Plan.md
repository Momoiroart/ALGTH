# Algorithmics Thailand Platform — Build Plan

Sep 26, 2026 · @Algo Teacher

## Vision and roles

Algorithmics Thailand is one web app on one Supabase database, with four roles, in Thai and English, on phone and PC. Kids learn on their own, parents watch progress, teachers control what each class can open, and admins run classes, rooms and teacher pay. Courses (Luau first, Robotics second) plug in as packages, so adding Python or Scratch later needs no platform rewrite.

| Role | Signs in with | Sees | Can change |
| --- | --- | --- | --- |
| Student | Username + a password they choose (no email) | Only courses and lessons unlocked for their class, own world, avatar, XP | Own code, avatar, world, notebook |
| Parent | Email + invite code from teacher | Linked children: progress, time spent, achievements, teacher notes | Nothing on the child's work; own profile |
| Teacher | Email | Own classes, rosters, student progress, own schedule, own teaching logs and estimated pay | Lesson unlocks per class, password resets and parent invites for pupils in own classes, teaching logs |
| Admin | Email | Everything in the organization | Courses, classes, rooms, calendar, pay rates, approvals, all accounts |

One person can hold several roles (an admin who also teaches). A role switcher in the header, like the "Teaching studio" link in the Momoiro build, moves between the student, teacher and admin views without signing out.

## What to keep from each build

The new platform takes the shell and theming from prototype1, the lesson and reward loop from the Luau build, and the admin and pay logic from Walnut plus SalaryRevision. This map comes from the screenshots and design notes; the D: drive folders have not been audited yet (Phase 0).

| Source | Keep | Drop or change |
| --- | --- | --- |
| Luau Lab (momoirolualabs.netlify.app, D:/Laugame-copy) | Login pages, module sidebar with progress, task cards (Mastered / Current / Ready to start), avatar on dashboard, running compliments, My World decorating, Explorer + Properties panels, Predict-first box, 2-step hints | Pixel font only as the Luau course skin, not the whole app. Progress moves from "Saved on this device" to the database |
| prototype1 Robotics (D:/prototype1) | Rounded, circular UI; user-picked theme color; sidebar (classroom, learning path, code studio, notebook, resources); chapter cards; class + unit selectors with Total / Learning / Completed / Locked counts; star collection; notebook "A thought worth keeping" | Web simulator vs real robot toggle stays inside the Robotics course package |
| Lesson workspace (both) | 3-column layout at 4 : 4 : 2 — code editor, live world/simulator, mission + hints. Snippet key bar, Run code, Reset, Output console | Stack into tabs below 1024 px wide so tablets work |
| Walnut admin (design.md) | Teaching dashboard with course-family tabs and 4 metrics, Class management, Course list with "Create class", Account management with batch open/close, Account status tracker, Assignment review | Password column is never shown; replace with "Reset password" |
| Walnut learner view | Class + Unit dropdowns, lesson grid with Start / Continue / Unavailable (locked) | Merged into the prototype1 classroom page |
| SalaryRevision / Classbook (D:/SalaryRevision) | Pay-period view (16–30 Sep 2569), estimated pay, classes taught vs scheduled, calendar with .ics export, pay rules, class data check, saved recurring classes | Teaching logs link to real platform sessions so admins can verify them |
| Google Calendar (current schedule) | Class naming data (branch, course, start date, teacher, class code) for the one-time import | Replaced by the platform calendar with room conflict checks |

New work none of the builds has: first-login character creator, parent accounts, per-class lesson unlocking, room booking.

## Architecture and tech stack

Use one React + TypeScript app on Vite, backed by Supabase, in a pnpm monorepo. The Supabase CLI runs the whole backend locally in Docker, and the same migration files later go to the cloud project. Nothing needs rewriting at deploy time.

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | React 18 + TypeScript + Vite, React Router, TanStack Query | Existing builds are static sites on Netlify; Vite keeps them portable |
| Styling | CSS variables for theme tokens + Tailwind or plain CSS modules | Lets a kid's chosen color re-skin the whole app at runtime |
| Code editor | CodeMirror 6 | Light, touch-friendly, easy to add the snippet key bar |
| 3D / sim | Three.js (Luau world), Canvas 2D (robot track) | Reuse what the builds already render |
| Code runtimes | Luau compiled to WebAssembly; Python via Pyodide or the existing robotics interpreter | Runs in a Web Worker with a time limit so infinite loops can't freeze the page |
| Backend | Supabase: Postgres, Auth, Row Level Security, Storage, Edge Functions | One service for data, logins and files |
| Hosting | Netlify or Vercel for the web app; Supabase cloud (Singapore region) | Low latency from Thailand |
| Testing | Vitest, pgTAP for RLS policies, Playwright per role | Proves each role sees only its own data |

Repo layout:

```
platform/
  apps/web/                 one app, role-based routes
    src/routes/learn/*      student
    src/routes/family/*     parent
    src/routes/teach/*      teacher
    src/routes/admin/*      admin
  packages/ui/              theme tokens, rounded components, avatar renderer
  packages/course-sdk/      lesson schema, runtime interface, check helpers
  courses/luau/             Luau lessons, world scenes, WASM runtime
  courses/robotics/         Robotics lessons, simulator, real-robot bridge
  supabase/
    migrations/             SQL schema + RLS, versioned
    seed.sql                demo org, users, classes
    functions/              Edge Functions (create students, award XP, ics)
    tests/                  pgTAP policy tests
```

One app with four route groups is simpler than four apps: shared login, shared theme, one deploy.

## Data model

About 30 Postgres tables in six groups. Every row carries `org_id` so the platform can later host several schools or branches.

| Group | Tables | Notes |
| --- | --- | --- |
| People | `orgs`, `profiles` (id = auth user, display name), `user_roles` (user, org, role), `student_profiles` (username, avatar JSON, theme color, level), `guardian_links` (parent, student, verified) | A student row is created by an admin, never by self-signup |
| Courses | `courses`, `modules`, `lessons` (slug, type, xp\_reward, content version), `course_versions` | Lesson content lives in the course package; the database stores ids, order and rewards |
| Classes | `classes` (course, teacher, room, default time), `class_members`, `class_lesson_access` (class, lesson, state: hidden / locked / open, open\_at) | Unlocks are per class, with an optional date to open automatically |
| Learning | `lesson_progress` (student, lesson, status, attempts, hints\_used, time\_spent, completed\_at), `code_snapshots`, `predictions`, `notebook_entries`, `activity_events` | `activity_events` feeds the parent timeline and teacher session checks |
| Rewards | `xp_ledger` (append-only), `items` (cosmetic catalog: avatar part / world decoration, rarity, price), `inventory`, `world_placements` (item, x, y, z, rotation), `achievements`, `student_achievements`, `compliments` | XP and level are computed from the ledger, so balances can't drift |
| Operations | `rooms` (name, branch, capacity), `sessions` (class, room, teacher, starts\_at, ends\_at, status), `teaching_logs` (session, lessons covered, attendance, note, status: draft / submitted / approved / rejected), `pay_rates` (course level, duration, amount THB, valid from), `pay_periods` (1–15, 16–end), `payouts`, `audit_log` | `sessions` is the single calendar for both teachers and admins |

Two database rules do the heavy lifting:

1. **No double-booked rooms or teachers.** An exclusion constraint on `sessions` (using `btree_gist` and a `tstzrange` of start–end) rejects any overlapping session for the same room or the same teacher.
2. **XP only from the server.** A `security definer` function `complete_lesson(lesson_id, result)` writes progress and the XP ledger in one transaction. The browser can't insert XP rows directly.

## Access control

Row Level Security in Postgres enforces every rule below, so a bug in the frontend can't leak another child's data. Helper SQL functions (`is_admin(org)`, `teaches_class(class)`, `is_guardian_of(student)`) keep the policies short.

| Data | Student | Parent | Teacher | Admin |
| --- | --- | --- | --- | --- |
| Lessons | Only lessons with `open` access in a class they belong to | Titles of the child's lessons | All lessons in courses they teach | All |
| Progress, code, notebook | Own, read + write | Linked child, read only | Students in own classes, read | All, read |
| World and avatar | Own, read + write | Linked child, view | Own classes, view | All, view |
| Class lesson access | — | — | Own classes, read + write | All |
| Student accounts | — | — | Reset passwords in own classes (only admins create accounts) | All, including creating accounts, plus freeze / open in batch |
| Sessions and calendar | Own class times | Child's class times | Own sessions | All, plus rooms |
| Teaching logs and pay | — | — | Own, write while draft or rejected | All, approve or reject |
| Pay rates | — | — | Read | Read + write |

Student logins: Supabase Auth needs an email, so an Edge Function creates each child as `username@students.<your-domain>` with a one-time code printed on a login card. At first sign-in the child picks their own password (at least 10 characters, the same minimum as every other account, with a show/hide eye and a strength meter in kid words). The login page takes a username and maps it to that address, so kids never see an email. A teacher can reset a forgotten password back to a new one-time code. The service-role key stays inside Edge Functions, never in the browser.

## Student experience

The loop is: learn a lesson, earn XP and a gift, spend it on your avatar or world, see it praised on the dashboard.

1. **First login: "Make your explorer."** Choose your own password, then a 4-step character creator before anything else: body and skin tone, face and hair, outfit, favorite color (this sets the app theme). Then a name for their world. Kids can change it anytime in a Wardrobe page; new parts unlock through rewards.
2. **Dashboard ("My classroom").** Avatar standing in a small preview of their world, level and XP bar, star count, a "Keep building" button to the next open lesson, today's compliment ("You fixed 3 bugs this week!"), recent achievements, and the chapter cards from prototype1.
3. **Course map.** Class + Unit selectors, Total / Learning / Completed / Locked counts, and lesson cards: Mastered, Current, Ready to start, Locked (shows a lock and "Your teacher will open this soon").
4. **Lesson workspace, 4 : 4 : 2.** Left: editor with snippet keys, Run, Reset, Output. Middle: the world or simulator that reacts to the code, with Explorer and Properties where the course needs them. Right: mission, Predict first, 2 hints then Show answer, and a notebook note. Steps (Predict → Try → Fix → Explain → Done) sit at the top of the right column.
5. **Rewards on completion.** XP by result: base XP, a bonus for no hints, a bonus for a correct prediction. Every level up gives a gift box with one avatar part or world decoration. Achievements for streaks, first bug fixed, all lessons in a module.
6. **My World.** A shared world across courses (not per course), so rewards from Luau and Robotics end up in one place. Drag, rotate and place items; snapshot saved to Storage for the parent view.
7. **Theme.** Kid picks an accent color and light or dark. Rounded, circular components from prototype1 everywhere; each course can add its own skin (the Luau pixel font in Luau lessons only).

XP numbers to start with: lesson 50 XP, no-hint bonus 20, correct prediction 10, level every 200 XP. Tune after the pilot.

## Parent, teacher and admin views

### Parent (`/family`)

- Child switcher if they have several kids.
- This week: minutes learned, lessons completed, hints used, streak.
- Course progress bars per module and the next lesson.
- Achievements and a picture of the child's world and avatar.
- Teacher notes from teaching logs marked "share with parents".
- Upcoming class times from the calendar.
- Linking: the teacher prints a parent invite code per child; the parent signs up with email and enters it.

### Teacher (`/teach`)

| Page | What it does |
| --- | --- |
| Today | Sessions today, room, roster, one tap to start the class log |
| My classes | Roster, progress grid (students × lessons, colored by status), who is stuck (3+ failed runs or both hints used) |
| Lesson access | Toggle each lesson Hidden / Locked / Open for the class, or "open next lesson" at class start; optional auto-open date |
| Students | Reset password (new one-time code), parent invite codes. New accounts and login cards come from an admin |
| Review | Student code snapshots and predictions, leave a comment or a star |
| Class logs | After each session: lessons covered, attendance, note. Submit for approval |
| My income | Current pay period, estimated pay, taught vs scheduled, breakdown by course, pay date (Classbook layout) |
| Calendar | Month view, export .ics with a reminder 1 day before at 08:00 |

### Admin (`/admin`)

The Walnut console, extended with the Classbook pages:

| Page | What it does |
| --- | --- |
| Dashboard | Course-family tabs; total classes, students, completed lessons, average score; completion trend by class; top students; hours taught this period |
| Classes | Filter by course, teacher, branch; create class from course; assign teacher, room and weekly time; add, move or remove pupils (admins only) |
| Courses | Catalog cards, publish versions, set default unlock order |
| Accounts | Students, parents and teachers; create student accounts in bulk (CSV of names) and print login cards with username + one-time code; batch open / freeze; no password column |
| Account status | Per class: created, activated, frozen, not activated |
| Calendar and rooms | All sessions by room or teacher, drag to move, conflicts blocked |
| Teaching log review | Queue of submitted logs with an evidence check, approve or reject with a reason |
| Pay | Rates, pay periods, per-teacher totals, export to CSV / Excel for payroll |
| Audit log | Who changed access, accounts, rates or approvals, and when |

## Phone and PC layout

Every page works on a phone (360 px wide) and a PC (1440 px+); tablets get the in-between layout. Build mobile-first with three breakpoints: phone under 640 px, tablet 640–1024 px, desktop over 1024 px.

| Area | Phone | Tablet | PC |
| --- | --- | --- | --- |
| Navigation | Bottom tab bar (Home, Learn, World, Me) | Collapsible icon rail | Full sidebar |
| Lesson workspace | Tabs: Mission / Code / World / Output; Run button fixed at the bottom; snippet keys above the keyboard | Code and World side by side, Mission in a slide-out drawer | 4 : 4 : 2 columns |
| My World editor | Tap to place, pinch to zoom, two-finger rotate; lower 3D quality | Same as phone, larger canvas | Mouse drag, scroll zoom, keyboard rotate |
| Teacher Today + class log | Phone-first: filled right after class | Same | Same, wider |
| Progress grid | Scrolls sideways with the student column pinned | Same | Full grid |
| Admin tables | Become cards with the 3 key fields | Tables | Tables with filters |
| Calendar | Day list | Week | Month and room board |

Rules for both ends: touch targets at least 44 px, no hover-only actions, Thai text tested at the longest length (Thai labels run longer and need line height 1.6+), and the app installable as a PWA. Playwright runs every role at 390 × 844 and 1440 × 900, plus a manual check on a real Android phone, an iPad and a Windows PC.

## Operations: calendar, rooms, logs and pay

Every class meeting is one `sessions` row. The teacher calendar, the admin room board, the class log and the pay total all read from that same row, so they can't disagree.

**Scheduling.** A class has a weekly pattern (for example Sat 10:30, 90 min, room PK.3). The platform generates sessions for the term. Moving or cancelling one session changes only that row. Overlaps for a room or a teacher are rejected by the database, and the room board shows free slots per branch.

**Import from Google Calendar.** A one-time script reads the current calendar export (.ics) and parses titles like `PK.4 PythonS 27Dec25 กลุ่มเอ*.1 .ครูเอ cj00` into room, course, start date, student group, teacher and class code. Rows it can't parse go to a review list.

**Class log and verification flow:**

```mermaid
flowchart LR
  A[Session ends] --> B[Teacher fills log: lessons, attendance, note]
  B --> C[Submitted]
  C --> D{Evidence check}
  D -->|matches| E[Auto-suggest approve]
  D -->|mismatch| F[Flag for admin]
  E --> G[Admin approves]
  F --> G
  F --> H[Rejected with reason]
  H --> B
  G --> I[Counts toward pay period]
```

The evidence check compares the log with platform data for that session window: the session exists and wasn't cancelled; the teacher is assigned; students marked present have activity events during the class; lessons listed were opened or worked on. It suggests, the admin decides.

**Pay.** Rate rules come from the rules page in D:/SalaryRevision (copied in Phase 0), per course level and duration (for example basic course, 90 min = ฿300). Pay periods run 1–15 and 16–end of month, paid on the 1st and 16th. The teacher sees an estimate from submitted logs and a confirmed amount after approval. Admins export a period to CSV or Excel.

## Importing the teaching feedback history

The "Teaching Feedback 2026" form responses become the platform's first 5 years of class logs. The CSV has 37,098 rows from 14 Oct 2021 to 25 Sep 2026, 136 teachers, 5,229 class names and 34 course names. Imported logs are history only: they show in reports and teacher records but are never paid again.

| CSV column | Goes to | Cleaning needed |
| --- | --- | --- |
| ประทับเวลา (timestamp) | `teaching_logs.submitted_at` | Two formats: `14/10/21:1514` (old) and `25/9/2026, 18:38:28` (new) |
| 1. Teacher | `profiles` (teacher) | 136 names like `Teacher A (ครูเอ)`; admin confirms the match to each teacher account once |
| 2. Class name | `classes` | New format `ck00.THA_Mars_24Sep26_GroupA.1_Fri_17h-ครูบี=PK` → class code, course, start date, group, day, time, teacher, branch. Old names without a code group by exact name |
| 3. Class type | `sessions.kind` | 16 spellings → 8 types: Private, Group, Weekly, Intensive, Intro lesson, Make-up, Catch-up, plus Cancelled |
| 6. Time & Date | `sessions.starts_at` | `11/9, 13:30` has no year: take it from the timestamp; new rows are full dates |
| 7. Course name | `courses` | Merge variants (`The Coding Knight` = `Coding Knight`); `, IECC` becomes a tag |
| 8. Number of students | `teaching_logs.present / total` | `1/1 (ชื่อ)`, `2//2` → two numbers |
| 9. Module & Lesson | `teaching_logs.lessons[]` | `M3L4`, `m6l1`, `M6L9 +M6L10`, `Project Test` → list of lesson ids, free text kept |
| 10. Problems / recommendations | `teaching_logs.note` | Kept as is |
| Student 1–8 name, Status, Comment | `attendance` rows (one per student) | Unpivot 8 slots; nicknames are not unique |
| 5. Language / TA / Mix | `teaching_logs.language`, `is_ta` | Split `ไทย, TA` into language + TA flag |
| 4. Duration | `sessions` length in minutes | 30+ spellings: `1:30`, `1.3`, `1 ชม 30 นาที`, `1 hr 30 min` → 90 |
| 11. Extra files | `teaching_logs.attachments` | Google Drive links kept |
| Mnt, date, #Kids, class time, blank and formula columns | Ignored | Sheet helper columns with `#REF!` |

How the import runs:

1. Load the CSV untouched into an `import_raw` table.
2. A TypeScript script parses each row into `import_staging` with a `problems` field. Unit tests cover every format listed above.
3. An admin page shows the counts and the rows that failed, grouped by problem, to fix or skip.
4. Students from the history become `legacy_students` keyed by class code + nickname. They are not login accounts; an admin links them to real student accounts later so a child's history follows them.
5. Approve → rows copy into `sessions`, `teaching_logs` (status `imported`) and `attendance`.

Student comments in this data are about individual children, so they stay visible to teachers and admins only. Keep the CSV out of the git repo.

## Course package format

Each course is a folder that exports a manifest, lesson files and a runtime. The platform only knows this interface, so Luau and Robotics look the same to it.

```ts
// packages/course-sdk
export interface Lesson {
  id: string;              // "luau.foundations.01"
  module: string;          // "foundations"
  title: string;           // "Find the missing platform"
  kind: "fix-bug" | "complete" | "change" | "build";
  minutes: number;
  starterCode: string;
  scene: string;           // world or track id the runtime loads
  predict?: { question: string; options: string[]; answer: number };
  hints: [string, string];
  answer: string;
  checks: Check[];         // e.g. property Platform.Transparency == 0
  xp: number;
}

export interface CourseRuntime {
  mount(el: HTMLElement, scene: string): void;   // middle column
  run(code: string, signal: AbortSignal): AsyncIterable<RunEvent>;
  evaluate(checks: Check[]): CheckResult[];
  reset(): void;
}
```

- Lesson text is written in English and Thai side by side (`title: { en, th }`).
- Content ships with the app build. The database stores the course version each class uses, so editing a lesson never breaks a class mid-term.
- Checks run in the browser and the result is sent to `complete_lesson`. That is enough for kids; add server re-checks only if cheating becomes a real issue.

## Roadmap

About 12 weeks for one developer working with Claude, built and tested fully on the local Supabase until Phase 8. Each phase ends with a gate that must pass before the next starts.

| Phase | Weeks | Build | Gate to pass |
| --- | --- | --- | --- |
| 0. Audit and setup | 1 | Read D:/prototype1, D:/Laugame-copy, D:/SalaryRevision; list reusable components; create monorepo; `supabase init` + `supabase start` | App boots locally and talks to local Supabase |
| 1. Foundation | 2–3 | Schema + RLS migrations, seed data, login pages (Luau Lab style), student username login with first-login password choice, Thai/English switch, role switcher, theme tokens | pgTAP tests prove each role only sees its rows |
| 2. Student core | 3–5 | Character creator, dashboard, course map, 4 : 4 : 2 workspace, port the 18 Luau lessons, progress saving | A seeded student finishes Foundations and progress survives logout |
| 3. Rewards and world | 5–6 | XP ledger, levels, gift boxes, items catalog, wardrobe, My World editor, achievements, compliments | Completing a lesson grants XP once, even if the button is clicked twice |
| 4. Teacher studio | 6–7 | Classes, rosters, password resets + parent invites, lesson access toggles, progress grid, review (bulk student accounts + login cards are on the admin side) | A locked lesson can't be opened by a student, even via direct URL |
| 5. Parent view | 7–8 | Invite codes, child dashboard, weekly summary, world snapshot | Parent sees only linked children |
| 6. Operations | 8–10 | Rooms, sessions, conflict constraint, calendar views, .ics export, Google Calendar import, teaching feedback history import, class logs, evidence check, pay rates, income page, admin approval, CSV export | September 2569 data reproduces the Classbook totals |
| 7. Robotics course | 10–11 | Port prototype1 lessons and simulator into `courses/robotics` | A class can have both courses; rewards land in one world |
| 8. Cloud and pilot | 12 | Deploy to Supabase cloud + Netlify, one real class, 2 teachers, their parents | 2 weeks of real use with no data leaks and logs approved on time |

Admin dashboard charts and assignment review can slide to after the pilot if time runs short; access control, progress and pay can't.

## Local testing, then Supabase cloud

Build everything against the local Supabase stack; going live is linking a cloud project and pushing the same migrations.

### Local (Windows)

1. Install Docker Desktop, Node 20+, pnpm, and the Supabase CLI (`scoop install supabase` or `npx supabase`).
2. `supabase init` then `supabase start` — gives local Postgres, Auth, Storage, Studio at `http://localhost:54323` and an email inbox for testing at `http://localhost:54324`.
3. Write schema changes as files: `supabase migration new add_sessions`. Never edit tables by hand in Studio.
4. `supabase db reset` rebuilds the database from migrations + `seed.sql` in seconds. Seed: 1 org, 2 branches, 6 rooms, 1 admin, 3 teachers, 4 classes, 20 students, 5 parents, 3 weeks of sessions.
5. `supabase functions serve` runs Edge Functions locally.
6. Tests: `supabase test db` (pgTAP RLS tests), `pnpm test` (Vitest), `pnpm e2e` (Playwright logging in as each seeded role).
7. Put the local URL and anon key in `apps/web/.env.local`.

### Cloud

1. Create a Supabase project in the Singapore region; save the database password.
2. `supabase link --project-ref <ref>` then `supabase db push` to apply migrations.
3. `supabase functions deploy` and `supabase secrets set` for any keys.
4. In the dashboard: set Site URL and redirect URLs, turn off public email sign-up (accounts are created by admins), set up SMTP for parent emails, create Storage buckets `avatars` and `worlds` with policies.
5. Deploy the web app to Netlify with the cloud URL and anon key as environment variables.
6. Load real data: the admin account, rooms, pay rates, the Google Calendar import, then classes and students.
7. Keep two projects: `staging` for testing migrations, `production` for real kids. Every change goes local → staging → production.
8. Backups: move to a paid plan with daily backups before real children's data goes in (check Supabase's current plan limits at that time).

## Risks and open questions

| Risk | Fallback |
| --- | --- |
| Children's personal data (Thailand PDPA; parental consent for minors) | Store first name + nickname only, no student email or photo; parent consent checkbox at linking; data export and delete on request |
| Luau WASM or Pyodide too heavy on school tablets | Load the runtime only inside lessons; test on the weakest device in Phase 2 |
| Porting three codebases takes longer than planned | Phase 0 audit decides: rebuild pages on the new shell, reuse only engines (runtimes, 3D scenes, simulator) |
| Pay disputes if the evidence check is wrong | It only flags; the admin always decides and the reason is logged |
| Scope creep in rewards and world | Ship 30 items and 10 achievements first; add more as content, not code |

Decisions made:

| Topic | Decision |
| --- | --- |
| Name | Algorithmics Thailand |
| My World | One world shared by all courses |
| Student password | Child chooses their own at first login; teacher can reset |
| Pay rules | Taken from the rules page in D:/SalaryRevision |
| Languages | Thai and English from day one, switchable anytime; all UI text through i18n files |
| Devices | Phone and PC both first-class |
| History data | Import the teaching feedback form responses (37,098 rows) and the Google Calendar |

Still open:

- [ ] Is the real-robot connection (Web Bluetooth / USB) in scope for the pilot?
- [ ] Are PK.1–PK.4 rooms in one building or separate branches?
- [ ] Where does SalaryRevision store its data today, and does it need importing too?
- [ ] Who confirms matches between history nicknames and real student accounts?

Next step: connect the three D: drive folders to this session so the Phase 0 audit can map real components to this plan.
