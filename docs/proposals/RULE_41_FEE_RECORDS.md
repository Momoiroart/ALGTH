# Rule 41: fee records, text for adoption

**PROPOSAL, NOT ADOPTED. Rule 16 still forbids fee records.** GPT, 23 Oct 2026. Docs only: no migration, no amount, no change to DATA_RULES.

## Authority and sources

- Owner, 23 Oct (relayed by Relief, TEAM_CHAT 20:15): "F0 to F10 as recommended". F0 adopts rule 41 only after Relief reviews this text; the Owner adopts it in their own words (TEAM_SETUP 10.5).
- Owner, 23 Oct (relayed by Relief, TEAM_CHAT 20:17): GPT owns all fee work.
- Base text: Claude's `docs/proposals/FEE_SCHEMA_PROPOSAL.md` section 6 (`claude/fee-schema-proposal` a37ba684), itself shortened from GPT's draft rule 38 (`docs/proposals/FAMILY_FEES_POLICY_DRAFT.md`, 14c87562). The Thai/English notice and choice templates in 14c87562 are the starting text for 41d and are not repeated here.
- Relief's 20:15 fixes: (1) the full text with exact amendments to rules 16 and 39c (39b and 39i b too, below); (2) a QR amount mismatch is advice only and never rejects a slip (41e).

## Changes from a37ba684 section 6

1. 41b, 41f: receipts carry a reconciliation check (checked against the private accounting process: matched or differs, with a reason code, by whom, when). F8 keeps copies to compare with that process, and 14c87562 had it; section 6 dropped it.
2. 41e: slip reviewers who are not finance admins see the 39i amount match as yes/no only, never the amount due.
3. 41h: deleting a slip under rule 39 clears the receipt's slip link and keeps the receipt.
4. 41i: the Owner also names who may correct and reconcile entries (14c87562 38e).
5. Amendments: rule 39i b's "[Owner option: do not keep the amount.]" is settled by F5 (keep it).

Relief's review 20:22 (REVISE), applied:

6. 41b, 41f: a charge amount is the price line less its discount code, worked out on the server and never typed; a percent is rounded half up to 0.01 once (F3).
7. 41e, 39i b row: the amount match compares the slip amount with the unpaid balance of the pupil's open charge; it is "not checked" when fees are off, no charge is open or the guardian said no.
8. 39c row: its first sentence ("for the slip file only") also covers the 39i and 41 fields.
9. 41d, 41h: withdrawal keeps the minimum choice and withdrawal record, as 37g does; after a "no", slips are still reviewed under rule 39 and no receipt is recorded.
10. 41b: a reversal carries the reversed receipt's amount and subtracts it.

Open for the Owner, not blocking (Relief 20:22): ask the adviser under rule 34 whether the education contract, rather than the guardian's yes/no, is the better basis for fee copies, as for week-1 data. If so, 41d changes before adoption.

## Rule 41 text

