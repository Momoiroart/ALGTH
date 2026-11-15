# P4 + P4·B class setup wizard: Impeccable critique + UI/UX Pro Max checklist (round 5)

Branch gpt/t1-p4-screen, fixes for Relief gate note docs/design-library/notes/gate-P4-5755dbf1.md (round 4 NEEDS WORK: L6 Thai date/time boxes, L8 phone Save, code items L1-L9). Mode: Operate (admin task flow). Design file: design.md "Lantern Isles", staff pine.
Targets: docs/plan/pictures/mock/w11-wizard.png (W: step 1, problem), docs/plan/pictures/mock/t1-wizard.png (T: rail, modes, steps 2-4, done). Both opened.
Evidence: shots-r5/ (pictures, each opened by GPT beside its mock), shots-r5/report.json (198 views measured: 10 sizes incl. 360 x TH/EN x 9 states + 3 new states at 1440/375/360), score-sheet.md (63 scored views, min 90, none under 90).
Capture: preview 5186 (dist build of the working files), demo admin, browser locale th-TH / en-GB, read-only stubs; Create never reaches the DB (stubbed), drafts cleared after. No data written.
Pictures: PC/tablet main = the window (sticky footer in place), `-full` = the whole page. Phone main = whole page stitched, `-view` = first screen.

## Critique (what is wrong first)
- (d) SHELL: the EN shell header takes 2 rows ("Sign out" alone) at 1280x609 and 1366x657 at 110%. That is Claude's shell, not my files. Those whole views stay blocked until Claude's shell fix lands; I score the P4 part alone and mark them SHELL in the sheet.
- (a) Phone: a long Next label wraps to 2 lines at a word gap: Thai "ถัดไป: ครูผู้สอน" / "ถัดไป: ค่าสอนและยืนยัน" and EN "Next: Pay & confirm" at 375/360 (button 50 px; Save stretches to match). TH step 3 at 360 (not a gate size) takes 3 lines, button 74 px (measured, no picture).
- (b) Thai plan-list times show "10:00 90 นาที" without "น." (the form boxes have it). Small, next round.
- (c) Phone `-view` pictures are taken at scroll top, so in the past-time state the marked field is below the fold there; the stitched picture shows it with its error under it.
- (f) Some phone `-view` pictures show a hover outline on a mode card left by the capture pointer (capture artefact, not in the app).
- On short laptops the schedule fields sit under the sticky footer until the page scrolls (one page scroll by design, V1); every `-full` picture shows the whole step.

## Relief fix list (gate-P4-5755dbf1)
| # | Fix | Status |
|---|---|---|
| L1 | pastTime worked out at render only | Fixed: bangkokClock() is read again inside Next and Create, so a page left open past the start time still stops. Test: ClassWizard.test.ts "Next reads the clock when pressed". |
| L2 | Reopening moved an untouched passed first day to TODAY, which could fail pastTime at once | Fixed: freshStartDay() moves it to today only when no meeting today has started, else to the next day. Test: classWizardModel.test.ts (09:00 keeps today, 11:00 moves to tomorrow). |
| L3 | pastTime marked the First day box | Fixed: only the Start time box (or the flexible slot time) is marked; the error sits under it (pasttime rows: invalid = SELECT#time only in 6/6). Test: ClassWizard.test.ts L3. |
| L4 | "Saved" showed even when nothing was saved | Fixed: saveWizardDraft returns true only when the browser kept it; otherwise the status line says it could not save, in the fix tone. Test: ClassWizard.test.ts "never says Saved when this computer could not keep it". |
| L5 | The Saved change was not spoken | Fixed: the save result is said in the aria-live status line (cw-status) until the setup changes. Screen-reader speech itself not checked. |
| L6 | TH date/time boxes followed the browser (11/16/2026, 10:00 AM) | Fixed: DateBox shows "16 พ.ย. 2569" / "16 Nov 2026" with a calendar button and the "That is ..." / ค.ศ. line; time is a 24-hour select, "10:00 น." in Thai. Re-scored at every size Relief failed (weekly 9 sizes, modes at 1440 / 375 / 1366x657z110). |
| L7 | noMeetingsWhy blamed the first-day box | Fixed: a 'late' cause from endsAfterMidnight(); the plan panel says the last meeting would end after midnight and points at the start time / length. Model test added. |
| L8 | Phone Save 44 px beside a 48 px main button | Fixed: Save is 48 px, icon only (its words stay for screen readers); 48x48 or 48x50 in every phone view. |
| L9 | A step-name piece wider than the button broke inside the word | Fixed: the main button grows to min-content (never narrower than its widest word), text-wrap balance; measured at 375 and 360, Save + Back + Next on one row inside the footer. |

## Plan match (PLAN_NOW P4 / P4·B)
- One rail, no drop-downs for course or campus, defaults, pay preview from SalaryRevision rules, summary before Create, one big "Add pupils": unchanged from round 4, still yes.
- Owner wish (15 Nov): one specific date (One day), a weekly repeat (Weekly, e.g. every Monday), and 2 meetings a day for 5 days (Intensive): all three shown in this round's pictures with Thai and English dates.
- In the Owner's order: T1 P4 after P3.

## UI/UX Pro Max checklist
| Rule | Result | Measure |
|---|---|---|
| color-contrast 4.5:1 | PASS | min 4.71 in 198/198 views, lowContrast 0 |
| touch-target-size 44 staff / 48 phone main row | PASS | small targets 0 in 198/198; phone Save 48 wide, 48-50 tall |
| readable-font-size | PASS | min font 14 px |
| horizontal-scroll | PASS | overflowX 0 in 198/198; footer scrollX 0 |
| scroll-behavior (no nested scroll) | PASS | inner scroll regions 0 in 198/198 |
| fixed-element-offset / focus-not-obscured | PASS | footer inside the card and not overlapping in 198/198; main button on top 198/198 |
| error-placement | PASS | past time: error under the Start time box only; footer count "1 thing to fix" |
| form-labels / input-helper-text | PASS | every date box has its label and the "That is ..." line |
| submit-feedback | PASS | save note (ok and fail tones) |
| i18n | PASS | all new strings in class-wizard.en.ts / class-wizard.th.ts; Thai date uses the Buddhist year with ค.ศ. beside it |
| line-height Thai >= 1.5 | PASS | phone main button 1.5 |
| focus-states / keyboard-nav | PASS (partial) | focus to the marked field on Next; the calendar button is a real button; a full Tab walk was not checked |
| reduced-motion | PASS (code) | unchanged from round 4 |

## Kit pieces used
OrbitalLoader, Skeleton, createMotion (stepIn) from @algorithmics/ui. The cw-* parts (incl. the new DateBox) are local to the wizard; they swap to Claude's P4 kit field pieces after that kit passes (Relief 12:56: one date field, not two). No kit copy made.

## Craft tool output
Not applicable (no image, video or sound asset in this job).

## Not checked
Real DB create; a real clash from live data; screen-reader speech; a person on a real touch phone; dark mode; a full keyboard Tab walk; the native calendar popup itself (the button opens the browser picker; not captured); e2e and pgTAP (Relief's); PC pictures of steps 1/3/4/done this round (only their footer changed; measured, round 4 pictures stand).
