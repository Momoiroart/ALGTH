# Real-data rules

Status: r3 wording ADOPTED by the Owner on 4 October 2026 at 12:44 Bangkok: "Adopt proposed wording", for exact rule 37 and Thai/English notice templates at a3f30d6 (recorded in TEAM_CHAT, coordination commit 817b847). Rules 1-36 below are unchanged from r2. This feature-branch amendment awaits Relief exact-text verification and the Owner merge; collection remains off pending rule 37h and the unfilled notice details.

Prior approval: r2 APPROVED by the Owner on 29 Sep 2026 at 21:40, with the migration plan (Relief for GPT). Basis: Owner decisions in TEAM_CHAT on 29 Sep at 18:12 (all eight data recommendations accepted, except that the original files are kept) and at 18:27 (scenario b). The steps are in `docs/MIGRATION_PLAN.md`. Only the Owner changes these rules. They bind the school's staff and every agent (Claude, GPT, Relief and helpers). If a task needs an exception, stop and ask the Owner.

Scope (scenario b): our teacher/admin workspace runs every class: schedule, rooms, class reports, attendance and pay. That includes classes that learn on learn.algonova.id. Only classes created here learn here. Students and parents come later. Real data is used only for this and for moving off the old system.

Words: **production** is the Supabase cloud project in Singapore; the **test project** is a cloud project with synthetic data only; the **demo DB** is the shared local database with demo accounts; the **real-data DB** is the private local stack for dry runs.

## Where real data lives, and who may see it
1. The five original exports stay unchanged in `D:/prototype1/data/` (git-ignored) until the Owner says otherwise. Nobody edits, renames, moves or deletes them. Only the Owner adds new exports, such as the cutover exports in a new subfolder, saved straight there.
2. Everything else real stays outside the repo, in `D:/algth-realdata/`: the real-data stack's config, workdir, logs and env file; the workbook and load plans; dumps; private reports for the Owner; the target allow-list; the hashing key; the purge log. The real-data DB itself lives in that stack's Docker volume. Nothing real is written before the PC checks in MIGRATION_PLAN 8.2 are done.
3. The real-data DB is a second local Supabase stack:
   - a project id that is not, and does not end with, `algorithmics-thailand`; its own Docker network and signing keys;
   - started and stopped only through the reviewed launcher, which forces 127.0.0.1 bindings and checks them after every start;
   - Studio, the mail catcher, analytics and seeding switched off; no demo seeds, accounts or passwords;
   - reviewed migrations only; the real-data marker is its first write.
   Only one local stack runs at a time. Once it holds real data, nobody runs `db reset` or `stop --no-backup` on it. Nobody runs `stop --all --no-backup` anywhere, or a Docker volume prune.
4. Production is only the Owner-approved project in Singapore. It receives real data only after rule 34, only through the reviewed MIGRATION_PLAN steps, and a load happens only while the Owner is present. Routine admin entry after go-live (for example "Add pupil (no login)") is normal processing, not a load. The demo DB and the test project never hold real data.
5. Real data never goes into:
   - git, `review/`, `backups/`, `.worktrees/` or `platform/.local/`;
   - temp or scratchpad folders, fixtures, or agent transcripts (`~/.claude/projects/...`, Codex session files);
   - email, chat apps, cloud drives, online spreadsheets, Docker Desktop diagnostics or other services.
   Nobody runs `git clean -x` or `git stash --all` here, or force-adds anything from `data/`.
5a. Copy reminder (Owner card 13, 26 Oct 2026). On the Reports page an admin may copy a reminder for one teacher and paste it by hand into the admin's own chat with that teacher. The text holds only: how many reports are missing; for each of them (the oldest 20 at most) the class code and the meeting's date and start time; and the Reports page address. It never holds a pupil's or teacher's name, a class name, a comment, attendance, pay or any other field. The app never sends it. Each copy is recorded (who copied, for which teacher, how many, when), never the text.
5b. LINE schedule copy (Owner card 12, plan O27a; adopted 29 Oct 2026). Only an admin may copy a class schedule or a schedule change notice for a LINE group; teachers, parents and students get no copy. The text holds only: the class code, the round, each scheduled or cancelled meeting's date and time, and the approved room or branch label. A cancelled meeting has no number and no reason. It never holds a name, a fee or a reason. Each copy is an export under rule 28.
6. People: the Owner, and the school admins the Owner names. Admins have the admin role and named accounts, never shared ones; the named admin signs a confidentiality undertaking. On this PC the admin works only beside the Owner, in the Owner's Windows session (Owner's choice, 30 Sep; no separate Windows account). No remote screen-sharing or recording of real rows. Teachers see only their own classes in the app. Copies leave this PC only by the Owner's decision.
7. Agents never read a real value and never open a real file to look at rows, because whatever an agent reads goes to its AI provider abroad. With the Owner's OK, agents may run counts-only scripts and the reviewed migration CLI on the originals. Database work on real data happens only in a REAL-DATA WINDOW (rule 21). No deny rules were added (Owner, 30 Sep): the protection is the agents' own rule never to open or search those folders (no recursive search from D:/prototype1 or any folder holding data/; git grep or explicit worktree paths only). The AI accounts used on this PC opt out of training and data sharing.
8. Cloud credentials: agents never hold a production password, key or CLI token.
   - The Owner runs every cloud command in a plain terminal, from a folder outside the repo, never through an agent; afterwards `supabase logout` and `netlify logout`, a check that `supabase projects list` fails, and deletion of trace files from production commands. Agents resume only after that check.
   - No DB password on a command line or in an env var; use the prompt. CLI telemetry is off for this Windows user.
   - The production service-role or secret key is never copied to this PC, an env file or Netlify.
   - Test-project accounts use synthetic emails and passwords never reused in production.
