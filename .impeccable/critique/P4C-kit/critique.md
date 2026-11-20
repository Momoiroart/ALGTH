# P4·C kit pieces — Impeccable critique + UI/UX Pro Max checklist (Claude, 20 Nov 2026)

Impeccable: plugin on (impeccable@impeccable), design.md + platform/design.md = "Algorithmics Thailand Lantern Isles" in this worktree. The design hook scanned classPage.css, tokens.css and kitPage.tsx after every edit: no deterministic issues.

## Critique (against the P4C target pictures, staff pine look)
Works: one main button (band Next), every action a labelled outline button (no plain-text actions, the Owner's complaint), amber for to-do never red, the row the band points to is ringed and its Link button filled, label-over-value detail rows with their own Change button, course card says what is missing with its own button.
Fixed in this round: section title and pupil name were one step too small vs the target (new token `--type-section`, pupil name `--type-h3`); the missing-parent button did not stand out; the phone band broke Thai words (now one part per row).
Left for G1 (page level, not the kit): the 2-column page layout (pupils left, lessons + details right) and the lessons card's progress bar are page composition; GPT builds them from these pieces + existing ones.

## UI/UX Pro Max pre-delivery checklist (web, staff)
| Rule | Result |
|---|---|
| color-contrast 4.5:1 / 3:1 | PASS measured per text run, 6 runs (kit.mjs facts) |
| touch-target-size 44 px staff | PASS every button and card >= 44 px, 6 runs |
| color-not-only | PASS band state = icon + coloured text + screen-reader ", still to do"; pills carry words |
| aria-labels / icon-context | PASS band marks, badge letter, card rule, tick icons aria-hidden; text beside each |
| heading-hierarchy | PASS SectionCard h2 by default, `level={3}` when nested; band is a labelled section; pupil row an article named by the pupil |
| focus-states / keyboard-nav | PASS by reuse: all controls are the gated WizardButton / ChoiceCard (P4 kit) with the shared focus ring; DOM order = visual order |
| horizontal-scroll / fits | PASS overflowX 0 and no text spilling at 1440 / 768 / 390 TH + EN |
| readable-font-size, Thai line height | PASS no text under 14 px; body 1.5-1.6, titles 1.35-1.4 |
| primary-action (one main button) | PASS one primary in the band; all others outline |
| color-semantic (tokens only) | PASS no raw hex (tokens.css + classPage.css) |
| reduced-motion | N/A no motion in these pieces |
| dark mode | NOT CHECKED for these five pieces (staff pages run light today) |
