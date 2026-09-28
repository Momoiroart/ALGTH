# Algorithmics Thailand Phase 0 audit

26 September 2026

The three builds contain useful learning engines and interface components. Reuse those components inside a new platform shell; rebuild identity, authorization, persistence, rewards and approved payroll around organization-scoped Supabase data. Copying any existing app wholesale would retain its current access and data assumptions.

**Audit approved on 26 September 2026.** The owner authorized setup after a verified backup and selected React 19. This document records the audit findings; live implementation and gate evidence are tracked in `PROGRESS.md`.

## 1. Plan reviewed

Read `algorithmics-thailand-build-prompt.md`, `docs/Plan.md` and `docs/Plan.docx` completely. The Word file contains 419 paragraphs, including 12 tables, with no embedded images, tracked changes, comments, headers, footers or notes parts. Its word/number content matches the Markdown after removing formatting and list markers: 20,226 normalized characters in each. No substantive difference was found. This was a content review, not a Word layout certification; neither plan was edited.

The actual Word and Markdown filenames use `Plan`, rather than the uppercase `PLAN` spelling in the prompt. Windows resolves either spelling; use consistent case when moving to a cross-platform repository.

### Understanding in ten points

1. One Thai/English application serves students, parents, teachers and admins, including people with multiple roles.
2. A React/TypeScript Vite monorepo uses local Supabase through Phase 7; cloud deployment and a real pilot are Phase 8.
3. Teachers create student accounts. Children sign in with usernames, choose their password at first login, then create an avatar and world.
   - Superseded 28 Sep 2026 (Owner): only admins create student accounts and add, move or remove pupils; teachers reset passwords and send parent invites for pupils in their own classes.
4. Reuse the robotics shell and theme logic, Luau learning and world components, and verified Classbook calculation utilities.
5. Courses plug into a shared SDK, beginning with 18 Luau lessons and adding Robotics in Phase 7.
6. Lessons use a 4:4:2 desktop workspace and deliberate phone/tablet layouts, with Thai text and touch interaction tested.
7. The database owns class lesson access, learning progress, code snapshots, predictions and notebook entries.
8. A transactional database function awards XP once; cosmetics from every course belong to one student world.
9. Parents see linked children; teachers manage their classes and logs; admins manage accounts, rooms, schedules, approvals and pay.
10. Historical feedback is staged and reviewed privately. Imported history must never generate a second payment.

## 2. Audit scope and method

| Requested source | Actual source inspected | Scope |
| --- | --- | --- |
| `D:/prototype1` | Same folder, application baseline `ed7881f` | UI, themes, editor, runtime, simulator, lesson state, demo admin and tests |
| `D:/Laugame-copy` | `D:/LuauGame - Copy` | Auth screens, 18 lessons, Luau WASM, Three.js scenes, avatar/world, persistence, rewards and tests |
| `D:/SalaryRevision` | Same folder | Rules page, all pay branches, dates, calendar, storage, schedule reconciliation and tests |

Three agents inspected separate source trees; the primary agent reconciled the findings and checked the pay engine independently. No application source was changed, no existing apps were rebuilt, no external database was queried, and no real teaching records were imported. Credentials and `.env` values were not read. Audit writes are limited to this report, `PROGRESS.md`, and the build prompt's required `data/` Git exclusion.

Evidence paths below identify source files and lines. Dependency ranges are described as declared unless a lockfile resolution is explicitly identified. Existing test files and historical reports are not presented as fresh test results.

## 3. Robotics source

All paths in this section are relative to `D:/prototype1`.

