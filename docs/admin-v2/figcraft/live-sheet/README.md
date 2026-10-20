# F4: live sheet mirror concepts

Design-first proposal updated to Owner approval relayed 20 October at 16:56 and adopted DATA_RULES 40. Mode: Operate. Scope: named active same-school admins see an understandable, read-only copy from the old sheet, including whether its saved data is recent. No implementation or API access. All shown rows are invented synthetic records.

## Compare the concepts

- **A — Status above the list.** The freshness badge and last successful timestamp sit immediately above the compact records. Best for scanning several classes; phone turns rows into three clearly separated records.
- **B — Source beside the record.** A quiet source-status column stays next to a single document-style record. Best when admins need to understand one saved record. Phone places source status first, then the record. It uses stale data as the primary example so the caution is visible before the data.

Both preserve the School Flow ink, sage surfaces and green accent. Inter and Leelawadee UI remain the established fonts; Thai uses 160% line height and a 14px floor. Status meaning is written in words, not color alone. Two concepts × two locales × three sizes (1440×900, 1366×657, 390×844) = 12 primary native frames. Four additional state sheets show all five states in both concept contexts and languages. Eight recovery frames add rollback and quarantined-run views at laptop/phone sizes in EN/TH (24 frames total).

## Status contract

| State | Last-good timestamp | Visible rows | Meaning |
|---|---|---|---|
| Updated | Timestamp of completed, accepted snapshot | Last good snapshot | Target checks every minute while connected; this is not a claim of guaranteed freshness |
| Updating | Retained without advancing | Last good snapshot | Fetch is in flight; no blanking or partial replacement |
| May be out of date | Retained without advancing | Last good snapshot | Data is older than the configured threshold; consult old system before relying on it |
| Not loaded yet | Explicitly none | Empty | No successful snapshot; do not display made-up records or a success stamp |
| Could not update | Retained; explicitly none if first attempt failed | Last good snapshot, or empty if absent | Safe generic failure, automatic bounded retry; never show provider response, sheet identifiers or secrets |

The specimen timestamp is synthetic and fixed to 20 Oct, 16:40 ICT. Threshold configuration is not decided by these drawings. Updating and error may coexist with stale data: the timestamp remains visible and a stale secondary sentence must remain if relevant. A successful unchanged fetch may advance the last successful verification timestamp; implementation must name which time it exposes and must not imply source edits occurred. The primary label here means the most recent accepted complete snapshot.

## Permissions and safety

The panel is visible only to named active admins of the same school, enforced on the server (rule 40e). Teachers, students and parents cannot see the mirror. The illustrated allowlist is record code, course, schedule, room and status; actual allowlists require Owner approval. No child names, contacts, comments, payment fields, raw values or source URL appear.

The server kill switch defaults OFF and remains off until rule 40j gates. Every primary frame marks live sync OFF; the freshness badges are synthetic state demonstrations, not evidence of a connection. Switching off stops new reads immediately and preserves the last published copy. Rollback chooses any retained snapshot in the last 30 days and restores its published pointer through one deliberate admin action, without re-reading the sheet. Selection is explicit through the snapshot dropdown; the restore button names the consequence. The illustrated OFF toggle is a proposed server setting, unavailable for real-data enablement before rule 40j; after those gates it supports immediate stop. Its complete labelled row supplies the 44px touch target. Switching off and rollback never modify operational tables.

Failed/held runs remain quarantined. The diagnostic frame shows a safe run ID, internal source ID, mapping version, start/end time, counts, mapped error code and positions only. A large deletion (synthetic 100 to 10 records) is HELD, never published. That aggregate failure has no row/column; a separate INVALID_DATE example demonstrates row 7 / column 3. No cell value, sheet URL, credential, provider response or raw error appears. Admins may inspect quarantined snapshots in the app under rule 40i; agents receive only sanitized run records. These frames intentionally show that diagnostic record and no raw-value reveal.

Removed rows are retained for 30 days under adopted rule 40i, then purged. This is now adopted policy, not a provisional design duration; the Owner may change it in the rule-30 retention table. No import, operational write or raw-sheet shortcut is proposed. "Use the old system" is guidance, not a link bypassing access checks.

If implemented: put the panel under a labelled section; use a polite status region only for state transitions, not a repeating one-minute announcement. Keep keyboard focus stable as rows refresh. Use list/table semantics and readable empty states. Respect reduced motion; an updating label does not require a looping spinner. Any subsequent details disclosure needs a visible 44px target, keyboard support, Escape/back focus restoration and no hover dependency.

## Reproduce native artifacts

From the feature worktree:

```powershell
python docs/admin-v2/figcraft/live-sheet/generate.py --out D:/prototype1/review/2026-10-20_live-sheet-figcraft-r2
```

Requires the already installed FigCraft CLI (`C:/Program Files/FigCraft/figcraft-cli.exe`) and installed Inter/Leelawadee UI. No dependency installation, server, browser capture or DB access. The generator writes command JSON, editable `.figcraft`, PNG and `native-manifest.json` into the ignored dated folder. Do not overwrite an accepted pack; use a new dated suffix for corrections.

These native concepts supplement Relief's accepted numbered Playwright review deck; they do not replace it. Relief owns browser QA, all role verification, review-deck integration and design gate. Inspect hierarchy, Thai readability, laptop fold, phone scan order, retained timestamp, admin-only scope, default-off switch, one-action pointer rollback and value-free quarantine. The restore action is a proposed mirror pointer mutation; no operational write exists. The original 2026-10-20_live-sheet-figcraft pack is preserved and superseded by r2 for policy scope. No student/parent/teacher/admin flow has been verified by these native renders.

## Handoff access

This concept pack has no live app URL, login or working account. All four role flows are unavailable in the concepts. Existing unrelated local demo URL: `http://127.0.0.1:5176/login` (Relief controlled; not serving F4). Student: **Sign in now**, `demo.student.ready`; parent/teacher/admin: **Parent or teacher**, respectively `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. All public synthetic passwords: `LocalDemo!2026`. Credentials and flows are unverified for this pack; do not treat that server as design/build acceptance.
