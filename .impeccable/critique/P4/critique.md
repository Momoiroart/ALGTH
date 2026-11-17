# P4 + P4·B critique / UI-UX checklist — round 6, INCOMPLETE

2026-11-15. Branch `gpt/t1-p4-screen`, base `fab6bedc`, working-tree corrections for `docs/design-library/notes/gate-P4-fab6bedc.md` fixes 1–4. Mode: Operate. Design: Lantern Isles, staff pine. Hook enabled, no ignores reported. No final visual PASS or HANDOFF yet.

## What is wrong / blocking first

- Final round-6 pictures do not exist. Larger reading copy and the labelled phone footer need reflow, fold, focus-clearance and contrast verification. No current view has a visual score.
- Preview replacement is blocked: Relief reported permission denial stopping preview 5183. No alternate stop or new preview attempted. Browser capture/e2e/decks belong to Relief.
- Approved shell `31f8dbee` is not integrated here; Relief owns integration and the full-view recapture, not GPT.
- Local `cw-*` pieces still await a fully APPROVED P4 kit. `bcb67faf` received a preliminary NEEDS WORK code/proof review at 14:44; no swap yet.
- Real per-mode DB Create, holiday persistence, live clash/pay, default-flow click count against old, complete keyboard/native picker operation, screen-reader speech, dark contrast and reduced-motion runtime remain NOT CHECKED.

## Implemented, not visually verified

| Relief fix | Source change | Evidence / limit |
|---|---|---|
| 1 Phone Save / result | Removed screen-reader-only Save words and successful-status hiding. Phone footer has Save + status above Back/Next. Existing ResizeObserver measures footer clearance. | DOM save-success/failure tests pass; CSS intent inspected. Does not prove final fit, visibility or focus clearance. |
| 2 Thai meeting-list time | Plan rows render `t.clock(m.time)`, yielding `10:00 น.` in TH. | Added expectation to existing Thai date test; failed before change, passes after. No new screenshot. |
| 3 Body typography | Actual help, field help, choice descriptions, errors, clash details, summary details and pay breakdown now use body token with 1.7 leading. Also raised room-busy explanation, rail sub-instructions, plan range and plan rows. | Source classification only. Computed font sizes and Thai wrapping remain NOT CHECKED on final render. |
| 4 Honest proof | Exact test scope below; old score sheet marked superseded. `coverage-r6.json` declares every planned state/size/language pair; all currently unverified. | No reuse of old scores as current scores, no global accessibility PASS. |

## Typography classification

Reading/instruction/status copy: `.cw-help`, `.cw-field small`, `.cw-from-all`, `.cw-card-line`, `.cw-problem`, `.cw-clash li`, `.cw-summary-lines`, `.cw-pay-lines`, `.cw-chip-note`, `.cw-rail-text small`, `.cw-plan-count span`, `.cw-plan-list li`, `.cw-status`. Explicit reading overrides use `--type-body` / 1.7; the root and remaining body prose inherit `--type-body` / `--leading-body`.

Retained small metadata: step counter `.cw-kicker`, course category `.cw-card-kicker`, brief mode tag `.cw-pill`, selected day-off chip `.cw-tag`, summary field names `.cw-summary dt`. These are not the sole source of instructions or values. Their computed Thai line height, contrast and fit still require verification. No global token change was made.

## Exact executed checks

From `platform/apps/web` on 2026-11-15, final focused run starting at 14:49:57, after all round-6 source edits:

```text
npx vitest run src/features/operations/admin-v2/ClassWizard.test.ts src/features/operations/admin-v2/classWizardModel.test.ts --reporter=dot
2 files, 63/63 tests passed, 2.36 seconds
npx tsc --noEmit -p ../../tsconfig.json
exit 0
npx vite build --logLevel warn
exit 0
```

The round-5 handoff's `72 + 68` claim is withdrawn: this exact two-file suite contains 63 tests. No larger test count is claimed.

Build warnings: luau-web `module` externalized; large chunks; Blockly default-import warnings in course-owned `sprite.ts` / `run.ts`. Build still exited 0; these warnings were not fixed by this bounded wizard patch.

Scoped Impeccable static detector rerun in the final 14:49 validation batch:

