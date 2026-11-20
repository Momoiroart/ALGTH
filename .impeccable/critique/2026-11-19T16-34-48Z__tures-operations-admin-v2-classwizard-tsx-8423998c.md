---
target: P4 class setup wizard
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:D:\\prototype1\\.worktrees\\gpt-p4-finish\\platform\\apps\\web\\src\\features\\operations\\admin-v2\\ClassWizard.tsx"
target_fingerprint: "sha256:2e47bcb1beedaf224bd8ee1b386bc2a0c1d063dfacbf33648cba791463b86655"
target_path: "D:\\prototype1\\.worktrees\\gpt-p4-finish\\platform\\apps\\web\\src\\features\\operations\\admin-v2\\ClassWizard.tsx"
timestamp: 2026-11-19T16-34-48Z
slug: tures-operations-admin-v2-classwizard-tsx-8423998c
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent), run 19 Nov 2026 ~23:30, head 99d9415c/cf62d358 (shots-r4); fixes after it listed under "Acted on".

# P4 + P4·B class setup wizard — Impeccable critique (GPT self-check)

Target: `platform/apps/web/src/features/operations/admin-v2/ClassWizard.tsx` + `class-wizard.css`, kit `packages/ui/src/wizard.tsx`.
Mode: Operate (staff admin). Design file: DESIGN.md "Lantern Isles" (staff = Forest Scholar Pine). Mocks: `docs/plan/pictures/mock/w11-wizard.png`, `t1-wizard.png`.

## Design Health Score (assessment A, on shots-r4)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | late state (22:00, 2 a day) left the footer blank while the plan made 0 meetings — **fixed 08302597** |
| 2 | Match system / real world | 3 | "Intensive (every day)" defaults to Mon–Fri; TH back link "ชั้นเรียน" vs title "คลาส" |
| 3 | User control and freedom | 3 | Back, Change per summary row, Save for later; no jump ahead (by design) |
| 4 | Consistency and standards | 2 | Length = chips in 3 modes, select in Flexible rows (interim KitBox until P4-j fields pass); count unit changes per mode |
| 5 | Error prevention | 3 | good defaults, earliest date = today, clash check; midnight overrun only after Next — **fixed** |
| 6 | Recognition over recall | 3 | live meeting list + summary rows; rooms not grouped by campus |
| 7 | Flexibility and efficiency | 2 | no "copy an existing class" |
| 8 | Aesthetic and minimalist | 3 | 8 equal outline Change buttons on Confirm; 19 room chips |
| 9 | Error recovery | 3 | specific fix words; footer count can name a problem further down the step |
| 10 | Help and documentation | 3 | "Filled in: …" lines are good in-place help |
| **Total** | | **28/40** | Good |

## Design specificity verdict
- LLM: behaviour is authored for this school (provenance "Filled in:" lines, live meeting list, clash check, confirmed-rate pay, Buddhist-year Thai dates with ค.ศ.); the look is a calm, conventional wizard, which suits Operate. Course cards are thinner than w11 (all say "Any teacher can teach it" with the synthetic catalogue).
- Deterministic scan: `impeccable detect` on ClassWizard.tsx and wizard.tsx: **0 findings** (exit 0).
- Browser overlay (detect.js injected, 1440 step 1/2/4, 375 step 2): bounce-easing (kit elastic stepper 420 ms, required by CLAUDE.md → allowed), nested-cards (frame 20 px holding 20 px panels: the mock's own structure (t1 shows a bordered panel inside the card) → accepted; sticky nav flagged = false positive), straggler at 375 ("off." alone) → wording note, flat-type-hierarchy at 375 (16/18/20 px, weight separates) → soft.
- Overlay was on a Playwright tab (no [Human] tab exists in this harness).

## What's working
1. "We filled in the usual answers" + per-field "Filled in: … because …" — exactly what admins who won't ask for help need.
2. Schedule + "The meetings" side by side; Confirm puts summary, pay and clash check together — nothing to remember from earlier steps.
3. Problems sit under their cause with icon + words; rail always says "Step N of 4".

## Priority issues and what was done
1. [P1] Short laptop 110%: fields under the footer while it says "All set". → **Acted on 08302597**: the schedule step's footer now names the plan ("All set: 4 meetings, Mon 23 Nov to Mon 14 Dec" / "พร้อมแล้ว: เรียน 4 ครั้ง ตั้งแต่ …"). The plan's "one scroll per task" and main-button-in-view still hold; mode cards stay full (collapsing them would leave the mock).
2. [P1] "2 things to fix" while only one is in view. → Kept by design and measured: after Next focus + the first problem's words are scrolled above the footer (probe-problem 14/14); the count tells there is more below. No summary box (UI/UX Pro Max: focus first invalid when there is no summary). Course cards carry no red edge: the words + warning picture carry it (colour never the only signal).
3. [P1] Late (past midnight) state silent. → **Fixed 08302597**: the reason, the marked time box and "1 thing to fix" show at once; unit test added.
4. [P2] 19 ungrouped room chips. → Not in this change: rooms come from the shared room list (SY1-3, PK1-4, EK1-3, Z1-8, Owner's room set); grouping by campus needs room→campus data. Logged for Relief as a follow-up question.
5. [P2] Mixed controls (Flexible row selects, count box). → The row selects are the interim KitBox boxes; they are swapped for Claude's P4-j TimeField/NumberField/SelectField once KIT_GATE passes them (claude/p4-kit-fields-1119).

## Persona red flags
- Admin first-timer: "Filled in: the first teacher who is free" picks Demo Teacher A, not Demo Admin A (admins who teach are skipped on purpose; line could say so). "Intensive (every day)" with Sat/Sun off.
- Thai admin on a ThinkPad 1366×657 at 110%: fold (issue 1, acted on); Thai Next wraps to 2 lines on phones (ถัดไป: / ค่าสอนและยืนยัน) — fits 48 px, readable.
- Keyboard user: date = two stops (box + Pick a date); 20 room radios by arrow keys; Add a day off disabled with its reason in the help line.

## Minor observations
- Confirm: summary labels small grey, values carry hierarchy.
- Past 06:00 meeting in "The meetings" is not flagged in the list (the time box is).
- Date box + "That is Monday, …" say the date twice (kept: the second line is the long form, and in Thai adds ค.ศ.).
- Done page heading still "Set up a new class"; one line + Add pupils; much empty canvas at 1440.

## Questions to consider
1. With the real catalogue (HKICO, POSN, Luau…), should course cards group by track like the mock's kickers?
2. Should the done screen become the class's first page (recap + Add pupils)?
3. Could "copy an existing class" replace most of steps 1–3 for a new term?