9. Targets: a run whose inputs are real writes only to a target on the allow-list in `D:/algth-realdata` (the real-data DB's loopback URL, and production after typing its project ref) that carries the real-data marker. Test and review tooling refuses any database with the marker or a non-demo port. A production dump is restored only into the real-data DB, during a REAL-DATA WINDOW.

## What each file may bring in
10. Nothing is uploaded whole in week 1. The reviewed CLI reads the fields below on this PC and drops the rest in memory. Production keeps imports switched off (a server switch, default off, and the import page hidden); an admin delete button for staged uploads is needed before anyone switches them on. Later, the Teaching Feedback file may be uploaded whole into the admin-only import area of the real-data DB; production gets it only by a separate Owner decision.
11. Teaching Feedback:
    - In week 1, only the class code, class date and start time are read, on this PC, to find running classes and stale weekly slots.
    - Later (history): class code, date and time, teacher, class type, course, duration, lessons, attendance and pupil nicknames (no surnames).
    - Pupil comments and class notes stay admin-only. Drive links are treated as secrets and stay in staging.
12. Class database:
    - Fields brought in: class code, course label, branch, room label, weekday and time, start and end dates, teacher, and the roster's student IDs.
    - The status text is read on this PC only, for a closed/open hint. It is never uploaded.
    - Teacher phones are used in memory only, to match the teacher application. They are never stored or shown in the workbook.
    - Room, branch and course names in the platform are canonical values the admin picks in the workbook (for example "Online 1"), never copied from source labels. Online rooms never hold meeting links, IDs or passcodes.
    - Class names are built from code, course and weekly time; the branch is its own column. They are never copied from old labels, because many hold a child's name. Codes must match the observed shapes or go to review.
    - Imported classes are marked as learning on learn.algonova.id. An admin can change this.
13. Registrations: only pupils on a confirmed running roster, and only a display name (the nickname, or the first name; never a surname). A roster pupil missing from the file gets a nickname typed by the admin, or is skipped. Parent data waits for rule 35. Enquiries bring in nothing.
14. Teacher applications: teachers of confirmed running classes bring in their email (their login) and display name. Former teachers bring in nothing in week 1; later, a display name only, with no login. Applicants who never taught, and the school list, bring in nothing.
15. No-login pupils (classes on learn.algonova.id) hold only a display name, class membership, attendance and teacher comments. An admin may also link a parent directly under rule 35. This does not give the pupil a login.
    - Their login is unusable: no username until a login is given, a placeholder address `<random uuid>@nologin.algorithmics.invalid`, an unknown random password, no confirmation, no phone and a 100-year ban.
    - Old student and application IDs are never stored raw. The admin-only reference table keeps only keyed hashes of them. The key is kept in `D:/algth-realdata/` and in the Owner's password manager, never as an Edge secret.
16. Never copied into platform records:
    - parent names, phones, LINE IDs and addresses (except the admin-only parent contact in rule 42); parent emails are permitted only under rule 35;
    - child surnames, full names, ages, grades, schools and photos;
    - fees, payments and bank details (except the slip file and check fields under rules 39 and 39i, and the fee records under rule 41);
    - LINE, LMS and group links, LMS group numbers, Drive and file-share links;
    - CVs, videos and tests;
    - teacher phones (except the admin-only contact mirror in rule 40l), ages, education, province and social media;
    - sales notes, availability, old class labels, status text and any free text not listed above;
    - logins, passwords or learning records from learn.algonova.id.

## Current people, schedule and history
17. Current means teachers and pupils linked to a class active in 2026 in the class database (Owner, 18:12). Week 1 loads only running classes and their teachers and pupils. An admin confirms the running classes, using the plan's rule. The rest of 2026 comes with the history work.
18. Schedule source: the class database, until cutover.
    - Sessions are generated from each running class's weekly time, from the go-live date; slots that recent reports contradict are fixed by the admin first.
    - Room or teacher clashes and unreadable times go to a review list. They are never forced.
    - After cutover, the platform is the source of truth for schedule, teacher, room and roster. The old class database keeps the fee columns only and is re-read only for a compare run the Owner requests.
19. Dates are never guessed. Each importer fixes its file's date order: the class database writes compact day-month-year text; the feedback file is day-first; the registration file is month-first; the teacher applications mix two formats. Unreadable dates go to review.
20. History comes after week 1, into the real-data DB first. Former teachers get history-only records with no login. An admin confirms every teacher match and every nickname-to-child match. History never enters pay or locked pay periods. Old classes not in the current list become hidden archive classes. Long comments are kept in full, privately, with a short preview. All years load, 2024 onward first.

## Working with real data
21. REAL-DATA WINDOW: an agent opens and closes it in TEAM_CHAT with the Owner's OK, one window at a time.
    - The demo stack is stopped. No tests, browsers, review packs or demo backups run until it is CLOSED.
    - Only the Owner or a named admin looks at real rows (the workbook, the real-data app, production).
    - Close checklist: stop the real-data stack, confirm none of its containers run, close the real-data browser profile, then post CLOSED.
22. Tools on this PC:
    - The real-data browser profile has no extensions (no Claude in Chrome, no AI, translation or grammar extension); sync, autofill, enhanced spell-check and page translation are off; downloads ask, with `D:/algth-realdata/exports` as the default folder. Only the Owner and named admins use it, for the real-data app and production. Agent browser tools never open the real-data app port or the production URL, and nobody pastes production screenshots or copied rows into an agent session.
    - The workbook opens only in a desktop spreadsheet app on this PC, with AutoSave to OneDrive off, Copilot, "Analyze Data" and connected experiences that analyse content off, and AutoRecover off or pointed inside `D:/algth-realdata`. It is saved as "CSV UTF-8". Cells are written through the formula guard, and `apply` reads back only decision columns by row ID.
23. Chat, logs, commits, PROGRESS and review packs carry aggregates only: counts, fill rates, formats, problem codes, sizes, whole-file hashes and keyed hashes.
    - No breakdown by person, school or free-text value. Counts under 5 by class, branch or date show as "<5".
    - An unkeyed hash of a phone number, email or ID counts as the value itself, because it can be reversed by trying every value.
    - Category codes may be listed for the Owner only if each occurs 5 or more times and holds no name.
    - Allowed when reporting a problem: error codes, class codes, platform UUIDs and timestamps. Not allowed: names, emails, comments or screenshots.
24. Code, tests, fixtures, seeds, Playwright traces, screenshots and review packs use synthetic demo data only, never a real row, even redacted. Code names a column by index, or by a header that holds no personal data. Playwright traces from test-project runs are deleted after review.
25. Scripts and server steps that read real data:
    - are read-only on `data/`, print aggregates only, and write only to the real-data DB, to production (in a cutover window) or to `D:/algth-realdata/`;
    - have one top-level error handler (covering uncaught exceptions and rejections) that prints only a mapped code with row and column, never the error message, stack, cause, Postgres DETAIL or API error details;
    - never put row values in SQL RAISE messages or hints, Edge logs or file and folder names;
    - are reviewed line by line and pass a canary test before any run on the originals; their dependencies are pinned.
    Agents run no ad-hoc SQL on real rows (aggregate SELECTs only), never read the real-data stack's container logs or production logs, dashboards or pages, and keep `data/` out of recursive searches.
26. Real passwords, keys, login cards and invite links never go in chat, logs, files, the repo or review packs.
    - Card passwords are about 60 bits from a secure random source (12 characters from a 32-symbol unambiguous alphabet).
    - Cards exist only in the page's memory, are printed on a local printer (never "Print to PDF"), are handed over in person only (never a photo or message), and are shredded when spare or misprinted. A card not used within 7 days is reset.
    - Admin accounts use unique passwords of 16+ characters from a password manager; TOTP MFA comes before the history load.
    - Test handoffs list only the synthetic demo accounts. A real-data handoff gives the URL and says "use your own admin account".
27. In the app: no child's name goes in class, room or course names, calendars or .ics files. Teachers do not write health, disability or family details in comments, because these are sensitive data. Leavers' accounts are frozen the same day. One exception (Owner, 30 Sep): if a leaver still has a report that was returned for changes, the account may stay open after the last day only to fix and resend that report, for at most 3 days; then it is frozen anyway, and the Owner settles that report outside the platform.
28. Staff devices and exports: screen lock on; no shared devices; sign out on shared PCs; a lost phone is reported the same day so an admin freezes the account; no screenshots of rosters or comments in LINE groups. Exports (the payroll file, rollback exports) are saved only in `D:/algth-realdata/exports` or a folder the Owner names, reach payroll only by an Owner-approved channel, and are deleted after the pay period closes. The phone guide repeats this rule. A LINE schedule copy (rule 5b) is admin copy only, and its audit record holds IDs only (who, which class or meeting, when), never the text.

## Backups, retention and deletion
29. Dumps: `pg_dump` into `D:/algth-realdata/backups/` with SHA-256 sums, before every import step or schema change, locally and in production; the connection password comes from the prompt. The demo backup refuses a database with the real-data marker; the real-data dump script refuses any other folder. Dumps are never committed, copied elsewhere or uploaded, and may be encrypted with an Owner passphrase. Production also keeps Supabase's daily backups.
30. Retention (the table goes into the privacy notices; the Owner approves it before they are sent):
    - production records: while the pupil is enrolled or the teacher employed, plus a period the Owner sets with the adviser (the pay-record period for staff);
    - no-login pupils after they leave: purged after that period;
    - local and production dumps: rolling, the last 14 days plus the one before each load, deleted after reconciliation;
    - workbooks, load plans and superseded run folders: deleted after go-live is reconciled (they can be rebuilt from the kept originals);
    - Supabase daily backups (7 days on Pro) and hosted logs: they roll off;
    - printed cards: destroyed after first sign-in;
    - the originals: kept per the Owner's 18:12 decision, reviewed on a date the Owner sets (default 31 Mar 2027). Nothing here deletes them.
31. Requests to see or delete a person's data:
    - They go to the Owner, the privacy contact, and are answered within 30 days (s.30). TEAM_CHAT shows only a request number and counts.
    - Access: the admin prepares a copy from the person's records; the Owner sends it by an approved channel.
    - Deletion in production: an admin starts the purge from the person's record in the admin UI, or the Owner runs a prepared command keyed by the profile UUID the admin looks up. Agents see only the request number and counts. In week 1 the purge covers roster pupils; a staff request is answered by freezing the account and the Owner's decision until the full purge exists.
    - The runbook lists every place a person can remain and what happens: production and real-data DBs (purge); `auth.users` and Auth's audit log (the Auth user is deleted; its audit log keeps adult emails); `person_refs` (deleted); local dumps (the purge log is re-run after any restore); Supabase backups and hosted logs (roll off); workbooks and load plans (deleted); printed cards (destroyed); free-text comments that name the person (checked by an admin); the originals and the old Google system (the Owner decides).
    - The purge log keeps record IDs only.
32. The 12-row synthetic test batch stays in the demo DB for demos until real data is loaded. It never enters the real-data DB or production. Removing it needs the Owner's OK and the audited purge.

## Gates and incidents
33. Local dry run: it may start once the Owner approves this page, the PC checks are done, and the real-data stack passes a setup check with synthetic data. The stack is rebuilt empty before the first real load. The no-login refusals (freeze, reset, invite, the status guard) are installed and tested before the first no-login person exists in any database. The sole parent-link exception is an admin direct link under rule 35; the pupil remains without a usable login.
34. Before any real data goes to the cloud, all of these must be in place:
    - privacy notices for staff and for parents, in Thai and English, approved by the Owner and DELIVERED: the staff notice before any teacher account exists, the parent notice before the pupil load;
    - the record of processing (s.39), with the lawful basis for each purpose and data category (staff: contract and legitimate interest; pupils: the education contract with parents and legitimate interest), and the adviser's confirmation that consent is not the basis for week-1 processing;
    - the cross-border basis for Singapore storage and Supabase's US sub-processors (s.28 adequacy or s.29 safeguards such as the DPA's standard clauses); Supabase's DPA signed and Netlify's terms accepted (s.40);
    - the Owner's check with the school's PDPA adviser that staff and pupil data may be stored there;
    - the retention table (rule 30) and the deletion, access and breach runbooks approved;
    - a paid Supabase plan with daily backups; the test project checked with synthetic data only, including the undo and the removal of no-login users;
    - public sign-up off; imports switched off; the roster-pupil purge; the Security Advisor with 0 errors and each warning reviewed by the Owner;
    - the cloud credential steps in rule 8.
    Git history is cleaned before any git remote is added; the go-live creates none, and deploys come from a local build. Production base setup with no real data other than the Owner's own admin login may happen earlier, with the Owner's OK.
