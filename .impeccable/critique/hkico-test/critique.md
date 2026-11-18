# Impeccable critique: HKICO full test (Set 6/7 shape), after D1-D5

Synthetic, not live (capture-only harness, invented content). Mode: Operate (a student completing a timed-feel test).
Design file: `design.md` "Lantern Isles". Pass mark: `docs/plan/pictures/mock/t1-lesson.png`, `t1-lesson-phone.png`.

## Heuristics (0-4)

| Heuristic | Score | Note |
|---|---|---|
| Where am I / what next | 4 | Bar shows lesson title, step "n of 20" window, Save state only after load, one primary Next. |
| Visibility of status | 3 | "Not marked yet · no points" in the dock; full note card after the question. Phone note wraps to 2 lines. |
| Match to the mock | 3 | Compact centred stepper, 3 zones on desktop, phone stack order as the phone mock. Tablet/phone question sits under the picture. |
| Consistency (kit) | 4 | LessonTopBar, LessonStepper, ZonePanel, ActionDock, SaveState, OrbitalLoader; no new local copies. |
| Error and dead-end recovery | 4 | Closed and loading cards carry Back to class (48 px); nothing claims "Saved" before load. |
| Readability (TH + EN) | 3 | EN and TH exam lines on their own lines in the reading font at h3, Thai line height 1.7; no mono on Thai. |
| Restraint | 4 | Source label hidden from students (Owner 11:33); no new decoration. |

## Findings by Relief item

- **D1 stepper over the bar.** Fixed: the stepper folds to a window (6 nodes desktop, 4 tablet, a count on phone). 0 overlaps
  with exit, title, save, more, Next or the language switch on all 12 views; no sideways scroll.
- **D2 phone footer column.** Fixed: the dock note is the short line; the long note moved to a card after the question. Dock is
  62-91 px (7-11% of the screen), was about 25%.
- **D3 EN + TH in one mono paragraph.** Fixed: each exam line is its own block (`.prose-exam-line`, `lang` set); Nunito/Sarabun
  stack, never JetBrains Mono.
- **D4 question clipped at desktop.** Fixed: a full test no longer pins its choices on wide screens; the prompt shows whole at
  1920/1440/1366 (179 of 179 px at 1366, was 0 of 258).
- **D5 bare closed screen, Saved before load.** Fixed: closed and loading cards with Back to class; Save state renders only when
  the player is ready.
- **Source label.** Hidden from students.

## Open minor items (not blockers, listed for Relief)
1. 768 and phone: the question is below the picture on first view (phone mock order); one scroll reaches it.
2. 375 TH: the dock note wraps and line 2 starts with "·".
3. 375 EN: the note stacks above a full-width Next (91 px) while 390 keeps it beside Next.
4. 375 TH closed card: the browser breaks "บทเรียน" mid-word.
5. 1440/1366: HAVE / DONE-WHEN / CHECK / LEARN and the choices need a scroll inside the task zone ("More below" shows it).
6. Not checked: real Set 6/7 pictures and prompt lengths (synthetic only); Relief's 5176 re-gate covers them.
