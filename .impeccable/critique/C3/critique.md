# C3 game zone + Kit: Impeccable / UI-UX Pro Max check (Claude, self)

Mode: Experience (a child plays inside the game). Head 5c1751dc.

Impeccable critique run on grid.tsx (two isolated assessments, 21 Nov ~14:50):
- B (detector): `impeccable detect` on grid.tsx, players/knight/, packages/ui gameZone.tsx: 0 findings each; grid.css and
  game.css: no raw hex/rgb/hsl.
- A (design review, 13 pictures opened by the reviewer): Nielsen visibility 3, real world 3, control 3, consistency 2,
  recognition 3, flexibility 3, minimalism 2, help 3. Priority issues and what happened:
  1. Win card hides the hero on phones -> Owner pick: compact bottom strip, light shade (done, guard test).
  2. Pong repeats the heading -> Pong opens with a start nudge, TH/EN (done).
  3. Kit portrait unnamed -> name under the face (done).
  4. Kit ~20 px on a phone board -> 150% of a tile on phones (done).
  5. Pong placement vs sheet-m1 -> Owner pick: keep in the stage card.
  Also flagged and left: duplicated meters/ticks wrap, "Fewest: N" wording, card below the board on narrow widths.

UI/UX Pro Max checklist (checked, not a blanket pass):
- touch-target-size: move keys 56/48 px; win buttons 48+ px: checked.
- keyboard-nav / focus-states: focus to Play again on win, Enter restarts (kit, 4 views): checked.
- reduced-motion: calm/reduced rules for parallax, overlay and sprite strips present (tests): code-checked, not captured.
- layout-shift-avoid: dock and scene same size before/after win: checked.
- color-contrast: not measured with a contrast tool this round.
- no-emoji-icons: lucide only: checked in source.
- i18n: every new string TH + EN in knight/copy.ts and kit.*.ts: checked.

Checks on 5c1751dc: tsc 0; full `pnpm test` 570 files passed / 1 skipped, 12127 tests passed / 2 skipped, exit 0
(full-test-5c1751dc.log); `vite build` 0.
