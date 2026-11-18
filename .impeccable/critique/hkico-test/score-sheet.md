# HKICO full test (Set 6/7 shape): Claude self-score, round 3 (fixes 1-5)

**Synthetic, not live.** Every picture comes from Claude's capture-only harness. The harness renders the real
`PyStepsPlayer`, `LessonTopBar` and `RestrictedTestPlayer` with 20 invented questions in the shape of the restricted
payload. It has no login, backend, save or exam text. Relief's re-capture of the 28 views on 5176 is the live check.

- **Fixes:** Relief REVIEW 18 Nov 14:03 (gate 788729bb, round-3 visual NEEDS WORK), items 1-5.
- **Mock (pass mark):** `docs/plan/pictures/mock/t1-lesson.png` (desktop, tablet) and `docs/plan/pictures/mock/t1-lesson-phone.png` (phone).
- **Live (synthetic) pictures, all in `capture/r3/`:**
  - `<view>.png`: question 1, text choices, tall reference picture.
  - `<view>-q4.png`: question 4, five picture choices (at 768 the harness lands on Q20, see the note).
  - `<view>-gloss.png`: question 1 with a long Thai gloss on option E (N1 case, Set 7 shape).
  - `<view>-empty.png`: question 1 with no reference picture (R3 empty state).
  - `<view>-closed.png`: the closed card.
- **Numbers:** `capture/r3/measure.json`, `measure-q4.json`, `measure-gloss.json`, `measure-empty.json` (capture.mjs).
- **Scorer:** Claude. I opened the mock and every live picture in the rows below myself (18 Nov, 14:10-14:35).

## Measured (capture.mjs)

"Rows shown" = all 4 task rows (You have / Done when / How to check / You learn) end above the lowest of: the
viewport, every clip box, "More below" and the dock. "Cols" = distinct left edges of the choice cards.
"Picture" = the reference picture's width / its zone's width. "Dock rows" are counted by vertical centre.

| View | Rows shown (last / limit) | Row height | Cols q1 / gloss | Picture w / zone | Empty icon (px, centred) | Dock rows | "More below" | scrollW = vw |
|---|---|---|---|---|---|---|---|---|
| 1920x1080 TH | yes (751 / 989) | 30 | 2 / 2 | 471 / 505 | 32, yes | 1 | 0 | yes |
| 1920x1080 EN | yes (751 / 990) | 30 | 2 / 2 | 471 / 505 | 32, yes | 1 | 0 | yes |
| 1440x900 TH | yes (774 / 809) | 30 | 2 / 2 | 338 / 372 | not captured | 1 | 0 | yes |
| 1440x900 EN | yes (774 / 810) | 30 | 2 / 2 | 338 / 372 | not captured | 1 | 0 | yes |
| 1366x768 TH | yes (657 / 677; gloss 658 / 677) | 28 | 2 / 2 | 318 / 352 | 32, yes | 1 | 0 | yes |
| 1366x768 EN | yes (657 / 678) | 28 | 2 / 2 | 318 / 352 | 32, yes | 1 | 0 | yes |
| 768x1024 TH | stacked (task under the reference) | 30 | 2 / 2 | 560 / 704 | 32, yes | 1 | 1 (reference zone) | yes |
| 768x1024 EN | stacked | 30 | 2 / 2 | 560 / 704 | 32, yes | 1 | 1 | yes |
| 375x812 TH / EN | stacked | 64 (2 lines) | 1 | 317 / 343 | 32, yes | 2 (status over button) | q1 1, q4 0 | yes |
| 390x844 TH / EN | stacked | 64 (2 lines) | 1 | 332 / 358 | 32, yes | 2 | q1 1, q4 0 | yes |
| Closed 1440x900, 375x812 TH / EN | n/a | n/a | n/a | n/a | n/a | n/a | n/a | yes |

- **Thai spill** (`lf-phrase` runs outside their line): 0 on every view.
- **Stepper overlaps** with top-bar items: 0 on every view.
- **Small targets:** the 5 items under 44 px are the native 13 px radio dots inside the choice labels; each label (56 px high or more) is the target.
- **q4 desktop:** "Nested" lists `kit-zone-body`, which is the zone's own single scroller (the designed one), not a box inside it.
- **q4 desktop rows:** with five tall picture cards the task rows sit under "More below" (last 1287 / limit 749 at 1440). Choice A and B are in the first screen. This is the expected cost of picture choices; fix 1 named the text-choice view.
- **Closed views:** card present, Back 48 px high, no "Saved", no sideways scroll.

