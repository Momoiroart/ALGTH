Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Retention table (DATA_RULES rule 30)

Rule 30: this table goes into the privacy notices, and the Owner approves it before they are sent. Rows T1-T8 are rule 30, one row per line of the rule. T9-T11 come from other rules. T12-T18 are gaps that no rule covers yet; the Owner sets them with the adviser (adviser question 7).

## Rule 30
| # | What | Kept for | Then | Done by |
| --- | --- | --- | --- | --- |
| T1 | Production records: staff | While the teacher is employed, plus [staff pay-record period] (the pay-record period, set by the Owner with the adviser) | Deleted by the full staff purge (Phase 2). Until it exists, the account is paused: on the day a teacher leaves (rule 27) or on a deletion request (rule 31). Rule 27's exception: a leaver with a report returned for changes may keep access for at most 3 days after the last day, only to fix and resend that report | Admin, Owner |
| T2 | Production records: pupils | While the pupil is enrolled, plus [retention period after a pupil leaves] (set by the Owner with the adviser) | Purged (T3) | Admin, Owner |
| T3 | No-login pupils after they leave | Until the T2 period ends | Purged: the Owner runs `purge-pupil` (access runbook, pupil deletion step 2); `purge_roster_pupil` (K19), then E7 deletes the Auth user. A leaver's purge is not a request, but E7 accepts only the reason 'request' with a DR number (or an undo). Proposed [Owner decides]: log it in the request log as type 'retention T3', with a number from the same DR series | Owner |
| T4 | Local and production dumps | Rolling: the last 14 days, plus the one before each load | Deleted after reconciliation | Owner |
| T5 | Workbooks, load plans and superseded run folders | Until go-live is reconciled | Deleted (they can be rebuilt from the kept originals) | Owner |
| T6 | Supabase daily backups and hosted logs | Daily backups: 7 days on Pro. Hosted logs: [hosted log retention] | Roll off by themselves | Supabase |
| T7 | Printed cards | Until first sign-in | Destroyed | The teacher (spares: T9) |
| T8 | The original exports | Kept, per the Owner's decision of 29 Sep 18:12 | Reviewed on [originals review date] (default 31 Mar 2027). Nothing in this table deletes them | Owner |

## From other rules
| # | What | Kept for | Then | Source |
| --- | --- | --- | --- | --- |
| T9 | Unused, spare or misprinted cards | Unused cards come back by Wed 7 Oct; a card unused for 7 days has its password reset | Shredded | Rule 26; plan 8.3 |
| T10 | Exports: the payroll file, rollback exports | Until the pay period closes | Deleted | Rule 28 |
| T11 | Purge log (record IDs only) | [purge log retention] | - | Rule 31. It is re-run after any restore, so it must outlive every dump and backup older than the purge |

## Gaps: no rule sets these yet
| # | What | Kept for (Owner sets with the adviser) | Note |
| --- | --- | --- | --- |
| T12 | Audit records (append-only audit log): who did what and when, for admins' actions and for staff members' own report submissions, session moves, and password checks and changes | For the life of the platform, unless the adviser asks for a limit (adviser question 7c) | IDs and times, with no names by design and never passwords; a typed reason, such as a declined class's, may name someone by mistake (adviser question 18). Append-only for every role, with no deletion step. A `person.purged` row is also the mark that keeps a purged pupil out of class rosters (G7). The staff notice shows this period |
| T13 | Auth's audit log | [Auth audit log retention] | Rule 31: it keeps adult emails after the Auth user is deleted. The staff notice shows this period |
| T14 | Request log, incident log, notice delivery log | [log retention] | Kept by the Owner in [private log folder in D:/algth-realdata] |
| T15 | Access copies prepared for a requester | [access copy retention] | Suggested: delete the working copy once it has been sent |
| T16 | Signed paper list of card handovers (plan 8.3) | [handover list retention] | Holds staff names and signatures |
| T17 | Sunday delta list (plan 8.4) | [delta list retention] | Suggested: as T5 |
| T18 | The old Google system: fees sheet; late-report form (open until Tue 27 Oct 23:59) | [old-system retention] | Rule 31: the Owner decides |

## Approval
- Periods confirmed with the adviser on: [date]
- Approved by the Owner on: [date] (before any notice is sent)
