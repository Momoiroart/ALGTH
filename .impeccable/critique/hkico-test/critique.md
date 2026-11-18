# Impeccable critique: HKICO full test (Set 6/7 shape), round 3 (Relief 14:03 fixes 1-5)

**Synthetic, not live.** The pictures come from a capture-only harness with invented content (`capture/r3/`).
- **Mode:** Operate (a student completing a test).
- **Design file:** `design.md` "Lantern Isles".
- **Pass mark:** `docs/plan/pictures/mock/t1-lesson.png` and `t1-lesson-phone.png`.

## Heuristics (0-4)

| Heuristic | Score | Note |
|---|---|---|
| Where am I / what next | 4 | The heading names the question once. Question, choices, then the 4 task rows, all in the first screen at 1920, 1440 and 1366 with text choices. One main button in the dock. |
| Visibility of status | 4 | "Not marked yet · no points" is said twice, not three times: the dock line and the How to check row. |
| Match to the mock | 3 | Three full-height panels; the reference picture now fills its column. Task rows are compact one-line pills, as fix 1 asked. Picture-choice questions still push rows under "More below". |
| Consistency (kit) | 4 | ZonePanel, StepHeading, TaskBrief, TaskParts, ActionDock, Phrases, LessonStepper, LessonTopBar, SaveState, StageFrame. No local copies. |
| Error and dead-end recovery | 4 | Closed card keeps Back (48 px). The no-picture state reads true at every size and its icon is centred. |
| Readability (TH + EN) | 4 | Thai keeps two choice columns like English; a long Thai gloss wraps inside a spanning card. Phrase spill 0. |
| Restraint | 4 | No new decoration; a held note removed instead of added. |

## Findings by Relief item

1. **Rows under the fade (1366, 1440).** Fixed. All 4 rows end above every limit: 774 / 809 at 1440, 657 / 677 at 1366, TH and EN; the card's duplicate note is gone.
2. **N1, Thai one column.** Fixed. 2 columns at 1920, 1440, 1366 and 768 with the Thai gloss; E spans the row.
3. **R3, small picture.** Fixed. 471 / 505 px at 1920, 338 / 372 at 1440, 318 / 352 at 1366; description below.
4. **Empty-state wording and icon.** Fixed. New line with no "beside it"; 32 px icon centred above the text on all 10 captured views, TH and EN.
5. **768 footer.** Fixed. One row, note left, button right (dock rows = 1).

## Open minor items (not blockers, listed for Relief)

1. Heading focus ring at load on every question (kept for keyboard and screen-reader users).
2. At 1366 the rows are tight (28 px) for Thai pill labels, and the visible "Choose 1" line is hidden (the legend keeps it).
3. Picture-choice questions (q4): C-E and the rows sit below "More below" on desktop; at 768 picture choices are 1 column.
4. 768 empty: the last task row runs under the fixed dock until the page scrolls.
5. Not checked: real Set 6/7 pictures and prompt lengths; Relief's 5176 re-capture covers them.

## Round 4 F1 (Relief 18 Nov 16:20): focus under the fixed dock

Fixed. Below 1280 a full test's choice card keeps the dock's measured height plus 12 px clear when the keyboard brings it into view. Synthetic focus walk (Tab, ArrowDown A-E, Shift+Tab from the dock; 800 ms settle): 72 + 36 gloss focus moves at 768/390/375 TH+EN all leave the whole card above the dock (min 12 px); the baseline with the margin off fails 12 moves. Static layout unchanged against round 3. Heuristic: WCAG 2.2 focus-not-obscured (AA) and the whole-card enhanced reading (AAA) both hold on the synthetic views.