| Area and main files | Verified behavior | Reuse or rebuild |
| --- | --- | --- |
| `package.json:34`, `src/App.jsx:42` | React declared `^19.1.0`, Vite `^6.1.0`; JavaScript/JSX and manual history routing | Extract components; introduce TypeScript, React Router and query/repository boundaries |
| `src/ThemeChooser.jsx:27`, `:73`; `src/themes.css` | Preset/custom color tokens, contrast-aware color selection and local persistence | Reuse tokens and picker; add account persistence, localized copy and the plan's explicit light/dark preference |
| `src/App.jsx`; `src/LessonPlayer.jsx`; `src/CodeStudio.jsx`; `src/split-workbench.css` | Classroom, notebook, full guide, standalone studio and 4:4:2 desktop workbench | Reuse interaction patterns; adapt navigation and tablet/phone behavior after the layout decision |
| `src/PythonEditor.jsx:44`, `:63` | CodeMirror 6, Python completion, selection-aware snippet keys, undo/redo and inline Run | Extract a shared editor with course-specific language/completion configuration |
| `src/runtime/python-client.js:22`; `src/runtime/python-worker.js:23` | Actual Pyodide Python in a disposable worker; private message channel; 30-second startup and 5-second execution deadlines | Reuse runtime, cancellation, normalization and boundary tests in the Robotics package |
| `src/runtime/buggy_simulator.py`; `src/RobotPlayground.jsx:41`, `:108`; `src/RobotReplica.jsx` | Event-based robot state, SVG track/replica, wheel replay and recorded/synthesized sound previews | Reuse inside Robotics. This renderer is SVG, not the Canvas renderer described in the plan |
| `src/RobotUploadGuide.jsx`; `docs/walnut-local-integration.md` | Real-robot preparation is a Walnut handoff; direct browser upload has not been established | Preserve the honest handoff until pilot hardware scope and protocol are confirmed |
| `src/App.jsx:31`, `:48`; `src/Admin.jsx:7` | Admin view is selected by pathname; unlocks and demo classes use browser state | Rebuild authentication and server-enforced access. Preview isolation is not authorization |
| `src/CodeStudio.jsx:9`, `:50`; `src/LessonPlayer.jsx:8`, `:61`; `src/App.jsx:66` | Drafts, responses, notes and progress are browser-local | Replace with authenticated repositories; agree on a local-data migration policy for shared devices |
| `src/LessonPlayer.jsx:88` | A local quiz awards completion; simulator success does not award a star | Preserve lesson pedagogy while replacing completion/reward writes with the platform service |
| `docs/visual-lesson-qa.md:65`; `tests/`; `playwright.*.config.js` | Previous revision recorded 152 targeted browser checks across multiple runs, including fixture reruns | Reuse regression coverage; add Thai, all four roles, tenant isolation, RLS and real-device gates |

No existing Supabase-backed identity or organization-level authorization was established in this build. Hard-coded UI strings need extraction into `th` and `en` files. Existing local drafts must not be silently assigned to whichever child next signs in on a shared computer.

## 4. Luau source

All paths in this section are relative to `D:/LuauGame - Copy`.

| Area and main files | Verified behavior | Reuse or rebuild |
| --- | --- | --- |
| `package.json:28`, `:30`, `:40`, `:41` | Declares React `^19.3.0`, Three `^0.186.0`, TypeScript `^7.0.2`, Vite `^8.3.0` | Audit dependencies before porting; do not copy this manifest into the platform unchanged |
| `src/App.tsx:35`, `:110` | Local view state and hash navigation | Replace with the platform's four route groups |
| `src/components/AuthPage.tsx:48`, `:55`, `:67`, `:117` | Email recovery, public signup, email/password login and an eight-character signup minimum | Reuse visual patterns and password visibility; rebuild teacher-created username accounts, first login, invitations and role switching |
| `src/runtime/luau.mjs:10`; `src/runtime/engine.mjs:95` | Uses `luau-web` WASM and a real Luau VM with an educational scene API | Reuse. It is neither a toy string parser nor the Roblox service/runtime |
| `src/runtime/client.ts:4`, `:13`; `src/runtime/engine.mjs:95` | Disposable workers, 15-second startup/3-second run deadlines, 20,000-character source limit, 200-change cap, bounded output and VM cleanup | Preserve these lifecycle and resource boundaries in the SDK adapter |
| `src/lessons.ts:9`; `src/advanced-lessons.ts:14`; `src/types.ts:15` | Five base lessons plus thirteen factory-created lessons; executable checks | Port all 18 lessons with their checks and content-version mapping |
| `src/App.tsx:148`, `:169`, `:257` | Completion/mastery distinction, predictions, progressive hints, answers and individual checks | Reuse the learning loop; adapt to the approved platform phases/reward policy |
| `src/components/World.tsx:22`, `:35`, `:174`, `:189`, `:302` | Three.js, OrbitControls, raycasting, drag interactions and resource cleanup | Reuse rendering/interaction; decouple lesson scene state from persistent world cosmetics |
| `src/components/AvatarPreview.tsx:26`; `src/components/MyWorld.tsx:8`; `src/lib/rewards.ts:58` | SVG avatar, outfits/hats/props/placements and a Three.js world | Reuse primitives. The full first-login body/skin/face/hair creator and parent snapshots remain new work |
| `src/components/Dashboard.tsx:24`, `:107` | Activity/encouragement presentation and avatar dashboard | Reuse presentation; derive facts from authoritative platform events |
| `src/lib/progress.ts:40`, `:55`, `:88`; `src/lib/rewards.ts:93` | User/guest-scoped local state plus optional Supabase progress, claims and loadout sync | The plan's browser-only persistence description is incomplete. Replace adapters rather than assuming there is no database work to migrate |
| `src/lib/rewards.ts:127`, `:155`; `supabase/migrations/002_workshop.sql:22`, `:26` | Rewards are awarded in the browser, levels use 100 XP, and policies permit users to insert their own reward claims | Rebuild reward authority for server-only awards and the plan's 200-XP level rule |
| `supabase/migrations/001_learning_lab.sql:5`, `:50` | Profiles, teachers, classes, enrollments and ownership/class policies | Rebuild for organizations, multi-role accounts, guardians and per-class lesson access |
| `tests/runtime.test.mjs:76`; `tests/database.test.mjs:4`; `playwright.config.ts:7` | Four Node test files, fourteen browser specs, PGlite migration checks; configured browser is Edge at 1440x1080 | Keep semantic tests; add local-Supabase pgTAP and the required role/device matrix |

