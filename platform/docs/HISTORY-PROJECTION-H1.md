# History projection H1

## Review return (6 October 16:20)

H1 now consumes Claude's unchanged `cf526b3f` revision-5 link fixture. All 192
examples run through the actual `hasLink` and workbook display path. Only ASCII
A-Z folds; `tel:`, `data:` and `javascript:` without `//` deliberately remain
allowed. Phone numbers are not links. The fixture documents accepted false
positives and uncovered spellings; this is not a general URL sanitizer.

A display cell whose text has a link is replaced whole by `[link removed]`
(Relief 8 Oct 23:40 P1: part-by-part masking left the tail of a link split by
whitespace visible). The original source, source identity and decisions stay intact:
reading that workbook back still holds an unresolved source link as `history_link`.
A link inside an existing decision instead refuses workbook export with the tab's
fixed code (`history_link_classes`, `history_link_people` or `history_link_reports`)
and the decision's CSV row (header = 1) and column, without exposing text or
silently changing an accepted decision. A report decision whose source is not in
the files has no row there, so only its column is given. The admin
must explicitly supply a clean override (or clear/exclude) before applying it.

The independent Python fixture now pins ten literal keys, including a numeric
homonym discriminator and a Thai/accented name, plus a whole aliased-person wire
and its plan/batch hashes. Held decisions produce
`history.decision_reviews.<code>` counts even without an in-window report.
The canary covers `decisionReviews`, records and counts. Control characters in
lesson tokens use `history_invalid`; length failures retain `history_text_limit`.
A note or lesson token with a link is `history_link` before any length check.

Validation: the original return reproduced 84 failed cases across the shared link
contract, workbook mask, held-decision count and control-character code. One new
lesson-link test was corrected to avoid supplying an unrelated newline control.
Final affected import/history regressions: **9 files / 564 passed**. Typecheck
and compile-only build pass (the first dummy URL was rejected by the existing env
guard; the supported local URL plus fake key passed). These are synthetic builder checks only; Relief owns the H0b cross-engine
and database gate. H2 still waits for H0b/H0c, and H3 waits for H0e. No originals
were opened, imported or printed, and H1 remains a pure source module.

## Earlier review return (6 October 00:13)

The required literal-vector return and agreed mechanical P3s are implemented.
`fixtures/history-v1.json` is the shared H0 v1 fixture: eight framed preimages and
literal HMAC results, complete wire objects/key sets, Thai/quote/newline/control
JSON, and fixed report-decision, unnumbered-plan and numbered-batch SHA-256 values.
`fixtures/generate_vectors.py` constructs the synthetic wire independently using
Python's standard-library JSON/HMAC/SHA, without importing H1 or reading sources.
H0b can consume the frozen JSON directly. Tests compare actual projection output
against it, including current-class resolution and all four complete person forms.
The three review mutants (full timestamp in hm, swapped ended tuple, omitted report
hash field) now each fail an assertion; originals were restored after every run.

Collision ownership now produces private `decisionReviews` with both stable
workbook row IDs and fixed problem codes. Neither owner can enter the plan;
unrelated reports remain eligible. Dependent people with a conflicted class also
stay in review. Source `records` and agent-visible counts contain no names.

Lesson tokens normalize line endings/NFC and reject control characters, agreeing
with H0 revision 4. Whitespace/zero-width-only notes become null; nonempty notes
retain their normalized text. Canonical ended codes follow the 1-60 trimmed,
lowercase contract, and explicit exclusion precedes date parsing.

Workbook **code** and **display_name** decision cells are JSON strings or null,
like class_note. This preserves a leading `=`, `+`, `-`, `@` or literal apostrophe
without weakening the spreadsheet formula guard. Regenerate the unreleased H1
workbook for this cell format; there has been no original-file H1 run.