35. Before any student or parent account: Owner-approved parent consent wording, the consent step at linking, and export and delete on request. Parent emails may be used for parent sign-in and linking. An admin may create or link a parent directly to a pupil, including a pupil without a login, without an invitation code. Other parent data and real-data rollout remain subject to the existing rules.
36. Incidents: a real value where it shouldn't be (git, chat, screenshot, log, test, transcript, lost device), or a leaked credential.
    - Stop, don't repeat it, tell the Owner at once and remove it. An agent's tool output or transcript holding a real value is an incident, because the value reached an AI provider abroad: delete the local transcript and log it.
    - The incident log records time, what, where, who, containment and decision.
    - Within 72 hours the Owner decides whether to notify the PDPC (s.37(4)) and, if the risk is high, the people affected; the runbook holds Thai templates and the filing route.
    - If an original or a derived export leaks, reset every LINE and LMS group invite link it holds.
    - If production credentials leak: freeze the affected accounts, sign out their sessions and rotate keys.
    - Supabase must tell the school about a breach on its side under the DPA.

**37. Optional contact records after their separate go-live gate.**

a. After the Owner adopts this rule and completes the gates in 37h, named same-school admins may manually enter four optional fields only: a parent/guardian's preferred contact name, a parent/guardian contact phone, a current teacher's contact phone, and a class LINE group invitation link. Their sole purpose is arranging the pupil's classes and contacting current staff about school work. All are optional; declining them does not block class creation, booking, attendance, pay or learning. Parent contacts are linked to the correct pupil by platform ID in separate protected records, never inside the pupil's display name or class label. Teacher contact phones are never login identifiers or matching keys in public UI.