Existing bilingual copy uses inline calls, for example `AuthPage.tsx:102`, rather than the dedicated i18n files mandated by the build prompt. These strings need migration as well as translation coverage.

## 5. SalaryRevision source

All paths in this section are relative to `D:/SalaryRevision`.

The app is a teaching-income estimate and reconciliation tool, not an approved payroll ledger. Its reusable core is the calculation/date logic and conservative schedule matching. Authentication, storage, approval and pay snapshots need integration with the new platform.

| Main files | Purpose and evidence | Recommendation |
| --- | --- | --- |
| `package.json:1`; `package-lock.json:1763`, `:1920` | React declared `^19.2.0`, resolved `19.3.0`; Vite declared `^7.2.4`, resolved `7.3.6`; JSX/CSS | Port utilities/components selectively into the agreed TypeScript stack |
| `src/main.jsx:16`, `:25`, `:156` | Auth, hash navigation, session editor and persistence orchestration | Replace orchestration with platform routes and repositories |
| `src/Workspace.jsx:14`, `:45`, `:74` | Income period dashboard, register, calendar, ICS export and Rules page | Reuse page patterns, after correcting rule wording and applying the shared UI/i18n system |
| `src/pay.js:1` | Courses, pay calculation, periods, recurring dates, currency formatting | Characterize and port pure utilities; move final payroll authority to the server |
| `src/data.js:21`, `:24` | Browser `classbook-v1` storage or optional Supabase, with 500-row paged reads | Determine which store contains operational data; replace with organization-scoped repositories |
| `src/ComparisonView.jsx:50`; `src/comparison.js:3` | Schedule/log comparison, exact matches first, ambiguity protection and discrepancy flags | Reuse matching logic as evidence, not automatic payroll approval |
| `src/OrganizerAudit.jsx:10`; `src/reconcile.js` | Nine-column organizer schedule CSV parser | Useful normalization patterns; not the required 51-column teaching-feedback importer |
| `supabase/schema.sql:14`; `supabase/audit-import-migration.sql:45` | Teacher-owned JSON session records, edit history, templates, schedule coverage and import metadata | Rebuild normalized schema, multi-role RLS, approvals, effective-dated rates and historical nonpayment protection |

### 5.1 Pay rules from the Rules page and calculation path

The Rules page is `src/Workspace.jsx:74`. It reads `formula`, `courseRates`, `bonusRule`, `taRule`, `cudRule` and `payDateRule` from `src/i18n.jsx:6` and subsequent overrides at lines 9, 34, 35 and 60. The table records every rate and adjustment exposed by that page and the linked engine. It distinguishes implementation from wording conflicts; these are not newly approved business policies.