## Score sheet (one row per view; what is wrong first, then the score)

| # | View | Mock picture | Live picture (synthetic) | What is wrong | Score |
|---|---|---|---|---|---|
| 1 | 1920x1080 TH q1 | t1-lesson.png | r3/1920x1080-th.png | Task zone has empty paper under the 4 rows. The reference SVG has blank space on its right (synthetic art). Heading focus ring at load. | 93 |
| 2 | 1920x1080 EN q1 | t1-lesson.png | r3/1920x1080-en.png | Same as row 1. | 93 |
| 3 | 1440x900 TH q1 | t1-lesson.png | r3/1440x900-th.png | All 4 rows show (fix 1); the stage panel's lower half is empty paper under the guide note. Heading focus ring at load. | 92 |
| 4 | 1440x900 EN q1 | t1-lesson.png | r3/1440x900-en.png | Same as row 3. | 92 |
| 5 | 1366x768 TH q1 | t1-lesson.png | r3/1366x768-th.png | All 4 rows show, 20 px clear (fix 1). The rows are tight (28 px) for the Thai pill labels. The visible "Choose 1" line is hidden here (the legend still says it). | 90 |
| 6 | 1366x768 EN q1 | t1-lesson.png | r3/1366x768-en.png | Same as row 5. | 90 |
| 7 | 1920x1080 TH q4 | t1-lesson.png | r3/1920x1080-th-q4.png | Picture cards are tall, so C-E and the rows need a scroll ("More below" shows). | 91 |
| 8 | 1920x1080 EN q4 | t1-lesson.png | r3/1920x1080-en-q4.png | Same as row 7. | 91 |
| 9 | 1440x900 TH q4 | t1-lesson.png | r3/1440x900-th-q4.png | A and B in the first screen; C-E and the rows below "More below". | 90 |
| 10 | 1440x900 EN q4 | t1-lesson.png | r3/1440x900-en-q4.png | Same as row 9. | 90 |
| 11 | 1366x768 TH q4 | t1-lesson.png | r3/1366x768-th-q4.png | Same as row 9; now 2 columns (was 1 in round 2). | 90 |
| 12 | 1366x768 EN q4 | t1-lesson.png | r3/1366x768-en-q4.png | Same as row 11. | 90 |
| 13 | 1920x1080 TH gloss (Set 7 N1) | t1-lesson.png | r3/1920x1080-th-gloss.png | Two columns kept; E spans the row with its gloss on one line. Nothing else material. | 93 |
| 14 | 1920x1080 EN gloss | t1-lesson.png | r3/1920x1080-en-gloss.png | Same as row 13. | 93 |
| 15 | 1440x900 TH gloss | t1-lesson.png | r3/1440x900-th-gloss.png | Two columns kept, E spans; rows all show. | 92 |
| 16 | 1440x900 EN gloss | t1-lesson.png | r3/1440x900-en-gloss.png | Same as row 15. | 92 |
| 17 | 1366x768 TH gloss | t1-lesson.png | r3/1366x768-th-gloss.png | Two columns kept, E spans; rows show (658 / 677). Rows tight, as row 5. | 90 |
| 18 | 1366x768 EN gloss | t1-lesson.png | r3/1366x768-en-gloss.png | Same as row 17. | 90 |
| 19 | 768x1024 TH q1 / gloss | t1-lesson-phone.png | r3/768x1024-th.png, -th-gloss.png | Stacks like the mock, reference first, so the question starts under the fold of the reference. Footer one row, note left, button right (fix 5). Two choice columns, E spans. | 91 |
| 20 | 768x1024 EN q1 / gloss | t1-lesson-phone.png | r3/768x1024-en.png, -en-gloss.png | Same as row 19. | 91 |
| 21 | 768x1024 TH q4 (lands on Q20) | t1-lesson-phone.png | r3/768x1024-th-q4.png | Shows Q20 ("Review my test") because STEP=4 clicks the 4th visible node here. Footer one row with Back, note and Review. Picture choices are 1 column at this width. | 90 |
| 22 | 768x1024 EN q4 (Q20) | t1-lesson-phone.png | r3/768x1024-en-q4.png | Same as row 21. | 90 |
| 23 | 375x812 TH q1 / q4 | t1-lesson-phone.png | r3/375x812-th.png, -th-q4.png | Question sits below the reference, as in the phone mock. Footer: status over the buttons (by design). | 91 |
| 24 | 375x812 EN q1 / q4 | t1-lesson-phone.png | r3/375x812-en.png, -en-q4.png | Same as row 23. | 91 |
| 25 | 390x844 TH q1 / q4 | t1-lesson-phone.png | r3/390x844-th.png, -th-q4.png | Same as row 23. | 91 |
| 26 | 390x844 EN q1 / q4 | t1-lesson-phone.png | r3/390x844-en.png, -en-q4.png | Same as row 23. | 91 |
| 27 | 1920x1080 TH empty | t1-lesson.png | r3/1920x1080-th-empty.png | Icon 32 px centred over the new line ("no printed script or scene"), true at every size (fix 4). The reference zone is mostly empty paper, which is the point of the state. | 92 |
| 28 | 1920x1080 EN empty | t1-lesson.png | r3/1920x1080-en-empty.png | Same as row 27. | 92 |
| 29 | 1366x768 TH empty | t1-lesson.png | r3/1366x768-th-empty.png | Same as row 27; rows show. | 91 |
| 30 | 1366x768 EN empty | t1-lesson.png | r3/1366x768-en-empty.png | Same as row 29. | 91 |
| 31 | 768x1024 TH empty | t1-lesson-phone.png | r3/768x1024-th-empty.png | Short empty card, icon centred. The last task row runs under the fixed dock (982 / 959) until the page scrolls. | 90 |
| 32 | 768x1024 EN empty | t1-lesson-phone.png | r3/768x1024-en-empty.png | Same as row 31. | 90 |
| 33 | 375x812 TH empty | t1-lesson-phone.png | r3/375x812-th-empty.png | Icon centred above the text, present in TH (fix 4: it was missing). | 92 |
| 34 | 375x812 EN empty | t1-lesson-phone.png | r3/375x812-en-empty.png | Icon centred and 32 px (fix 4: it was tiny and left). | 92 |
| 35 | 390x844 TH empty | t1-lesson-phone.png | r3/390x844-th-empty.png | Same as row 33. | 92 |
| 36 | 390x844 EN empty | t1-lesson-phone.png | r3/390x844-en-empty.png | Same as row 34. | 92 |
| 37 | Closed 1440x900 TH | t1-lesson.png (card on paper) | r3/1440x900-th-closed.png | Card sits high with empty page under it. Unchanged this round. | 92 |
| 38 | Closed 1440x900 EN | same | r3/1440x900-en-closed.png | Same as row 37. | 92 |
| 39 | Closed 375x812 TH | t1-lesson-phone.png | r3/375x812-th-closed.png | Three whole Thai phrases. Nothing material. | 93 |
| 40 | Closed 375x812 EN | same | r3/375x812-en-closed.png | Nothing material. | 93 |

