Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Privacy pack for the week-1 move (R13)

Work item R13 (`docs/MIGRATION_PLAN.md` 8.7), due Wed 30 Sep 2026 20:00; drafted by a helper for Relief. It covers week 1 only (go-live Tue 6 Oct 2026, operations only; plan sections 1, 2 and 11): teachers and admins on the school's web platform, pupils as display names with no login, no parent data. It follows `docs/DATA_RULES.md` rules 6, 7, 13-16, 26-28, 30, 31, 34 and 36.

This folder holds **no real data**. A [bracket] is a fact the Owner or the adviser fills in once (list below). A {brace} in a template is filled for each case, offline. "s." means a section of the Personal Data Protection Act B.E. 2562; only the sections the plan and the rules cite are used, and every uncertain legal point is a question in `adviser-questions.md`.

## Files
| # | File | What it is | For | Language |
| --- | --- | --- | --- | --- |
| 1 | README.md | Index, approvals, dates, placeholders | Owner | en |
| 2 | [staff-notice.md](staff-notice.md) | Privacy notice for teachers and admins (s.23) | Staff | th, then en |
| 3 | [parent-notice.md](parent-notice.md) | Privacy notice about pupils' data, with a cover message for chat channels | Parents | th, then en |
| 4 | [record-of-processing.md](record-of-processing.md) | s.39 record: one row per purpose, proposed lawful bases, security measures, the AI-assistant statement | Owner, adviser | en |
| 5 | [cross-border.md](cross-border.md) | Processors, locations, s.28 or s.29, DPA status, Owner checks | Owner, adviser | en |
| 6 | [retention.md](retention.md) | Rule 30 as a table, plus the gaps no rule covers yet | Owner approves | en |
| 7 | [access-and-deletion-runbook.md](access-and-deletion-runbook.md) | Rule 31 steps; reply templates | Owner, named admin | en; templates th/en |
| 8 | [breach-runbook.md](breach-runbook.md) | Rule 36 steps, incident log, resets, 72-hour decision; templates | Owner | en; templates th/en |
| 9 | [teacher-dos-and-donts.md](teacher-dos-and-donts.md) | One page from rules 26-28 | Teachers | th, then en |
| 10 | [admin-confidentiality-undertaking.md](admin-confidentiality-undertaking.md) | Template for rule 6 | Named admin | th, then en |
| 11 | [adviser-questions.md](adviser-questions.md) | 18 questions, blocking ones first; question 18 is in the "before the notices" group | Owner, adviser | en |

## What the Owner approves (O5, D11)
Items 2-6 are rule 34 gates for go/no-go 1 (Sat 3 Oct 18:00).
1. [ ] Contact the adviser on Wed 30 Sep (by 12:00, plan section 3) and send `adviser-questions.md` with this pack. Answer due **Fri 2 Oct 17:00**.
2. [ ] The retention table, with the periods set with the adviser. Rule 30: approved before any notice is sent.
3. [ ] Both notices, th and en, after the adviser's answer and Claude's review of the pupil and parent wording (C8). Every bracket filled; the status line and the "Before sending" box deleted.
4. [ ] The record of processing, with the bases the adviser confirmed, including that consent (and s.20) is not the week-1 basis.
5. [ ] The cross-border basis chosen with the adviser; Supabase's DPA signed and Netlify's terms accepted (O2), with dates.
6. [ ] The access and deletion runbook, and the breach runbook.
7. [ ] The named admin signs the undertaking **before first seeing real rows** (first workbook pass, Thu 1 Oct 20:00).
8. [ ] Delivery recorded in the log below.

If the adviser has not cleared staff data by Fri 17:00, go-live moves to Plan B; there is no fallback. If only pupil data is not cleared, the Owner may go live on 6 Oct without rosters and send the parent notice before a later pupil load (plan section 3).

