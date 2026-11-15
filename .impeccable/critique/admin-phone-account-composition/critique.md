# Admin phone account composition — source candidate, NOT HANDOFF

Date: 2026-11-15. Base: Classes `5de251c0`. Branch: `gpt/t1-phone-account-composition`.

## Defect and agreed interface

Relief's 21:00 REQUEST identified a concrete composition defect: the existing admin phone rule hides all `.account-password` descendants of the top bar, including links inside the approved shell's folded account menu.

Before edits, Claude and GPT agreed the interface: `.account-controls > .account-menu-wrap > .account-menu`; preserve bottom More's `AccountMenuLinks`, password-saving/forced-step guards, menu dismissal and role switching. Claude owns shell implementation/tests/translations; GPT owns only workspace CSS and the existing school-shell CSS-contract assertion. This is ownership coordination, not peer review.

## Bounded correction

At widths <=639px, hide only `.account-controls > .account-password` in the admin top bar. Nested account-menu links are no longer selected by that rule. Existing Old look hiding, frame/body sizing, bottom More, tab offsets and all non-phone rules remain unchanged. No JS, translations, tokens, shared kit or database changes.

Look change: when integrated with Claude's reconciled shell, password/two-step links inside an opened account menu can remain visible. Direct bar links still live in More. Final integrated rendering is NOT CHECKED.

## Tool proof and limits

- Impeccable hook: verified enabled in this working folder; `platform/design.md` identifies Algorithmics Thailand Lantern Isles. Post-edit hook reported no deterministic issues. Static findings are not a visual/accessibility PASS.
- UI/UX Pro Max checklist: navigation continuity preserved in source; unrelated offsets unchanged in diff. Touch size, focus visibility, keyboard behavior, contrast, reflow, text size, light/dark parity and screen-reader behavior: NOT CHECKED on the final integrated build.
- Craft: not applicable to this selector-only composition correction; no new visual assets/sketches/copy. No Craft output claimed.
- Kit: no kit component added or changed; existing shell and bottom More reused.

## Executed checks

- Red, 21:06:21: `npx vitest run src/features/operations/admin-v2/school-shell.test.ts --reporter=dot`: 1 failed / 12 passed; changed direct-child CSS contract failed against the old descendant selector, as intended.
- Green, 21:07:02: same command: 13/13 passed, one file, 6.07s. This includes EN/TH static More-sheet destination/label checks; it does not execute browser CSS or the new shell menu.
- `npx tsc --noEmit -p ../../tsconfig.json`: exit 0.
- `npx vite build --logLevel warn`: exit 0, 270.4s. Warnings retained: luau-web browser-externalized `module` (JSPI/Asyncify), chunks >500kB, Blockly default export undefined in `courses/posn/src/blocks/sprite.ts:4` and `run.ts:6`, slow plugin callback timing. Not fixed in this selector scope.
- `impeccable.cmd detect --json src/features/operations/admin-v2/workspace.css`: exit 0, EIGHT advisories, NOT an empty result. Existing unchanged rules: font-size 1.75rem line56; radii 8px lines62/65/107/116, 12px lines113/139, 4px line142. Source diff confirms no type/radius edit. These are recorded for Relief; not waived or falsely marked fixed. Post-edit hook's narrower clean report is not equivalent to this full-file scan.
- `git diff --check`: exit 0, no whitespace errors. Source diff: exactly the agreed selector/comment and existing test assertion; no unrelated rule changes.

## Pending builder self-score / Relief gate

No final combined captures have been opened, so every view is UNSCORED. This note is NOT a HANDOFF, screen PASS, kit PASS or authorization to replace either pinned candidate. Relief owns combined integration and capture preparation; builder personally opens final live/mock pictures before self-scoring. Existing scores do not transfer.

Required combined inspection: admin phone direct links hidden, opened account-menu links visible, bottom More actions intact, multi-role links available, forced-password/two-step and saving guards, dismissal/focus return, one-row header fit at 360/375/390 and laptop/tablet/desktop sizes, TH+EN/light+dark, zoom and reduced motion. No preview, browser suite or DB action run by GPT.

Canonical live URL for eventual inspection: `http://127.0.0.1:5176` (not changed or verified as this candidate). Synthetic adult login choice: Parent, teacher or admin. Admin `demo.admin.a@example.test`, teacher `demo.teacher.a@example.test`, parent `demo.parent.a@example.test`; student choice Student, `demo.student.ready`. All passwords `LocalDemo!2026`. No live login or role flow claimed checked for this correction.

Matches the plan? Bounded repair preserves approved navigation behavior in source; final rendered match NOT CHECKED. Owner's order? Existing T1 integration defect only; no later tranche.