| Rule | Exact current rate or behavior | Evidence |
| --- | --- | --- |
| CodingKnight | THB 500 per 90 minutes | `src/pay.js:2` |
| MarsAcademy | THB 500 per 90 minutes | `src/pay.js:2` |
| GameDesign / Roblox | THB 600 per 90 minutes | `src/pay.js:3` |
| Unity GameDesign | THB 600 per 90 minutes | `src/pay.js:3` |
| PythonStart | THB 600 per 90 minutes | `src/pay.js:4` |
| PythonPro | THB 600 per 90 minutes | `src/pay.js:4` |
| Front End | THB 600 per 90 minutes | `src/pay.js:4` |
| Mixed regular courses | Highest selected course rate, not the sum | `src/pay.js:23` |
| Regular calculation | `(base + attendance bonus + English bonus) * minutes / 90 * TA multiplier` | `src/pay.js:23` through `:29` |
| Attendance source | Count student entries with truthy `present` | `src/pay.js:22` |
| Fewer than 3 present | THB 0 attendance increment | `src/pay.js:24` |
| At least 3 present | THB 100 base-session increment; no further attendance bands; duration-scaled | `src/pay.js:24`, `:27` |
| English instruction | THB 100 base-session increment, duration-scaled, except CUD | `src/pay.js:25`, `:27` |
| TA multiplier | 0.5 of the whole amount, including bonuses; applies to regular, CUD and IL | `src/pay.js:29`; `README.md:64` |
| Published TA example | THB 600 + THB 100 + THB 100, 90 minutes, TA -> THB 400 | `src/i18n.jsx:6` |
| CUD | THB 900 * minutes / 90; no attendance/English increments; TA still applies | `src/pay.js:23` through `:29` |
| IL | THB 300 per 60 minutes; attendance/English increments and TA apply | `src/pay.js:23` through `:29` |
| IL duration eligibility | Duration other than exactly 60 minutes requires review and is ineligible | `src/pay.js:28`, `:30` |
| Zero-attendance taught session | Review required and ineligible, including CUD | `src/pay.js:28`, `:30` |
| Explicit review status | Review required and ineligible | `src/pay.js:28`, `:30` |
| Eligible session | `status === 'taught'` and no review condition | `src/pay.js:30` |
| Scheduled/other status | Excluded from estimated earnings | `src/pay.js:30`; `src/Workspace.jsx:14` |
| Cancellation | Form stores Cancelled / needs review as `review`; no cancellation-compensation formula | `src/main.jsx:115`; `README.md:72` |
| Future teaching date | Editor forces `scheduled`; the calculation function itself does not validate the date | `src/main.jsx:108`; `src/pay.js:21` |
| Per-session rounding | `Math.round(raw * 100) / 100`, two decimal places; stated as provisional | `src/pay.js:29`; `README.md:72` |
| Period total | Sum individually rounded eligible session amounts | `src/Workspace.jsx:14` through `:17` |
| First pay period | Teaching dates 1-15 inclusive; payday on the same month's 16th | `src/pay.js:7` through `:11` |
| Second pay period | Teaching dates 16-month end inclusive; payday on next month's 1st | `src/pay.js:7` through `:11` |
| Calendar boundaries | Current date uses Asia/Bangkok; actual month length and leap years are used | `src/pay.js:6`, `:9` |
| Private/Group/Catch up/Make-up | No separate rate override; only CUD and IL branch specially | `src/main.jsx:112`; `src/pay.js:23` |
| Published qualification | Estimates until payroll approval and rounding are finalized | `src/i18n.jsx:6` |
| Final approval, locked payout or salary snapshot | Not implemented | `README.md:72`; `supabase/schema.sql:14` |

No overtime, tax, withholding, travel premium, delivery-mode premium, minimum payable duration or further attendance bands were established by this audit. These must not be invented. The plan's illustrative basic-course THB 300/90-minute example is not a verified current rate: the implemented THB 300 rate is IL per 60 minutes.

### 5.2 Pay wording and implementation discrepancies

1. The headline formula always divides by 90 and omits the TA multiplier (`src/i18n.jsx:9`, `:35`). The implementation divides IL by 60 and halves the full amount for TA (`src/pay.js:26`, `:29`). Approve branch-specific wording before porting it.
2. The final bonus copy says capped at THB 100 (`src/i18n.jsx:34`, `:60`). The engine caps the increment before duration scaling: a 180-minute regular session has a THB 200 group contribution. Confirm whether the engine or a flat final cap is the intended policy.
3. Future dates are protected only by the editor. Imported/API-written future `taught` records can be counted because `calculate()` does not check dates and the current schema only validates that session data is a JSON object (`src/main.jsx:108`; `src/pay.js:21`; `supabase/schema.sql:18`). The new server must enforce payable eligibility.
4. Schedule discrepancies flag issues without changing the estimated amount (`src/ComparisonView.jsx:50`; `src/comparison.js:20`). Keep evidence review distinct from approval.
5. There is no historical/already-paid exclusion in the calculation (`src/pay.js:30`). Imported feedback needs an enforced nonpayable origin/status, even if later edited.
6. Rates are hardcoded and have no effective dates. Current roles are teacher/organizer, without an organization boundary (`src/pay.js:1`; `supabase/schema.sql:2`, `:14`). Preserve approved historical calculations through rate versions and payout snapshots.
7. `datesBetween()` stops after 366 iterations while the editor checks the generated span (`src/pay.js:13`; `src/main.jsx:107`). A longer requested range can silently truncate. Validate the requested range before expansion.

