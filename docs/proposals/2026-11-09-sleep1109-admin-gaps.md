# Sleep1109 — admin completion contracts

Read-only baseline audit at d180acc9, 9 November 2026. A Relief helper inspected source; Relief independently opened the fee pricing function and raise/receipt forms to confirm their current semantics. This is not runtime acceptance.

## A1 — refinement already assigned

GPT owns admin Pay Coins icon (narrow PlatformApp lease), Calendar phone control reflow and localized History date captions, associated tests/styles. DEV-only footer already absent production: no fix. Preserve ISO queries and native date picker; associate localized captions without duplicating labels. Exact paths are in canonical TEAM_CHAT 17:40/17:43.

## A2a — bounded meeting-charge UI, queued after A1

Current `platform/apps/web/src/features/operations/admin-v2/AdminFees.tsx:165–177` always calls `raise_fee_charge` with `p_session: null`. Backend accepts meeting charges. Initial scope: private/intro meetings in an existing round, clearly identified by date/time. No-round sessions and included-versus-separately-billable makeup remain explicit gaps, not falsely completed by this slice.

Allowed area: AdminFees.tsx/test, feeModel.ts/test, fees.i18n.ts, fees.css in admin-v2. No schema change for this slice. Preserve guardian choice, finance rights, server-authoritative prices, stable operation IDs/retry and default-off. Distinguish class/round/session targets; prevent duplicate clicks and misleading success after a failed write. Include missing-price and withdrawn/no-choice states.

## A2b — O47 semantics, contract before implementation

Baseline migration `platform/supabase/migrations/20261023213000_fee_records.sql:204–224` counts booked non-unscheduled meetings except makeup/catchup, with no cancelled-status exclusion. Its comment explicitly says cancelled meetings count. This conflicts with the later settled O47 policy: cancellation does not count; leave replacement in the same round preserves a ten-meeting price for ten taught meetings.

Do not just filter cancelled sessions: current exclusion of replacement makeup would undercount. Do not count all makeup: separately charged makeup must not also count toward a round. Freeze representation of an included replacement versus a separately billable meeting, wrong-round/duplicate replacement rules, and existing issued-charge snapshot preservation. Use a forward migration, never edit the historical migration. Catchup charging remains refused, not enabled for completeness.

If a genuinely missing business rule remains, put the precise replacement/billing case in the morning decision deck. Do not re-ask whether cancelled meetings count or whether Rule 41 is adopted. GPT owns fee backend; shared scheduling schema requires an explicit file/interface contract. Relief runs pgTAP only with an authorized synthetic DB window; no destructive reset implied.

## A3 — accepted slip to selected charge to receipt

Baseline `AdminFees.tsx:212–227` always sends `p_slip: null`. Receipt RPC already accepts an accepted same-pupil/org slip and prevents multiple receipts per slip. Scope requires GPT/Claude interface coordination, not changes to the HKICO player or permission-denied work.

Required behavior:
- Finance grant and guardian choice checked server-side; slip-review rights alone never reveal fee balances or permit receipt writes.
- Explicit selected charge/target identity. Same pupil/org validation is not proof of exact session/round matching.
- Acceptance is separate from receipt insertion. Accepted slip may disappear from waiting queue; failed receipt must remain recoverable without reaccepting or claiming paid.
- Stable retry identity, QR amount/date defaults only where valid, manual fallback explicit.
- Slip deletion keeps receipt with link cleared. Later rejection does not silently reverse receipt; correction uses the established reversal flow.
- Do not alter parent upload or QR processor machinery unless separately contracted.

## Evidence requirements and boundaries

Extend existing `platform/tests/review/fees.review.ts`; retain accepted numbered bilingual review format. Capture selected-target identity, success, failed-save/retry, non-finance refusal and accepted-slip recovery, plus exact build/account card. Local synthetic scenarios only; no real prices, names, receipt images or data. All retained final images must be opened with per-image ledger; passing assertions alone are not visual PASS.

Rule 41 source independently read at docs/DATA_RULES.md:257–282: named finance grants, separate guardian choice, no effect on lessons/pay, accounting outside platform, exact decimals, correction/retry semantics, and production prerequisites. Real activation is excluded from overnight implementation.

No source claim here proves current enabled state, runtime correctness, complete new-admin acceptance, capacity or hosted deployment. A1/A2/A3 are incremental contracts, not a replacement for the full nine-workflow gate or whole-product target.
