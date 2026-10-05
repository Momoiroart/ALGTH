# W7 schedule copy — default-off source handoff

This is a synthetic implementation of the approved W7 slice, after W1–W6 merged. It does not adopt or amend DATA_RULES. The exact proposed rule-5/28 additions at `gpt/ops-w7-fee-plan 14c87562`, `docs/proposals/LINE_SCHEDULE_POLICY_DRAFT.md`, still need Owner adoption and their rollout gates before real sharing.

## Interface

Admin → Classes → Class details → expand the round's meetings → **Check LINE schedule availability**. Teachers, parents and students receive no control. A round must be selected; there is no all-history fallback.

Preview refreshes from the server. Copy and Select text instead each request a fresh, audited snapshot using the preview fingerprint. If it changed, the updated preview is shown and another deliberate click is required. Clipboard success is shown only after `writeText` resolves; failure offers a separately checked selectable-text action. Text stays in local component memory, not query/local/session storage. Close, unmount, identity/round/locale change, lost local authorization, disabled state and backgrounding clear it. A failed refresh clears the previous preview/fallback. Clearing the page cannot erase an already-written clipboard or recipients' copies.

## Server contract

`class_schedule_copy(p_class,p_round,p_locale,p_action,p_expected)` is admin-only. Actions: preview, copy, select. Return: exact server-generated text, SHA-256 snapshot identity, checked_at, count, released, changed. Fixed mapped errors only.

- `schedule_export_private.settings`: school switch defaults false. No rows are seeded.
- `schedule_export_private.classes`: each eligible class also needs a privately approved exact canonical code and enabled flag. This records the technical permit only; it stores no destination, group membership or notice data.
- `schedule_export_private.rooms`: owner-controlled exact room ID/name/branch approval. Initial accepted labels follow the Owner's 5 October rule: SY1–4/Samyan, PK1–4/Pinklao, EK1–3/Ekkamai (D4 spelling), Z1–9999/Online. Other labels are explicitly unsupported, not silently renamed. The actual room must still match this approved row; missing room alone uses the neutral unassigned label.
- All three tables have RLS and no client or service_role grants. No app switch/writer bypass exists. Only separately authorized Owner SQL enables synthetic QA or eventual real rollout. Do not automatically approve existing labels or seed approvals in production.
- Class code matches the approved value and narrow lowercase-letters-then-digits shape. No class name fallback. Active/paused, non-declined classes only.
- One SQL statement takes authorization, switches, class approval, room approvals and ordered round rows from one MVCC snapshot. Matches W3's scheduled/non-unscheduled eligibility, stable starts_at/id order and current numbered list. Cancellation removes the meeting on the next read. New changes after the snapshot remain possible; this is not a live message.
- Reads at most 501 meetings and refuses over 500, with no truncation. Empty rounds refuse. Dates have full Gregorian years, explicit Thailand UTC+7, locale weekday labels and an end date for overnight meetings.
- Only code, round, numbered date/start/end and canonical room/branch reach text. Person names, class names, contacts/links, source refs, attendance, comments and financial fields are never selected for the projection.
- Copy/select release requires a matching fingerprint and append-only audit insertion in the same transaction. Audit failure aborts the response. Audit stores actor/class/round/snapshot/action/time only; it does not claim a clipboard write or message delivery. A changed request yields a preview, not a release. No scheduling/report/pay mutations.

## Builder evidence and independent gates

50 affected unit tests across model, component and round reads pass; typecheck/build pass. Build uses an invented public key and loopback URL, so is compile evidence only. Existing Luau module and large-chunk warnings remain. No DB, browser, HTTP, physical-device or live-role test was run by GPT. New table pgTAP coverage and migration runtime acceptance are pending Relief, as required by team ownership.

Relief must verify:

1. Default-off refusal for all three actions, no text; RLS/grants on every private table; role/org/frozen/revoked/class-state boundaries. Explicit synthetic enablement only.
2. Class permit/code equality; invalid or personal-like code; room rename, mismatched branch/org, unapproved room, missing room. Inject synthetic canaries in every excluded field and assert exact output allow-list.
3. Round ordering, stable ties, cancellation, excluded extras, make-up/catch-up, overnight/Bangkok dates, English/Thai, empty and 501-meeting refusal. No paged partial output.
4. Consistent snapshots during concurrent scheduling/room edits; changed expected fingerprint returns changed=true/released=false and demands another click. Off/revocation between requests blocks the next release. Audit failure returns no release/text and no misleading UI success.
5. Admin preview → copy → move → copy gets changed preview → repeat succeeds; denied clipboard → select text makes its own fresh/audited request. Duplicate clicks, pending-close/unmount/auth loss, visibility clear, failed refresh, screen reader/focus, dark/light, long text at PC/tablet/phone. iOS manual selection requires browser/device evidence, not these isolated units.
6. Preserve scheduling, teacher/parent/student permissions, reports/pay and current class details. Check private approval rows cascade with their class/room and cannot affect unrelated purge behavior.

## Local review handoff

Baseline: http://127.0.0.1:5175/login serves W1–W6, not W7. Relief's existing deck `D:/prototype1/review/2026-10-05_0150_ops-workflow/index.html` is earlier evidence only. Relief must install/rebuild this candidate with actual synthetic configuration in its own window and provide the accepted numbered TH/EN PC/tablet/phone pack and pack-specific accounts. Do not replace 5175 during Relief's current full-device window.

| Role | Login choice | Username/email | Password | Inspect on the future candidate |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | No schedule export control/RPC access; learning unchanged |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | No export control/RPC access; family view unchanged |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Own round list unchanged; no whole-class export access |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Round preview, default-off error, explicit synthetic enabled copy/change/fallback scenarios |

All credentials above are synthetic. No real-data access, rule adoption, enablement, merge, cloud action or automatic LINE messaging is authorized by this handoff. Owner merge follows Relief approval; real enablement additionally waits for all draft policy/adviser/notice/destination/device/retention gates.

## Review return, 5 October 12:07

The closed control now checks availability instead of promising a preview, with an approval/setup note. After an explicit server disabled response it says Schedule sharing not enabled yet and offers a deliberate recheck; successful enablement restores the normal wording. There is no new capability API, automatic probe or switch writer. A readable preview recommends Copy schedule for the fresh audited release. Preview itself is still unaudited by design; people can manually copy visible text (the draft already records this limitation).

Builder validation: 31 affected units pass (both languages, disabled response/close/retry and existing copy guards); typecheck and compile-only synthetic build pass. Relief previously passed the composed source SQL gates (new 65 and full 2,636 cases), but this UI change still needs its candidate browser/deck checks. Existing URL/accounts and evidence limits above apply.