b. This is a manual-entry exception only to rules 12, 13, 15 and 16 for the four fields in 37a. Rule 12's in-memory-only teacher-phone matching and all original-export exclusions remain unchanged. Rule 15's no-login safeguards remain unchanged. This rule permits neither reading/importing contacts from the original files nor copying any other excluded field. Any contact import requires a separate Owner-approved mapping, consent verification, reviewed importer and real-data window. Parent email may be used for parent sign-in and linking under rule 35.

c. Named, active same-school admins may reveal and maintain all four fields. An active same-school teacher may reveal only the LINE group link of an active or paused class for which they are the current assigned class teacher. Past teaching, a substitute session or knowing the class ID grants no contact access. Teachers cannot write links or read parent contact names, parent phones or teacher contact phones. Students, parent accounts, unrelated staff, other schools and agents have no access. An archived, declined or reassigned class removes the former teacher's link access; a frozen account has none. The Owner authorizes which named admins may handle contacts under rule 6.

d. Before entering a parent contact, deliver the Owner-approved Thai/English notice and obtain a separate affirmative choice for this optional contact purpose. An admin records the notice/consent version, purpose, time, recording admin's platform ID and consent/withdrawal state. Consent is not inferred from enrollment, booking, a spreadsheet or a login. The existing account/linking step under rule 35 remains separate. Before storing a teacher phone, record delivery of the Owner-approved staff notice under rule 34 and the teacher's provision of the optional number. Before adding a class link, the admin confirms the school controls the invitation and it is appropriate for the current class teacher to access it. No automatic LINE integration or message sending is authorized.

