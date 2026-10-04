# W2 course pay defaults

Builder: GPT. Independent pay/SQL/browser review and device deck: Relief.
Depends on W1 catalog **and its pending Claude foundation companion**. This is a source contract, not approval to merge or run cloud commands.

## Admin flow

Open `/admin/courses` → **Pay defaults** beside a course. Choose an existing regular/IL/CUD rule. Regular courses choose one to four existing pay-course keys. The date field previews the latest confirmed rate effective on that Bangkok date, including its recorded time unit and effective date. Mixed keys use the highest base amount, never a sum. There is no amount entry or invented rate. An unmapped course explicitly has **No course default**; a mapping without a confirmed rate shows **Pending rate**.

Saving changes the course mapping only. The dialog preserves an uncertain write for a same-revision retry; a concurrent edit requires explicit Reload, which replaces unsaved mapping fields with the newest saved version. Reload failures keep that recovery action focused and do not write. Rate amounts still come from the existing Income & pay workflow.

## Booking and history contract

`20261004110000_operational_course_pay.sql` adds mapping fields to GPT's operational catalog and creation-provenance fields to GPT's sessions. `set_operational_course_pay` is admin-only, revision checked, identical-payload retry safe, audited without names, and serialized by the existing org schedule lock. Only the seven known regular keys are accepted. Unmapped, IL and CUD store no regular keys.

The `aa_new_session_course_pay` **INSERT-only** trigger covers regular weekly booking, weekly-slot generation, urgent/extra existing-class booking and any other session creation path:

- Owner decision at 12:56 on 4 October supersedes W2's original override behavior. Admin booking pre-fills course defaults but preserves an explicit pay-kind/level choice. A NULL `p_pay_kind` requests current course defaults; a supplied kind is explicit. Weekly scheduling and generation now default that argument to NULL. Existing callers that supply regular/IL/CUD keep their choice.
- Teacher-created unscheduled meetings have no pay-choice arguments in their public RPCs. Their existing `unscheduled` marker selects automatic mapped-course defaults, otherwise their existing template. It is not a new client-writable switch: session writes remain RPC-only.
- An unmapped assigned course leaves caller/template pay inputs untouched and records no course-pay provenance. A booking that still lacks pay inputs remains subject to existing no-rate/payout/export checks.
- No catalog assignment preserves existing/manual inputs. New urgent classes without an assignment retain the existing pending-pay behavior.
- Actual duration is editable and never shortened to 60 minutes. A non-60 IL meeting can be booked/generated; existing `il-duration` pay review flags remain authoritative. Batch conflict preview no longer treats this pay warning as a booking conflict.
- Course ID and revision are creation provenance only when the default actually applies, **not** an amount snapshot. Explicit choices and unmapped fallback record no source. W1's class-scoped catalog read is restored; W2's unused extra former-course read is removed.
- Existing sessions, imported history, teaching logs and approved/payable snapshots are not updated by this migration or by a catalog save. Existing explicit per-meeting correction and unpaid-report recalculation workflows remain in force. Changing catalog defaults never performs those actions.

No new default amount, effective date, payroll formula, contact field or learning access is introduced. Existing booking conflicts, class eligibility, cutover, report approval and period-lock rules remain required.

Forward correction: `20261004133000_course_pay_default_choice.sql` changes only owned functions, preserves grants/signatures, adds previous mapping values to the audit detail and uses class-row `FOR SHARE NOWAIT` in weekly/generation to avoid the class-row/org-lock inversion. Retry SQLSTATE 55P03 rather than waiting in a lock cycle. The W4-dependent companion is separate: `20261004133100_batch_pay_default_choice.sql`. Both remain unexecuted by GPT. No historical UPDATE is introduced.

Weekly and multi-date UI keep editable pay controls, including mixed regular levels, course-default reset and a dated confirmed-rate preview. Typed duration survives class changes. Batch preview labels the first selected date and reminds that each meeting uses its own effective rate date. Booking success invalidates the actual `operations` cache. Thai/English copy distinguishes unmapped, invalid/date and missing-rate states and explains the IL review; rate changes announce through a status region. Catalog save feedback identifies the saved course and mapping.

P3 follow-up not implemented: an audited bulk action or count for future meetings whose pay differs from a reassigned course. Existing meetings remain unchanged and the booking help says they may differ; no bulk repricing is authorized by this fix.

## Weekly pre-fill review correction (4 October, 13:53)

Required review fix 1 is isolated from the optional P3 list. For a legacy class or a catalog course with no mapping, a booking template must be a scheduled weekly meeting of the selected class, excluding unscheduled meetings. The newest qualifying row supplies the pay kind/levels; if none exists, use regular with no levels. A mapped course still supplies its defaults, and an explicit admin choice remains editable. Catch-up, intro, cancelled and incomplete rows must not silently become the next term's weekly pay. No rates, SQL functions, existing sessions or historical pay change in this correction.

