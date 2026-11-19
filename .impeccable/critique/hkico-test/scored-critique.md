# Impeccable critique: HKICO full test, scored mode (Claude self-review)

**Synthetic, not live.** It is based on the 60 pictures in `capture/scored/` (see `scored-score-sheet.md`) and on the code at
d0939ecb. Mode: Operate (a child doing a timed-feeling task); design file `design.md` "Lantern Isles".

## What works
- **The lock is said in three places at once.** The card shows the mark (cross or tick), the dock chip says it in words
  ("Not right. This answer is locked." / "ไม่ถูก คำตอบข้อนี้ล็อกแล้ว") and Pong's line moves on ("That one is locked. On
  to the next one!"). A wrong answer never names the right choice, and Pong never invites a retry.
- **The child is told before they click.** The dock hint "Check or Next locks your answer." /
  "พอกดตรวจหรือไปข้อถัดไป คำตอบจะล็อกทันที" sits beside the buttons on every open question, and the stage note says how
  marking works. No surprise lock.
- **The last page leads with the score.** "6/20 questions right" in a large figure, the best round under it, then one mark per
  question (right / wrong / blank) that opens that question read-only. This replaces Pong alone in the middle of the
  page (the Owner's ask, "Show the score not just Pong standing the middle").
- **Try it** sits under the reference picture with a plain line ("Try out this topic with blocks. Nothing you build here is
  marked or saved.") and a secondary button, so it never competes with the answer.
- **Same workspace as every lesson:** stepper, Code | Task | Pong zones, card corners, tokens. Thai reads naturally.

## Problems, by priority
1. **P2, phone EN open dock is 3 rows (147 px, 17-18%).** The hint takes its own row, then Check, then Next. It still
   fits and nothing hides, but it eats reading room. Option: drop the hint under 400 px once the child has seen it, or
   put the hint in the task card on phones. Left for Relief's call.
2. **P3, 1366 EN right-answer chip wraps** to 2 lines (dock 80 px). Controls stay on one row.
3. **P3, 768 done page:** the stage under the score card has no side gutter.
4. **P3, wider than 1600 px on a normal lesson's done page** may show the same stage-over-card overlap I fixed for the
   test page. Not checked.

## Anti-patterns checked
- No colour-only meaning: every mark has an icon and words.
- No raw hex in the new CSS (tokens only); no new font; no new motion.
- No hidden key: the client never knows the right choice (the server marks it), and nothing in the bundle names one.

## Score
Lowest view 90, most views 92-93 (rows in `scored-score-sheet.md`). Code checks: tsc 0, focused vitest 107/107, build 0.

## Round 2 (Relief REVIEW 19 Nov 06:54 fixes 1-8; pictures `capture/shots-r2/`)

### What works
- **"Not marked" is said in words and an icon everywhere**, never colour alone: the score page chip "Question 8 / Not marked"
  (ข้อที่ 8 / ไม่ตรวจ) with a slashed circle and an ink edge, the dock "Locked. This question is not marked, so it does not
  count." and Pong's plain locked line with no right/wrong card. The total counts marked questions only (4/18 in the
  synthetic 20-question set; Set 7 = 14).
- **A closed test says so plainly** in the dock and on Pong's card ("This test is closed now, so no more answers can be
  marked. Go back to your class."), with a lock icon; nothing stays stuck on "press once more".
- **The score page now reads as one calm board:** desert stage on the same row as the card, no stray sky band or grass line,
  four chips a row from 1024 to 1599, and the main button in the first screen at 1366x768 and on phones.

### Problems, by priority
1. **P3, closed line is long in English:** 3 lines in the dock at 1366 and 1440 (104 px). It fits on one control row. A
   shorter EN line ("This test is closed. Go back to your class.") would save a line; the copy came from the fix list, so I
   leave it for Relief's call.
2. **P3, 1920 score page:** much empty paper under both columns (short content on a tall screen). No content to add without
   inventing.
3. **P3, phone sticky bar** covers half a chip row while scrolling; it clears at the end. Standard bottom-bar behaviour.
4. **Not checked:** a normal lesson's done page at 1600+ (needs the demo DB).

### Anti-patterns checked
- Tokens only (layout test "uses tokens only for colour" passes); no new font, motion or hover-only action.
- Sticky bar has a solid surface and a border, so chips never show through text.

### Score
Lowest view 90 (EN closed dock at 1366/1440), most 92-94 (`scored-score-sheet.md`, round 2). Code checks: tsc 0, build 0,
focused vitest 7 files 173/174 with 1 load timeout, rerun alone 70/70; after the last CSS change 3 files 61/61.

## Round 4 (Relief REVIEW 19 Nov 11:53 items 1-4, 12:17 items 5-7; pictures `capture/shots-r5`, `shots`, `shots-r6`)

Mode: Operate. Target: `platform/courses/posn/src/PyStepsPlayer.tsx` + `pysteps.css`, `lesson-rework.css`, `trace.css`,
`blocks/blocks.css`, `packages/ui` lesson shell. 118 views opened (rows in `scored-score-sheet.md` round 4). Detector:
`impeccable detect` on the five CSS files = 6 findings, **0 on lines this branch added** (all older: raw hex in
blocks.css lines 152-195, radius 8/12 px, and the kit stepper's elastic easing, which design.md asks for).

### Design health (Nielsen, 0-4)
| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 4 | Lock, mark and score said in card, dock, Pong and overview chips at once. |
| 2 | Match with the real world | 4 | "Question 3", "Not marked", "Start a new round"; Thai reads as a teacher's Thai. |
| 3 | User control and freedom | 3 | Back one step, Close on Try it; a locked answer cannot be undone (the test rule). |
| 4 | Consistency and standards | 4 | Same workspace, stepper, dock and card style as every lesson. |
| 5 | Error prevention | 4 | Lock hint before the click; closed and not-ready cards stop cleanly. |
| 6 | Recognition rather than recall | 4 | Overview chips under Pong show every answer's state from 1600x1000. |
| 7 | Flexibility and efficiency | 3 | Chips jump to a question; no keyboard shortcut for Next (not asked for). |
| 8 | Aesthetic and minimalist design | 3 | Wide screens filled; 2560 and the score/done pages still leave paper below. |
| 9 | Error recovery | 4 | Lost reply keeps the pick; closed test says why and where to go. |
| 10 | Help and documentation | 3 | Do / You have / Done when / Check rows on every question; no separate help. |
| | **Total** | **36/40** | |

### What works
- **Wide screens no longer look empty.** From 1600x1000 Try it opens in place under the question picture and Pong's panel
  carries the overview chips, so the left and right zones both work for the child instead of holding blank paper.
- **The top bar decides by measuring, not by guessing a width.** At 1440 TH the six pills fold to counts; at 1600 and up the
  names show; on phones the row scrolls inside its cell. Nothing in the bar is cut at any of the 8 sizes.
- **The done page reads left to right:** recap cards, then the stage, from 1600; the stage never covers a card.
- **Small fixes that read as care:** purple radio dots, even chip rows, the cast whole at 1366, phone sandbox buttons on one row.

### Problems, by priority
1. **P3, 2560 at 100%:** text and controls are px-sized, so on a 2560 monitor everything is small and content fills the top
   ~40% (score, done, closed). Not a defect against the mock (it has no 2560 frame); a 2560 type step would be a new ask.
2. **P3, focus box on the step heading in pictures:** a 3 px ink ring round "Question 1" / "You did it!" shows when the
   page loads with focus there (harness). Measured: a mouse click on Next gives no ring; Enter does (kit `lesson-flow.css`
   by design). Left as is.
3. **P3, 1920 Q3 with a tall picture:** the inline Try it sits under "More below"; it is one scroll away.
4. **P3, 1366/1440 EN not-marked dock line** takes 2 lines (dock stays one row).
5. **Not checked:** a real lesson's done page with real hint text (the harness card "Rule and example" is empty), and a real
   not-ready card picture (the harness has no not-ready state; the closed card was scored).

### Persona red flags
- **Grade 5 pupil, Thai, school laptop 1366x768:** sees the question, five choices, the lock hint and Next in the first
  screen; Try it is a button. No red flag.
- **Pupil on a 2560 home monitor:** small text (P3 1). Readable, not comfortable.
- **Keyboard-only pupil:** ring on the heading after each Next, as intended; Try it inline is reached by Tab after the
  picture. Not walked end to end with a keyboard in a browser.

Questions skipped: this critique feeds Relief's gate; the open calls (2560 type step) are listed for Relief and the Owner.

## Round 5 (19 Nov 17:00): Relief REVIEW 15:34 D1-D7, all 10 sizes

Pictures: `capture/shots-r8` (2560, 1920, 1600x1000, 1440, 1366, 768, 390, 375, 360, TV = 1920 at scale 2), TH and EN,
every one opened by me through contact sheets, with full-size crops of the 1600 overview panel and the Q8 stage.

| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 4 | Phone bar now stays at the top (D5); overview chips all in view at 1600 (D1); score card fills the screen (D4). |
| 2 | Match with the real world | 4 | Unchanged: Thai phrases, "Not right / locked", score as questions right. |
| 3 | User control and freedom | 3 | Unchanged: Back, Next question, Try it with Close. |
| 4 | Consistency and standards | 4 | One "More below" band in every zone and the stage foot (D2). |
| 5 | Error prevention | 4 | "More below" never covers Run or a choice any more (overlaps 0). |
| 6 | Recognition rather than recall | 4 | Overview chips one line each in Thai. |
| 7 | Flexibility and efficiency | 3 | 2560 type step (D3); TV unchanged by design. |
| 8 | Aesthetic and minimalist design | 4 | Wide screens fill: score page and done page run to the foot, review cards 19rem+ from 1440 (D6). |
| 9 | Error recovery | 3 | Unchanged. |
| 10 | Help and documentation | 3 | Unchanged. |
| | **Total** | **36/40** | Up from round 4 on 1, 5 and 8; 2560 at 100% no longer reads small. |

### Problems left, by priority
1. **P3, 1366 done page:** review cards 192 px, Thai lines short. Outside D6's 1440-1920 range; left as is so the thought
   box stays in the first screen. Named in the HANDOFF for Relief's call.
2. **P3, 1920/2560 question view:** some paper still free under the "You have" table (a fifth to a quarter of the centre
   column). The 2560 choices now take 10% of the height; 1920 kept its sizes (Relief 15:47).
3. **P3, 768 done page:** the stage sits below the fold (page 1361/1024), as in round 4.
4. **P3, 360 EN Q2/Q8:** the reference card's head starts above the zone's top after focus moves; one scroll shows it.
5. **P3, 2560 Try it opened and closed card:** Blockly labels and the stop card stay small (px sizes; a stop page).
6. **Not checked:** the 5176 live walk, the staff password page on 5176 (D7 probed on 5188 by injection), keyboard end to end.

### Persona red flags
- **Grade 5 pupil, Thai, 1600x1000 laptop:** sees all 20 chips under Pong; nothing hides behind a fade. No red flag.
- **Pupil on a phone:** the bar with Back and the save tick stays in reach after Check. No red flag.
- **Pupil on a 2560 monitor:** type a quarter larger; readable at arm's length.

## Round 6 (19 Nov 19:40): Relief REVIEW 18:07 D2b, D6, D8, M1-M3, all 10 sizes

Pictures: `capture/shots-r10` (2560, 1920, 1600x1000, 1440, 1366, 768, 390, 375, 360x800, TV = 1920 at scale 2), TH and EN,
every one opened by me through contact sheets, full size where something looked off (768 done page, 1440 done heading
old and new, 2560 and TV score stages).

| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 4 | The stage says busy until its veil has gone (M2); placed headers clear the sticky bar (M1). |
| 2 | Match with the real world | 4 | Unchanged. |
| 3 | User control and freedom | 3 | Unchanged: Back, Next question, Try it with Close. |
| 4 | Consistency and standards | 4 | Run row sits in the zone foot, level with the task dock, like every other zone action (D2b). |
| 5 | Error prevention | 4 | Run never cut (100% in view at 1600, 1920, 2560, TV); a new question on a phone starts at its top. |
| 6 | Recognition rather than recall | 4 | Unchanged. |
| 7 | Flexibility and efficiency | 3 | Unchanged. |
| 8 | Aesthetic and minimalist design | 4 | Done page: stage a third below 1600, 3:4 and framed at 1920 (D6, D8); stop card centred (M3); a big flat desert now fills its stage. |
| 9 | Error recovery | 3 | Unchanged. |
| 10 | Help and documentation | 3 | Unchanged. |
| | **Total** | **36/40** | Same total; the round 5 P3s at 1366 done and 360 EN Q2/Q8 are fixed. |

### Problems left, by priority
1. **P3, 2560 score page:** about a sixth of the card free under the chips (chip rows capped at 10% of the height).
2. **P3, 2560 done page:** the 3:4 stage ends above the cards' foot (by D8: the stage no longer stretches).
3. **P3, Q8 picture choices at 1600-2560:** C/D sit under "More below" until scrolled (the band says so).
4. **P3, 768:** done stage below the fold; closed card near the top (centring starts at 1024x700).
5. **Headless note:** the 3D desert on the 2560/TV score stage measured Lite in headless Chrome and went flat; on a real
   GPU it may stay 3D. Both looks were opened.
6. **Not checked:** the 5176 live walk, Set 7 summary on 5176 (M2 checked on 5188), keyboard end to end.

### Persona red flags
- **Grade 5 pupil, 1600x1000 laptop, Try it open:** Run is in the zone foot beside the task's buttons. No red flag.
- **Pupil on a 360 phone pressing Next:** the next question opens at its picture, nothing under the bar. No red flag.
- **Pupil on a slow school laptop (flat desert):** Pong stands big on his path, not a speck at the edge. No red flag.

## Round 7 (19 Nov 22:34): Relief REVIEW 22:15 D9 + R1
- D9 fixes a contradiction (heuristic: consistency, error prevention): the closed page now says one thing everywhere. Copy is plain, child-level; Thai written as a Thai teacher would say it, not translated word for word.
- R1 fixes recognition (a hidden step with no affordance): the fade shows there is more, the useful pill is always in view, swipe and Tab reach every pill (44 px). Remaining: on 360-375 two done pills are off to the left behind the fade; acceptable on the done page (all ticked).
- Detector: not rerun (CSS mask + copy only; no new colours, sizes or motion).
