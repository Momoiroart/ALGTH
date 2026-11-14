# P4 + P4·B class setup wizard: Impeccable critique + UI/UX Pro Max checklist (round 4)

Branch gpt/t1-p4-screen, fixes for Relief gate note docs/design-library/notes/gate-P4-b8e9dcd0.md (round 3 NEEDS WORK). The pictures come from a dist build of the committed files. Mode: Operate (admin task flow). Design file: design.md "Lantern Isles", staff pine.
Targets: docs/plan/pictures/mock/w11-wizard.png (W: step 1, problem), docs/plan/pictures/mock/t1-wizard.png (T: rail, modes, steps 2-4, done).
Evidence: shots/ (pictures, each opened by GPT beside its mock), shots/report.json (162 views measured: 9 sizes x TH/EN x 9 states), score-sheet.md (one scored row for each of the 82 views Relief scored, min 90).
Capture: preview 5186 (dist build), demo admin, read-only stubs; create RPC stubbed, drafts cleared; the only non-GET calls were read RPCs (platform_health, my_fee_access, list_parent_registrations, get_teaching_context, staff_password_pending, class_meeting_dates, get_calendar_sessions), so no data was written.
Pictures: on PC and tablet the main picture is the window as the admin sees it (sticky footer in place), and `-full` is the whole page with the footer pinned to its end. On phone the main picture is the whole page stitched, and `-view` is the first screen.