```text
impeccable.cmd detect --json src/features/operations/admin-v2/class-wizard.css src/features/operations/admin-v2/ClassWizard.tsx
[]
exit 0
```

This is regex source analysis, not browser measurement, contrast proof, visual scoring or a substitute for opening pictures. `checks-r6.txt` records the executed final batch after all source edits: 63/63 tests, typecheck 0, build 0 with warnings, detector [] and no diff whitespace errors. No source changes followed that batch; only these evidence notes were updated.

## UI/UX Pro Max checklist — current evidence only

| Rule | Current status | Required final check |
|---|---|---|
| Visible action labels / success feedback | Source corrected; not visually checked | Save/Saved + local-computer 7-day note visible on steps 1–4, storage available/refused, 375/390/360 TH+EN |
| Body ≥16 / Thai body 1.6–1.8 | Source corrected; computed result not checked | Classify prose, measure actual size/leading in every final view |
| Light/dark contrast | NOT CHECKED on round 6 | Each body pair ≥4.5:1, large ≥3:1 in both themes |
| Targets / fit / no sideways scroll | NOT CHECKED on round 6 | ≥44 staff, primary ≥48, no clipping/overlap at all manifest sizes |
| Sticky offset / focus not obscured | Mechanism retained; runtime NOT CHECKED | Focus each affected input; entire control clears footer + tabs; use viewport pictures, not stitched images alone |
| Form labels / error placement | Focused DOM suite passes; browser NOT CHECKED | Error next to cause and linked with describedby, visible labels |
| Full keyboard / focus | NOT CHECKED | Complete Tab/Shift+Tab, rail, native picker, disabled/busy, done focus |
| Reduced motion | Code retained; runtime NOT CHECKED | Verify no looping/sliding, not just CSS presence |
| Schedule / money correctness | Model/screen tests pass with fixtures | Authorized synthetic DB checks per mode; no invented rates |
| Mock parity | NOT CHECKED on round 6 | Open each final picture personally beside the approved mock and score each separately |

## Targets / coverage

- Step 1 and step-1 error: `docs/plan/pictures/mock/w11-wizard.png`.
- Schedule, teacher, summary, busy, done and schedule errors: `docs/plan/pictures/mock/t1-wizard.png`.
- `coverage-r6.json` specifies the full light matrix, dark/reduced-motion checks, focused keyboard checks and final evidence status. All final scores are null until a real picture and its target are opened. See `score-sheet.md` for the superseded round-5 record, not current proof.
- No full-picture/stitch alone proves focus clearance; capture viewport at initial, focused and end positions. Do not leave pointer hover on a card. Use synthetic fixture content and no persistent Create writes for browser-only capture; real DB lane requires Relief's authorized synthetic checks.

## Kit / tools / look changes

Kit pieces currently used: `OrbitalLoader`, `Skeleton`, `createMotion` from `@algorithmics/ui`. Local rail/cards/mode/date/summary/pay/footer remain temporary, permitted by PLAN_NOW §8 step 3b until kit PASS. No edits to `packages/ui`, tokens or shell.

Impeccable: existing setup retained; hook enabled; scoped static detector executed; this critique records gaps, not a visual approval. UI/UX Pro Max: checklist above. Craft: not applicable to this asset-free correction; no new sketch, image, video, sound, sheet/PDF or concept board generated. No Craft output claimed.

Look change (Old | New needed in Relief deck): labelled phone Save/status row, larger instruction/help/error/pay/plan text, Thai plan-list time suffix. No new mock.

## Reproduction and limits

Canonical URL `http://127.0.0.1:5176` is NOT asserted to contain this working tree. No round-6 preview launched. Adult choice: **Parent, teacher or admin**; admin `demo.admin.a@example.test` / `LocalDemo!2026`; Admin → Classes → New class. Other synthetic roles, not exercised by this patch: parent `demo.parent.a@example.test`, teacher `demo.teacher.a@example.test` (same adult choice); student choice **Student**, username `demo.student.ready`; same demo password.

Matches the plan? Partly: authorized corrections are implemented, but visual/access evidence, final functional checks and approved-kit integration are incomplete. In the Owner's order? Yes: bounded T1 correction only. No final gate or Owner tranche pass requested.