Validation: 11 initial failing review cases / 37 passes; a further 4 formula-like
class-code failures / 1 apostrophe control pass. Final affected import/history
regressions: **8 files / 171 passed**. **Typecheck and build pass**; compile-only
dummy configuration is unserved. Existing Luau externalization/chunk warnings
remain. One new collision assertion was corrected to include dependent pupil
review items, rather than hide them. Source tracing identified the root causes:
whole-map collision throw, raw lesson token, legacy short-code validator, early
date parse and formula-guard mutation of unencoded decision text.

Remaining at that earlier handoff (now implemented above): shared note-link fixture (Claude H0 revision 5), then aligned link
refusal/workbook display masking. This does not block review of the literal vectors;
H2 still waits for H0b/H0c and H3 for H0e. No private reader, original run, DB,
browser, deployment or merge is included. Live baseline is still 5175 fae71291,
Relief four-role 8/8 at 23:41, not an H1 UI. Credentials at the end remain valid
synthetic choices but are not freshly signed in by GPT. Relief retains cross-language
backend acceptance and all runtime/deck gates.


GPT implementation against H0 revision 5 (`cf526b3f`), building on the adopted `a0486739` contract. Owner approval: TEAM_CHAT 5 October 16:56; masked workbook wording confirmed 6 October 16:16. H0 replaces the earlier proposal to write history into live sessions/logs. This module never writes a database, opens a source file, creates an account or changes pay.

## Entry points and boundary

`scripts/migration/history/project.ts` exposes `projectHistory(files, decisions, key, window, previous?)`. Files are already-decoded CSV records plus their whole-file SHA-256. It validates the 51-column feedback header, then reads only columns 4–12, 13–36 and 38. Invalid widths become positioned review records. Excluded columns are not accessed, even to detect blank rows; a getter canary pins this. Phase 1's projector, `reg:`/`app:` keys and synthetic R17 remain unchanged.

The caller is responsible for strict UTF-8/CSV input, verifying each file hash against its bytes, the ref-key fingerprint, private paths, the preserved previous decision map, and the existing top-level scrubbed error handler. This is a pure source module, **not an executable importer or a new real-file command**. H2 will wire these prerequisites after Claude's H0b/H0c and Relief review. Source work does not authorize any run on original exports. A forged file hash is not proven by this in-memory API.

H0 revision 6 F9: `projectHistory(...).files` (also exported as `historyFiles`) supplies one `{role:'feedback',sha256}` entry even for more than eight exports. Its preimage is the canonical JSON array of the whole-file lowercase SHA-256 strings sorted in ASCII order; hash its UTF-8 bytes with SHA-256. Keep duplicate hashes in that array so the exact input multiset remains pinned. Input order does not change it. Empty inputs and malformed hashes are refused without values. H2 must use this exact entry for begin/resume, while still verifying each source hash against its original bytes; this helper does not read or verify private files.

H0 revision 6 blank-token guard: a genuinely absent source lesson (`''`) or an explicit empty lesson list remains valid. A supplied token made only of whitespace, U+200B–U+200D, U+2060 or U+FEFF goes to `needs_review` / `history_invalid`, including decision overrides. Do not silently erase that token. Meaningful lesson text retains NFC/trim and the existing control/link/code-point checks.

Batch packing also caps the sum of distinct `reg:`/`app:` refs and distinct profile IDs at 1,000, matching H0’s pre-lock guard. The two namespaces count separately even when linked to one person; repeated refs/profiles across meetings count once. `hst:` refs and history aliases do not consume these locks, but a linked history person’s profile does. Flush before adding the whole meeting that would cross the cap; exactly 1,000 is allowed. Local row numbering, byte checks and receipt hashes are then recalculated for each batch. No meeting is split.

Results contain private in-memory `plan`, `batches` and decision map hashes, positioned record dispositions and a `Counts` object. Only `counts.lines()` and `failureLine(mapError(error))` may reach agent-visible output. Never print the plan, workbook, map, exception message/stack, person identities or text. Counts use fixed registered keys; date counts below five print `<5`.

