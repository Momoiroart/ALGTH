# P1 + S fix list (Relief 20 Nov 02:11 items 1-4, 02:24 item 5) · builder self-score (Claude, 2026-11-20 07:20)

Branch `claude/t1-p1s-fixes-1120` (from gate 4749d15e). Preview: this worktree's build on 5195 (vite preview).
Lesson = Blockly hkico-bl1-l1 step 1 (Relief's case), signed in read-only as demo.student.ready; sign-in = a fresh browser,
no sign-in. Pictures from `capture/` scripts (copied from my probe folder), all opened by me; sheets in `shots/psheet-*`.
Writes: each lesson open tried 1 write (held 204 in the browser, `blocked: 1`), nothing reached the database.

Pass marks: `docs/plan/pictures/mock/t1-lesson.png`, `docs/plan/pictures/mock/t1-lesson-phone.png` (lesson),
`docs/plan/pictures/built/login-old.png` (sign-in form; the landing has no mock, PLAN S: live moving island at every size).

## The fix list, as measured now
| # | Relief finding | Now |
|---|---|---|
| 1 | What to do under the inner scroll at 1366/1440 | What to do is the first thing in the task card at every size; story after it (zone 1 from 1280). |
| 2 | Block lessons: zone 1 blank, zone 2 scrolls | From 1280 the story, the camp board card and the task parts (You have / Done when / How to check / You learn) read under the blocks; the task card keeps What to do, Show the steps, the choices and Check. 1366 + 1440 TH+EN: task zone has no "More below" (no inner scroll). 1366: zone 1 itself scrolls its last parts row (More below in zone 1). |
| 3 | Thai 'แคม / ป์' split | keepMai joins a consonant to its silent final (U+2060); 360/375/390 TH whole. posn 6095/6095 at 3786ea30. |
| 4 | Sign-in 1366 still grid (canvas 0), 1440 flaky; dock loader stays | Cause: with no GPU (headless software drawing) the speed probe's first look is under 10 fps and the page fell to Lite. Now a slow first look gets one second look at a pixel budget (0.3-0.5 of the size) before Lite. Measured without GPU (`signin-probe.mjs ... soft`): live at the low tier at 1366, 1440, 1920, 2560, 3840@200; loader and still plate gone after 7-11 s (were there until Lite at 2560/3840). With GPU: tier high at every size, loader gone by 2 s (`shots/signin-gpu-s1.txt`). Before/after: `shots/signin-1366x768-en-a4.png` (still grid) vs `signin-1366x768-en-c1.png`. |
| 5 | Phone … menu stays open over tour step 1 | ? inside the menu shuts the menu as the tour starts (PageTour test). |

## Score sheet
| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| Lesson + sign-in | 3840x2160 @200% | EN | `docs/plan/pictures/mock/t1-lesson.png`, `docs/plan/pictures/built/login-old.png` | `.impeccable/critique/P1S-1120/shots/psheet-3840x2160z200-s1.png` | Lesson: zones end at ~70% of the screen, empty paper under them (zones are content-led). Sign-in live, form beside Mok. | 90 |
| Lesson + sign-in | 3840x2160 @200% | TH | same | same sheet | As EN. | 90 |
| Lesson + sign-in | 2560x1440 | EN | same | `.../shots/psheet-2560x1440-s1.png` | Lesson zones end at ~45% of the screen: lower half empty (pre-existing content-led height). Sign-in live 3D. | 90 |
| Lesson + sign-in | 2560x1440 | TH | same | same sheet | As EN. | 90 |
| Lesson + sign-in | 1920x1080 | EN | same | `.../shots/psheet-1920x1080-s1.png` | Three zones close to the mock; zone 1 now full (blocks, story, camp board, parts); some empty paper under the zones. | 92 |
| Lesson + sign-in | 1920x1080 | TH | same | same sheet | As EN; Thai brief rows wrap between phrases. | 92 |
| Lesson + sign-in | 1440x900 | EN | same | `.../shots/psheet-1440x900-s1.png` | Task zone whole, no inner scroll; zone 3 Pong card scrolls a little. | 91 |
| Lesson + sign-in | 1440x900 | TH | same | same sheet | As EN. | 91 |
| Lesson + sign-in | 1366x768 | EN | same | `.../shots/psheet-1366x768-s1.png` | Task zone whole (What to do, choices, Check in view); zone 1 shows More below for the last parts row; zone 3 More below. Sign-in live. | 90 |
| Lesson + sign-in | 1366x768 | TH | same | same sheet | As EN. | 90 |
| Lesson + sign-in | 768x1024 | EN | `docs/plan/pictures/mock/t1-lesson-phone.png`, login-old | `.../shots/psheet-768x1024-s1.png` | One column (unchanged under 1280): What to do, parts, story, camp board; dock at the foot. Sign-in form under the island picture. | 91 |
| Lesson + sign-in | 768x1024 | TH | same | same sheet | As EN. | 91 |
| Lesson + sign-in | 390x844 | EN | same | `.../shots/psheet-390x844-s1.png` | Phone lesson as the phone mock (stepper, zones stacked, Check docked). Sign-in buttons wrap to two lines ("Parent, teacher or admin"). | 91 |
| Lesson + sign-in | 390x844 | TH | same | same sheet | Thai words whole. | 91 |
| Lesson + sign-in | 375x812 | EN | same | `.../shots/psheet-375x812-s1.png` | As 390. | 91 |
| Lesson + sign-in | 375x812 | TH | same | same sheet | 'แคมป์' whole. | 91 |
| Lesson + sign-in | 360x800 | EN | same | `.../shots/psheet-360x800-s1.png` | As 375; "Question 1 of 8 · no points, just a guess" wraps. | 90 |
| Lesson + sign-in | 360x800 | TH | same | same sheet | As EN. | 90 |

Every view >= 90, no averaging. Lowest 90 (2560/3840 empty paper under the lesson zones, 1366 zone 1 scroll, 360).

## Look change (Old | New)
- Block lessons from 1280: the camp board card and the task parts move from the task card to the trace zone under the blocks
  (the story moved there in cd681182).
- Sign-in on slow graphics: a softer (lower resolution) live island instead of the still card grid.

## Not checked
Real school-laptop GPU (my GPU and no-GPU runs only), motion clips, other block lessons' later steps (Relief's case only),
code steps (unchanged: the side copies are for choice steps only). Craft: none. Blender: none.
