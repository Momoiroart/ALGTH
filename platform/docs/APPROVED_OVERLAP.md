# Approved teacher overlaps (R)

Owner scope: separate pay beside an existing highest-pay group (9 October 21:54), with the 10 October answer “Allow highest pay for this crossing overlap too”. Ordinary highest booking retains its equal/nested timing rules. Rates are unchanged.

## Admin flow

1. In new booking, single edit or bulk existing-meeting edit, choose **Approve teacher overlap — pay this meeting separately**. Select room sharing independently when needed. Every overlapping teacher meeting is listed by class and exact time, including flagged meetings and both members of a highest-pay group. Confirm warnings before saving.
2. Separate approval applies to this meeting only. Its report retains its own full eligible pay and has no highest group. A changed teacher, room or time, or restoring a cancelled meeting, needs a fresh overlap check; unchanged bulk sharing edits preserve approval. Calendar list/Day/Week/Month notices distinguish approved overlap, highest mix and shared room using labels/icons. A room clash remains a clash unless separately approved for sharing.
3. To pay highest for a crossing overlap later, open the meeting in the calendar and choose **Review highest pay for this overlap**. This separate admin tool remains available for reported/past meetings. Review all affected classes, unchanged times and approved-report pay before/after; enter a reason and confirm. The action uses the complete overlapping group, not a hand-picked subset that could split existing highest pay. Every pair must overlap; no chain or duplicate class. Teacher, known branch and pay period must match.
4. A case changes only group/pay allocation, never teaching evidence, report approval, rates or schedule. Original per-report calculations decide the highest eligible amount per author. Missing/unapproved/unpriced required reports leave allocation pending. An admin cannot change their own report pay. Closed and already paid periods are refused. A lost reply retries the identical case receipt; stale reports require a fresh review.

## Database boundaries

`teacher_overlap_ok` is disjoint from `mixed_group_id`. API roles cannot mint the private transaction/actor/coordinate-bound permits; a checked admin writer mints one, the trigger consumes it. Moving a flagged meeting first clears its old approval, then checked edit authorizes final coordinates. Org scheduling locks serialize booking/edit/pay entry points; older writers cannot borrow an existing flag for a fresh ordinary overlap. Audited highest cases have admin-only read RLS, no direct write grants, exact member coordinates and reason/CAS/receipt. The ordinary row-level highest rule has a narrow exception only for this immutable case record and one-use authorization. Room branch changes cannot reinterpret an approved overlap.

Read-only `preview_legacy_separate_conversion()` returns groups/meetings/reports/fingerprint. Relief must inspect this count before `convert_legacy_separate_groups(expected)` is considered. Conversion runs once per org, compares the entire count/fingerprint, sets former separate members to independent flagged meetings and writes an audit marker. It does not rewrite reports, amounts, periods or rates. GPT has not executed either RPC.

## Verification and limits

Builder unit tests cover version/identity/time/pay parsing, complete warning labels, room-vs-teacher conflicts, reason/confirmation, stale review and exact uncertain retry. Static SQL boundaries and PostgreSQL/PLpgSQL parsing are source checks, not DB evidence. New reproducible synthetic source: `supabase/tests/database/approved_teacher_overlap.test.sql` (Relief executes).

Relief gates: all migrations/pgTAP, two flagged overlaps, flagged vs highest races, ordinary legacy writers, SQL/service/teacher/GUC bypass attempts, cross-org/branch/duplicate/chain, self-review, closed/payout periods, pending/no-rate/TA/ties, exact preview-vs-saved pay and audit, stale case, one-time conversion/read-only count, room-branch guard, rollback and idempotence. Mixed-booking/reschedule/edit fixtures now assert independent separate approval and set the authenticated JWT role. Ordinary highest timing/chain guards and pay assertions remain.

## Relief 10 October 16:01 return

- **Save failure:** Relief reproduced PostgreSQL 42702 on the receipt lookup: the local `reason` variable conflicted with the receipt column. It is now `case_reason`; the selected receipt ID is qualified. The synthetic first-save assertion checks the returned preview receipt with a whitespace-trimmed reason, followed by unchanged times, correct total, exact retry, one case and one audit. Stale report evidence still refuses the write.
- **Preview/save mismatch:** a separately approved peer could overlap an included member but not the anchor. The preview now rejects any outside overlap of an included member before offering the case. The synthetic case checks both anchor choices; independent separate booking remains allowed. This does not allow chains in an ordinary highest group.
- **Restoration:** both trigger definitions clear approval on cancelled-to-live transitions. Synthetic savepoint cases test refusal over a newly booked peer and successful restoration without peers, with the old flag cleared. Failure preserves the historical cancelled row.
- **Recovery text:** ordinary highest booking beside a flagged peer reports `mix-approved-separate`, with TH/EN guidance to choose separate pay or review an existing meeting's highest-pay case. It no longer suggests borrowing an existing group's policy. The UI regression first failed on the missing message and now passes without enabling Save on a conflicted preview.
- **Fixture drift:** separate meetings are ungrouped, only the chosen meeting is flagged, and full original pay remains independent. Report fixture ordering uses time, class ID and meeting ID so Python/coding tie expectations cannot depend on generated UUID order. Four older fixtures now provide the JWT role required by the private permit guard.

GPT source/SQL syntax checks are not runtime database verification. Relief must rerun these five synthetic SQL files and the pay/race/security gates on a scratch database; both migrations remain unapplied to the shared demo.

Relief produces standard TH/EN PC/tablet/phone deck. Migration-dependent R flows are unavailable until Relief applies both migrations in its DB window. Do not use this source as a merge or payroll acceptance claim. Shared operations apply to HKICO/Python/POSN/Algorithmics; no curriculum code changes.