## Decisions and workbook

`historyWorkbook` returns three BOM UTF-8 CSV strings through the existing formula guard; it performs no writes. `readHistoryWorkbook` reads only decision columns by stable row ID, validates headers and refuses unknown source IDs. All new reports have an empty action and therefore remain unapproved. Display-cell edits cannot modify decisions.

Local decision IDs must be opaque labels or counters, **never built from names or
nicknames**, even though their syntax allows letters. They can appear in private
`decisionReviews`; only fixed-code aggregate counts may go to agent output.
The `code` and `display_name` cells must be JSON-quoted when hand-typed too:
`"spring-python-01"`, `"Demo teacher"`, or literal `null` where nullable. Unquoted
text refuses the workbook read as `decision_invalid`; the in-memory reader does
not currently return the individual decision-cell position.

- `history-classes`: add one row per confirmed class with a stable local ID (`cls:class_a`). Choose an existing lowercase class UUID, or an ended class's canonical code, branch, immutable anchor and confirmed end date. A current class leaves code, branch, anchor and end null. Course UUID is optional in either form. Missing ended anchors remain in review.
- `history-people`: add confirmed person rows (`person:teacher_a`). Primary identity is JSON `{role,name,class_id,discriminator}`; aliases are a JSON array of the same form. `class_id` here is the local class decision ID for pupils, null for teachers. First homonym uses null, then permanent numbers 2–99. Former people need a confirmed display name; linked people need their resolved profile UUID and no copied name. The four H0 forms are supported, including an already-linked former person's retained `hst:` identity. A lifecycle link itself is not performed here.
- `history-reports`: allow-listed source context, including eight nickname/status/comment triples, is shown privately for the admin. Choose accept/exclude; local class and author IDs; optional explicit date/duration corrections; canonical room UUID and kind; lesson token JSON; reported totals; class-note JSON; and slot-decision JSON. A slot decision is `{slot,action,person_id,status,comment}` with slot 0–7, match/exclude, and present/absent/unknown. Every nonempty source slot requires a match or explicit exclusion. No matching is inferred from the spelling or today's roster. These structured cells are an internal migration workbook, not the future H3 browsing UI.

Empty/JSON-null overrides retain source notes; JSON `""` explicitly clears one. Nonempty notes keep whitespace and all characters after CRLF/CR→LF and NFC normalization. They are never truncated. Links and notes over 50,000 code points require a changed workbook decision. Lesson tokens have the H0 20×80 limit. Source totals remain separate from matched attendees; blank/unknown statuses are not converted to absent.

The decision map hash covers ordered definitions and report decisions. Passing the preserved previous map refuses changed/deleted anchors, ends, primary identities, link choices or removed aliases; new aliases are allowed within 20 total. Losing that map means the caller must stop before a later run. Existing report decisions may change the new plan, but H2 must close the old run and start a new one, never substitute batches in a resumed run. H1 neither queries stored identities nor proves a referenced profile exists or is eligible; H0b does that, and H2 resolves live refs beforehand.

## Determinism and review behavior

