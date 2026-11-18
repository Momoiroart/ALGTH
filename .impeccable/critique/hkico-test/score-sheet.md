# HKICO full test (Set 6/7 shape): Claude self-score after R1-R4

**Synthetic, not live.** Every picture comes from Claude's capture-only harness (`capture/harness/`). The harness renders
the real `PyStepsPlayer`, `LessonTopBar` and `RestrictedTestPlayer` with 20 invented questions in the shape of the
restricted payload. It has no login, backend, save or exam text. Relief's re-gate on 5176 is the live check.

- **Fixes:** Relief REVIEW 18 Nov 12:48, NEEDS WORK on e06939ff, items R1-R4.
- **Mock (pass mark):** `docs/plan/pictures/mock/t1-lesson.png` for desktop and tablet; `docs/plan/pictures/mock/t1-lesson-phone.png` for phone.
- **Live (synthetic) pictures:** `capture/shots/<view>.png` is question 1 (text choices).
- `capture/shots/<view>-q4.png` is question 4 (5 picture choices).
- `<view>-closed.png` is the closed card.
- **Numbers:** `capture/shots/measure.json` holds question 1 and `measure-q4.json` holds question 4.
- **Scorer:** Claude. I opened the mock and the live picture for every row myself (18 Nov, 13:20-13:40).

## Measured (capture.mjs, every view)

"First choice" is the top of choice A. Its limit is the lowest of these: the viewport bottom, every clip box above it,
"More below" and the dock. "Nested" means boxes inside the task zone that scroll on their own; the zone body is the
only scroller. "Zone bottoms" are the bottom edges of the reference, task and stage panels.

| View | First choice top / limit (q1, q4) | Nested | Dock rows | Thai spill | Picture choices loaded | Zone bottoms | scrollW = vw |
|---|---|---|---|---|---|---|---|
| 1920x1080 TH | 402 / 929, 402 / 929 | none | 1 | 0 | 5/5 | 1064, 1064, 1064 | yes |
| 1920x1080 EN | 402 / 990, 402 / 990 | none | 1 | 0 | 5/5 | 1064, 1064, 1064 | yes |
| 1440x900 TH | 461 / 749, same | none | 1 | 0 | 5/5 | 884, 884, 884 | yes |
| 1440x900 EN | 461 / 750, same | none | 1 | 0 | 5/5 | 884, 884, 884 | yes |
| 1366x768 TH | 413 / 617, same | none | 1 | 0 | 5/5 | 752, 752, 752 | yes |
| 1366x768 EN | 413 / 618, same | none | 1 | 0 | 5/5 | 752, 752, 752 | yes |
| 768x1024 TH / EN | 1050 / 924 (stacked, reference first) | none | 2 | 0 | 5/5 | stacked | yes |
| 375x812 TH / EN | q1 1083; q4 945 / 971 (stacked) | none | 2 (q4 TH reads 3: see note) | 0 | 5/5 | stacked | yes |
| 390x844 TH / EN | q1 1102; q4 956 / 982 (stacked) | none | 2 | 0 | 5/5 | stacked | yes |
| Closed 1440x900, 375x812 TH / EN | n/a | n/a | n/a | n/a | n/a | n/a | yes |

**Closed views:** the card is present, Back is 48 px high and there is no "Saved".

**Prompt in view at question 4:**
- 92 of 92 px at 1920.
- 151 of 151 px at 1440 and 1366.

**R2, dock rows:**
- The script counts distinct tops in 12 px buckets.
- At 375 TH q4 it reads 3. The picture shows the same footer as every other phone view (status line over the Back and Next buttons), so the 3 is the bucket rounding the buttons' 1-2 px offset.
- Dock height is 91-92 px on every phone view (q1 and q4).

**Small targets:** the 5 items under 44 px are the native radio dots inside the choice labels. Each label is the target.

## Score sheet (one row per view; what is wrong first, then the score)

