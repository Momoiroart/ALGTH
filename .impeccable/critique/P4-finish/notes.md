# P4 finish — picture notes (written while opening each grid; scores filled after fixes)

Mocks: W = docs/plan/pictures/mock/w11-wizard.png (step 1, problem); T = docs/plan/pictures/mock/t1-wizard.png (steps 2-4, done). Both opened.

## Round A (capture after fold fixes, before batch-2 fixes)
- step1 en 3840tv / 1920 / 1440 (grid step1-en-win1): matches W structure (rail as card header, campus chips, 4 course cards with kicker pill, name + code fields, Save + status + big Next in the footer). 1440: Old look / Sign out of the shell header OK.
- step1 en 2560: DEFECT A1: wizard stretches ~1880 px; course cards 430 px wide with one short line each, rail cells 470 px; reads sparse vs the W card. Fix: cap the wizard width on very wide screens.

## FINAL pass (head 3a13cefa, shots/ from capture r2, grids/ from grids.py). Scores per view, written after opening.
Format: state lang size | mock | what is wrong (first) | score
- step1 en 3840tv | W | wizard capped 1480 px: ~25 px empty strip right of the card at 1920 CSS; else matches W (rail header, chips, 4 course cards, name+code, footer Save+status+Next) | 92
- step1 en 2560 | W | cap works: one 1480 px card, whole step in view, small type at 100% (2K) but not cramped | 91
- step1 en 1920 | W | same as 3840tv layout | 92
- step1 en 1440 | W | none material; card + rail + footer as W | 93
- step1 en 1366 | W | none material | 93
- step1 en 1366x657 | W | sub-lines + course hint off screen (by design); class name box under the footer until scroll | 91
- step1 en 1280x609 | W | as 1366x657; first course row fully above footer | 91
- step1 en 1536x753 | W | none material | 92
- step1 en 1366x657z110 | W | as 1366x657; first course row clears the footer | 91
- step1 en 768 | W | 2 course cards per row, first card above footer; long page | 92
- step1 en 390 | W | 2x2 rail, two-row footer keeps Save words + status; first card above footer | 92
- step1 en 375 | W | as 390; status wraps to 2 lines | 91
- step1 en full pages (grids step1-en-full1/2, 10 sizes): whole step 1 (campus, 4 courses, name + code with help lines, where pupils learn, footer) on one page scroll; no sidebar over content (pin fixed); 768 2-col cards; 390 long single column, footer at the end. No new defect.
- step1 th 3840tv | W | as EN; Thai legends/hints wrap clean, no clipped Thai | 92
- step1 th 2560 | W | 1480 cap, whole step in view; small at 100% | 91
- step1 th 1920 | W | as 3840tv | 92
- step1 th 1440 | W | none material | 93
- step1 th 1366 | W | none material | 92
- step1 th 1366x657 | W | sub-lines off screen by design; name box under footer until scroll | 91
- step1 th 1280x609 | W | first course row clears footer | 91
- step1 th 1536x753 | W | none material | 92
- step1 th 1366x657z110 | W | first course row clears footer | 91
- step1 th 768 | W | rail names wrap to 2 lines (คอร์สและ/สาขา, ค่าสอนและ/ยืนยัน) at word gaps | 91
- step1 th 390 | W | step 4 name wraps 2 lines in its cell; footer 2 rows OK | 91
- step1 th 375 | W | as 390 | 91