### 5.3 Calendar, storage and import behavior

- Recurrence expands into independent session rows; no stored master recurrence rule or exception model was established (`src/main.jsx:104`). Duplicate checks match teacher/date/time/normalized class name; they do not reject overlapping teachers or rooms (`src/main.jsx:36`; `supabase/schema.sql:24`).
- Saved classes are detail templates. Reuse clears prior lesson/notes/comments, resets attendance and starts a new editable session (`src/main.jsx:85`). Do not interpret templates as approved rosters or completed sessions.
- ICS exports upcoming scheduled sessions as a snapshot, not synchronization. Existing reminders are one day before plus 08:00 on the same day, or class start for earlier classes (`src/Workspace.jsx:45`). This differs from the plan's one-day-before-at-08:00 instruction and needs an explicit choice.
- Local mode stores sessions/templates in browser `classbook-v1`, initially empty. JSON backup download exists; no restoration UI or automatic local-to-cloud migration was established (`src/data.js:21`; `src/main.jsx:76`; `README.md:12`, `:35`).
- Cloud mode reads accessible Supabase records in 500-row pages, including history beyond the displayed pay period (`src/data.js:24`). No remote records or browser storage were accessed for this audit.
- The existing organizer import takes nine schedule columns, at most 10,000 rows and a 93-day range. It replaces official schedules for that date range, records coverage, and does not create teaching payroll logs (`src/OrganizerAudit.jsx:10`; `supabase/audit-import-migration.sql:45`). It cannot substitute for the new feedback-history import.
- A September 2569 payroll baseline was not available from the inspected source-tree file inventory. The acceptance gate needs an authorized baseline and independently approved expected totals. Source formulas alone cannot prove reconciliation.

## 6. Privacy and delivered history

The delivered file is `data/Teaching Feedback 2026 - tafb26 Response - response.csv`, rather than the prompt's `data/teaching-feedback.csv` name. It was not renamed, copied into fixtures, imported or printed. An aggregate-only CSV pass confirmed:

| Aggregate | Verified count |
| --- | ---: |
| Nonempty data rows, excluding header | 37,098 |
| Columns in header and every row | 51 |
| Distinct nonempty teacher values after trimming | 136 |
| Distinct nonempty raw class-name values | 5,229 |
| Distinct nonempty class-name values after trimming | 5,032 |
| Distinct nonempty course-name values after trimming | 34 |

The class-count difference is whitespace normalization, not evidence that 197 classes should be merged. Class/student identity matching still requires review. The plan's stated date range was not independently parsed in this limited count check.

`data/` was initially untracked but not ignored. Added the explicitly required ignore rule; `git check-ignore data` succeeds and `git ls-files -- data` is empty. No student names or comments were put into this report, fixtures or audit logs. No live SalaryRevision data or operational account credentials were retrieved.

## 7. Architecture and specification decisions

These are discrepancies to resolve before the relevant implementation, not silent substitutions for the plan.