| # | View | Mock picture | Live picture (synthetic) | What is wrong | Score |
|---|---|---|---|---|---|
| 1 | 1920x1080 TH q1 | t1-lesson.png | shots/1920x1080-th.png | The heading has a dark focus ring at load (it gets programmatic focus). The reference panel is full height but has empty paper under the picture. The task labels are flat one-line rows, while the mock has coloured boxed rows. | 92 |
| 2 | 1920x1080 EN q1 | t1-lesson.png | shots/1920x1080-en.png | Same as row 1. | 92 |
| 3 | 1440x900 TH q1 | t1-lesson.png | shots/1440x900-th.png | Focus ring on the heading at load. All 5 choices are in the first screen. The stage panel is full height, but its lower half is empty paper under the guide note. | 92 |
| 4 | 1440x900 EN q1 | t1-lesson.png | shots/1440x900-en.png | Same as row 3. | 92 |
| 5 | 1366x768 TH q1 | t1-lesson.png | shots/1366x768-th.png | The chip is hidden on this short screen (it shows at 1440 and 1920). Choices A-C are in view; D fades under "More below" and E needs a scroll. Focus ring on the heading at load. | 90 |
| 6 | 1366x768 EN q1 | t1-lesson.png | shots/1366x768-en.png | Same as row 5. | 90 |
| 7 | 1920x1080 TH q4 | t1-lesson.png | shots/1920x1080-th-q4.png | The picture cards are tall and the picture sits in the middle of each card. There is empty space under the reference picture. | 91 |
| 8 | 1920x1080 EN q4 | t1-lesson.png | shots/1920x1080-en-q4.png | Same as row 7. All 5 pictures load (Set 7 EN showed empty edges before). | 91 |
| 9 | 1440x900 TH q4 | t1-lesson.png | shots/1440x900-th-q4.png | The first row of picture cards is in view; the second row needs a scroll. | 90 |
| 10 | 1440x900 EN q4 | t1-lesson.png | shots/1440x900-en-q4.png | Same as row 9. | 90 |
| 11 | 1366x768 TH q4 | t1-lesson.png | shots/1366x768-th-q4.png | Choices go to 1 column at this width, so D and E are below "More below". The Thai picture words no longer split mid-word. | 90 |
| 12 | 1366x768 EN q4 | t1-lesson.png | shots/1366x768-en-q4.png | Same as row 11. | 90 |
| 13 | 768x1024 TH q1/q4 | t1-lesson-phone.png | shots/768x1024-th.png, -th-q4.png | It stacks like the mock: picture first, then the task, so the choices are below the fold. The heading's dark focus ring is very visible here. | 90 |
| 14 | 768x1024 EN q1/q4 | t1-lesson-phone.png | shots/768x1024-en.png, -en-q4.png | Same as row 13. | 90 |
| 15 | 375x812 TH q1/q4 | t1-lesson-phone.png | shots/375x812-th.png, -th-q4.png, -th-q4-choices.png | The task starts under the picture, as in the mock. The footer is the status line over Back and Next, as at 390. The Thai choice words fit on one line. | 91 |
| 16 | 375x812 EN q1/q4 | t1-lesson-phone.png | shots/375x812-en.png, -en-q4.png | Same footer as row 15 (it was stacked only here before). The heading ring shows at the zone's foot. | 91 |
| 17 | 390x844 TH q1/q4 | t1-lesson-phone.png | shots/390x844-th.png, -th-q4.png | Same as row 15. | 91 |
| 18 | 390x844 EN q1/q4 | t1-lesson-phone.png | shots/390x844-en.png, -en-q4.png | Same as row 15. | 91 |
| 19 | Closed 1440x900 TH | t1-lesson.png (card on paper) | shots/1440x900-th-closed.png | The card sits high with a large empty page under it. The Thai lines break between phrases, not mid-word. | 92 |
| 20 | Closed 1440x900 EN | same | shots/1440x900-en-closed.png | Same as row 19. | 92 |
| 21 | Closed 375x812 TH | t1-lesson-phone.png | shots/375x812-th-closed.png | Three Thai lines, each a whole phrase; บทเรียน no longer splits. | 93 |
| 22 | Closed 375x812 EN | same | shots/375x812-en-closed.png | Nothing material. | 93 |

No row is under 90.

**Code checks:**
- Focused vitest: posn 11 files / 2057 tests, ui lessonFlow 26, web RestrictedTestPlayer 13, all pass.
- Typecheck: 0 errors.
- The build and the chunk check pass.

## R1-R4: what changed and how it is measured

**R1:**
- On every desktop size the first choice now starts in the first screen at both questions; see the table above.
- No box scrolls on its own inside the task zone.
- The You have / Done when / Check / You learn rows sit after the choices and the note, as one-line rows. The tests check that order.
- The question number shows once, in the heading.

**R2:** every phone view has one footer, the status line over the buttons, in both languages.

**R3:** the reference, task and stage panels end at the same bottom edge at 1920, 1440 and 1366.

**R4:**
- Thai text in the brief parts and the closed card now wraps only between phrases.
- A picture choice puts its radio and letter on a top row, with the picture and words full width under them.
- The `lf-phrase` spill check finds 0 runs that overflow their line, on every view.

## Still open (honest)

**Synthetic only.** Real Set 6/7 pictures, real option pictures and real prompt lengths are not checked here. Relief's re-gate on 5176 is the live check.

**On desktop:**
- The heading takes programmatic focus on each question, so a dark ring shows at load. This is kept for screen reader and keyboard users and was not changed this round.
- At 1366 TH and EN the picture choices are 1 column, so D and E need a scroll.
- The mock's coloured boxed DO/HAVE labels are flat one-line rows here (by R1's "compact one-line task rows").

**On tablet and phone:** the choices sit below the fold, because the reference comes first, as in the phone mock. Relief's R1 measure named 1440x900 and 1366x768 only.

**Measuring:**
- The 375 TH q4 dock row count reads 3, a bucket rounding (see the note above).
- The Thai glyph font is Sarabun by fallback; the first computed family on the Thai line is Nunito, because the stack is shared.
