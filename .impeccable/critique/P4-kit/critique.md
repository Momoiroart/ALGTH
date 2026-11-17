# P4 + P4·B kit pieces · Impeccable critique + UI/UX Pro Max checklist, round 6 (Claude, 2026-11-15 13:41)

> SUPERSEDED for the P4 kit follow-ups on `claude/t1-p4-kit-followups` (base `5f4e6acc`). Round-6 pictures, measurements and scores below do not verify the changed typography or calendar action. Relief's preliminary check `gate-P4kit-bcb67faf-code.md` found three blockers. Current rendered evidence and scores are pending; no HANDOFF or visual PASS. See `checks-followups.md`.

Scope: Relief gate `docs/design-library/notes/gate-P4kit-65702b18.md` (NEEDS WORK, fixes 1-11). Branch `claude/t1-p4-kit`
(worktree claude-t1-map). Kit page `http://127.0.0.1:5175/kit.html?lang=en|th` (no sign-in, no database). Score sheet:
`score-sheet.md` (24 views: 9 sizes + 110% zoom + dark 1440 + dark 390, EN and TH).

## 1. Plan match (problems first)

- Not yet in a screen. The pieces sit on the kit page; the Class wizard screen (`cw-*`) is GPT's swap after Relief's PASS.
- Short laptops (1366×657, 1280×609, 110% zoom): the summary step is taller than the view. Whether Back / Make the class
  stays in view is the screen's job (sticky footer); not checked here.
- Thai mode-card bodies wrap to 3 lines at 1366 and below (copy length; kept).
- t1 "Start date" and "Session duration" and w11 "Class Display Name" and "Generated Code" now have pieces (P4-i, fix 8).

| Id | Piece | Components |
|---|---|---|
| P4-a | Wizard frame + step rail | `WizardFrame` (new `busy`: aria-busy, body inert), `StepRail` (new `disabled`) |
| P4-b | Choice chips and cards | `ChoiceGroup` (new `ownProblemId`, joined describedBy), `ChoiceChip`, `ChoiceCard` |
| P4-c | Schedule mode cards | `ModeCard` × 4; duration now chips (`ChoiceChip` × 60 / 90 / 120 / 180 min) |
| P4-d | Back / Next + footer | `WizardButton` (busy = aria-disabled + aria-busy, keeps focus; a blocked href renders role=link with no href), `WizardNav` (`statusTone` ok / missing / busy, status always in the page) |
| P4-e | Summary | `SummaryPanel` |
| P4-f | Pay preview | `PayPreview` (new `level` for its heading) |
| P4-g | Clash warning | `ClashWarning` (new `announce`: role=alert only for a clash that appears after a pick) |
| P4-h | Done screen | `Confirmation` (focus with preventScroll) |
| P4-i | Boxes to fill (new) | `FieldShell`, `TextField`, `DateField` (picker button + the device calendar via showPicker; shown with `formatKitDate`, Thai Buddhist year), `CodeField` (read-only + Copy with copied / failed line) |

## 2. Gate fixes 1-11

| # | Fix | Done | Measured |
|---|---|---|---|
| 1 | Rail + every footer button wait while busy | `StepRail disabled`, `WizardNav` busy disables Back and Save draft, `WizardFrame busy` makes the body inert | busy rail live 0, footer live 0, body inert true: all 24 views (`kit-facts-*-r6.json` p4a-4-busy.busyCheck) |
| 2 | Busy said out loud | `.kit-wz-status` stays in the page when empty (visually hidden), busy writes "Making the class…" / Thai | status text present while busy: all 24 views |
| 3 | `kp-wz-said` live region | same hidden-when-empty rule (`kit-page.css`) | file check |
| 4 | Busy button keeps focus | aria-disabled + aria-busy, not `disabled` | focus stays on "Making the class…": all 24 views |
| 5 | Clash alert on load | `ClashWarning announce`; the kit shows it on load with no live role | clashRoleOnLoad null: all 24 views |
| 6 | Check icon stroke 2.5 | 1.75 (staff) | file check: no `strokeWidth={2` in kitPage.tsx |
| 7 | Dark "Learned from" tag 1.09:1 | `--color-on-tag` with a dark pair (`tokens.css`) | tagRef 14.45:1 light and dark |
| 8 | Missing fields | P4-i: TextField, DateField, CodeField; duration chips in P4-c | p4i + p4i-empty-copied shots; said / date / aria-invalid in facts |
| 9 | API and motion | href button honest (no disabled link with an href); `ownProblemId`; PayPreview `level`; preventScroll true; `--ease-land` / `--duration-land` tokens replace the raw cubic-bezier | `wizard.test.ts` |
| 10 | Wrong 44 px dot test | test now measures the 56 px step cell around the 32 px phone dot | `wizard.test.ts` |
| 11 | Score sheet | 390×844 EN/TH and dark 1440 / 390 EN/TH rows added (24 rows) | `score-sheet.md` |

