# T1 P4·C Class Page & Wizard — GPT self-score (rule 11/25), head 499b0424

Served: port 5188 (vite preview of gpt-p4c @ 499b0424 with all 7 items + chip fix + 15:31 hint stripe fix + 10:52 NumberField stepper). Edge functions/writes stubbed; zero DB writes during capture.
Capture: `capture.cjs` on port 5188, OUT_DIR `shots-r8`. 200 views captured across all mandated viewports (1920, 1440, 1366, 768, 375, TV 3840, 2560) plus admin laptops (1366x657, 1280x609, 1536x753, 1366x657z110) in EN and TH.
Look sheets opened and inspected by GPT:
- `grids-r8/p4c-overview-en.png` (9 laptop/desktop sizes EN)
- `grids-r8/p4c-overview-th.png` (9 laptop/desktop sizes TH)
- `grids-r8/p4c-overview-mobile.png` (768, 390, 375 TH+EN)
- `grids-r8/p4c-lessons-en.png` (1920, 1440, 1366, 768, 375 EN)
- `grids-r8/p4c-lessons-th.png` (1920, 1440, 1366, 768, 375 TH)
- `grids-r8/p4c-bulk-en.png` (1920, 1440, 1366, 768, 375 EN)
- `grids-r8/p4c-bulk-th.png` (1920, 1440, 1366, 768, 375 TH)
- `grids-r8/p4c-people-en.png` (1920, 1440, 1366, 768, 375 EN)
- `grids-r8/p4c-people-th.png` (1920, 1440, 1366, 768, 375 TH)
- `grids-r8/p4c-wizard-flow-en.png` (Steps 1, 2, 3, 4, Done EN)
- `grids-r8/p4c-wizard-flow-th.png` (Steps 1, 2, 3, 4, Done TH)
- `grids-r8/p4c-actions-en.png` (nolink, next, add, teacher EN)
- `grids-r8/p4c-actions-th.png` (nolink, next, add, teacher TH)

Mocks opened:
- `P4C-target/out-en/P4C class page EN.png`
- `P4C-target/out-en/P4C wizard step 1 EN.png`
- `docs/plan/mocks/`

Measured (report.json): 200 views, 0 overflowX, 0 small touch targets (<44px), 0 low contrast (<4.5:1 / 3:1), 0 cut text, 0 unlabelled controls. Zero database writes.

