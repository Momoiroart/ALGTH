# P4 + P4·B kit pieces · Impeccable critique + UI/UX Pro Max checklist, round 5 (Claude, 2026-11-15 09:05)

Scope: Relief REQUEST 14 Nov 21:56, the P4 starting list. Branch `claude/t1-p4-kit` (worktree claude-t1-map, base 030e0bac).
Kit page `http://127.0.0.1:5175/kit.html?lang=en|th` (no sign-in, no database). Score sheet: `score-sheet.md` (18 views).

## 1. Plan match (problems first)

- Not yet in a screen. The pieces sit on the kit page; the Class wizard screen (`cw-*`) is GPT's swap after Relief's PASS.
  Until then the mock is only matched piece by piece.
- Short laptops (1366×657, 1280×609, 110% zoom): the summary step is taller than the view. Whether Back / Make the class
  stays in view is the screen's job (sticky footer); not checked here.
- Thai mode-card bodies wrap to 3 lines at 1366 and below (copy length; kept).
- Tablet rail labels in Thai are small in 4 tabs (whole, not clipped).

Pieces, all typed, exported from `@algth/ui`, unit-tested (`wizard.test.ts`) and on the kit page with the two mock pictures:

| Id | Piece | Components |
|---|---|---|
| P4-a | Wizard frame + step rail | `WizardFrame`, `StepRail` (now / done / todo, done step goes back, "Step N of 4" line at 1024 and below, 2×2 on a phone) |
| P4-b | Choice chips and cards | `ChoiceGroup`, `ChoiceChip`, `ChoiceCard` (no drop-downs; tick + thick edge, never colour alone) |
| P4-c | Schedule mode cards | `ModeCard` × 4: Weekly, One day, Intensive, Flexible (picture, plain words, an example line) |
| P4-d | Bold Back / Next | `WizardButton`, `WizardNav` (named for where they go; Save draft quiet; says what is missing; busy state) |
| P4-e | Summary | `SummaryPanel` (every answer in words, a Change button per row) |
| P4-f | Pay preview row | `PayPreview` (from the SalaryRevision rules only; no rule = says so, no number) |
| P4-g | Clash warning | `ClashWarning` (right under its cause: who, when, which class, one fix button) |
| P4-h | Done screen | `Confirmation` (tick lands, what was made, next step first) |

Staff look: Forest Scholar Pine (`--color-primary` on the staff theme), 44 px targets (measured: 0 under 44), lucide
icons passed in by the caller at stroke 1.75 (the kit page does this).

## 2. Impeccable detector

- File scan `detector-r5.txt` (wizard.tsx, wizard.css, kitPage.tsx, kit-page.css): 0 anti-patterns; 2 advisory "bounce
  easing" notes on the rail dot and done badge.
- Live scan `detector-r5-live.json` (1280) and `detector-r5-live-390-th.json`: "nested cards" (69 at 1280, 16 at 390 TH)
  and "cream palette".
- Kept, with reasons:
  - Nested cards: the mock `t1-wizard.png` puts a bordered, tinted details panel inside the wizard frame; the kit page
    also wraps every piece in a gallery card (page chrome, not the piece).
  - Cream palette: Sunlit Paper is the design.md background.
  - Bounce: design.md sets the 420 ms elastic stepper.
- Fixed this round: the problem line and the pay-missing note used a thick side stripe; now a full 1 px `--color-look`
  border (test asserts no `border-inline-start`).

## 3. UI/UX Pro Max checklist

| Rule | Result |
|---|---|
| color-contrast 4.5:1 | worst 5.29:1 (p4a-1 "Check and make"), all 18 views |
| touch-target-size 44 staff | 0 under 44 px, all 18 views |
| focus-states | 3 px outline on every control (`:focus-visible`) |
| color-not-only | chosen = tick + thick edge; problems = icon + words |
| multi-step-progress | rail shows now / done / todo and "Step N of 4"; done steps go back |
| error-placement | missing-answer line next to the footer button; clash warning under its cause |
| primary-action | one filled button per step |
| loading-buttons | Make the class busy state, disabled with words |
| horizontal-scroll | overflowX 0, all 18 views |
| reduced-motion | animations off; press does not move (sec 4) |
| no native select | 0 selects, all 18 views |
| number-tabular | pay figures tabular |
| Thai line height | sec 4 |

## 4. Thai and motion (`capture/thai.mjs`, `capture/shots/thai-motion-r5.json`, 1440, TH)

- Thai text in the P4 pieces: first font Nunito (stack falls back to Sarabun for Thai), headings n10 at 1.7, controls
  n54 at 1.7, body n43 at 1.35 to 1.7; line height "normal" 0; negative spacing 0.
- One body item outside 1.65 to 1.80: "฿ 14,808" (p4f, 26 px, 1.35). ฿ is in the Thai Unicode block; this is the big
  money figure, not Thai prose.
- Reduced motion: animations running 0. 17 buttons keep a transform transition, but the press is set to `transform: none`;
  measured by holding a button down: computed transform `none`. Colour changes remain (fade, allowed).

## 5. Code checks (KIT_GATE Lock 1)

1. tsc 0 errors; ui vitest 280/280; web build exit 0.
2. Imports from `docs/design-library/reference/`: 0.
3. No new dependency (React + CSS).
4. React Bits: not applicable.
5. Raw hex in wizard.tsx / wizard.css: 0.
6. Reduced motion: present and measured (sec 4).
7. WebGL: not applicable.
8. Outside packages: none.
9. Outside / device calls: 0.

Known, not from this branch: `themeColors.test.ts` has 2 failures already at base 030e0bac (kit page `.kp-map-flat`,
MAP / P2 css).

Not checked: motion clips (not recorded), dark theme.

## 6. Craft tool output

Playwright capture: `capture/kit.mjs` (17 states × 18 views, facts JSON per view), `capture/sheet.mjs` (one sheet per
view), `capture/thai.mjs` (Thai + reduced motion). Pictures in `capture/shots/*-r5.*`.