Also this round: short headings balance their lines (`text-wrap: balance` on the kit page and wizard headings), so the
375 EN wraps the gate noted (p4f heading, p4g link, p4h replay) no longer leave one word alone.

## 3. Impeccable detector

- File scan `detector-r6.txt` (wizard.tsx, wizard.css, kitPage.tsx, kit-page.css): exit 0, no findings.
- Live scan `detector-r6-live.txt` (1280, EN + TH, whole kit page): nested cards 142, cream palette 2, bounce easing 2,
  shape-assembled illustration 10, repeating stripes 2.
- Kept, with reasons:
  - Nested cards: the mock `t1-wizard.png` puts a tinted details panel inside the wizard frame; the kit page wraps every
    piece in a gallery card (page chrome, not the piece).
  - Cream palette: Sunlit Paper is the design.md background.
  - Bounce: design.md sets the 420 ms elastic stepper (now through `--ease-land`).
  - Shape-assembled illustration and repeating stripes: not P4. They are the S1 island scene, the P1 stage stand-in and
    the MAP flat stand-ins elsewhere on the kit page (already gated in their own rounds).

## 4. UI/UX Pro Max checklist (24 views)

| Rule | Result |
|---|---|
| color-contrast 4.5:1 | 0 views under need, light and dark (facts worstContrast); kit tag 14.45:1 |
| touch-target-size 44 staff | 0 under 44 px |
| focus-states | 3 px outline on every control (`:focus-visible`) |
| color-not-only | chosen = tick + thick edge; problems = icon + words |
| multi-step-progress | rail now / done / todo and "Step N of 4"; done steps go back; rail waits while busy |
| loading-buttons | busy: aria-disabled + aria-busy, words in the button and the footer status, focus kept |
| error-placement | name error under its box; missing day under the days; clash under its cause |
| input-labels / helper text | every box has a visible label, a help line and a kept error line |
| horizontal-scroll | overflowX 0 |
| no native select | 0 selects |
| reduced-motion | as round 5 (animations off; press does not move) |
| number-tabular | pay figures tabular |
| heading-line-balance | `text-wrap: balance` on short headings |

## 5. Code checks (KIT_GATE Lock 1)

1. `tsc --noEmit` 0 errors; `packages/ui` vitest 289/289; web `src/dev` + `themeColors.test.ts` 37/37; `vite build` exit 0.
2. Imports from `docs/design-library/reference/`: 0.
3. No new dependency (React + CSS).
4. React Bits: not applicable.
5. Raw hex in wizard.tsx / wizard.css: 0.
6. Reduced motion: present.
7. WebGL: not applicable.
8. Outside packages: none.
9. Outside / device calls: the clipboard (Copy, on a press only) and the device date picker (`showPicker`, on a press only).

Dark: checked this round (1440 and 390, EN and TH). Not checked: motion clips (not recorded).

## 6. Craft tool output

Playwright capture: `capture/kit.mjs <w> <h> <en|th> 5175 r6 [zoom] [light|dark]` (20 states per view, facts JSON per view,
busy / clash / tag / field measures), `capture/sheet.mjs r6` (one sheet per view). Pictures in `capture/shots/*-r6.*`.

Busy picture: taken at once while still busy (`stillBusy` measured). Busy lasts 900 ms on the kit page; 3 views
(1920×1080 EN and TH, 390×844 dark TH) missed that window on the first run and were recaptured; all 24 now `stillBusy` = 2.
Self-score: `score-sheet.md` round 6, 24 rows, each 90 or more, every sheet opened beside its mock.