### Defect found in the opening pass (problem state) and fixed at f28e07c3
- problem en/th 1366x657z110 + 375 (grids problem-*-win1/phone): after Next on an empty step 1, "Pick a course." sat UNDER the sticky footer on short laptops and phones; only the footer line "2 things to fix" showed. Focus went to the first course card with no visible change. Also the group problem line had no warning picture (field lines had one).
- Fix f28e07c3: showProblems focuses the first problem; if its words are under the footer, the choice nearest the words takes focus and the words scroll into view (scroll-margin keeps clear of the footer). Group problem lines get the warning picture first.
- Proof: probe-problem.cjs, 7 sizes x TH/EN (375, 390, 768, 1280x609, 1366x657, 1366x657z110, 1440): focus in view AND first problem words in view above the footer = 14/14. Pictures shots/after-next-<lang>-<size>.png (window exactly as seen after Next; capture.cjs pictures scroll to the top first).
- Capture r3 re-run on f28e07c3 for the whole set; scores below for problem onward are from r3 grids.
## r3 grids (head f28e07c3)
- problem en 1440 | W | before Next: "Pick a course." under the course cards, "2 things to fix" in the footer; after Next (shots/after-next-en-1440) focus + words in view | 92
- problem en 1366x657z110 | W | window picture (scrolled to top) shows the cards only; after Next (after-next-en-1366x657z110) words above footer = fixed; course cards have no red edge (the words + footer count carry it, not colour) | 91
- problem en 375 | W | after Next: last course card + "Pick a course." above the 2-row footer (after-next-en-375) | 91
- problem en full (1440, z110, 375): problem line beside the course list, name box red edge + warning words; no overlap | -
- problem th 1440 / 1366x657z110 / 375 | W | as EN; Thai problem words "เลือกคอร์สก่อน" and "ยังต้องแก้อีก 2 อย่างก่อนไปต่อ" wrap at word gaps (375) | 92 / 91 / 91
- weekly en 3840tv | T | richer than T (4 modes incl. One day; meeting list beside the fields); length chips half under the footer in the window (scroll) | 92
- weekly en 2560 | T | whole step in view inside the 1480 cap; small type at 100% | 91
- weekly en 1920 | T | as 3840tv | 92
- weekly en 1440 | T | days of the week under the footer until scroll; mode cards + first day + count + meeting list in view | 91
- weekly en 1366 | T | as 1440 | 91
- weekly en 1366x657 / 1280x609 / z110 | T | window shows mode cards + footer only; fields below by one scroll (one scroll per task OK); "Intensive (every day)" wraps 2 lines at 1280 | 90
- weekly en 1536x753 | T | none material | 92
- weekly en 768 | T | 2x2 mode cards; long page | 91
- weekly en 390 / 375 | T | single column, 3-row footer (Save + status / Back + Next); status wraps 2 lines | 91
- weekly en full pages: first day + Pick a date, count with filled-in reason, day chips, start time (interim select box), length chips (90 usual ticked), days off with disabled Add until a date is picked, meeting list 4 rows; meeting list moves under the fields at 768/phones. No overlap | -
- weekly th 3840tv / 1920 | T | as EN; Thai dates in Buddhist year (23 พ.ย. 2569, help line adds ค.ศ. 2026) | 92
- weekly th 2560 | T | whole step in view in the 1480 cap | 91
- weekly th 1440 / 1366 | T | day chips / count help under the footer until scroll | 91
- weekly th 1366x657 / 1280x609 / z110 | T | mode cards + footer only in the window; mode titles wrap to 2 lines at 1280 and z110 | 90
- weekly th 1536x753 | T | none material | 92
- weekly th 768 | T | rail names wrap at word gaps; long page | 91
- weekly th 390 / 375 | T | footer status fits one line at 375 in Thai | 91
- weekly th full: DEFECT (copy) the day-off box placeholder and its button both read "เลือกวันที่" (EN: "Pick a day" box / "Pick a date" button). Fixed: TH placeholder now "ยังไม่ได้เลือกวันที่" (same words as HistoryDateField). Re-capture r4 + pixel diff to re-open every view that changed.
- oneday en 1440 | T | date + start time side by side, length chips, 1 meeting list; none material | 92
- oneday en 1366x657z110 | T | r3: DEFECT date box cut "23 Nov 20" (full picture) -> fixed 99d9415c, recheck on r4 | (r4)
- oneday en 375 | T | single column; Pick a date full width under the box | 91
- oneday th 1440 | T | as EN in Thai; none material | 92
- oneday th 1366x657z110 | T | r3: date box cut "23 พ.ย. 256" -> fixed 99d9415c, recheck on r4 | (r4)
- oneday th 375 | T | none material | 91

