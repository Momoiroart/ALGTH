# P4 + P4·B class setup wizard: Impeccable critique + UI/UX Pro Max checklist (round 3)

Head 204896b0 (pictures captured from this code before commit; dist build of the same files) on gpt/t1-p4-screen (fixes for Relief gate note gate-P4-2dbc910e.md). Mode: Operate (admin task flow). Design file: design.md "Lantern Isles", staff pine.
Targets: docs/plan/pictures/mock/w11-wizard.png (W: step 1, problem), docs/plan/pictures/mock/t1-wizard.png (T: rail, modes, steps 2-4, done).
Evidence: shots/ (146 pictures, every one opened by GPT beside its mock), shots/report.json (162 views measured: 9 sizes x TH/EN x 9 states), score-sheet.md (one scored row per main view, min 90).
Capture: preview 5186 (dist build of this head), demo admin, read-only stubs; create RPC stubbed, drafts cleared; no data written.
Round 3 capture: PC/tablet main picture = the window as the admin sees it (card body at its top); `-full` = the card body unrolled when it scrolls; phone `-view` = first screen, main = stitched page with the footer and tabs pinned to the end.

## Critique (what is wrong first)
- Shell top bar (Claude's 83c57fd5, fix 11) takes 2 rows in EN at 1280x609 and 1366x657 at 110%: step 2 then shows the 4 modes only and the date fields need a scroll with no hint. Thai fits one row. Waits on Claude's fix; not in my files.
- Empty bands on tall screens: about 90 px under step 1/2 at 1920, about 400 px under the teacher chips and about 330 px above and below the done block at 1920. Calm, but the card is taller than its content.
- Window views cut the last rows at the footer edge on 1366-1536 and short laptops (only the card body scrolls; every -full picture shows the whole body). Nothing is hidden for good, but the admin must scroll the body.
- Widows in long lines: EN Intensive line leaves "day." alone at 1440; "yet." under the meetings hint; Thai mode lines break "4 / รอบ" and "หยุดให้".
- Native date box shows the browser locale (11/16/2026) while the line under it reads the Thai date.
- Confirm (TH): Thai values look heavier than the Latin values in the same column.
- Phone: long single column by design; the -view first screen shows 3 modes or 3 teacher cards, the 4th sits under the fixed footer until scrolled. Capture-pointer hover borders appear on one mode card in some 375 pictures (not the product).
- done-th-375 capture caught the 3 buttons faded; a probe at 650/1500/3000 ms shows them full colour and not disabled.
- Round 3 rules added: shortest laptops (min-width 761 px and max-height 680 px) hide the course line; the pupil-time row is a container query (2 columns under 660 px of panel width) so Length "90 minutes (usual)" shows whole at 1366x657 110%; phone footer keeps Back on one line (no wrap) and lets the primary button take the rest with balanced wrapping.

## Relief fix list round 3 (gate-P4-2dbc910e)
| # | Fix | Status |
|---|---|---|
| 1 | Footer / phone tabs cover the first card and fields | Fixed. PC and tablet: the card fits the window, only its body scrolls, the footer is the card's last row under the body (footBelowBody + footInView true in every PC view). Phone: slim one-row footer above the tabs, smaller title, general tip hidden; firstCard.inView true in every view incl. 375. Focused controls keep `scroll-margin-bottom` = footer + tabs (phone) / 16 px (PC). |
| 2 | Default teacher is an admin | Fixed: admins who also teach are never the starting pick (`defaultTeacher` skips `admin`); they can still be chosen by hand. Test added. |
| 3 | Clash card title on Confirm | Fixed: uses the step 3 name ("Who teaches, room" / TH same key) |
| 4 | "7 / Dec" wrap at 375 | Fixed: short dates use non-breaking spaces |
| 5 | Empty width at 1536/1920, done corner | Fixed: auto-fit card grids fill the row; done result centred in the card |
| 6 | Mode cards 3-4 lines at 1280x609 / 110% | Fixed: shorter mode lines (EN + TH) and a 2x2 mode grid on short laptops |
| 7 | Pay-rate date without year | Fixed: "from 1 Jan 2026" style with the year |
| 8 | One scored row per view | Done: score-sheet.md |
| 9 | Commit critique + sheet | Done in this commit |
| 10 | A-N + partly-done 9, 13, 14, 16 | See below |

| Code finding | Status |
|---|---|
| A zero-meetings error / 60 cap | Fixed: the cause is worked out from the days, the count, the 60-meeting cap ("A class can have up to 60 meetings...") or the date; only that field is aria-invalid |
| B COUNT_MAX on mode switch | Fixed: each mode keeps its own typed count, clamped to its max |
| C One-day days off lost on reload | Fixed: days off stay in the draft; One day ignores them |
| D One day shows days-off hint without Add | Fixed: One day hides the days-off box and summary row |
| E Stale default date | Fixed: an untouched past start date moves to today on open; a chosen one stays and is flagged |
| F disabled opacity override | Fixed: `.cw-btn.cw-add-off:disabled` |
| G raw hex dark tokens in the wizard sheet | Fixed: moved to the staff frame (workspace.css), the wizard sheet holds no colours; darkTones test |
| H `.cw-status:empty` removed the live region | Fixed: visually hidden unless it asks for a fix |
| I no scroll-margin for checkbox / radio | Fixed: every control gets scroll-margin top/bottom |
| J back link margin | Fixed |
| K raw px font sizes | Fixed: --type-h1 / --type-h2 / --type-body |
| L Thai past-date message | Fixed: "วันที่เลือกผ่านไปแล้ว ..." |
| M clash on Confirm: no announced detail, no focus | Fixed: role=alert line + focus to "Change teacher" (data-problem-focus) |
| N Buddhist year beside a Gregorian date box | Fixed: Thai dates use th-TH-u-ca-gregory |
Partly-done round 2 items: 9 (A), 13 (rail sub-line <=1024, measured), 14 (phone label; firstCard inView), 16 (Add a day off state, F) closed.

## Plan match (PLAN_NOW P4 / P4·B)
- One rail: Course & campus -> Schedule -> Teacher -> Pay & confirm: yes (railVisible in every view).
- No drop-downs for course or campus: yes (step0Selects = 0).
- Defaults: this campus, next Monday, Weekly, 90 min, usual count, a free teacher who is not an admin: yes.
- Pay preview from SalaryRevision rules (rate date with year), summary before Create: yes.
- After Create: one big "Add pupils": yes against the stub (done views); real DB create not checked.
- Clash warning next to its cause, and said again on Confirm with a way back: yes.
- 4 modes Weekly / One day / Intensive / Flexible cover the Owner wish: one date, weekly repeat, 2 a day for 5 days (10 meetings, 10:00 + 11:45).
- In the Owner's order: T1 P4 after P3 (P3 APPROVED 16:06).

## UI/UX Pro Max checklist
| Rule | Result | Measure |
|---|---|---|
| color-contrast 4.5:1 | PASS | min 4.71 in 162/162, lowContrast 0 |
| touch-target-size 44 px staff | PASS | small targets 0 in 162/162 |
| readable-font-size | PASS | min font 14 px |
| horizontal-scroll | PASS | overflowX false 162/162 |
| fixed-element-offset / focus-not-obscured | PASS | PC footer below the body; phone firstCard in view; scroll-margin on every control |
| focus-states / keyboard-nav | PASS (partial) | focus to title on open and step change, to the problem field / fix button; full Tab walk not checked |
| error-placement | PASS | errors under each cause + footer count + Confirm clash alert |
| multi-step-progress | PASS | rail done/now/next in every view |
| scroll-behavior (nested scroll) | PASS (by design) | one scroll region on PC (card body, overscroll contained); page scroll on phone |
| reduced-motion | PASS (code) | stepIn skipped when reduced motion; not captured |
| no-emoji-icons | PASS | lucide, stroke 1.75 |
| primary-action | PASS | one pine primary per step |

## Kit pieces used
OrbitalLoader, Skeleton, createMotion (stepIn) from @algorithmics/ui. Wizard-local cw-* parts (Claude builds the P4 kit pieces after MAP; then GPT swaps). No kit copy made.

## Craft tool output
Not applicable (no image, video or sound asset in this job).

## Not checked
Real DB create (no demo catalog yet), a real clash from live data, screen-reader speech, dark-mode pictures, draft restore across reloads, full keyboard Tab walk, a person on a real touch phone.
