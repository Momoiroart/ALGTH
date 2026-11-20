# PageTour (lesson first-run tour) · builder self-score (Claude, 2026-11-20 02:00)

Branch `claude/pagetour-busy-1118` @ 85046cdb (Relief REVIEW 18 Nov 17:30 at TEAM_CHAT 83029; Owner approval 19 Nov 20:54).
The fix changes when the lesson tour opens, not how it looks. It waits only on busy regions that are on screen. A wheel,
touch, key or click counts as "already reading". It never scrolls by itself when it opens on its own. The ? help opens it on touch.

Served: `vite preview` of this worktree on my own port 5192 (not 5176). Signed in as demo.student.ready (synthetic) after
Relief's DB WINDOW CLOSED 00:50. Every write is held in the browser (answered 204, never sent): 24 + 8 + 16 + 2 + 36
`save_lesson_draft` calls held, 0 sent. No answer typed, no lesson finished, no data left behind.
Probe: `tour-probe.mjs` (geometry only; cases wheel, still, touch, keys; DSF=2 for the TV).

## Measured (shots/tour-probe.json = Luau lesson f1100000-…0001; shots/tour-probe-hkico.json = HKICO Python lesson f1500000-…0101, whose stage stays aria-busy below the fold, the case Relief found)

| Check (Relief's "done when") | Result |
|---|---|
| Wheel at 768 and 390 never moves the page by itself | Page does not move after the wheel settles at every size and language (768, 390, 375, 1366, 1920; both lessons). Before the fix: 480 -> 240 at 768. |
| No late tour after the learner starts reading | The tour never opens after the wheel (`openedLate` false in all rows). On the HKICO lesson at 768/1366/1920 the wheel comes first, so no tour; on phones and the Luau lesson it was already open before the wheel. |
| A busy stage below the fold no longer holds the tour | HKICO lesson: busy region at y 1691-2560 (off screen), and the tour still opens on load (still case `tour: true`, `y: 0`) at 768, 390, 375, 1366, 1920 TH+EN. |
| Touch users reach the tour | The ? help is 48x48 at 768/390/375 TH+EN; tapping it opens "Step 1 of 2" (both lessons). |
| Keyboard unchanged | Next has focus; Enter -> Step 2 of 2; Escape closes; focus returns to the page. All sizes TH+EN. |
| Opening on its own does not scroll | `y` 0 on open at every size, including 2560 and 3840 @200%. |

Checks: full `pnpm test` 564 files, 12052 pass / 2 skipped, exit 0 (incl. luau 37/37, robotics 35/35); `pnpm typecheck` 0; build 0.

## Score sheet (the tour on a lesson; pass mark = the approved lesson mock, the tour is an overlay on it)

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| Lesson + tour | 3840×2160 @200% | EN | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/3840x2160z200-en-tour-auto.png` | Same layout as 1920 (CSS 1920×1080), sharp at 2×. Tour card sits by the page heading, small on a TV but readable. Lesson zones match the mock. | 91 |
| Lesson + tour | 3840×2160 @200% | TH | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/3840x2160z200-th-tour-auto.png` | As EN; Thai tour text 2 lines, buttons one line. | 91 |
| Lesson + tour | 2560×1440 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/2560x1440-en-tour-auto.png` | Tour card is small next to the wide 3-zone page; it points at the heading as step 1 says. | 91 |
| Lesson + tour | 2560×1440 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/2560x1440-th-tour-auto.png` | As EN. | 91 |
| Lesson + tour | 1920×1080 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/1920x1080-en-tour-auto.png` | Tour card over the trace zone's top lines while open (expected for a tour; closes with Skip/Escape). | 92 |
| Lesson + tour | 1920×1080 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/1920x1080-th-tour-auto.png` | As EN. | 92 |
| Lesson + tour | 1440×900 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/1440x900-en-tour-auto.png` | As 1920; card covers code lines 1-4 while open. | 92 |
| Lesson + tour | 1440×900 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/1440x900-th-tour-auto.png` | As EN. | 92 |
| Lesson + tour | 1366×768 | EN | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/1366x768-en-tour-auto.png` | As 1440. | 92 |
| Lesson + tour | 1366×768 | TH | `docs/plan/pictures/mock/t1-lesson.png` | `.impeccable/critique/pagetour/shots/1366x768-th-tour-auto.png` | As EN. | 92 |
| Lesson + tour | 768×1024 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `.impeccable/critique/pagetour/shots/768x1024-en-tour-auto.png` + `-tour-help.png` | Tablet: card under the heading, over the code tab; ? help 48 px reaches it. | 92 |
| Lesson + tour | 768×1024 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `.impeccable/critique/pagetour/shots/768x1024-th-tour-auto.png` + `-tour-help.png` | As EN. | 92 |
| Lesson + tour | 390×844 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `.impeccable/critique/pagetour/shots/390x844-en-tour-auto.png` + `-tour-help.png` | Card fills the width under the heading and covers the code's first lines while open; buttons 48 px. | 91 |
| Lesson + tour | 390×844 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `.impeccable/critique/pagetour/shots/390x844-th-tour-auto.png` + `-tour-help.png` | As EN; Thai text 2 lines, no clipped marks. | 91 |
| Lesson + tour | 375×812 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png` | `.impeccable/critique/pagetour/shots/375x812-en-tour-auto.png` + `-tour-help.png` | As 390. | 91 |
| Lesson + tour | 375×812 | TH | `docs/plan/pictures/mock/t1-lesson-phone.png` | `.impeccable/critique/pagetour/shots/375x812-th-tour-auto.png` + `-tour-help.png` | As EN. | 91 |

All 16 views >= 90, no averaging. Opened by me: both mocks, the Luau contact sheet (all 16 auto pictures + 8 help pictures)
and the HKICO lesson sheet (16 pictures: tour on the done page "You did it!", ? help in the … menu).

UI/UX Pro Max checklist: focus to Next on open, Escape closes and returns focus, 48 px learner targets, no scroll jump
(layout-shift-avoid), no hover-only path (touch reaches it from ?), reduced motion unchanged. Impeccable: no visual change
(timing only), hook on, design.md Lantern Isles. Craft: n/a. Kit pieces: none new. Look change: none (when it opens only).
Not checked: e2e, pgTAP, the 5176 walk (Relief's).
