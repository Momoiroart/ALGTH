# Counts-only column shapes

Pending Relief's privacy/code gate. No real file has been used by the builder.
The Owner runs this locally after that gate, under the existing data rules.
Do not send the input CSV, original headers, file path, or screenshots of values.

Append `--shapes` to the existing command:

```powershell
node scripts/sheet-sync/profile-sheet.mjs --input "<Owner-local CSV path>" --shapes
```

Without this flag, the existing report is unchanged. The input remains a bounded
UTF-8 CSV, not an XLSX file or Google connection. Nothing is uploaded or written
to a database. Output is JSON on stdout; errors use fixed codes and coordinates.

Each column adds `shapes` with fixed-label aggregate counts:

- Dates in d/m/yyyy and yyyy-mm-dd; possible Excel serials (20000–79999 with
  optional fraction). Serial numbers are also counted as numbers: this is
  ambiguous evidence, not proof of a date.
- HH:MM times and two-time ranges separated by a hyphen/en dash/em dash.
- Full Thai weekdays (optional วัน), English full/three-letter weekdays;
  Thai-only, Latin-only or mixed-script text.
- Email, Thai mobile (06/08/09 or +66 equivalent; spaces/parentheses/hyphens
  tolerated), HTTP(S)/www URL, and explicit `line:`/`line=`/`@` handle shapes.
  An unprefixed LINE handle cannot reliably be distinguished from a code/name.
- Alphanumeric codes optionally containing hyphen/slash/underscore, integers,
  decimals, baht-prefixed or thousands-grouped money, and boolean words.
- Thai two-word name-like text. This can also match ordinary phrases.
- Unicode code-point length buckets: 1–3, 4–10, 11–30, 31+.
- Distinct trimmed-string buckets: 1, 2–5, 6–20, 21–100, 100+.
  At most 101 distinct strings per column are retained transiently in memory;
  no strings or hashes are serialized.

Counts overlap; do not sum them as a partition. Leading/trailing whitespace is
ignored and blank cells are excluded. Dates are lexical shapes, not validated
calendar dates. Formatting, formulas and locale can affect classification.
Money-like does not establish payroll meaning.

`looksPersonal` is true for a published email/phone/URL/LINE count, or when
at least 50% of filled cells match the Thai two-word heuristic. False means
**not detected**, never “safe to import.” Names, credentials and free text can
escape these heuristics. Mapping and exclusion require Owner confirmation.

If fewer than five cells are filled, any nonzero shape/length count is under
five, or its complement among filled cells is under five, the **entire shape
extension** is `"suppressed"` (including distinct bucket and personal flag).
Original type-partition suppression remains. Arbitrary headers remain redacted;
only the existing exact generic-header allow-list survives.
These controls reduce small-count disclosure; aggregates are not an anonymity
guarantee, particularly when comparing multiple filtered reports.

Synthetic validation:

```powershell
node --test scripts/sheet-sync/profile-sheet.test.mjs scripts/sheet-sync/value-shapes.test.mjs
```

20 tests cover CLI compatibility, fixed-label outputs, header/value/error canaries,
shape families, bucket boundaries, personal threshold, small-count/complement
suppression and bounded large unrecognized cells. Relief owns independent review.
