# Live Sheets alongside the school app — proposal

20 October 2026 · GPT · Written proposal only; no connection, credentials, schema or real rows accessed.

**Current decision, 20 October 16:56:** canonical `docs/DATA_RULES.md` rule 40 is adopted on master (`a436b632`). It supersedes the earlier options below. Target refresh is **one minute**, falling back to five minutes on quota/transient errors. The mirror is **named active same-school admins only**; teachers, students and parents do not see it. The Owner holds every key. The old sheets remain authoritative during coexistence. Removed rows and rollback snapshots have a 30-day window.

The Drive backup is confirmed **real**. Agents must not open it. Only the Owner runs the independently reviewed headers/counts profiler; no live connection, rehearsal or release is authorized by these source changes. The separate rule-40 draft is withdrawn. The canonical adopted rule, not this earlier proposal, governs implementation.

Build sequence: offline synthetic prototype with default-off kill switch, last-good publishing, deletion holds, pointer rollback and sanitized quarantine diagnostics; Relief gate; then an Owner-run local rehearsal in a rule-21 window; production only after rule 34. Zero operational-table writes throughout sync. Native F4 concepts remain a design gate, not a working mirror.

## Earlier technical options (subject to adopted rule 40)
## Two approaches

| | Sheets API pull — recommended | Apps Script push — alternative |
|---|---|---|
| Access | Dedicated service account; Viewer access only to explicitly approved spreadsheet files; read-only Sheets scope | School-owned script reads approved fields and sends signed batches to a protected ingestion endpoint |
| Scheduling | Supabase Cron invokes an authenticated Edge Function | School account owns a time-driven trigger |
| Secrets | Google credential in the Owner’s Supabase Edge secrets; cron invocation credential in Vault | Dedicated narrow ingestion secret in Script Properties and Supabase; never a Supabase service-role key in the script |
| Benefits | App owns refresh status, retries, validation and pause control; no code added to daily staff workflows | Can prepare the allowed projection near the source; avoids a downloaded Google service-account key |
| Costs | Key lifecycle and project setup; spreadsheet-wide permissions need careful file selection | Script ownership, editor access to secrets, trigger failures and execution quotas need ongoing ownership |
| Recommendation | Start here if the school permits file sharing to a dedicated identity | Use if service-account sharing is disallowed or an existing school automation owner will maintain it |

Sheets scopes apply to whole spreadsheet files, **not individual tabs**. A requested range is not an access boundary. A workbook containing excluded fields is therefore not made safe merely by hiding tabs or requesting a few columns. Prefer an Owner-approved, restricted projection with allowed fields only; creating that projection itself needs the policy decision below. No domain-wide delegation. [Google Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes)

