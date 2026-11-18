# Impeccable critique: HKICO full test (Set 6/7 shape), after R1-R4

**Synthetic, not live.** The pictures come from a capture-only harness with invented content.
- **Mode:** Operate (a student completing a test).
- **Design file:** `design.md` "Lantern Isles".
- **Pass mark:** `docs/plan/pictures/mock/t1-lesson.png` and `t1-lesson-phone.png`.

## Heuristics (0-4)

| Heuristic | Score | Note |
|---|---|---|
| Where am I / what next | 4 | The heading names the question once ("Question 4" / "ข้อที่ 4"). The choices come straight after the question, with one main button in a one-row dock. |
| Visibility of status | 4 | "Not marked yet · no points" sits in the dock. Every phone view uses the same footer: the status line over the buttons. |
| Match to the mock | 3 | Three full-height panels on desktop. Choices start in the first screen at 1440x900 and 1366x768. The task rows are flat one-line rows, not the mock's coloured boxes. |
| Consistency (kit) | 4 | Kit pieces: ZonePanel, StepHeading, TaskBrief, TaskParts (new), ActionDock, LessonStepper, LessonTopBar, SaveState, Phrases (new) and StageFrame. No local copies. |
| Error and dead-end recovery | 4 | The closed card keeps Back to class (48 px). A question with no picture shows a calm empty state. |
| Readability (TH + EN) | 4 | Thai wraps only between phrases (Phrases + `.lf-phrase`). Picture choices give their words the card's full width. |
| Restraint | 4 | No new decoration. The chip is hidden on short desktops to keep the choices in view. |

## Findings by Relief item

**R1: choices in the first screen.** Fixed.
- A full test lays the brief flat, then the choices, then the held note, then the You have / Done when / Check / You learn rows as one-line rows.
- The first choice starts at 461 of 749 px at 1440x900 and 413 of 617 px at 1366x768, at both question 1 and question 4.
- No box scrolls on its own inside the task zone.
- The question number shows once.
- The picture options load 5 of 5 on every view.

**R2: one phone footer.** Fixed.
- At 640 px and under, the status line takes its own row above the buttons, at 375 and 390, in TH and EN.
- The dock is 91-92 px on every phone view.

**R3: Set 7 left column empty.** Fixed.
- The reference, task and stage panels stretch to one bottom edge: 1064 at 1920, 884 at 1440 and 752 at 1366.
- A question with no picture fills the reference panel with an empty state.

**R4: Thai split mid-word.** Fixed.
- Thai brief parts and the closed card text are phrase runs that do not break inside.
- A picture choice puts its radio and letter on a top row and the picture and words at full width, so หน้าจอ no longer splits at 1366 TH.
- The spill check finds 0 runs overflowing on every view.

## Open minor items (not blockers, listed for Relief)

1. The heading takes programmatic focus on each question, so a dark ring shows at load. It is most visible at 768.
2. At 1366 the picture choices are 1 column, so D and E need a scroll. With text choices, A-C are in view.
3. At 1440 and 1920 the stage panel's lower half is empty paper under the guide note.
4. On tablet and phone, the choices sit below the fold because the reference comes first, as in the phone mock.
5. Not checked: real Set 6/7 pictures and prompt lengths. This round is synthetic only, and Relief's 5176 re-gate covers them.
