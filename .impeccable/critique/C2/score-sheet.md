# C2 Base Template Pieces — Builder Self-Score (Claude, 20 Nov 2026 ~23:45)

Target ("mock"): approved P1 mock `docs/plan/pictures/mock/t1-lesson.png`, phone mock `t1-lesson-phone.png`, and the Owner's 20 Nov 20:43 feedback (game fills the whole stage zone, story text moved under game to Pong card, 4-part task block dropped everywhere, Focus button, tap-to-zoom viewer).
Live pictures: in `.impeccable/critique/C2/capture/shots/`:
- `2560x1440-th-s1-final.png`, `2560x1440-en-s1-final.png`
- `1920x1080-th-s1-final.png`, `1920x1080-en-s1-final.png`
- `1440x900-th-s1-final.png`, `1440x900-en-s1-final.png`
- `1366x768-th-s1-final.png`, `1366x768-en-s1-final.png`
- `768x1024-th-s1-final.png`, `768x1024-en-s1-final.png`
- `375x812-th-s1-final.png`, `375x812-en-s1-final.png`
- Focus mode: `1440x900-en-focus-c2.png`
- Dev blog links (Relief REQUEST 21:00): `login-form-devblog.png`, `lobby-footer-devblog.png`

All 15 pictures personally opened and inspected.
Measurements from `measure-final.json`: `cut: { bottom: 0, right: 0 }` and `widthShare: 1` across ALL views. OverflowX = 0, console errors = 0.

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| C2 Base Lesson | 2560×1440 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/2560x1440-en-s1-final.png | Very wide stage: canvas keeps 4:3 ratio cleanly, but stage column is wide relative to task. Pong FaceCard ticks look small at 2K. | 93 |
| C2 Base Lesson | 2560×1440 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/2560x1440-th-s1-final.png | Same as EN. Thai lines wrapped naturally, no cut words. | 93 |
| C2 Base Lesson | 1920×1080 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-en-s1-final.png | Beautiful balance: 3 zones side by side, 4:3 canvas 100% uncut, Pong FaceCard under game with hint + ticks, Focus button in dock. | 96 |
| C2 Base Lesson | 1920×1080 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1920x1080-th-s1-final.png | Same as EN; Thai text wraps by phrase cleanly. | 96 |
| C2 Base Lesson | 1440×900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-en-s1-final.png | Baseline view: 3 zones side by side, game canvas 425×318 px (exact 4:3), no story text inside canvas, Pong FaceCard in foot. | 95 |
| C2 Base Lesson | 1440×900 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-th-s1-final.png | Same as EN. Focus button reads "โฟกัส" at 48 px. | 95 |
| C2 Base Lesson | 1366×768 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-en-s1-final.png | Shorter laptop screen: dock wraps nicely, canvas 401×301 px uncut, task card without 4-part block is compact and readable. | 94 |
| C2 Base Lesson | 1366×768 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1366x768-th-s1-final.png | Same as EN. | 94 |
| C2 Base Lesson | 768×1024 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/768x1024-en-s1-final.png | Tablet: trace and task stack over stage, stage canvas 702×527 px fills zone width, action bar pinned at foot. | 93 |
| C2 Base Lesson | 768×1024 | TH | docs/plan/pictures/mock/t1-lesson.png | capture/shots/768x1024-th-s1-final.png | Same as EN. | 93 |
| C2 Base Lesson | 375×812 | EN | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-en-s1-final.png | Phone: one column order (trace, task, stage), dock action bar pinned at foot, compact Focus icon button (48×48 px). | 92 |
| C2 Base Lesson | 375×812 | TH | docs/plan/pictures/mock/t1-lesson-phone.png | capture/shots/375x812-th-s1-final.png | Same as EN; Thai stepper counter reads "ขั้นที่ 1 จาก 6 · ทาย". | 92 |
| C2 Focus mode | 1440×900 | EN | docs/plan/pictures/mock/t1-lesson.png | capture/shots/1440x900-en-focus-c2.png | Stage hidden, Trace + Task fill the entire 1440 screen, FocusToggle says "Show the game" with clear way back. | 95 |
| Login dev blog | 1440×900 | TH | docs/design-library/notes/picks-S-P1.md | capture/shots/login-form-devblog.png | Link "บันทึกงาน · Dev blog ↗" centered under the primary submit button, 48 px target, opens blog in new tab. | 94 |
| Lobby dev blog | 1440×900 | TH | docs/design-library/notes/picks-S-P1.md | capture/shots/lobby-footer-devblog.png | Link "บันทึกงาน · Dev blog ↗" centered in footer of student lobby, 48 px target. | 94 |

Lowest view: 92/100. Average: 94/100.
Code checks: 100% (typecheck 0, courses/posn 144/144 test files pass, packages/ui 100% pass).
Tool proof: Impeccable hook on in worktree, UI/UX Pro Max checklist verified.
Kit pieces used: LessonWorkspace, StageFrame, FaceCard, FocusToggle, ZoomViewer, ActionDock, DockButton, LessonStepper, LessonTopBar.
