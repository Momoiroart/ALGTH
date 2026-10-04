Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Record of processing activities (s.39)

| | |
| --- | --- |
| Controller | [registered legal name th/en (and registration number)], trading as Algorithmics Thailand, I'm Park Chula, 353 Soi Chula 9, Wang Mai, Pathum Wan, Bangkok 10330 |
| Privacy contact | [Owner's name and title], 092 753 5000, [privacy contact email] |
| Data protection officer | [DPO] (adviser question 4) |
| Scope | The school's web platform from go-live (Tue 6 Oct 2026), week 1 (operations only), and the move from the old system |
| Version | r1 draft. Kept by the Owner; updated before every new purpose (Phase 2 history, parent and student accounts) |
| Lawful bases | Proposed here; the adviser confirms each one, and confirms that consent (and s.20 for minors) is not the basis for week-1 processing (DATA_RULES rule 34) |

**Data subjects.** Staff: teachers and admins. Pupils: children on running class rosters (minors, no login). Requesters: anyone who makes a privacy request. Parents: no parent data enters the platform in week 1.

**Sensitive data (s.26):** none intended. Teachers must not write health, disability or family details (rule 27).

## Activities
| # | Purpose | Data categories | Subjects | Lawful basis (proposed) | Recipients | Transfers | Retention | Security |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | Staff accounts and sign-in | Login email, display name, role, account status, first-password flag; temporary password on a printed card; sign-in records (time, IP address, browser) | Staff | Contract s.24(3). Sign-in records: legitimate interest s.24(5) | A, O, SB, NF. Branch card holders see only the sealed envelope (display name, branch) | X1, X2 | T1, T7, T9, T13 | S1-S6, S8 |
| P2 | Class scheduling | Classes taught, weekly slots, sessions, rooms, branch | Staff | Contract s.24(3) | A, O, T, SB | X1 | T1 | S1, S2, S8 |
| P3 | Class rosters (pupils without login) | Display name (nickname or first name, never a surname); class membership; a sign-in record that cannot be used | Pupils | Education contract with the parents s.24(3); legitimate interest s.24(5) (adviser question 1a) | A, O, T, SB | X1 | T2, T3 | S1, S7, S8 |
| P4 | Class reports, attendance, comments | Staff: attendance counts, the "Note for the school" (บันทึกถึงโรงเรียน) and the "Comments on pupils" (ความเห็นรายบุคคล) in their reports. Pupils: attendance; per-pupil teacher comments (seen only by the teacher who wrote them and the school's admins) | Staff, pupils | Staff: s.24(3), s.24(5). Pupils: s.24(3), s.24(5) | A, O, T, SB | X1 | T1, T2 | S1, S2, S9 |
| P5 | Pay estimates and the payroll file | Approved reports; a shadow pay estimate (not payroll until checked); the payroll file listing each teacher's approved reports (duration, session kind, pay level) | Staff | Contract s.24(3) (adviser question 9) | A, O, PR (Owner-approved channel), SB | X1 | T1, T10 | S1, S2, S10 |
| P6 | Moving records from the old system | Keyed-hash refs to old student and application IDs (admin-only table); teacher email and display name; pupil display name; the workbook, load plans and dumps on the school PC; the original exports | Staff, pupils | Legitimate interest s.24(5) | O, and the named admin only beside the Owner in the Owner's Windows session, on the school PC; SB (refs and loaded records) | X1 for loaded records; none for local files | Refs: deleted with the person; T4, T5, T8, T17 | S7, S8, S11, S12 |
| P7 | Security, audit, backups, support | Audit rows: who did what and when (actor, action, time, record IDs; never a password; no names by design, but a typed reason, such as a declined class's, may name someone by mistake: adviser question 18), for admins' actions and for staff members' own report submissions, session moves, and password checks and changes; hosted logs; daily backups; local dumps; support requests described in words | Staff, pupils (by record ID) | Legitimate interest s.24(5) | A (audit), O, SB, NF | X1, X2 | T4, T6, T12 | S1-S12 |
| P8 | Privacy requests and incidents | Request log, purge log (record IDs only), incident log, notice delivery log | Requesters, staff, pupils | Legitimate interest s.24(5), or a legal duty if the adviser says so (adviser question 13) | O; the adviser as needed; the PDPC office if notified | None (kept on the school PC) | T11, T14, T15 | S11 |

Retention codes T1-T18 are in `retention.md`.

### Recipients
- **A:** school admins. Named accounts with the admin role, never shared; they see everything in their school. The named admin signs the confidentiality undertaking, and on the school PC works only beside the Owner, in the Owner's Windows session (rule 6).
- **O:** the Owner, privacy contact and admin.
- **T:** the class's teacher, for their own classes only.
- **PR:** [payroll person or firm], who receives the payroll file through an Owner-approved channel (rule 28).
- **SB:** Supabase, processor: database, sign-in, server functions, daily backups, logs.
- **NF:** Netlify, processor: serves the web app's files. It holds no platform records, but like any web host it receives the visitor's IP address and browser details.
- **Not recipients:** other teachers (outside their own classes), pupils, parents, AI assistants (statement below), learn.algonova.id (the platform copies nothing from it and sends nothing to it). No sale, no marketing, no automated decisions.

### Transfers abroad (details in `cross-border.md`)
- **X1, Supabase:** data stored in Singapore; a US company with sub-processors ([Supabase sub-processor list]). Basis: [cross-border basis]. DPA signed on [date Supabase DPA signed].
- **X2, Netlify:** a US company that serves the web app's files from [Netlify data locations], with its own sub-processors ([Netlify sub-processor list]). Basis: [cross-border basis]. Terms accepted on [date Netlify terms accepted].

### Security measures
- **S1 Access control.** Row-level security on every table: admins see their own school; a teacher sees only their own classes; pupils and parents have no access in week 1. Checked at every load: 0 tables without RLS and 0 `anon` table grants (MIGRATION_PLAN section 10).
- **S2 Sign-in.** Public sign-up off; staff passwords of at least 10 characters; leaked-password protection and secure password change on; a password change requires the current password; a staff inactivity timeout; redirects only to the production site. Admin passwords are 16+ characters from a password manager; admin TOTP MFA comes before the history load. The Supabase organisation is held by the Owner alone, with MFA.
- **S3 First-login cards.** 12 characters from a 32-symbol alphabet (about 60 bits, secure random); printed on a local printer, never "Print to PDF"; sealed; handed over in person against a signature; destroyed after first sign-in; a card unused for 7 days is reset. Staff must change the password at first sign-in (C4).
- **S4 Pausing accounts.** Leavers are paused ("Pause account", พักบัญชี) the same day. One exception (rule 27, Owner, 30 Sep): a leaver with a report returned for changes may keep access for at most 3 days after the last day, only to fix and resend that report; then the account is paused anyway. A lost phone is reported the same day. The admin pauses the account (Pause again if the pause reports a failure), gives a New card while it is paused, and resumes it at least 1 hour after the New card. An admin's account is handled only by the Owner, in the Supabase dashboard.
- **S5 Web app headers.** The CSP allows connections only to the Supabase project; `Referrer-Policy: no-referrer`; `frame-ancestors 'none'`.
- **S6 Cloud credentials.** Only the Owner runs cloud commands, from a clean folder, then logs out. No service-role key on the school PC, in env files or on Netlify. The Supabase dashboard AI assistant has no project-data access; no support-access grants; direct database connections restricted except while dumping; Security Advisor at 0 errors, with each warning reviewed.
- **S7 No-login pupils.** A placeholder address (`<uuid>@nologin.algorithmics.invalid`), an unknown random password, unconfirmed, no phone, a 100-year ban, no username. The no-login refusals (pause, reset, invite, the status guard) are installed and tested before the first such record exists in any database (rule 33).
- **S8 Minimal data.** Only allow-listed fields (rules 10-16). No staff phones, ages, education, bank details or addresses; no pupil surnames; no parent data. No child's name in class, room or course names, calendars or .ics files. Imports are switched off in production.
- **S9 No sensitive data in comments.** Teachers are told not to write health, disability or family details, with a th/en reminder at the comment box (R10). Only the teacher who wrote a comment and the school's admins see it.
- **S10 Exports.** Saved only in `D:/algth-realdata/exports` or a folder the Owner names; sent to payroll only by an Owner-approved channel; deleted after the pay period closes.
- **S11 The school PC.**
  - In place: the named admin works on this PC only beside the Owner, in the Owner's Windows session; there is no separate Windows account (Owner, 30 Sep). No remote screen-sharing or recording of real rows (rule 6). Real files stay only in `D:/prototype1/data` (the originals, git-ignored) and `D:/algth-realdata` (rules 1 and 2), and the real-data DB in its Docker volume, inside Docker Desktop's disk image (rule 2). The dump folder `D:/algth-realdata/backups` is open to the Owner's Windows account only (set 30 Sep).
  - AI agents: there is no technical block; the Owner added no deny rules (30 Sep). Their own rule is never to open or search the real-data folders: they search only with `git grep` or explicit worktree paths. With the Owner's OK they may run reviewed counts-only scripts and the migration CLI on the originals (rule 7).
  - The hashing key is kept only in `D:/algth-realdata` and the Owner's password manager [Owner: confirm], never as an Edge secret.
  - Not confirmed: BitLocker [Owner: confirm], on D: and on the drive of Docker Desktop's disk image, which holds the real-data DB's volume (C: by default) [Owner: confirm its drive]; the firewall on [Owner: confirm]; backups exclude the real-data folders and Docker Desktop's disk image [Owner: confirm]; clipboard sync off [Owner: confirm]; the real-data folders kept out of Windows Search [Owner: confirm].
- **S12 Audit and recovery.** Admins' actions, and staff members' own report submissions, session moves and password changes, are audited in an append-only log (IDs and times; no names by design, see P7). Supabase daily backups (7 days on Pro); a `pg_dump` with SHA-256 sums before every load step. The purge log is re-run after any restore.

## AI assistants
The school builds its software with the help of AI coding assistants (Claude, GPT and their helper agents), whose providers are abroad. **AI assistants get no personal data.** They never open the original exports or look at real rows, never hold production credentials, and never open the production site, logs or dashboards. They work only with synthetic demo data and aggregate counts. With the Owner's OK they may run reviewed scripts on the original exports on the school PC, such as the migration CLI; these print counts only (DATA_RULES rule 7). When a problem is reported to them, they receive only error codes, class codes, platform record IDs and timestamps: never names, emails, comments or screenshots (DATA_RULES rules 7, 8 and 23-25; MIGRATION_PLAN 8.6). There is no technical block on the school PC: the Owner decided not to add deny rules (30 Sep). The protection is the agents' own rule: they never open or search the real-data folders, and they search only with `git grep` or explicit worktree paths. Rule 7 requires the AI accounts used on this PC to opt out of training and data sharing [Owner: confirm]. If a real value ever reaches an assistant, it is handled as an incident (rule 36; `breach-runbook.md`). Adviser question 12 asks whether the statement needs a qualifier, for platform record IDs and for a rule with no technical block.

## Processing outside this record (the Owner adds or confirms)
- **The old Google system:** the fees sheet, and the late-report form, which stays open until Tue 27 Oct 23:59. [Owner: data categories, account type, location, retention (T18)]
- **The Algonova LMS (learn.algonova.id):** the school keeps entering new enrolments there as before (MIGRATION_PLAN 8.8). [Owner: operator, data sent, location, terms] (adviser question 14)
- **Chat channels** used with parents and the teacher help channel. [Owner: which channels, what data, where it is kept]

## Related logs (kept by the Owner in [private log folder in D:/algth-realdata], never in the repo or chat)
Request log (with decisions, including any refusal and its reasons), purge log (record IDs only), incident log, notice delivery log. The adviser confirms what else s.39 requires (adviser question 13).

## Sign-off
- Lawful bases confirmed by the adviser on: [date]
- Approved by the Owner on: [date]