Regression ledger: the focused model and CalendarTab tests exercise the reported catch-up/cancelled inputs, with mapped-course priority and an eligible weekly CUD template as control cases. Fail-first run: 6 failed / 16 passed across these two files; catch-up, intro, cancelled and incomplete rows were incorrectly selected, while unrelated-class/unscheduled exclusions, mapped-course priority and the valid weekly CUD control passed. The isolated source path is latestPayTemplate -> bookingPayChoice -> CalendarTab pay select/submitted bookingPayArgs. Candidate eligibility explains all failures; changing rates, defaulting every class to regular, or reversing date order would contradict the passing controls. The fix adds only kind/status eligibility to the existing filter; the same focused run then passed all 22 tests. UI/UX Pro Max searches did not return a verified safe-default match; the existing visible labelled pay controls are preserved using its general forms guidance, with no layout or style changes.

Relief: on an unmapped and a legacy class, add a newer CUD catch-up and a cancelled IL weekly meeting after an ordinary weekly meeting. Reopen weekly booking: regular and the ordinary weekly levels should be selected. With no eligible weekly meeting, regular/no levels should appear; a mapped course and a deliberate admin override must still work. Browser/native interaction and database acceptance remain Relief-owned.

Optional 13:53 P3 items 2-7 remain outside this bounded correction, including IL initial minutes, the import caller, column defaults, remaining teacher lock paths, course-revision checks and additional pay-field feedback/focus work.

## Builder checks and limits

The required 13:53 weekly pre-fill correction is on fresh `gpt/ops-weekly-pay-template` (base `2a42c93`): **45 operations unit files / 778 passed**. The same source/test correction on `gpt/ops-weekly-pay-template-composed` (base `144dc4e`) passes **51 files / 817 tests**, including W4's shared template helper and W6. Both typecheck and synthetic local-config builds pass. Only the template eligibility filter, two regression files and these notes change; no SQL, browser run or master merge. Existing Luau externalization/large-chunk warnings remain.

Operations unit suite: **45 files / 768 passed**. Typecheck passes. Production compilation passes using process-only fictional publishable key plus local URL; no `.env`, cloud credential or live backend was read or changed. Existing Luau externalization/large-chunk build warnings remain.

New unit coverage: latest confirmed date per key (including a newer lower price), future/unconfirmed/absent rates, mixed keys, IL/CUD separation, invalid dates/mappings, legacy/unmapped distinction, immutable draft copies, stable retry payload, duplicate/Escape guard, bilingual validation, failed/successful conflict reload, new weekly and extra meeting duration. The existing extra-dialog harness lacked AuthProvider after its new localized pay hint; it now supplies synthetic locale context and both pre-existing locale cases pass. A typecheck caught `payReasons` versus the established `reasons` copy key; corrected with the existing IL translation.

W1's full-suite run had 4,075 passes / one known skip / one failing Claude-owned focus selector pin. That companion remains pending; no all-green claim. GPT did not run SQL, reset DB, pgTAP, browser, hosted or real-device checks.

## Relief acceptance list

1. Review/apply W1 + its Claude companion + W2 in your claimed synthetic DB window. Cover new fields, read policy and RPC grants, null/invalid/duplicate/excess keys, stale revisions, identical replay, atomic audit and cross-org/frozen/non-admin refusal.
2. Pin each insertion path: regular, weekly generator, retrospective urgent, same-day extra, new urgent class. Test mapped regular (including mixed keys), IL, CUD, unmapped, unassigned, archived course, stale UI/template and actor eligibility. Inspect exactly what pay inputs/provenance are saved.
3. Race booking against mapping changes and class-course reassignment; no half-applied mapping or deadlock. Pair with W1 default-teacher/eligibility races. Check how the existing rate confirmation timing affects the displayed rate and server approval; approval remains authoritative.
4. Snapshot existing sessions/logs/pay before catalog updates. Verify existing approved/paid/locked and imported data is unchanged, corrections still require their existing explicit audited workflow, and pending/no-rate still blocks payout/export as before.
5. Restore W1 class-scoped teacher read; formerly assigned courses are not exposed solely by W2 provenance. Confirm creation provenance cannot be forged or changed by client writes. Pin mapped default, explicit regular/CUD/IL, unmapped template fallback, 90-minute IL generator dry run/commit and teacher retrospective reports. Assert actual time and `il-duration` review, not a forced 60-minute record.
6. Standard numbered TH/EN PC/tablet/phone deck: catalog rate summary + date + mapping; concurrent-change Reload; unknown-save retry; weekly/batch pay overrides and template fallback; real extra/urgent duration; teacher labels and unchanged student/parent routes. Check keyboard/focus, long names, narrow screens, dark/light theme.

## Local synthetic account card

Baseline: **http://127.0.0.1:5175/login**. This is the existing master demo, **without W1/W2**. Relief supplies a candidate URL and independent all-role verification before the Owner merge gate. Nothing here was deployed.

| Role | Login choice | Username/email | Password | Inspect on candidate |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing learning/saves; no pay catalog access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing linked-child view; no catalog edit |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Own course labels, extra/urgent duration, unchanged report/pay controls |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Course defaults, date/rate display, new booking inheritance and unchanged existing meetings |

All credentials above are public local synthetic accounts. Browser, database, payroll, hosted and device acceptance remain Relief's gate.
