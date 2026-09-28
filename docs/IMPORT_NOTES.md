# Teaching history import

This record describes the private source and the Phase 6 staging contract. The
import is not a payroll approval. Staging does not create sessions, teaching logs,
attendance, identities or login accounts.

## Source audit

The ignored local source is `data/Teaching Feedback 2026 - tafb26 Response - response.csv`,
not the shortened filename in PLAN. Aggregate audit: 37,098 data records, 51
columns, 136 teacher labels, 5,032 trimmed class labels and 34 course labels.
Repeated `Status`/`Comment` headings require explicit column indexes. Source
values must never appear in fixtures, console output, chat, screenshots or git.

There are 46,022 named student slots and 138 additional slots containing status
or comment without a name. Thirty-four comments exceed the current attendance
limit of 1,000 characters (maximum 1,918). The parser accepts durations beyond the
session limit of 480 minutes. Two submission timestamps are unrecognized and one
parseable submission date is outside the declared historical interval. These are
review items; the importer does not truncate text or invent dates or identities.

The eight student triplets become private proposals. Class label plus nickname
is a legacy identity candidate, not proof that two records describe the same
child. No real student account is created from a nickname.

## Implemented parser contract

`platform/scripts/import/normalize.ts` extends the reviewed CSV/history parser.
The caller supplies the column mapping and inclusive Bangkok history dates.
Original ordered cells, unmapped helper columns, free text and decoded source
text are retained. A malformed row keeps its original cells with problem codes.
Formatting checks do not establish teacher, class, course or student identity.

All proposals carry `status: imported` and `payable: false`. Materialization must
enforce those rules independently at the database boundary; a browser proposal
is not authoritative imported history.

## Implemented private staging

Four private tables hold batches, source byte chunks, raw parsed cells and
review proposals. Original bytes are uploaded in bounded chunks; the database
verifies byte count and SHA-256 at sealing. This preserves UTF-8, BOM, quoting and
line endings, rather than reconstructing a CSV from parsed cells. The source
limit is 32 MiB (the audited source is 13,881,365 bytes).

Every operation requires an active administrator in the same organization.
Tables are outside the exposed API schema and have RLS enabled. Public RPCs
provide bounded pages; imports do not run through the all-operations data loader.
The expected source SHA-256 is bound before the first chunk. Before the first
parsed row, `begin_import_stage` pins headers, mapping, parser version, expected
record count and history dates. Resume verifies those values, even when early
blank columns could produce identical proposals under different mappings.
Retries accept only identical source chunks/rows. Skip decisions require a
reason and a matching revision. Audit events contain metadata, not child text.

The first review screen can stage, inspect and skip records. It does not claim
that rows have been added to class history. Explicit identity mapping, corrected
proposals, legacy-student linking and transactional nonpayable materialization
are subsequent work in this same Phase 6 implementation.

Source-only checkpoint: migration `20260929060000_import_staging.sql` has not
been installed in the shared app database. Isolated security/rollback tests pass
69 assertions, and real normalizer/client-shaped pages stage 37,098 synthetic
records on the clone. Browser tests use the real worker and synthetic intercepted
RPCs; they do not prove the browser-to-installed-import-backend flow.

Known duplicate UX limit: the upload key derives from file bytes, while a new
upload retry currently also checks the original filename. Identical bytes under
a renamed file must use Resume on the original batch; otherwise the safe
conflict response is shown. No duplicate history is created. This is a follow-up
for duplicate-file messaging, not permission to weaken source checks.

## Source retention and recovery

The staging correction adds a private, audited operator lifecycle. A trusted
database operator can discard a mistaken or abandoned batch, freeing its source
fingerprint and upload key so the same original file can be staged again with
corrected settings. Discard preserves the private payload for review; it is not
deletion. A separate purge erases source chunks, raw cells, proposals, skip
reasons, filename, headers and mapping. Only an opaque batch record, historical
counts, hashes and metadata audit events remain. See
`reviews/2026-09-29-import-lifecycle-design.md` for the exact command and limits.

Duplicate uploads release their redundant byte chunks when sealed. They still
identify the canonical batch. Retiring that canonical batch retires its linked
duplicates, so corrected re-upload does not get trapped behind an old mapping.
Terminal batches cannot accept late upload/staging requests or review changes.

No scheduled purge or automatic retention interval is enabled. The Owner must
choose a retention period and whether school admins receive a deletion control
before either is exposed or scheduled. Until then, deletion requests are handled
by the authorized operator with the private purge command and a bounded reason
code; source contents and free-text reasons are excluded from the audit log.
This is source capability only: the shared schema remains uninstalled, and no
real source data has been deleted or imported during development.

## Remaining reconciliation

Preserve scheduling overlap and session/author uniqueness constraints. Conflicts
need explicit review, not constraint removal. Oversized historical comments
need a reviewed preservation/attendance design. No usable Google Calendar export
was located. September 2569 reconciliation requires an authorized Classbook
baseline; it cannot be certified from parser tests.

All automated staging fixtures are synthetic. No real source has been loaded
into the application database by this milestone.