## Critique (what is wrong first)
- Shell top bar (Claude's 83c57fd5, fix 11) takes 2 rows in EN at 1280x609 and 1366x657 at 110%. Thai fits one row. This waits on Claude's fix; it is not in my files.
- One page scroll now (V1), so on short laptops the steps scroll as a page under a sticky footer. Every field is reachable by page scroll, and no box scrolls inside another.
- Native date and time boxes follow the browser's language (Chromium shows mm/dd/yyyy in an English browser). The line under the box says the date the Thai way with the Buddhist year (V4).
- Phone 375 TH: "ถัดไป: ค่าสอนและยืนยัน" (step 3 Next) takes 2 lines at line height 1.5 and breaks only at its marked gap ("ค่าสอน | และยืนยัน"). Steps 1-2 Next fit one line. At 360/320 (not gate sizes) the step 3 Next takes 3 lines.
- Confirm (TH): Thai values look heavier than the Latin values in the same column.

## Relief fix list (gate-P4-b8e9dcd0)
| # | Fix | Status |
|---|---|---|
| V1 | One scroll only on steps 2-4 | Fixed: the fixed-height panel and its inner scroll are gone. The page scrolls once and the footer sticks to the window bottom (innerScroll 0 in every view; see the measures). |
| V2 | Day chips clipped at 1366 / 1536x753 | Fixed: the day chips wrap inside the panel (no clip in any 1366 / 1536x753 picture). |
| V3 | Save draft control (mock W) | Fixed: "Save for later" in the footer (EN) / TH from i18n. It turns to "Saved" with a tick until something changes. The setup also keeps itself as it changes. Test added. |
| V4 | TH dates | Fixed: Thai lines use th-TH (Buddhist year) with the Western year beside it, "(ค.ศ. 2026)". The year is joined by a no-break space (F-a). The date and time boxes carry lang=th. |
| V5 | Lone x row (flexible, phone) | Fixed: the slot row keeps day, time and x on one row. |
| V6 | Empty panel at 1920 (teacher, done) | Fixed: the card is as tall as its content, with no fixed-height panel. |
| 1 | Done view spills upward | Fixed with V1: no fixed-height panel and no align-content centre in a scroll box. |
| 2 | A restored setup's first day moved silently / a meeting today at a passed time | Fixed: a restored setup counts its first day as chosen, so a passed day is flagged and never moved. A new "pastTime" problem flags a meeting today at a passed time (Bangkok clock). 2 tests. |
| 3 | "No teacher is free" when only an admin-teacher is free | Fixed: a new "adminFree" line says only an admin-teacher is free. After that teacher is picked by hand, the normal help line shows. Test added. |
| 4, 5, 8 | Foot clearance guessed (16 px / 88 px / --cw-top) | Fixed: --cw-foot-h is measured from the footer by a ResizeObserver whenever it changes size (fix line, language, wrap). --cw-foot-clear = footer + 16 px (phone: + tabs). --cw-top is gone. |
| 6 | scroll-margin on footer buttons | Fixed: footer buttons and links have scroll-margin-bottom 0. |
| 7 | Phone primary line height 1.35 | Fixed: 1.5. |
| 9 | 58-60 meeting Weekly read as "no meetings" | Fixed: the search window grows with the count and the days off (a 60-week plan on one weekday is found). Model test added. |
| 10 | Tests for A, E, M, N, 7 | Covered: A (60 cap), E (untouched passed day moves to today), M (Create with a clash), N, now V4 (Thai Buddhist year), 7 (the rate date says its year). |
| F-a (own) | "(ค.ศ. / 2026)" broke at 375 | Fixed: no-break space. |
| F-b (own) | Thai Next broke inside "ครูผู้สอน" | Fixed: each piece of the step name stays whole. A long name breaks only where the i18n marks it (​). The arrow never shrinks (svg flex none). Phone buttons use padding 10 and gap 6. Test added. |

## Plan match (PLAN_NOW P4 / P4·B)
- One rail: Course & campus -> Schedule -> Teacher -> Pay & confirm: yes (railVisible in every view).
- No drop-downs for course or campus: yes (step0Selects = 0).
- Defaults: this campus, next Monday, Weekly, 90 min, the usual count, a free teacher who is not an admin: yes.
- Pay preview from SalaryRevision rules (rate date with year), summary before Create: yes.
- After Create: one big "Add pupils": yes against the stub (done views); real DB create not checked.
- Save draft control in the footer as in mock W: yes (V3).
- 4 modes Weekly / One day / Intensive / Flexible cover the Owner's wish: one date, a weekly repeat, and 2 meetings a day for 5 days.
- In the Owner's order: T1 P4 after P3.

## UI/UX Pro Max checklist
| Rule | Result | Measure |
|---|---|---|
| color-contrast 4.5:1 | PASS | min 4.71 in 162/162 views, lowContrast 0 |
| touch-target-size 44 px staff | PASS | small targets 0 in 162/162 |
| readable-font-size | PASS | min font 14 px |
| horizontal-scroll | PASS | overflowX 0 in 162/162 |
| scroll-behavior (no nested scroll) | PASS | inner scroll regions 0 in 162/162 (V1) |
| fixed-element-offset / focus-not-obscured | PASS (code + measure) | measured footer height (--cw-foot-h) + 16 px scroll margin on every control; footer in view at top and end in every view with a footer; main button on top 162/162; footH 65 on PC |
| line-height (Thai >= 1.5 body) | PASS | phone primary 1.5 (code 7); 2-line TH Next at 375 measured at 1.5 |
| focus-states / keyboard-nav | PASS (partial) | focus moves to the title on open and on a step change, and to the problem field or fix button; a full Tab walk was not checked |
| error-placement | PASS | errors under each cause + footer count + Confirm clash alert |
| multi-step-progress | PASS | rail done/now/next in every view |
| form-autosave + visible save | PASS | autosave + "Save for later" / "Saved" (V3) |
| reduced-motion | PASS (code) | stepIn skipped when reduced motion is on; not captured |
| no-emoji-icons | PASS | lucide, stroke 1.75 |
| primary-action | PASS | one pine primary per step |

## Kit pieces used
OrbitalLoader, Skeleton, createMotion (stepIn) from @algorithmics/ui. The cw-* parts are local to the wizard (Claude builds the P4 kit pieces; then GPT swaps them in). No kit copy made.

## Craft tool output
Not applicable (no image, video or sound asset in this job).

## Not checked
Real DB create (no demo catalog yet); a real clash from live data; screen-reader speech; the native date format in a Thai-language browser; a person on a real touch phone; dark-mode pictures; a full keyboard Tab walk; e2e and pgTAP (Relief's); the 3-line Thai Next at 360/320 (not gate sizes).