e. Values are in dedicated protected storage, outside generic class, profile, calendar, attendance and payroll responses. Every reveal, copy/open, change, requested-person export and removal rechecks current authorization on the server and records an audit event. Direct table access must not bypass this audit. Audit events contain only actor/subject/class platform IDs as applicable, action, affected field names, time and notice/consent version; no contact value or URL, before or after. Values remain masked until explicitly requested, stay only in page memory while displayed, and are cleared on sign-out, role/class/account changes and loss of authority. The app must not put them in local storage, browser-history/query strings or service-worker caches, or automatically request a remote link preview. Opening an approved HTTPS invitation uses no opener or referrer. Copy/open requires the authorized user's deliberate action; it does not authorize onward sharing or an export.

f. Rules 5, 7 and 22–28 continue to apply to these records. No real contact name, number or link enters agent output, source, fixtures, logs/errors, network traces, screenshots, review packs, class/course/room labels, comments, ordinary exports or .ics files. Synthetic QA uses invented values only. Never capture production contact screens with agent tools. Teachers use a revealed class link only for the class; they do not redistribute it outside the authorized class group. Staff follow the lost-device and incident procedures.

g. The Owner approves the purpose-specific retention entries under rule 30 before collection begins. No retention duration is inferred from this rule. Withdrawal stops the optional use and removes the relevant contact value through the authorized process; it does not erase unrelated class/learning/pay history or the minimum consent/audit record approved for retention. Requests for a person's own contact records follow rule 31 with identity verification, an admin-only scoped export and an Owner-approved delivery channel. Routine payroll/class exports contain no contacts. The deletion runbook covers dependent records, cached displays, invitation revocation when appropriate, local copies, backups and re-purge after restore. Original files remain governed by rule 1 and the Owner's retention decision.

h. Before the feature is enabled, the Owner must adopt this rule, approve the final Thai/English notice and consent wording, approve retention and access/export/delete procedures with the school's adviser under rule 34, and approve the independent synthetic-data gate and separate rollout. Relief must verify org/role boundaries, current-teacher link-only access and revocation, audited reads, consent/withdrawal, error/log canaries, export scoping and deletion/restore. The feature defaults off. Policy adoption alone does not approve a merge, cloud command, real-data window, contact import, parent/student account rollout or paid service.

i. A disclosed invitation link is an incident under rule 36. The Owner revokes/replaces it in LINE and updates the protected record through the authorized admin process; agents never receive either link. The Owner follows the existing incident runbook for further action.

**38. Parent registration form (adopted by the Owner 19 Oct 2026; the feature stays off until 38h).**

a. Purpose: a parent asks for a place for a child. Parents fill in a public form; it creates no account and no pupil. An admin reviews each entry, checks whether the parent or child is already known, plans the class dates and creates or links records through class setup.

b. Fields, and only these: parent email; parent contact name; parent contact phone; one or more children, each with a nickname and a birth year (never a surname, full name, birth date, school, grade or photo); course wanted; preferred weekdays and time of day; the notice/consent version and time. No free-text field.

c. This is an exception to rule 13 ("Enquiries bring in nothing"), to rule 16 for the parent contact name and phone and for a child's birth year, and to rule 34's "public sign-up off" for this form only. Auth sign-up stays off; the form never creates a login. Rules 12, 15 and 37b are unchanged: nothing is read or imported from the originals for this form.

d. Storage: a dedicated private schema no API role can read. Contact name and phone are kept apart from the entry and are shown only through an audited reveal (rule 37e). Every list, reveal, match, link, decline and delete rechecks admin rights on the server and writes an audit event with IDs only (rule 23).

e. Matching is a suggestion an admin confirms (rule 20): the email against existing parent accounts; a child's nickname and birth year against that parent's children; the phone, as a keyed hash (rule 23), against earlier form entries only. "Returning" means a matched parent or child has no active class; the platform shows the end date of the last class from platform and history records.

