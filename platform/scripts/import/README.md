# History parser (pure TypeScript)

Run with the workspace Node 24 runtime:

```powershell
cd platform
pnpm test
pnpm typecheck
```

This first slice reads CSV strings and normalizes the documented historical field formats. Call `stageHistoryCsv(text, mapping)` with explicit source column headers or zero-based column indexes. It does not read files, log source records, contact Supabase, create accounts, calculate pay, or write imports.

- CSV handles BOM, CRLF/LF, quoted commas/newlines and doubled quotes. Invalid quoting aborts with record/column positions; width mismatches quarantine individual rows.
- `parseCsv(text, { maxRecords, maxColumns })` optionally stops before collecting an excess record or cell. The header counts as one record; quoted newlines do not. Existing callers without limits retain their behavior. Limit errors expose only `CsvError.code` and positions.
- Only mapped headers must be unique; unused duplicates/blank headers are allowed. Repeated mapped headers require an explicit zero-based column index. Missing, ambiguous, invalid or reused mappings abort.
- Dates use Bangkok time. Yearless session dates use the timestamp's Bangkok year; dates over one day after submission are quarantined as session_year_ambiguous rather than guessing a year. Supply an explicit year after review. Two-digit years are accepted only in the documented old timestamp format; Buddhist years need explicit future mapping.
- Documented `1.3` means 90 minutes. Other unlabeled decimal or numeric durations remain review items; no inferred pay rates.
- Attendance returns counts only. Lesson references remain legacy tokens, not platform lesson IDs. Free text such as Project Test needs manual mapping and remains in the original source.
- Every normalized history row has `status: imported` and `payable: false`. These are parsing invariants; future database import must enforce them separately.
- Error codes do not include source cell contents. Keep original files private and unchanged; this parser does not implement raw/staging storage yet.

Remaining work: teacher/class/course identity mapping, language/type aliases, attachment and private-comment preservation in secured storage, legacy-student linking, ICS parsing, database staging/approval, idempotent import and payroll reconciliation. All current fixtures are synthetic. Do not treat this slice as a production importer.

## Full teaching-feedback staging proposal

`normalizeTeachingFeedbackCsv(text, mapping, { historyRange: { from, to } })` extends the field parser with all eight student slots. The required range uses inclusive Bangkok calendar dates (`YYYY-MM-DD`); it never derives an import boundary from the current clock.

Browser callers also pass `csvLimits: { maxRecords: 100001, maxColumns: 128 }` in the options to bound parsing before building proposals. File-byte limits remain the caller's responsibility.

- `TEACHING_FEEDBACK_51_MAPPING` is the explicit zero-based layout for the documented export. Callers can supply a different mapping by unique header names or indexes. Missing, ambiguous, reused or invalid mappings abort before any rows are returned.
- The result contains `sourceText` unchanged (including BOM, quoting and line endings), `headers`, `resolvedMapping`, and `rows`. Each row carries its one-based CSV `record`, ordered `rawCells`, `value`, and unique, non-sensitive `problems` codes. Record numbers include the header and are not physical line numbers. A wrong-width row retains its cells and has `value: null`.
- Parsed values retain exact source labels, note, attachment text and all five original parser fields under `source`. No teacher, class, course, lesson or student IDs are inferred. Attachment text is retained without fetching a URL; helper/formula cells remain inert raw strings.
- `students` contains every nonempty source triplet in slot order, including status/comment entries without a name. Nicknames are not trimmed, merged or matched to login accounts. All comments remain complete. Flags identify missing required teacher/class/type/course labels, orphan student details, comments over 1,000 Unicode characters, durations over the session limit of 480 minutes, and dates outside the caller's history range.
- Existing log limits also produce review flags: notes over 4,000 Unicode characters, present/total counts over 200, more than 20 distinct lesson references, or a lesson reference over 80 characters. Source text and parsed values are retained; nothing is truncated to fit.
- `normalizeTeachingFeedbackRecord({ headers, rawCells, record }, mapping, options)` evaluates a separate correction proposal without reparsing the full CSV or mutating the original cells. The storage caller must keep original source and review corrections separately.
- `createTeachingFeedbackNormalizer(headers, mapping, options)` resolves and snapshots the mapping/range once, then exposes `resolvedMapping` and `normalize(rawCells, record)` for bounded worker pages. It retains no previous proposals. Use this factory instead of building and copying a whole-file proposal graph for large files.
- `needsReview: false` means these parsing checks passed; it does **not** mean identities/status aliases are mapped, database constraints were validated or a row is approved. Every value remains `status: imported`, `payable: false`. Staging authorization, chunking, immutable source storage and nonpayable materialization are separate server responsibilities.

All normalizer tests are synthetic. The normalizer performs no filesystem, database, Auth or network operations and never logs source data.

## Private staging integration

The pure parser remains independent of Auth and storage. The admin adapter and private SQL staging migration now implement bounded source upload and immutable review; see `docs/IMPORT_NOTES.md` and `docs/reviews/2026-09-29-import-staging.md` at the repository root. Shared installation and nonpayable materialization are not part of this source checkpoint.