## r4 -> r7 (heads cf62d358, 08302597, bd6bdf54) — opened 20 Nov 00:05-00:40
- r4 dayoff-saved 375 full: DEFECT (regression from 99d9415c) day-off date box + Pick a date gone after Add a day off; probe-dayoff: field 0 px high at 375-1440 EN+TH. Fixed cf62d358 (plain wrap, phones keep kit stack); probe-dayoff 8/8.
- oneday en/th 1366x657z110 full (r4): whole date "23 Nov 2026" / "23 พ.ย. 2569" shows; Pick a date under the box. Fixed as planned.
- step1 en 1440 r3 vs r4 diff: opened both, same picture (anti-aliasing only).
- Weekly card darker edge in some phone/110% pictures = kit :hover under the capture pointer (probe-hover.cjs: HOVER on the card under the pointer, gone after mouse.move). Not a defect.
- Critique A (P1): late state silent, footer blank -> fixed 08302597 (problem shows at once). Fold at 110% -> footer names the plan.
- r6 weekly (08302597): footer plan words OK on laptops EN, but DEFECT: TH 1366x657z110 footer went to 2 rows (Back/Next pushed down, mode cards cut); 375 EN 4 lines, TH 390/375 3 lines. Fixed bd6bdf54: short words (count + first day) on laptops, plain ready words <=480 px. probe-foot.cjs 16/16 (step-2 footer never taller than step 3).
- late en/th 1440 + z110 + 375 full + th 375 (r6): reason in red with warning picture in The meetings, 22:00 time box red edge, footer "1 thing to fix" before Next. Matches T structure. | 92 / 91 / 91
- pasttime en 1440 + z110, th full (1440, z110, 375) (r6): time box marked, words under it, footer count; date box not marked. Past 06:00 row in The meetings not flagged (minor). | 92 / 91 / 91
- teacher en 3840tv/2560/1920/1440, th 1366/1366x657/1280x609/1536x753 (r6): teacher text cards + "Filled in: first teacher free", clash panel green beside, room chips. 4th card wraps alone to row 2 at 1366/1440 and names wrap inside cards ("Demo / Teacher Other") - not cut. 19 room chips ungrouped (critique P2, needs room->campus data). | 90-92 (1440 EN 90, 1366 TH 90, others 91-92)
- confirm en 1366/1366x657/1280x609/1536x753, th 3840tv/2560/1920/1440 (r6): summary rows with Change, pay estimate with total + confirmed rate, clash clear panel, Create class in view. Thai rows wrap clean. | 91-93
## r7 (head bd6bdf54) — capture re-run with the pinned 10:30 clock for pasttime and the sign-in carried size to size
- r7 first try stopped twice: (1) run at 00:30 Bangkok, so 06:00 today had not passed and Next went on (fix: page clock pinned to 10:30 for that state); (2) the pinned clock renewed the token and the next size started signed out (fix: storage state re-read after each size). Probes and the edge sizes then ran clean; full r7 = 234 views, 162 pictures, read RPCs only, 0 measured flags (min contrast 5.29, edge 3.37).
- weekly th 1366x657z110 (r7): footer one row again ("พร้อมแล้ว: เรียน 4 ครั้ง เริ่มจันทร์ 23 พ.ย."), mode cards whole. | 90
- weekly/oneday/intensive/flexible/dayoff-saved en+th 390/375 (r7): plain ready words, footer 2 rows as on other steps. | 91 (flexible 90)
- oneday th 1440/z110, intensive en 1440/z110, flexible th 1440/z110 (r7): plan words in the footer on one row. | 92 / 90
- dayoff-saved en full (1440, z110, 375) + th win (r7): day-off box + Pick a date + disabled Add + Mon 28 Dec tag; saved words. | 91
- teacher en+th all sizes (r7): as r6; Thai Next wraps 2 lines at 390/375 in its 48 px button (fits). | 90-92
- confirm en+th all sizes incl. full + phone (r7): summary, pay, clash, Create; Thai schedule lines wrap clean. | 91-93
- done en+th all sizes (r7): "Class created" + Add pupils primary + Open the class + Set up another class; all rail cells done; thin at wide sizes. | 90
- r6 -> r7 diff (changed-r7.txt, 147 pictures): step 2 states = the footer words (expected); elsewhere hover under the pointer (Change button, card edge, room chip), the done badge motion, and pasttime (pinned clock, date 20 Nov); r6/r7 crops opened for confirm 375, dayoff th 375, teacher th 768.
## r8 (head 46fb3cae) — kit P4-j fields in (Relief REQUEST 01:06)
- Gate b0ecf2fd merged in (115e0595). Start time + flexible rows = kit SelectField, counts = kit NumberField (- / +), The meetings = kit MeetingList (Day | Starts | Length). Interim KitBox gone.
- r8 first run: 108 views flagged reading text 14 px = the kit MeetingList column heads; set to body size in the wizard (46fb3cae); re-capture: 0 flags, contrast min 5.29, edge 3.37.
- weekly en 3840tv/2560/1920/1440, th 1366/1366x657/1280x609/1536x753, en 390/375 (r8): number box with - / +, meetings table under the count line, footer plan words; nothing cut. | as r7 (90-93)
- flexible en full 1440/z110/375 (r8): row selects with kit chevron; phone rows stack Day / Start time / Length then remove. | 90-92
- late th full 1440/z110/375 (r8): reason now ALSO under the 22:00 box (the cause) and in The meetings; footer "1 thing to fix". Critique A P1 item 3 closed further. | 92 / 91 / 91
- pasttime en 1440/z110 (r8): time box marked, words under it, meetings table shows the 06:00 row. | 92 / 91
- intensive th 1440/z110 (r8): count 5 with - / +, 10 meetings table. | 92 / 90
## r9 (head 40bcc7e0) — Relief gate 3fc9418e item 1 (phones: problem under the sticky footer)
- Fix: Next with a problem scrolls the marked box AND its words between the screen top and the footer and focuses the box (all steps, all sizes); with problems shown, the footer count is a 44 px underlined button doing the same.
- probe-step2problem.cjs: late + pasttime, Next + count button, 375 / 390 / 1366x657 110% / 1440, TH+EN = 32/32. probe-problem.cjs (step 1) 14/14.
- Capture: problem / late / pasttime pictured as seen after Next (no scroll to top); 390 added to the edge sizes so late / pasttime / dayoff-saved have 390 pictures.
- Opened the 12 phone views (problem, late, pasttime x 390/375 x EN/TH): box/choice + words above the footer, count underlined, Next in view. | 91 each
- r9: 240 views, 176 pictures, 0 flags, contrast min 5.29.