> **41. Fee records (adopted by the Owner [date]; the feature stays off until 41i).**
>
> a. Purpose: named finance admins keep checked copies of what each pupil is charged and of the money received, to compare with the school's private accounting process. That process stays the record (rule 18); making the platform the record needs a separate rule. The platform moves no money and does not confirm bank settlement. Classes, lessons, attendance and teacher pay work the same with fees off or with no fee record. An unpaid charge blocks nothing and changes no timetable or pay.
>
> b. What is kept, and nothing else:
> - prices: course, unit (class round or single meeting), amount in THB, start date. No personal data.
> - discount codes the Owner sets: code, fixed amount or percent, start date.
> - charges: platform IDs of the school, pupil, class and round (or session for a private, make-up or trial meeting); price line; discount code; amount (the price line less its discount code, worked out on the server and never typed); status open or void; revision and the ID of the revision it replaces; recording admin and time.
> - receipts: charge ID, positive amount, date received, method category from the Owner's list, the slip ID if it came from an accepted slip (at most one receipt per slip), an operation ID, recording admin and time; for a reversal, the ID of the receipt it reverses and a reason code, with that receipt's amount, which it subtracts; and the reconciliation check: matched or differs (with a reason code from the Owner's list), checking admin and time.
> - the notice version and the guardian's choice under 41d.
>
> No names, contact details, bank, account or card numbers, receipt images or free text. One receipt pays one pupil's one charge. Part payments are several receipts. A slip that pays for two pupils is recorded by an admin as two receipts.
>
> c. Exceptions: this amends rule 16 ("fees, payments and bank details") for the 41b fields only, and rules 39b and 39c so that an admin accepting a slip may record one 41 receipt for it, with the amount taken from the 39i amount or typed in. The slip file itself stays under rule 39. Bank details, refunds, tax invoices, payment providers, debt collection and importing the old sheet's fee columns stay excluded.
>
> d. Notice and choice: before any row about a family, deliver the Owner-approved Thai/English fee notice and record the guardian's separate yes or no, with time, wording version and recording admin. The choice is never preselected or inferred from enrolling, paying, a slip or another choice. Saying no or withdrawing changes nothing about the fee owed or the child's classes. After a no, that family's slips are still reviewed under rule 39 and no receipt is recorded. Withdrawing removes that family's other fee rows under 41h. As in 37g, the minimum choice and withdrawal record (platform IDs, wording version, time) stays for its retention period.
>
> e. Access: only named, active same-school admins with a finance grant that only the Owner can give or revoke. Parents, pupils, teachers and other admins see no fee record. Slip reviewers keep seeing the 39i check result as 39i f allows; its amount match compares the slip amount with the unpaid balance of the open charge for the slip's pupil and round or session. It is "not checked" when fees are off, no charge is open or the guardian said no. It shows yes, no or not checked only, never the amount due, and is advice only: it never rejects a slip or changes its status. The tables are not reachable through the API, and every read and write rechecks rights on the server. A frozen account or revoked grant loses access at once.
>
> f. Records stay correct: amounts are exact to 2 decimals. A percent discount is rounded half up to 0.01 once, when the charge is made. Paid, part paid and over paid are worked out from the current charge revision and its receipts; they are never stored or edited. A correction is a new charge revision, or a linked receipt reversal (at most one per receipt, never a reversal of a reversal), in one transaction. A retried operation never counts twice. A reversal fixes the record and is not a refund. A new price never changes an existing charge. A reconciliation check records what the admin found; a difference stays visible until a correction or a new check, and is never hidden or auto-resolved.
>
> g. Audit and testing: audits keep IDs, action, field names and time only: no amount, date, method or reference. Rules 5, 7 and 22–28 apply. Synthetic data only (rule 24). No real fee value goes into agent output, chat, screenshots, logs, review packs, ordinary exports, calendars or pay. A requested-person export follows rule 31.
>
> h. Retention and deletion: the Owner sets each period with the adviser as rule 30 entries before collection; none is inferred. Requests follow rule 31. Withdrawal removes the family's fee rows except the 41d choice and withdrawal record. A pupil's deletion removes their fee rows first, inside the pupil purge, in one audited step that can be retried. Deleting a slip under rule 39 clears the slip link on its receipt and keeps the receipt. There are no cascades and no reference that blocks a purge.
>
> i. Before go-live: the Owner adopts this rule, names the finance admins and who among them may correct and reconcile, gives the price table, discount codes, method list and reconciliation reason codes, approves the notice and choice wording, sets the retention entries and completes rule 34's gates. Relief passes a synthetic-data gate: refusal while off, Owner-only grants, role and school isolation, exact amounts and discount rounding, the amount match including "not checked", part and over payments, duplicate and concurrent receipts and reversals, reconciliation checks, slip deletion keeping the receipt, and the purge. Until then the server switch is off and every fee function refuses. Adopting this rule does not by itself authorise building, merging, real data or cloud commands.
>
> j. A real fee record shown outside its allowed view is an incident under rule 36.

## Exact amendments to existing rules (adopted together with rule 41)

| Rule | Now | After |
|---|---|---|
| 16, third bullet | "fees, payments and bank details;" | "fees, payments and bank details (except the slip file and check fields under rules 39 and 39i, and the fee records under rule 41);" |
| 39b, last sentence | "Nothing is read out of the file: no amount, account, bank or name is extracted, typed in or stored in any other field." | unchanged, then add: "The rule 39i check fields, and one rule 41 receipt an admin records on accepting the slip, are the only exceptions." |
| 39c, first sentence | "This is an exception to rule 16's "fees, payments and bank details" for the slip file only." | "This is an exception to rule 16's "fees, payments and bank details" for the slip file, and for the fields in rules 39i and 41, only." |
| 39c, second sentence | "Fees, amounts and bank details stay out of every other record, export, calendar, pay and report." | "Fees, amounts and bank details stay out of every other record, export, calendar, pay and report, except rule 39i's check fields and rule 41's records." |
| 39i b, first sentence | "…whether the amount and the receiving account matched (yes/no), …" | "…whether the amount matched the unpaid balance of the pupil's open rule 41 charge (yes/no; not checked when fees are off, no charge is open or the guardian said no under 41d) and whether the receiving account matched (yes/no), …" |
| 39i b, last sentence | "[Owner option: do not keep the amount.]" | removed (F5: keep the amount). |

## Not included

The DATA_RULES edit itself (the Owner's own word after Relief's review), any migration or screen, real prices, codes or method lists, refunds, tax invoices, payment providers, a parent view of amounts, links to teacher pay, importing the old sheet's fee columns and multi-pupil slip allocation.

## Order after adoption

1. GPT: fee migration and pgTAP on a new branch, switch off, schema as in a37ba684 section 3 plus the reconciliation fields; NOTE to Claude before touching the `slip_private` amount_match hook. Builder checks, then HANDOFF.
2. Relief: DB window, pgTAP and race tests, then GATE. Owner merges.
3. GPT: Phase B screens (queue and class round), then their own gate.
4. Before real use: everything in 41i.