| Decision | Evidence and consequence | Options and recommendation |
| --- | --- | --- |
| React baseline | Plan specifies 18; all three manifests use 19 | Resolved: owner selected React 19 to reuse existing components |
| Robotics rendering | Plan says Canvas 2D; existing track/replica is SVG | Retain tested SVG renderer (recommended), or budget an intentional Canvas rewrite |
| Tablet layout | Plan reuse table says tabs below 1024; detailed layout table says side-by-side Code/World with Mission drawer; current robotics uses 700/1100 breakpoints | Use the detailed phone/tablet/desktop table (recommended), or require tabs for all widths below 1024. Preserve the visible desktop guide and bottom notes |
| Courses per class | Data model has one `classes.course`; Phase 7 requires both courses in one class | Add class-course memberships with pinned versions (recommended), or keep one course per class and revise the gate to student enrollment in multiple classes |
| Localized course SDK | Interface says `title: string`; prose mandates bilingual titles | Use localized values or translation keys consistently for all learner-facing fields; decide before content migration |
| Runtime lifecycle | Example SDK omits disposal, input updates, deadlines and structured failures | Extend adapter contract to preserve cancellation, disposal, input changes and versioned results |
| Runtime security | Python executes user code in Pyodide; a worker/private channel alone does not block same-origin requests | Define runtime origin/network isolation before authenticated integration; never expose privileged credentials to course workers |
| Authoritative completion | Plan intentionally permits browser checks but requires server-only XP | Server must validate authenticated student, organization, enrollment/access, pinned lesson version, bounded result shape and idempotency. Decide explicitly whether browser correctness claims remain trusted as the plan proposes |
| Progress writes | Access table allows own progress writes while `complete_lesson` owns completion | Separate editable drafts/attempts from completion/reward fields; students must not grant themselves completion by direct table update |
| Import/parent schema | Import sections introduce `attendance`, `legacy_students`, `import_raw`, `import_staging` and `imported` status; parent notes require a share flag | Add these to the schema roadmap. Keep raw history and child comments unavailable to parent/student policies; publish only approved parent-facing notes |
| Account identity | Synthetic login addresses and usernames need organization-aware uniqueness | Define username/domain mapping and reset/first-login states before Auth implementation; do not copy public email signup |
| New project location | Repo sketch says `platform/`, while source apps must be preserved | Create `D:/prototype1/platform` after approval (recommended within the current workspace), or provide another target repository/folder |
| Phase 0 boundary | Roadmap includes setup, but build prompt explicitly says stop after audit | Resolved: owner approved the audit and setup after backup; Phase 1 still requires its own approval |

## 8. Open operational choices

| Question for the owner | Options to choose from |
| --- | --- |
| Direct robot connection in the pilot? | Keep simulator plus Walnut handoff first (recommended while hardware is unavailable), or include direct USB/Bluetooth after identifying and testing the actual robot/protocol |
| Are PK.1-PK.4 in one building? | Rooms in one branch, or rooms distributed across named branches; provide the actual mapping |
| Does SalaryRevision data need importing? | Source supports local browser storage and optional Supabase. Choose an authorized local backup, a controlled Supabase export, both with deduplication, or no migration |
| Who confirms historical identity matches? | Admin-owned review queue (recommended), or designated teachers with admin final approval. Never automatically equate matching nicknames |
| Which payroll interpretation is authoritative? | Approve current duration-scaled bonus/CUD TA behavior and provisional per-session rounding, or supply revised business rules. Specify cancellation/no-show treatment; it is not defined by a payable formula |
| What proves the September 2569 gate? | Provide an approved anonymized baseline export and expected totals from the operational data owner. Do not invent target totals from the new engine |
| Who locks and corrects pay periods? | Admin approval with immutable paid snapshots and explicit adjustments (recommended), or provide the existing operational policy |
| Which ICS reminder is intended? | One day before at 08:00 as the plan states, or retain the source's one-day-before plus same-day reminder behavior |

## 9. Evidence and readiness

- **Fresh checks:** Word/Markdown normalized content equality; aggregate CSV shape/counts; private data ignore/tracking checks; 14 synthetic pay/period assertions passed against the existing pure `pay.js` module. Probes covered both base rates, mixed highest rate, both bonuses, duration scaling, TA, CUD, IL eligibility, zero attendance, scheduled exclusion, period boundaries and leap-year month length. They used no private records and wrote no source files.
- **Source inspection only:** Existing Luau and SalaryRevision test suites were read, not run. The robotics 152-check report predates this audit. None of those results proves the new platform works.
- **Setup inventory only:** `node` and `docker` commands are present on PATH; `pnpm` and `supabase` are not. Docker daemon health, local Supabase services and new-app connectivity have not been tested. Nothing was installed or started.
- **Required future evidence:** pgTAP policies for every table, two-organization and multi-role isolation, first-login/reset flows, retry-safe XP, versioned content, historical nonpayment, approved payroll reconciliation, Thai 390x844/1440x900 layouts, and physical Android/iPad/Windows checks.

**Verdict: approve the audit and settle the listed decisions before setup.** The engines and UI patterns are reusable; existing browser rewards, demo access controls and estimated payroll are not the platform's future security boundary.
