# History parser (pure TypeScript)

Run with the workspace Node 24 runtime:

```powershell
node --test platform/scripts/import/history.test.ts platform/scripts/import/csv.test.ts
```

This first slice reads CSV strings and normalizes the documented historical field formats. Call `stageHistoryCsv(text, mapping)` with explicit source column headers. It does not read files, log source records, contact Supabase, create accounts, calculate pay, or write imports.

- CSV handles BOM, CRLF/LF, quoted commas/newlines and doubled quotes. Invalid quoting aborts with record/column positions; width mismatches quarantine individual rows.
- Missing/duplicate headers or reused mappings abort instead of silently selecting the wrong column.
- Dates use Bangkok time. Yearless session dates inherit the timestamp's Bangkok year. Two-digit years are accepted only in the documented old timestamp format; Buddhist years need explicit future mapping.
- Documented `1.3` means 90 minutes. Other unlabeled decimal or numeric durations remain review items; no inferred pay rates.
- Attendance returns counts only. Lesson references remain legacy tokens, not platform lesson IDs. Free text such as Project Test needs manual mapping and remains in the original source.
- Every normalized history row has `status: imported` and `payable: false`. These are parsing invariants; future database import must enforce them separately.
- Error codes do not include source cell contents. Keep original files private and unchanged; this parser does not implement raw/staging storage yet.

Remaining work: teacher/class/course identity mapping, language/type aliases, attachment and private-comment preservation in secured storage, legacy-student linking, ICS parsing, database staging/approval, idempotent import and payroll reconciliation. All current fixtures are synthetic. Do not treat this slice as a production importer.