No row is under 90. Not captured this round: 1440x900 empty (the empty state is the same rule as at 1366 and 1920).

## Fixes 1-5: what changed and how it is measured

1. **Compact rows (1366, 1440):** the 4 task rows are one-line pills (`max-content` label + text) and the card's own
   "not marked, no points" note is gone; the dock line and the How to check row still say it. At 1366 a short-height
   block tightens spacing and hides the visible "Choose 1" line (the legend keeps it). Measured: all rows shown at
   1920, 1440 and 1366, TH and EN.
2. **N1, Thai two columns:** a full test pairs its cards on the English text, so the Thai gloss no longer drops the set
   to one column; an odd last card spans the row. Measured: 2 columns at 1920, 1440, 1366 and 768 in TH with the gloss.
3. **R3 picture:** the reference picture fills its column's width (aspect kept, top-aligned, max 70 dvh), with the
   description below. Measured: 471 / 505, 338 / 372, 318 / 352 (the rest is the zone's padding).
4. **Empty state:** new wording with no "beside it"; the icon is a fixed 32 px and centred above the text at every size,
   TH and EN. Measured: centred = yes on all 10 captured views.
5. **768 footer:** one row, note left, button right. Measured: dock rows = 1 at 768 TH and EN.

## Still open (honest)

- **Synthetic only.** Real Set 6/7 pictures, option pictures and prompt lengths are not checked here; Relief's 28-view re-capture on 5176 is the live check.
- Heading focus ring at load on every question (kept for keyboard and screen-reader users; unchanged).
- q4 desktop: picture choices C-E and the task rows sit below "More below".
- 768 q4 capture lands on Q20 (harness quirk); picture choices are 1 column at 768.
- Phone task rows wrap to 2 lines (64 px); fix 1 named 1366 and 1440 only.

## Round 4 F1: focus not obscured by the fixed dock (Relief 18 Nov 16:20)

What was wrong (written first): below 1280 a keyboard-focused choice card could end under the fixed dock (Relief: Set 6 Q1 EN 768x1024 choice E, Set 7 Q1 EN 390x844 choice B). The cause: `showCard` scrolls the card's `li` into view with `block: 'nearest'`, and nothing reserved the dock's height under it.
Fix: below 1280 only, in a full test, each choice card (and its input) keeps `scroll-margin-bottom: var(--kit-dock-h) + 12px`, where `--kit-dock-h` is the dock's measured height (LessonWorkspace). The card's top margin matches the input's. No layout change.

Check: `capture/focus.mjs` on the synthetic harness. Tab into the choices from the top of the page, ArrowDown A to E, then Shift+Tab back in from the dock; 800 ms settle after each move; card bottom <= dock top, and the points at the input centre and at the card's bottom edge both hit the card.

| View | Mock | Live picture | What is wrong | Focus moves | Min clear | Score |
|---|---|---|---|---|---|---|
| 768x1024 TH q1 text | t1-lesson-phone.png | capture/r4/768x1024-th-q1-focus-last.png | nothing new | 6/6 clear | 347 px | 91 |
| 768x1024 EN q1 text | t1-lesson-phone.png | capture/r4/768x1024-en-q1-focus-last.png | nothing new | 6/6 | 347 px | 91 |
| 768x1024 TH q4 pictures | t1-lesson-phone.png | capture/r4/768x1024-th-q4-focus-last.png | picture choices 1 column (open, earlier) | 6/6 | 12 px | 90 |
| 768x1024 EN q4 pictures | t1-lesson-phone.png | capture/r4/768x1024-en-q4-focus-last.png | as above | 6/6 | 12 px | 90 |
| 390x844 TH q1 | t1-lesson-phone.png | capture/r4/390x844-th-q1-focus-last.png | nothing new | 6/6 | 121 px | 91 |
| 390x844 EN q1 | t1-lesson-phone.png | capture/r4/390x844-en-q1-focus-last.png | nothing new | 6/6 | 121 px | 91 |
| 390x844 TH q4 | t1-lesson-phone.png | capture/r4/390x844-th-q4-focus-last.png | nothing new | 6/6 | 12 px | 91 |
| 390x844 EN q4 | t1-lesson-phone.png | capture/r4/390x844-en-q4-focus-last.png | nothing new | 6/6 | 12 px | 91 |
| 375x812 TH q1 | t1-lesson-phone.png | capture/r4/375x812-th-q1-focus-last.png | nothing new | 6/6 | 105 px | 91 |
| 375x812 EN q1 | t1-lesson-phone.png | capture/r4/375x812-en-q1-focus-last.png | nothing new | 6/6 | 105 px | 91 |
| 375x812 TH q4 | t1-lesson-phone.png | capture/r4/375x812-th-q4-focus-last.png | nothing new | 6/6 | 12 px | 91 |
| 375x812 EN q4 | t1-lesson-phone.png | capture/r4/375x812-en-q4-focus-last.png | nothing new | 6/6 | 12 px | 91 |

- Thai gloss (`?gloss=1`, q1, the long option E) at 768/390/375 TH and EN: 6/6 clear on each view, min clear 76 px (capture/r4/gloss/).
- The check catches the defect: with the margin switched off (`BASELINE=1`, capture/r4probe/, not committed) 12 moves fail on q4 at every size (card bottom 66 to 113 px under the dock top, bottom edge hits the dock).
- No layout change: the static 768/390/375 TH+EN captures (capture/r4/static/measure.json) match round 3's zone bottoms, rows, first choice, dock and page size exactly.
- Not checked here: the real Set 6/7 content on 5176 (Relief's live re-check).