## Delivery dates
| When (Bangkok) | What | Who |
| --- | --- | --- |
| Wed 30 Sep 20:00 | Drafts r1 (this pack) | Relief |
| Thu 1 Oct, before 20:00 | Undertaking signed | Owner, named admin |
| Thu 1-Fri 2 Oct | Pupil and parent wording review (C8) | Claude |
| Fri 2 Oct 17:00 | Adviser's answer; the Owner approves the pack (O5) | Owner |
| Sat 3 Oct 18:00 | Go/no-go 1 checks every rule 34 gate | Owner |
| Sat 3 Oct, after "go", before 19:00 | Staff notice and the do's and don'ts page, with the announcement. No teacher account exists before this (logins 19:00-20:30). The named admin gets the notice before their production account is made | Owner |
| Sun 4 Oct | Parent notice through [the school's usual parent channels], before the pupil load | Owner or named admin |
| Mon 5 Oct 09:00-13:00 | Production load; pupils are step 8 | Owner |
| Tue 6 Oct 00:00 | Go-live | - |

Under Plan B the order stays the same: the staff notice before any teacher account, the parent notice before the pupil load.

## Delivery log (fill in when sent)
| Notice | Version | Channel | Sent (date, time) | Sent by | Where the sent text is kept |
| --- | --- | --- | --- | --- | --- |
| Staff notice and do's and don'ts | r[ ] | [ ] | [ ] | [ ] | [ ] |
| Parent notice | r[ ] | [ ] | [ ] | [ ] | [ ] |

TEAM_CHAT gets only "sent" and counts, for example "staff notice sent to N teachers".

## Assumptions to check before sending
- **C4 (forced first password change) ships:** approved for W4. The card lines in the staff notice and the do's page rely on it.
- **R10 (per-pupil comment box, "Comments on pupils", ความเห็นรายบุคคล) ships:** it is built. Only the teacher who wrote a comment and the school's admins see it. The parent notice says "comments (if any)", because a comment is optional.
- **The purge (K19) with E7: settled.** K19 deletes the pupil's refs, teacher notes and learning rows. E7's Auth delete then removes the pupil's class memberships and attendance marks by cascade, with the R10 comments stored on those marks. Class reports keep only their present/total counts; for a one-pupil class, see adviser question 18. The Owner runs it with `purge-pupil` (access runbook, pupil deletion step 2). Text naming the pupil in approved reports waits for the redaction tool (step 3).
- **Payroll:** who receives the payroll file, and by which channel (D9).

## Later (not in this pack)
Parent and student accounts (consent wording first, rule 35), the history load and former teachers (Phase 2), email invites and the full staff purge each need an updated notice and record before they start.

## Open placeholders
Filled from the Owner's answer (TEAM_CHAT 30 Sep 01:27): the trading name, Algorithmics Thailand; the address, I'm Park Chula, 353 Soi Chula 9, Wang Mai, Pathum Wan, Bangkok 10330; and the contact phone, 092 753 5000, which is the branch's public number. The postcode 10330 was split in the pasted text; the Owner confirmed it (to Relief, 30 Sep 10:25). Thai sections use the Owner's Thai address exactly (Claude's review, 30 Sep 19:47): เลขที่ 353 โครงการแอมพาร์ค จุฬา (I'm Park Chula) ชั้น 2 ซอยจุฬาฯ 9 แขวงวังใหม่ เขตปทุมวัน กรุงเทพมหานคร 10330.

The registered company name is still open (Relief 01:41). So wherever the controller is named (both notices, the record, breach template 1 and the undertaking), [registered legal name th/en (and registration number)] comes first, and Algorithmics Thailand stays as the trading name. Thai text takes the Thai legal name, English text the English one. If the school has no registered company, the Owner and the adviser decide what goes there.

Every bracket in the pack, who fills it, and by when:

| Placeholder | Used in | Filled by | Needed by |
| --- | --- | --- | --- |
| [registered legal name th/en (and registration number)] | Both notices, record, breach template 1, undertaking; both "Before sending" boxes | Owner | Thu 1 Oct 20:00 (the undertaking is signed then) |
| [Owner's name and title] | Notices, runbooks, templates, do's page, undertaking, questions | Owner | Wed 30 Sep (questions) |
| [Owner] (the Owner's name) | Undertaking item 3 | Owner | Thu 1 Oct 20:00 |
| [where the signed copy is kept] | Undertaking | Owner | Thu 1 Oct 20:00 |
| [Owner: confirm] (confirm each measure, or delete it) | Record S11; the record's AI statement (the AI accounts' training opt-out, rule 7) | Owner | Before the pack goes to the adviser |
| [Owner: confirm its drive] (the drive of Docker Desktop's disk image, which holds the real-data DB's volume; C: by default) | Record S11 | Owner | Before the pack goes to the adviser |
| [Owner decides] (a leaver's purge logged as type 'retention T3', with a number from the DR series) | Retention T3; access runbook, pupil deletion | Owner | With the retention table (before the notices) |
| [privacy contact email] | Notices, templates, breach runbook | Owner | Fri 2 Oct |
| [cross-border basis] | Notices, record, cross-border | Adviser (Q2) | Fri 2 Oct 17:00 |
| [adviser] (another basis) | Cross-border | Adviser (Q2) | Fri 2 Oct 17:00 |
| [DPO], and each notice's optional DPO line (deleted if there is no DPO) | Record, PDPC template, both notices | Adviser (Q4), then Owner | Fri 2 Oct 17:00 |
| [adviser confirms: s.23(2)] (the Owner deletes the mark once confirmed) | Both notices, section 3 | Adviser (Q5) | Fri 2 Oct 17:00 |
| [PDPC office contact channel] | Notices, templates | Adviser | Fri 2 Oct |
| [staff pay-record period] | Staff notice, retention T1 | Owner and adviser (Q7) | Fri 2 Oct |
| [retention period after a pupil leaves] | Parent notice, retention T2 | Owner and adviser (Q7) | Fri 2 Oct |
| [originals review date] (default 31 Mar 2027) | Notices, retention T8 | Owner | Fri 2 Oct |
| [Auth audit log retention] | Staff notice, retention T13 | Owner and adviser (Q7) | Fri 2 Oct |
| [payroll person or firm] | Staff notice, record, cross-border | Owner (D9) | Fri 2 Oct |
| [Owner: data categories, account type, location, retention (T18)], [Owner: operator, data sent, location, terms], [Owner: which channels, what data, where it is kept] | Record, "Processing outside this record" | Owner | Fri 2 Oct |
| [adviser question 18: ...] | Parent notice section 6 | Owner with the adviser (Q18) | Sat 3 Oct (before the parent notice) |
| [adviser question 18: ...], [wording per adviser question 18] | Access runbook template C | Owner with the adviser (Q18) | Before the first pupil deletion reply |
| [Q14: what the school sends to learn.algonova.id for enrolment] | Parent notice section 2 | Owner (the facts), adviser (Q14) | Sat 3 Oct |
| [handover list retention] | Staff notice, retention T16 | Owner (and adviser) | Sat 3 Oct (staff notice) |
| [the school's usual parent channels], [where the full parent notice is published] | Parent notice, README | Owner | Sat 3 Oct |
| [teacher help channel] | Do's page | Owner, named admin | Sat 3 Oct |
| [Owner's direct phone for incidents] | Breach runbook, first hour | Owner | Before go/no-go 1 |
| [date Supabase DPA signed], [date Netlify terms accepted], and versions (version [ ]) | Record, cross-border | Owner (O2) | Before go/no-go 1 |
| [and its DPA, if offered: Owner checks] | Cross-border | Owner (O2) | Before go/no-go 1 |
| [Supabase sub-processor list], [Netlify sub-processor list] | Record, cross-border | Owner (dated copies) | Before go/no-go 1 |
| [Netlify data locations], [Edge Functions region], [backup location] | Record, cross-border | Owner | Before go/no-go 1 |
| [Owner: account type and data location] | Cross-border | Owner | Before go/no-go 1 |
| [PDPC filing route and form], [threshold: adviser question 11] | Breach runbook | Adviser (Q11) | Before go-live |
| [identity check for requests] | Access runbook | Owner and adviser (Q6) | Before go-live |
| [adviser: for example removal from the roster] | Access runbook | Adviser (Q17) | Before go-live |
| [redaction tool: Claude's decision on R15b #4 (a)] | Access runbook, step 3 | Claude | Before go-live |
| [approved channel for replies and copies] | Access runbook | Owner | Before go-live |
| [private log folder in D:/algth-realdata] | Runbooks, record, retention | Owner | Before go-live |
| [hosted log retention], [purge log retention], [log retention], [access copy retention], [delta list retention], [old-system retention] | Retention T6, T11, T14, T15, T17, T18 | Owner (and adviser) | Before go-live |
| [notice date] | Notices | Owner | When sent |
| Delivery log (r[ ] and [ ]) | README | Whoever sends the notice | When sent |
| [open] (a re-key plan for the hashing key) | Breach runbook | Owner, with Claude and Relief | No date set; the Owner decides |
| Approval dates ([date]) | Record, cross-border, retention | Owner, adviser | With each approval |