f. Abuse protection before go-live: origin allow-list, Cloudflare Turnstile (the Owner's choice, 19 Oct 2026), per-network and per-email rate limits stored as keyed hashes, size limits, and the same reply whether or not the email is known.

g. Retention (the Owner set 180 days on 19 Oct 2026; confirmed with the adviser under rule 30 before go-live): an entry not linked within 180 days is deleted with its contact; a linked entry's contact moves into the rule-37 contact record when rule 37 is live, otherwise it is deleted at linking; declined and spam entries are deleted within 180 days at most. Requests to see or delete follow rule 31.

h. Before the form goes live: the Owner adopts this rule, approves the Thai/English parent notice and consent wording and creates the Turnstile site key, and completes rule 34's gates; Relief passes a synthetic-data gate. Until then the public page is not routed and the endpoint refuses every request.

i. Rules 5, 7 and 22–28 apply. No real entry reaches agent output, source, tests, logs, screenshots or review packs; synthetic values only (rule 24).

**39. Payment slips (adopted by the Owner 19 Oct 2026; the feature stays off until 39g).**

a. Purpose: a parent shows that a class session was paid by uploading the bank-transfer slip for that session. An admin checks it and marks it accepted or rejected.

b. What is kept: the slip file as uploaded (JPEG, PNG, WebP or PDF, at most 5 MB, one file per upload), the session, the pupil, the uploading parent, the upload time, a status (submitted / accepted / rejected) and who reviewed it and when. Nothing is read out of the file: no amount, account, bank or name is extracted, typed in or stored in any other field. The rule 39i check fields, and one rule 41 receipt an admin records on accepting the slip, are the only exceptions. No free-text field.

c. This is an exception to rule 16's "fees, payments and bank details" for the slip file, and for the fields in rules 39i and 41, only. Fees, amounts and bank details stay out of every other record, export, calendar, pay and report, except rule 39i's check fields and rule 41's records.

d. Storage: a private storage bucket and a private table. Only the uploading parent (for slips they uploaded, for their own linked pupil's session) and named, active same-school admins may see a slip; teachers never can, including the class's own teacher. Every view, download, review and removal rechecks rights on the server and is audited with IDs only (rule 23). Files are served through short-lived signed links only.

e. A parent may upload for a session of a class their linked pupil is in, and may remove their own slip until an admin reviews it. An admin may remove any slip.

f. Retention: none is inferred. Slips are kept until the Owner sets a retention entry under rule 30 with the adviser; that entry is required before go-live. Requests to see or delete follow rule 31.

g. Before go-live: the Owner adopts this rule, sets the retention entry, adds payment slips to the parent privacy notice, and completes rule 34's gates; Relief passes a synthetic-data gate. Until then the upload control is hidden and the upload function refuses every request.

h. Rules 5, 7 and 22–28 apply. No real slip reaches agent output, source, tests, logs, screenshots or review packs; synthetic images only (rule 24).

**39i. Automatic slip QR check (adopted by the Owner 19 Oct 2026; stays off until 39i g).**

**a.** On upload, the server reads only the slip's verification QR from the stored image, in memory. It sends only the QR text (sending bank code and transaction reference) to EasySlip, the Owner's chosen slip-verification processor. The image, PDF and any other field are never sent. PDFs and unreadable QRs are not checked.

**b.** Kept, as an exception to rule 39b and rule 16 for these fields only: the check result (valid / not found / not checked, with a reason code), the amount, the transaction time, whether the amount matched the unpaid balance of the pupil's open rule 41 charge (yes/no; not checked when fees are off, no charge is open or the guardian said no under 41d) and whether the receiving account matched (yes/no), the processor and the check time, and a keyed hash of bank code plus reference (rule 23) for duplicate detection. Names, account numbers, references and the processor's raw reply are discarded in memory and never logged or stored.

**c.** A matching keyed hash marks the new slip "reused" and links it to the earlier slip's ID. The result only advises the admin; the admin alone accepts or rejects (rule 39a). If the processor fails, the slip stays submitted and the admin checks by eye.

**d.** Retention: the check fields and hash follow the slip's rule-30 entry and are removed with it. The processor's own retention is as set in its DPA.

**e.** Cross-border (rule 34): the processor may hold data in Thailand or abroad. Before go-live the Owner obtains its DPA with s.29 safeguards, or records the adviser's alternative basis, and adds the processor and the check to the parent privacy notice.

**f.** Only admins see the check result (Owner, 19 Oct: the uploading parent sees the slip's ordinary status only, never the verdict, amount or a reused flag); teachers never do. Every check is audited with IDs only.

**g.** Before go-live: the Owner adopts this rule, chooses the processor and plan, signs or accepts its DPA, creates the API key in the Owner's own account (rule 8: agents never hold it), sets the hash key, updates the notice, and completes rule 39g; Relief passes a synthetic-data gate with a stubbed processor. Until then the server switch is off and no QR is read or sent.

**h.** Rules 5, 7 and 22–28 apply; synthetic slips only (rule 24).

**40. Live read-only sync from the old system's Google Sheets (adopted by the Owner 20 Oct 2026, TEAM_CHAT 13fc3c43 and the reply that followed; the server switch stays off until 40j).**

a. Purpose: while the old system and this app run side by side, admins see the school's current data from the old Google Sheets inside the app, refreshed as fast as the quotas allow (target 1 minute, falling back to 5 minutes on quota or transient errors). The old sheets stay the source of truth for every synced field. Both systems keep the same data until the supervisor says the app is stable, and the Owner then sets a cutover date (rule 18).

b. One way only: the sync reads the sheets and never writes to them. It writes only to private mirror tables (sources, runs, mirror rows, a published-snapshot pointer). It writes 0 rows to classes, sessions, memberships, attendance, pay, accounts or families. Moving a mirrored record into the app is a separate, audited admin action (class setup or a reviewed import), never automatic.

c. Exception to rule 5's "online spreadsheets" and to rule 10's "imports switched off", for this sync only: the source is the school's own existing sheets, read in place. No new spreadsheet copy is made, the workbook is never published to the web or sent to an AI connector, and nothing else changes in rules 5 and 10.

d. Fields: only the columns the Owner approves in a written allow-list. A sheet that also holds other columns is read through an Owner-made restricted copy or range holding the allowed fields only, because Google access is per file, not per tab. The first slice excludes pupil identities, parent contacts, fees, bank data, notes and links (rules 11-16). Adding a field is a rule change.

e. Who sees it: named, active admins of the same school only (Owner, 20 Oct: "the admin can see"). Teachers keep rule 6 (own classes only) and do not see the mirror.

f. Keys: the Owner creates and rotates every Google and Supabase credential in the Owner's own accounts (rule 8). Agents never hold one.

g. Agents never read a real value (rule 7). This holds for the Google Drive backup the Owner keeps for practice: it is real data, so no agent opens it. To learn its shape, the Owner runs a reviewed headers-and-counts profiler on this PC. It prints column headers that hold no personal data, row counts, fill rates and types only. It follows rule 25 and passes a canary test before its first run. Agents build and test against a synthetic sheet with the same shape (rule 24).

h. Safe publishing: a run validates headers, keys and dates before anything is shown. A changed header, duplicate key, unreadable date or ambiguous mapping stops the run and keeps the last good snapshot on screen. A snapshot is published only when it is complete. A sudden empty result or a large deletion is held for admin review, not applied.

i. Rollback and diagnosis (Owner, 20 Oct: "prepare on roleback in case anything wrong so we can see what cause problem and fix the hole"):
   - a kill switch (a server setting, default off) stops the sync at once;
   - one admin action rolls the published pointer back to any snapshot from the last 30 days, without re-reading the sheet;
   - a failed or held run is kept, not deleted, as a quarantined snapshot with its run record: start and end time, source, mapping version, row counts, a mapped error code and the row and column positions involved, never a cell value (rules 23 and 25);
   - only admins look at a quarantined snapshot, in the app; agents see the run record only;
   - rows that disappear from the sheet are kept as "removed" for 30 days, in case of a mistaken delete, then purged. The Owner may change this period in the rule-30 retention table.
   A real value found anywhere it should not be is an incident under rule 36.

j. Before it runs on real data:
   - (1) Relief passes a gate on the synthetic prototype (org isolation, reordered, duplicate and deleted rows, partial reads, quota errors, revoked access, stale badges, rollback, log canaries, 0 operational writes);
   - (2) the Owner runs a rehearsal from the Drive backup into the local real-data DB only (rule 3), in a real-data window (rule 21), printing aggregates only;
   - (3) production use waits for every rule-34 gate.
   Until then the server switch is off.

k. Rules 5, 7 and 22-28 apply. No real row, cell value, sheet URL or secret reaches code, tests, logs, chat, screenshots, review packs or agent output.

**40l. Teacher phones for contact (amended by the Owner 20 Oct 2026: "amend rule 16 for teacher phones").** An exception to rule 16 and to rule 10's "in memory only", for the class database's teacher phone column only (column 43 "TID").
   - It is mirrored under rule 40, so a named, active admin of the same school can contact a teacher. Teachers, parents and pupils never see it, including the teacher's own colleagues.
   - It is shown only on an admin's explicit action (a "Show phone" control). Each reveal is audited with IDs only (rule 23). The number never appears in logs, exports, calendar files, notifications, review packs, tests or agent output (rules 5, 7, 24).
   - It is kept only while the teacher has a class in the mirror, and removed with the mirror row under rule 40i and the rule-30 retention entry.
   - Before real use: the staff privacy notice says the school keeps teachers' phone numbers to contact them, and the PDPA adviser confirms it (rule 34). Relief gates the reveal, the audit and the canaries on synthetic data.

**41. Fee records (adopted by the Owner 23 Oct 2026; the feature stays off until 41i).**

a. Purpose: named finance admins keep checked copies of what each pupil is charged and of the money received, to compare with the school's private accounting process. That process stays the record (rule 18); making the platform the record needs a separate rule. The platform moves no money and does not confirm bank settlement. Classes, lessons, attendance and teacher pay work the same with fees off or with no fee record. An unpaid charge blocks nothing and changes no timetable or pay.

b. What is kept, and nothing else:
- prices: course, unit (class round or single meeting), amount in THB, start date. No personal data.
- discount codes the Owner sets: code, fixed amount or percent, start date.
- charges: platform IDs of the school, pupil, class and round (or session for a private, make-up or trial meeting); price line; discount code; amount (the price line less its discount code, worked out on the server and never typed); status open or void; revision and the ID of the revision it replaces; recording admin and time.
- receipts: charge ID, positive amount, date received, method category from the Owner's list, the slip ID if it came from an accepted slip (at most one receipt per slip), an operation ID, recording admin and time; for a reversal, the ID of the receipt it reverses and a reason code, with that receipt's amount, which it subtracts; and the reconciliation check: matched or differs (with a reason code from the Owner's list), checking admin and time.
- the notice version and the guardian's choice under 41d.

No names, contact details, bank, account or card numbers, receipt images or free text. One receipt pays one pupil's one charge. Part payments are several receipts. A slip that pays for two pupils is recorded by an admin as two receipts.

c. Exceptions: this amends rule 16 ("fees, payments and bank details") for the 41b fields only, and rules 39b and 39c so that an admin accepting a slip may record one 41 receipt for it, with the amount taken from the 39i amount or typed in. The slip file itself stays under rule 39. Bank details, refunds, tax invoices, payment providers, debt collection and importing the old sheet's fee columns stay excluded.

d. Notice and choice: before any row about a family, deliver the Owner-approved Thai/English fee notice and record the guardian's separate yes or no, with time, wording version and recording admin. The choice is never preselected or inferred from enrolling, paying, a slip or another choice. Saying no or withdrawing changes nothing about the fee owed or the child's classes. After a no, that family's slips are still reviewed under rule 39 and no receipt is recorded. Withdrawing removes that family's other fee rows under 41h. As in 37g, the minimum choice and withdrawal record (platform IDs, wording version, time) stays for its retention period.

e. Access: only named, active same-school admins with a finance grant that only the Owner can give or revoke. Parents, pupils, teachers and other admins see no fee record. Slip reviewers keep seeing the 39i check result as 39i f allows; its amount match compares the slip amount with the unpaid balance of the open charge for the slip's pupil and round or session. It is "not checked" when fees are off, no charge is open or the guardian said no. It shows yes, no or not checked only, never the amount due, and is advice only: it never rejects a slip or changes its status. The tables are not reachable through the API, and every read and write rechecks rights on the server. A frozen account or revoked grant loses access at once.

f. Records stay correct: amounts are exact to 2 decimals. A percent discount is rounded half up to 0.01 once, when the charge is made. Paid, part paid and over paid are worked out from the current charge revision and its receipts; they are never stored or edited. A correction is a new charge revision, or a linked receipt reversal (at most one per receipt, never a reversal of a reversal), in one transaction. A retried operation never counts twice. A reversal fixes the record and is not a refund. A new price never changes an existing charge. A reconciliation check records what the admin found; a difference stays visible until a correction or a new check, and is never hidden or auto-resolved.

g. Audit and testing: audits keep IDs, action, field names and time only: no amount, date, method or reference. Rules 5, 7 and 22–28 apply. Synthetic data only (rule 24). No real fee value goes into agent output, chat, screenshots, logs, review packs, ordinary exports, calendars or pay. A requested-person export follows rule 31.

h. Retention and deletion: the Owner sets each period with the adviser as rule 30 entries before collection; none is inferred. Requests follow rule 31. Withdrawal removes the family's fee rows except the 41d choice and withdrawal record. A pupil's deletion removes their fee rows first, inside the pupil purge, in one audited step that can be retried. Deleting a slip under rule 39 clears the slip link on its receipt and keeps the receipt. There are no cascades and no reference that blocks a purge.

i. Before go-live: the Owner adopts this rule, names the finance admins and who among them may correct and reconcile, gives the price table, discount codes, method list and reconciliation reason codes, approves the notice and choice wording, sets the retention entries and completes rule 34's gates. Relief passes a synthetic-data gate: refusal while off, Owner-only grants, role and school isolation, exact amounts and discount rounding, the amount match including "not checked", part and over payments, duplicate and concurrent receipts and reversals, reconciliation checks, slip deletion keeping the receipt, and the purge. Until then the server switch is off and every fee function refuses. Adopting this rule does not by itself authorise building, merging, real data or cloud commands.

j. A real fee record shown outside its allowed view is an incident under rule 36.

**42. Parent contact and the one-step parent account (amended by the Owner 6 Dec 2026, #11777: "keep parent for contact information + let create the Fixed account for make it less effort for to just login, we need to make Parent open up" and Admin Q7 "ข แก้ rule 16 … ตอนนี้ต้องเก็บไว้ก่อน").** An exception to rule 16 for a parent's name, phone and LINE ID only.
   - Old wording of rule 16, first item, kept for reference: "parent names, phones, LINE IDs and addresses; parent emails are permitted only under rule 35;".
   a. What is kept: the parent name, phone and LINE ID an admin types when making or linking a parent account (rule 35), or later on the parent's family record. Addresses stay out (rule 16).
   b. Who sees it: named, active admins of the same school only. Teachers, parents and pupils never see it. Only the account functions write it; each save is audited with IDs only (rule 23).
   c. The one-step account (Owner #10775): an admin makes the parent's account and links it to the chosen pupil in one action, after ticking the consent line (rule 35, version recorded per link). The password works at once and is not forced to change (a fixed account). The admin gives it on a printed card or copies a ready message into LINE (Admin Q4 b); the password is shown once and never stored, logged or audited. Invite codes are no longer used in the admin pages (Admin Q3 a); old invites run out on their own.
   d. Testing: synthetic data only (rule 24). On Supabase Preview and Tester the consent version is "synthetic-tester-v1" (Admin Q1 a); the direct-link switch is on there only (Admin Q2 a).
   e. Before real use: the parent notice says the school keeps the parent's contact to reach the family, the PDPA adviser confirms it and the retention period (rule 30), and export/delete on request covers it (rules 31, 35). Until then no real parent contact is entered.
