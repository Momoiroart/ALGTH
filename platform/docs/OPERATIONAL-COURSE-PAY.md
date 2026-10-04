# W2 course pay defaults

Builder: GPT. Independent pay/SQL/browser review and device deck: Relief.
Depends on W1 catalog **and its pending Claude foundation companion**. This is a source contract, not approval to merge or run cloud commands.

## Admin flow

Open `/admin/courses` → **Pay defaults** beside a course. Choose an existing regular/IL/CUD rule. Regular courses choose one to four of the existing SalaryRevision keys. The date field previews the latest confirmed rate effective on that Bangkok date, including its recorded time unit and effective date. Mixed keys use the highest base amount, never a sum. There is no amount entry or invented rate. An unmapped course, or a mapping without a confirmed rate on that date, shows **Pending rate**.

Saving changes the course mapping only. The dialog preserves an uncertain write for a same-revision retry; a concurrent edit requires explicit Reload, which replaces unsaved mapping fields with the newest saved version. Reload failures keep that recovery action focused and do not write. Rate amounts still come from the existing Income & pay workflow.

## Booking and history contract

`20261004110000_operational_course_pay.sql` adds mapping fields to GPT's operational catalog and creation-provenance fields to GPT's sessions. `set_operational_course_pay` is admin-only, revision checked, identical-payload retry safe, audited without names, and serialized by the existing org schedule lock. Only the seven known regular keys are accepted. Unmapped, IL and CUD store no regular keys.

The `aa_new_session_course_pay` **INSERT-only** trigger covers regular weekly booking, weekly-slot generation, urgent/extra existing-class booking and any other session creation path:

- Catalog-assigned classes inherit their current mapping under the same org lock. Stale/manual template pay inputs cannot override it.
- An unmapped assigned course stores regular + empty levels: existing pay checks return unresolved/no-rate rather than inventing a price.
- No catalog assignment preserves existing/manual inputs. New urgent classes without an assignment retain the existing pending-pay behavior.
- IL requires 60 minutes. Weekly and extra/urgent dialogs show inherited settings and supply that duration; a concurrent change to IL receives a localized correction message.
- Course ID and revision are creation provenance, **not** an amount snapshot. A historic teacher retains access to the catalog label used by their own meeting, even if the class later changes courses.
- Existing sessions, imported history, teaching logs and approved/payable snapshots are not updated by this migration or by a catalog save. Existing explicit per-meeting correction and unpaid-report recalculation workflows remain in force. Changing catalog defaults never performs those actions.

No new default amount, effective date, payroll formula, contact field or learning access is introduced. Existing booking conflicts, class eligibility, cutover, report approval and period-lock rules remain required.

## Builder checks and limits

Operations unit suite: **45 files / 768 passed**. Typecheck passes. Production compilation passes using process-only fictional publishable key plus local URL; no `.env`, cloud credential or live backend was read or changed. Existing Luau externalization/large-chunk build warnings remain.

New unit coverage: latest confirmed date per key (including a newer lower price), future/unconfirmed/absent rates, mixed keys, IL/CUD separation, invalid dates/mappings, legacy/unmapped distinction, immutable draft copies, stable retry payload, duplicate/Escape guard, bilingual validation, failed/successful conflict reload, new weekly and extra meeting duration. The existing extra-dialog harness lacked AuthProvider after its new localized pay hint; it now supplies synthetic locale context and both pre-existing locale cases pass. A typecheck caught `payReasons` versus the established `reasons` copy key; corrected with the existing IL translation.

W1's full-suite run had 4,075 passes / one known skip / one failing Claude-owned focus selector pin. That companion remains pending; no all-green claim. GPT did not run SQL, reset DB, pgTAP, browser, hosted or real-device checks.

## Relief acceptance list

1. Review/apply W1 + its Claude companion + W2 in your claimed synthetic DB window. Cover new fields, read policy and RPC grants, null/invalid/duplicate/excess keys, stale revisions, identical replay, atomic audit and cross-org/frozen/non-admin refusal.
2. Pin each insertion path: regular, weekly generator, retrospective urgent, same-day extra, new urgent class. Test mapped regular (including mixed keys), IL, CUD, unmapped, unassigned, archived course, stale UI/template and actor eligibility. Inspect exactly what pay inputs/provenance are saved.
3. Race booking against mapping changes and class-course reassignment; no half-applied mapping or deadlock. Pair with W1 default-teacher/eligibility races. Check how the existing rate confirmation timing affects the displayed rate and server approval; approval remains authoritative.
4. Snapshot existing sessions/logs/pay before catalog updates. Verify existing approved/paid/locked and imported data is unchanged, corrections still require their existing explicit audited workflow, and pending/no-rate still blocks payout/export as before.
5. Teacher history after course reassignment: own session's source label remains readable, unrelated courses and all other-role catalog writes remain denied. Confirm creation provenance cannot be forged or changed by client writes.
6. Standard numbered TH/EN PC/tablet/phone deck: catalog rate summary + date + mapping; concurrent-change Reload; unknown-save retry; weekly/extra inherited IL; pending/unmapped; no catalog/manual fallback; teacher labels and unchanged student/parent routes. Check keyboard/focus, long names, narrow screens, dark/light theme.

## Local synthetic account card

Baseline: **http://127.0.0.1:5175/login**. This is the existing master demo, **without W1/W2**. Relief supplies a candidate URL and independent all-role verification before the Owner merge gate. Nothing here was deployed.

| Role | Login choice | Username/email | Password | Inspect on candidate |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing learning/saves; no pay catalog access |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing linked-child view; no catalog edit |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Own course labels, extra/urgent duration, unchanged report/pay controls |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Course defaults, date/rate display, new booking inheritance and unchanged existing meetings |

All credentials above are public local synthetic accounts. Browser, database, payroll, hosted and device acceptance remain Relief's gate.
