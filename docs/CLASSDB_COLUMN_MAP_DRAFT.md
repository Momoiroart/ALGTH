# ClassDB mapping proposal — disabled

From Relief's 20 October 18:12 header-only proposal. No source values were read.
This is a review document, not executable source configuration or import approval.
The current reader accepts only its five synthetic fields.

Any future mapping must match both the one-based column index and exact
Owner-confirmed header. Duplicate, moved or changed headers stop the read.
The Owner must confirm key uniqueness and date/time formats using the reviewed
counts-only profiler and private knowledge. Do not copy raw IDs into operational
records; resolve approved codes through organization-scoped mappings.

| Proposed index | Header | Intended use / unresolved point |
|---|---|---|
| 3 | C.Class Status | Local status hint; no upload of source status text |
| 6 | Teacher | Resolve to approved teacher account; no raw-name propagation |
| 7 | Course | Map to canonical course |
| 8 | Start Date | Format/timezone unconfirmed |
| 16 | ตารางเรียน (ล่าสุด) | Latest schedule; shape unconfirmed |
| 18 | Branch/Room | Map to canonical room and branch |
| 19 | เวลาเรียน | Time format unconfirmed |
| 20 | Full-BranchName | Canonical branch mapping only |
| 21 | ชื่อหลักสูตร | Canonical course mapping only |
| 23 | จำนวนนักเรียน | Count only |
| 24 | รอบล่าสุด | Meaning/type unconfirmed |
| 25 | Start | Date/time meaning unconfirmed |
| 26 | End | Date/time meaning unconfirmed |
| 29 | begin | Date/time meaning unconfirmed |
| 30 | เวลาที่เริ่ม | Start time, format unconfirmed |
| 9 | 9cid | Candidate class key; uniqueness and code shape unconfirmed |
| 43 | TID | Candidate teacher lookup; no raw ID propagation |
| 1, 47 | Mix | Duplicate header at distinct positions; meanings unconfirmed |
| 48 | no-schedule | Flag representation unconfirmed |

Default excluded:

- Money/payment: 5, 31–38, 40, 49, 51.
- Contact/personal/unknown identity: 2, 11, 17, 22, 41, 44.
- Links/history/notes: 4, 13, 27, 45.
- Potential child-bearing class names: 10, 28, 42. A code-like shape alone
  cannot prove safety; Owner confirmation and the applicable data rule are needed.
- Deferred/unknown: 12, 14, 15, 39, 50, 52, 53, 54.
- Reported empty: 46, 55–72. Still excluded if later populated.

The proposal needs an explicit per-field inclusion decision, normalization rule,
failure behavior and permitted destination before implementation against a
real source. No key, sheet ID, source account email or real row belongs here.