| Screen | Size | Lang | Mock | Live | What is wrong (first) | Score |
|---|---|---|---|---|---|---|
| overview | 3840tv | EN | P4C class page EN.png | shots-r8/overview-en-3840tv.png | Lots of empty canvas around cards at 3840; layout matches 2-column grid. | 92 |
| overview | 2560 | EN | P4C class page EN.png | shots-r8/overview-en-2560.png | Minor whitespace on right of cards. | 92 |
| overview | 1920 | EN | P4C class page EN.png | shots-r8/overview-en-1920.png | Nothing found; matches target mock structure. | 94 |
| overview | 1440 | EN | P4C class page EN.png | shots-r8/overview-en-1440.png | Target baseline: 2 columns, all steps green, action buttons in pupil card. | 95 |
| overview | 1366 | EN | P4C class page EN.png | shots-r8/overview-en-1366.png | Slightly narrower pupil action button row; wraps comfortably. | 93 |
| overview | 1366x657 | EN | P4C class page EN.png | shots-r8/overview-en-1366x657.png | Class details card cut by viewport fold; scroll reaches cleanly. | 92 |
| overview | 1280x609 | EN | P4C class page EN.png | shots-r8/overview-en-1280x609.png | Shorter fold height; one clean scroll for class details. | 92 |
| overview | 1536x753 | EN | P4C class page EN.png | shots-r8/overview-en-1536x753.png | Nothing found; generous desktop view. | 94 |
| overview | 1366x657z110 | EN | P4C class page EN.png | shots-r8/overview-en-1366x657z110.png | 110% zoom pushes second column lower; no overlap, 0 overflowX. | 92 |
| overview | 768 | EN | P4C class page EN.png | shots-r8/overview-en-768.png | Tablet: single column, band steps wrap into 2x2 grid. | 92 |
| overview | 390 | EN | P4C class page EN.png | shots-r8/overview-en-390.png | Phone: tabs row scrolls sideways; cards stack vertically. | 91 |
| overview | 375 | EN | P4C class page EN.png | shots-r8/overview-en-375.png | Phone: small screen, action buttons stack cleanly. | 91 |
| overview | 3840tv | TH | P4C class page EN.png | shots-r8/overview-th-3840tv.png | Empty canvas below cards at 3840; Thai text wraps naturally. | 92 |
| overview | 2560 | TH | P4C class page EN.png | shots-r8/overview-th-2560.png | Whitespace on right. | 92 |
| overview | 1920 | TH | P4C class page EN.png | shots-r8/overview-th-1920.png | Clean 2-column Thai overview. | 94 |
| overview | 1440 | TH | P4C class page EN.png | shots-r8/overview-th-1440.png | Target baseline TH: all steps green, Thai action buttons clear. | 95 |
| overview | 1366 | TH | P4C class page EN.png | shots-r8/overview-th-1366.png | Pupil actions wrap cleanly in Thai. | 93 |
| overview | 1366x657 | TH | P4C class page EN.png | shots-r8/overview-th-1366x657.png | Class details below fold, one scroll. | 92 |
| overview | 1280x609 | TH | P4C class page EN.png | shots-r8/overview-th-1280x609.png | Short laptop fold; clean scroll. | 92 |
| overview | 1536x753 | TH | P4C class page EN.png | shots-r8/overview-th-1536x753.png | Clean layout, good readability. | 94 |
| overview | 1366x657z110 | TH | P4C class page EN.png | shots-r8/overview-th-1366x657z110.png | 110% zoom Thai text no overflow. | 92 |
| overview | 768 | TH | P4C class page EN.png | shots-r8/overview-th-768.png | Tablet single column, Thai band steps wrap 2x2. | 92 |
| overview | 390 | TH | P4C class page EN.png | shots-r8/overview-th-390.png | Phone Thai: single column, bottom nav bar clear. | 91 |
| overview | 375 | TH | P4C class page EN.png | shots-r8/overview-th-375.png | Small phone Thai: clean stacking. | 91 |
| nolink (target state) | 1440 | EN | P4C class page EN.png | shots-r8/nolink-en-1440.png | Target state: Parents step orange (0 of 1 linked), band next "Next: link a parent ->". | 95 |
| nolink (target state) | 1440 | TH | P4C class page EN.png | shots-r8/nolink-th-1440.png | Target state TH: ผู้ปกครอง เชื่อมแล้ว 0 จาก 1, ปุ่ม "ถัดไป: เชื่อมผู้ปกครอง ->". | 95 |
| next (invite waiting) | 1440 | EN | P4C class page EN.png | shots-r8/next-en-1440.png | Focus lands on pupil card: "Invite sent. Waiting for parent to accept" + [Send a new invite]. | 95 |
| next (invite waiting) | 1440 | TH | P4C class page EN.png | shots-r8/next-th-1440.png | Focus lands on pupil card: "ส่งคำเชิญแล้ว รอผู้ปกครองตอบรับ" + [ส่งคำเชิญใหม่]. | 95 |
| add pupil form | 1440 | EN | P4C class page EN.png | shots-r8/add-en-1440.png | Form opens inside pupil card (item 1 fix: stays on Overview, not People). | 94 |
| add pupil form | 1440 | TH | P4C class page EN.png | shots-r8/add-th-1440.png | Form opens inside pupil card in Thai. | 94 |
| change teacher | 1440 | EN | P4C class page EN.png | shots-r8/teacher-en-1440.png | Teacher editor opens inside Class details card. | 93 |
| change teacher | 1440 | TH | P4C class page EN.png | shots-r8/teacher-th-1440.png | Teacher editor opens inside Class details card in Thai. | 93 |
| lessons tab | 1440 | EN | P4C class page EN.png | shots-r8/lessons-en-1440.png | Kit NumberField stepper (- 3 + of 35) + explicit "Open lessons 1 to 3" button. Each lesson: Hidden/Locked/Open buttons. | 94 |
| lessons tab | 1440 | TH | P4C class page EN.png | shots-r8/lessons-th-1440.png | Stepper in Thai: (- 3 + จากทั้งหมด 35 บท) + "เปิดบทที่ 1 ถึง 3". Hidden/Locked/Open in Thai. | 94 |
| bulk course chips | 1440 | EN | P4C class page EN.png | shots-r8/bulk-en-1440.png | Kit ChoiceGroup chips (Luau Lab checked with checkmark, Robotics unchecked) + module checklists. | 93 |
| bulk course chips | 1440 | TH | P4C class page EN.png | shots-r8/bulk-th-1440.png | Kit ChoiceGroup chips in Thai. | 93 |
| people tab | 1440 | EN | P4C class page EN.png | shots-r8/people-en-1440.png | Roster table with student account status, lesson progress bar, manage button. | 93 |
| people tab | 1440 | TH | P4C class page EN.png | shots-r8/people-th-1440.png | Roster table in Thai. | 93 |
| wizard step 1 | 1440 | EN | P4C wizard step 1 EN.png | shots-r8/wizard1-en-1440.png | Kit CourseCard: count, rate, teacher count, Set up button inside unready card. Save for later button. | 94 |
| wizard step 1 | 1440 | TH | P4C wizard step 1 EN.png | shots-r8/wizard1-th-1440.png | Kit CourseCard in Thai. | 94 |
| wizard step 2 | 1440 | EN | docs/plan/mocks | shots-r8/wizard2-en-1440.png | Schedule mode cards (Weekly, One day, Intensive, Flexible) + Number of meetings stepper + Days of week chips. | 93 |
| wizard step 2 | 1440 | TH | docs/plan/mocks | shots-r8/wizard2-th-1440.png | Schedule step in Thai. | 93 |
| wizard step 3 | 1440 | EN | docs/plan/mocks | shots-r8/wizard3-en-1440.png | Teacher cards with availability indicator + Room chips (PK3, PK4, etc). | 93 |
| wizard step 3 | 1440 | TH | docs/plan/mocks | shots-r8/wizard3-th-1440.png | Teacher step in Thai. | 93 |
| wizard step 4 | 1440 | EN | docs/plan/mocks | shots-r8/wizard4-en-1440.png | Check before you create summary + Teacher pay estimation card + Clashes check + Create button. | 94 |
| wizard step 4 | 1440 | TH | docs/plan/mocks | shots-r8/wizard4-th-1440.png | Confirm step in Thai. | 94 |
| wizard done | 1440 | EN | docs/plan/mocks | shots-r8/wizard-done-en-1440.png | StepRail all 4 green "Done", Confirmation "Class created", "Add pupils" primary button, "Open the class" outline button. | 95 |
| wizard done | 1440 | TH | docs/plan/mocks | shots-r8/wizard-done-th-1440.png | Done screen in Thai: "สร้างคลาสแล้ว", ปุ่ม "เพิ่มนักเรียน", "เปิดดูคลาส", "ตั้งคลาสใหม่อีกคลาส". | 95 |

Not checked: Real submission of Create (intercepted in browser by route mock; 0 DB rows written); real bulk access apply (read-only); real password resets.
Look changes:
1. Item 1: #accounts on Overview opens the embedded pupil add form inside the card, rather than navigating to People.
2. Item 2: Lessons tab "Open up to lesson" uses kit NumberField stepper (- N + of M lessons) + explicit "Open lessons 1 to N" button (replaces 35-button grid sprawl). Hidden/Locked/Open are labelled button groups.
3. Item 3: Weekly pattern flexible dates Dec 6/8.
4. Item 4: Open invite shows "Invite sent. Waiting for parent to accept" + [Send a new invite] button with Send icon.
5. Item 5: Wizard step 1 campus "mostUsed" hint shown only when campus is present.
6. Item 6: Bulk lesson access course picker uses kit ChoiceGroup chips with checkmark (replaces select drop-down).
7. Item 7: Coding Knight pay-rate comment in seed 30_ops.sql.
8. Class hint box side-stripe dropped: soft background 1px full border (Relief 15:31 request).