- Framed HMAC history keys use the same 32-byte key, a separate version-1 domain, NFC/code-point validation and permanent homonym numbers. `hc`, `hm`, `hst`, `hr` follow the exact adopted tuples. A primary/alias ownership collision holds both decision rows with the fixed `key_collision` code; it never chooses the first person.
- Meeting selection is by Bangkok meeting date, inclusive `from`/`to`, not submission date. The whole window must end before cutover. Nonzero meeting seconds remain in review. Submission fractions truncate to whole seconds. Invalid or ambiguous dates and durations above eight hours remain unresolved.
- Duplicate reports in reordered/overlapping exports collapse by meeting+author key and decision hash. A changed report, or changed end/room/kind under one meeting key, puts every candidate variant in review. Explicitly exclude unwanted variants to resolve them. There is no latest-wins choice or in-place supersession.
- Same-author or known-room overlaps require explicit acknowledgement on both meetings. Missing room stays null. Missing reports are never invented or called cancelled.
- The sorted plan has one row per whole meeting. Report and batch hashes use canonical JSON; arrays have pinned ASCII ordering. Packing is greedy, at most 50 meetings and 1,048,576 UTF-8 bytes including local row numbers. Meetings and notes are never split. Oversized meetings stay in review. `packHistory` refuses unordered or repeated meetings.
- Record dispositions form an exact partition: blank, structurally invalid, outside window, explicit exclusion, duplicate, needs review, accepted. Parsed is all except blank/structurally invalid. Slot counters describe source occurrences with known matched mappings, explicit exclusions or unresolved mappings, even for a report held for another issue. These are **not** materialized attendance totals. Plan people/aliases count occurrences; reports, attendance and notes count the final plan. H2 must reconcile receipts and distinct database entities separately.

## Synthetic verification and remaining gates

`syntheticHistory()` produces 404 invented ended classes (101 in each of four branches), 404 former authors, 808 former pupils and 10,908 weekly reports from 5 April through 4 October 2026. It is a separate six-month scale input, not a modification of R17 or a claim that these rows were installed in a database. Current/linked/history-linked person forms are covered separately by isolated tests. Relief's later R17 database rehearsal must supply coherent existing UUIDs and include the live safety-total baseline.

Builder tests cover framed keys, malformed JSON/Unicode, pinning, four person forms, alias collisions/limits, source getter canaries, full notes, link refusal, both window edges, late submissions, leap/ambiguous dates, seconds, duration, unresolved identities, repeated pupils, changed/duplicate/reordered exports, overlaps, exact record partition, safe output, UTF-8 packing, source/workbook formula protection and the full synthetic dataset. Typecheck/build are builder checks only. The compile-only build uses a fake publishable key and must not be served.

Builder result (5 October): **115/115 isolated tests across seven files passed**, including 37 H1 cases and the existing import parser, workbook, toolkit, Phase 1 projection and projection-canary regressions. Typecheck passed after final validation changes; build passed (existing Luau externalization and large-chunk warnings). The full six-month case completed inside the 30-second unit budget. No browser or database was run.

Relief still owns independent code/contract review; cross-language key/hash vectors, comprehensive output canaries, actual H0 apply/replay/undo/erasure and safety totals, the proposed cap at DB scale, real query/browser checks and the eventual numbered TH/EN review deck. No H1 DB, browser, real-data or hosted acceptance is claimed. H2 waits for H0b/H0c; H3 waits for H0e. Import top-up still precedes a history load. W10 prices remain an Owner input.

## Current demo and review handoff

10 October return: the three revision-6 safeguards above pass **526 synthetic checks across six files** (H1, links/vectors, workbook, Phase 1 projection and projection canaries). Typecheck and normal app build exit 0; existing chunk warnings remain. Source-only work, no original exports, H1 command, DB or browser run. H2 must adopt the new files entry and independently verify source bytes. Relief still owns H0/H1 integration/DB gates.

H1 candidate live URL: unavailable (pure source module; no history UI or import command). Historical baseline only: http://127.0.0.1:5175/login (master 124bbfff, Relief four-role desktop/phone 8/8 at 16:11 on the original delivery date). This URL/build and the following role flows were **not reverified on 10 October**; do not treat the old baseline or existing ideas/ops decks as H1 evidence. No new server is started for this source fix.

| Role | Login choice | Username/email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Existing learning only; no history access; unchanged/unverified here |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Existing family view only; unchanged/unverified here |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Current operations only; no new history view |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Current operations only; H1 is reviewed through synthetic unit results and workbook source |

All accounts are local synthetic. Owner review of the history UI comes with H3/Relief's new pack and verified candidate, not this document.
