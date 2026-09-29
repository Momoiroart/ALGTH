# Import staging review corrections

Status: source correction checkpoint; browser gate waiting for a serialized test window on `gpt/import-staging`, following Claude's 29 September
02:16 review of `b33672d..b350921`. This document records the changed paths;
the prior full staging gate remains separate evidence.

## Scope and decisions

The checkpoint must support safe recovery from a wrong mapping, private source
deletion on request, actionable form validation, and usable phone controls.
It adds no teaching history, pay, login identities or public deletion control.
The lifecycle design is documented separately in
`2026-09-29-import-lifecycle-design.md`. Automatic retention timing and normal
admin access to deletion remain Owner decisions; no period is guessed.

The shared import schema remains uninstalled. Database checks use isolated
synthetic fixtures with rollback; browser writes are intercepted. No real CSV
is uploaded and no cloud state is changed.

## Experiment ledger

- API reproduction: a server `Stage retry differs` response surfaced only as
  `invalid_request`. The targeted regression failed before the fix. It now
  yields `settings_pinned`; a progress receipt supplies the saved mapping and
  date range before the error, so the form can restore and explain Resume.
- JSONB budget: an initial sparse synthetic case did not exceed the budget.
  The refined 100-row, 128-column, 34-character-cell case did exceed the
  intended 480 KiB budget when PostgreSQL separator spaces were counted.
  This reproduced under-counting, not the reviewer's exact 526,298-byte case.
  `jsonbTextBytes` now counts UTF-8 strings, structural spaces and exponent
  expansion; both ordinary client pages and worker pages use it.
- Parser regressions reproduce a December/January year guess, invalid-date
  misclassification and lost CSV record/column coordinates. Valid explicit
  years, recent yearless dates and quoted multiline CSV are counterexamples.
- Browser validation reproduction: one initial run was interrupted by Vite
  HMR during concurrent edits and is not a product result. The stable replay
  then failed because the invalid date field lacked `aria-invalid`.
- Browser tooling: repeated Axe `runPartial` stalls prevented the scanner
  from completing, including after limiting its scope. Sequential geometry
  reads were batched; this alone did not fix the scanner stall. The focused
  suite now directly checks visible control labels, exact row-button names,
  44px targets, focus/descriptions and opaque-color contrast. It is not a
  complete accessibility audit. The first replacement helper incorrectly
  treated native `labels` as an Array; an independent review caught that
  NodeList error and missing error-state contrast call sites. Both test-only
  defects were corrected, with nonempty expected-state assertions. Logs of
  the failed and interrupted attempts are retained separately.

## Root causes and corrections

The immutable upload key and canonical source-hash index correctly rejected
changed retries, but there was no terminal lifecycle transition that released
those keys. Consequently a wrong mapping was permanent, and the blanket
delete guard also blocked source deletion. A private, audited retirement
transaction now releases the canonical reservation on discard and can purge
payload while retaining a metadata tombstone. An organization/source-hash
lock serializes begin, seal and retirement. Duplicate sealing drops redundant
chunks immediately; application roles gain no DELETE capability.

The page budget measured compact JavaScript JSON while PostgreSQL measured
`jsonb::text`, which includes separator spaces and expanded numeric values.
Counting the actual representation in one UTF-8 pass fixes under-counting
without the per-cell encoding overhead of the first correction attempt.

The prior UI used a single general message, so the bad input was not identified
or focused and could remain inside closed pupil details. Field errors now
have input associations, ordered focus and automatic details opening. Resume
also restores the server-pinned settings before asking for confirmation.

Earlier tests exercised immutable identical retries but not a wrong-map
retirement/restart, used a no-pay predicate matching no rows, and did not assert
the width of the shorter Thai control or error-state focus. The added SQL,
unit and browser assertions target those specific missing paths. Final browser
validation status remains explicit below.

## Validation

- Combined changed import units: **75/75 pass**. This includes terminal batches
  not offering Resume, saved-setting receipts, safe parser coordinates,
  account-switch refusal, lost-response retries and actual worker paging.
- The first combined run passed 74 cases and hit the unchanged five-second
  timeout on the wide worker case under concurrent load. Byte counting was
  changed to one UTF-8 pass instead of recursive per-cell encoding; the same
  75 cases pass without increasing the timeout.
- Isolated SQL: **175/175 assertions and 2/2 concurrent checks pass**. The
  original clone schema was restored; zero import fixtures and named backends
  remain. Nine synthetic append-only audit events remain only in that clone.
- An independent source review approved the lifecycle authorization, lock
  ordering, same-key recovery, duplicate cleanup and purge paths without P1/P2
  findings. This internal review does not replace Claude's peer gate.
- Typecheck and production build pass. The existing large-chunk warning is
  unchanged.
- Partial browser evidence: the first stopped run passed five desktop cases
  (EN/TH pupil errors, EN/TH review pagination and EN wrong-file recovery).
  Two explicit-staging cases timed out inside scanner/helper work, and the
  eighth case was interrupted. A later focused run passed desktop EN fresh-file
  pinned-setting recovery (29.8 seconds). After the helper corrections, desktop
  EN complete staging passed (32.2 seconds). These seven distinct partial passes
  are not a complete changed-browser gate.
- On 29 September at 03:29, process inventory showed Claude's separate POSN
  gate using four workers concurrently with two import workers. The new eight-case
  tablet/phone run was stopped before any result. Only the owned import runner,
  workers and browser child were stopped and verified exited. Remaining changed
  states and EN/TH viewports must resume in a serialized window; do not infer
  product success or failure from that interrupted infrastructure attempt.
- No green final browser gate or installed shared import flow is claimed.

## Review access

Live source candidate: http://127.0.0.1:5178/login, admin path `/admin/imports`.
The live page reports staging unavailable until the reviewed schema is installed.
Correction deck: http://127.0.0.1:5181/2026-09-29_import-corrections/index.html.
Evidence: http://127.0.0.1:5181/2026-09-29_import-corrections/evidence/index.html.
The prior staging deck is preserved. The new deck distinguishes intercepted
browser evidence from isolated database tests. Physical iPad/iPhone/Android
and cloud use are unverified.

All accounts are synthetic and local. Every password is `LocalDemo!2026`.

| Role | Login choice | Username or email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Inspect per-field errors, automatic opening of pupil-column errors, restoration
of saved mapping on Resume, CSV source positions and phone-sized row controls.
Import access is admin-only.