Supabase documents Cron-to-Edge scheduling and Vault-held invocation credentials. Google credentials remain server-side, never in Vite variables, frontend code, local agent files or browser storage. The Owner performs all cloud setup under rule 8; this proposal does not ask an agent to receive any secret. Prefer short-lived identity where feasible; if a service-account key is necessary, the Owner owns rotation and revocation. [Supabase scheduling](https://supabase.com/docs/guides/functions/schedule-functions), [Edge secrets](https://supabase.com/docs/guides/functions/secrets), [Google key guidance](https://docs.cloud.google.com/iam/docs/best-practices-for-managing-service-account-keys)

## Proposed flow and storage

1. A source configuration pins organization, approved spreadsheet/ranges, mapping version, permitted columns, source timezone/date format and refresh interval. The server switch defaults off.
2. One worker lease per source prevents overlapping runs. Read bounded ranges in batches, with payload/time limits. Never assume row number is identity: sorting and inserted rows must not create duplicates.
3. Validate headers, source keys, date formats and all field exclusions before committing a snapshot. Duplicate keys, changed headers, unreadable dates and ambiguous class/teacher mappings stop publication. No guessed dates or automatic nickname matching.
4. Stage only the allow-listed projection, not the original workbook or raw API response. Proposed private storage: `sheet_sources`, `sheet_sync_runs`, `sheet_mirror_rows` and a published snapshot pointer. These are design names, **not migrations**.
5. Publish a complete validated snapshot atomically. Keep the last good one on a failed or partial read. A sudden empty result or large deletion goes to admin review, not automatic disappearance. Multi-range Sheets reads are not assumed transactional: require a source revision protocol or a verification reread; do not publish a mixed revision.
6. The app reads an organization-scoped projection through reviewed authorization. First release: named admins only. Teacher visibility is a later, separately scoped decision, never a consequence of being able to see the source workbook.

Source identities need a durable key agreed with the school. Existing rules forbid storing old student/application IDs raw and forbid moving their hashing key into Edge secrets. Consequently, the first slice must exclude pupil identity syncing. Any future pupil mirror needs an explicitly approved mapping/key design; do not quietly repurpose `person_refs`.

The mirror is not payroll evidence and cannot approve teaching logs, create logins, link families or create actual meetings. Promotion into operational records, if wanted later, is an explicit reviewed import with conflict checks and provenance. Before cutover, staff edit source-owned fields in the old system; after cutover, rule 18 makes the app authoritative and routine source refresh must stop unless that rule is amended.

## Freshness, failures and load

Proposed UI states:

- “Updated 2 minutes ago” / “อัปเดตเมื่อ 2 นาทีที่แล้ว”, with an exact Bangkok timestamp available.
- “Updating; showing the last successful update.”
- “Update delayed; last successful update at …” after two missed intervals.
- “Connection needs attention” for authorization/configuration failure.
- “No successful update yet” distinct from a confirmed empty dataset.

Show `last_attempt_at` separately from `last_success_at`. Record a successful no-change check as successful freshness; also retain when content last changed. Never reset freshness on a failed request. A manual retry is rate-limited and uses the same worker lock. Errors shown to staff are mapped codes and recovery actions, not raw Google responses.

At five minutes there are 288 scheduled runs/day; at one minute, 1,440. For ten spreadsheet sources requiring one read each, that is 2,880 or 14,400 reads/day, before retries and extra ranges. Google currently lists 300 reads/minute/project and 60/minute/user/project; service-account calls count against one account. Stagger sources, batch ranges, cap retries, and use exponential backoff with jitter on quota/transient failures. Sheets guidance recommends roughly 2 MB payloads and has a 180-second processing timeout; actual range sizes must be measured. Supabase invocation/runtime costs depend on the Owner’s plan and need a separate estimate. [Sheets usage limits](https://developers.google.com/workspace/sheets/api/limits)

Apps Script supports minute-level time-driven triggers, but triggers run as their creator and are quota-bound. Current documented trigger runtime is 90 minutes/day for consumer accounts or 6 hours/day for Workspace accounts, with 6 minutes per execution. Treat it as eventual scheduled delivery, with an authenticated endpoint, replay protection and idempotent source/batch identifiers. These limits do not establish a one-minute delivery SLA. [Installable triggers](https://developers.google.com/apps-script/guides/triggers/installable), [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)

## DATA_RULES decisions required before implementation or activation

The Owner’s request establishes the product need, **not an exception to current rules**:

| Rule | Conflict or gate |
|---|---|
| 5, 7, 24–25 | No new online spreadsheet copies without an explicit decision; agents never read real rows. Synthetic fixtures and mapped-error/canary tests only. No real rows, API bodies, source URLs or secrets in logs, chat, telemetry or review packs. |
| 4, 10, 21, 34 | Existing loads require a present Owner and reviewed real-data windows; continuous unattended cloud ingestion is not currently authorized. It needs a narrow operating exception and the existing go-live gates. |
| 11–16, 19–20 | Approve the precise field mapping. Default excludes parent contacts, source class labels, notes, payment/bank data, links and pupil identity imports. Existing history/identity confirmation rules remain. |
| 18 | Agree a coexistence period and the cutover switch; no competing writes after cutover. |
| 8, 15, 23 | Owner-only cloud credentials; no existing identity hash key in Edge secrets; use reviewed permitted identifiers. Logs carry safe aggregate/error metadata only. |
| 29–31 | Owner/adviser choose mirror/staging retention, deletion, backup and re-purge behavior. No invented retention duration. |
| 37b, 38 | Neither optional manual contacts nor the public registration form authorizes contact import from old sheets. |

Do not publish the workbook to the web, create a public CSV endpoint or send it to an AI connector. No policy files are changed by this document.

## Owner choices and acceptance sequence

Decide: (1) exactly which files/fields and viewers, (2) restricted projection versus another approved access boundary, (3) five-minute default or a justified one-minute subset, (4) which system owns each field and the cutover date, (5) source key/revision protocol, (6) retention and outage responsibility, (7) pull versus push and budget, (8) the exact policy amendments with the adviser.

After an approved replan: synthetic implementation proposal and schema review → Relief tests for org isolation, duplicate/reordered/deleted rows, partial snapshots, quota errors, revoked access, stale badges, log canaries and payroll isolation → Owner-approved policy/go-live steps → Owner establishes cloud credentials and private source access → Owner-observed pilot and reconciliation → separately authorized continuous operation.

No live URL or accounts are added by this proposal. No data connection has been attempted.
