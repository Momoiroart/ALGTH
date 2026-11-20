# Coding Knight Level 1 "Light the camp" · builder self-score (Claude, 2026-11-20 14:2x)

Branch `claude/coding-knight-l1` (from the pushed preview head 1c797845), head at HANDOFF. Lesson `ck-l1` (kind `grid`,
`f1900000-0000-4000-8000-000000000101`), course `coding-knight`. Build of this head on `vite preview` 5198.

**Pass mark (no approved mock exists for this lesson).** The Owner's brief 20 Nov 11:24 + 13:04 (via Relief): one
playable grid lesson, our own art and layouts, TH+EN, kit pieces, 48 px targets, level map + task trail, right/wrong
feedback, and the 12-stage idea order of the reference lesson (`exams/CodingKnight/Lesson Capture REF/README_NOTE.md`,
read only, nothing copied). The lesson frame is judged against `docs/plan/pictures/mock/t1-lesson.png` /
`t1-lesson-phone.png` (one task card with Do / You have / Done when / Check / You'll learn, the stage beside it).

**Capture.** `capture/ck-shot.mjs` + `capture/all.sh s6` (final build), signed in as demo.student.ready. The seed rows
wait for Relief's DB window, so the capture answers two reads in the browser (GET lessons for ck-l1 = its seed row;
GET lesson_progress for ck-l1 = empty, then a draft with stages 1-11 done). Every write held (3 per view:
save_lesson_draft), nothing reached the database. Per view: stage 1 open, stage 1 won (3 stars), stage 2 a bump at the
edge, stage 12 open (the choice), stage 6 lit (hidden path shown).

**Measured (`capture/shots/facts-<size>-<lang>-s6.json`), 18 runs x 5 states = 90 views:** page overflow 0, text
under 14 px 0, buttons under 48 px 0, move buttons in view in every state, board never past the screen.

## Score sheet
| Screen | Size | Lang | Mock / pass mark | Live picture | What is wrong (written before the score) | Score |
|---|---|---|---|---|---|---|
| CK L1 | 3840x2160 @200% | EN | t1-lesson.png + brief | `capture/shots/sheet-3840x2160z200-s6.png` | As 1920; empty paper under the stage (content-led height). | 90 |
| CK L1 | 3840x2160 @200% | TH | same | same sheet | As EN. | 90 |
| CK L1 | 2560x1440 | EN | same | `capture/shots/sheet-2560x1440-s6.png` (+ full `ck-2560x1440-th-4-stage12-s6.png` opened) | Board 72 px tiles look small on the wide stage; lower half of the screen empty. | 90 |
| CK L1 | 2560x1440 | TH | same | same | As EN; Thai card text wraps between phrases. | 90 |
| CK L1 | 1920x1080 | EN | same | `capture/shots/sheet-1920x1080-s6.png` (+ full `ck-1920x1080-en-5-lit-s6.png` opened) | Pong's line spans the whole stage for a one-line message; empty paper under the stage. | 91 |
| CK L1 | 1920x1080 | TH | same | same sheet | As EN. | 91 |
| CK L1 | 1440x900 | EN | same | `capture/shots/sheet-1440x900-s6.png` | Card text dense at 14-16 px; stage and card side by side as the frame. | 92 |
| CK L1 | 1440x900 | TH | same | same sheet | As EN; Thai line height 1.7 in the card. | 92 |
| CK L1 | 1366x768 | EN | same | `capture/shots/sheet-1366x768-s6.png` | Stage 12 tiles shrink to 53 px to keep the buttons in view; card's last button under the fold on stage 1 won (reachable by page scroll). | 90 |
| CK L1 | 1366x768 | TH | same | same sheet | As EN. | 90 |
| CK L1 | 768x1024 | EN | t1-lesson-phone.png + brief | `capture/shots/sheet-768x1024-s6.png` | One column: board, line, buttons, then the card; trail scrolls sideways inside itself. | 91 |
| CK L1 | 768x1024 | TH | same | same sheet | As EN. | 91 |
| CK L1 | 390x844 | EN | same | `capture/shots/sheet-390x844-s6.png` | 9x5 board tiles 33 px (art small); stage 12 lanterns readable. Trail shows ~5 stops, current one centred. | 90 |
| CK L1 | 390x844 | TH | same | same sheet | As EN; Thai words whole. | 90 |
| CK L1 | 375x812 | EN | same | `capture/shots/sheet-375x812-s6.png` | As 390, tiles 31 px on 9x5. | 90 |
| CK L1 | 375x812 | TH | same | same sheet | As EN. | 90 |
| CK L1 | 360x800 | EN | same | `capture/shots/sheet-360x800-s6.png` | Tiles 30 px on 9x5 (smallest); buttons 5 in a row at 48+ px. | 90 |
| CK L1 | 360x800 | TH | same | same sheet | As EN. | 90 |

Every view >= 90, no averaging, every sheet opened (9) plus two full-size pictures. Lowest 90 (wide screens: empty
paper; phones: small tiles on the 9x5 boards).

## Fixed during the self-score (all re-measured on the final pictures)
1. Phones 390/375/360: the trail ran the page 43-58 px wide and the lightning key wrapped under the arrows -> the trail
   scrolls inside itself and centres the current stop; the buttons share one row (48-60 px).
2. 1366x768: buttons below the fold on the big boards -> tiles also fit the screen height (min 26 px).
3. 360/375 on 9x5 boards: page 2-17 px wide -> tighter gaps under a 400 px board.
4. Phones: Next stage under the board left the new board scrolled off the top -> the board scrolls into view.
5. Stage 1 'You have' named the lightning button it does not have -> names only the stage's own buttons.
6. Stages 3 and 12 had tiles Pong could never reach -> removed; a test checks every open tile is reachable.

## Look change (Old | New)
New lesson kind and kit pieces (GridBoard, MoveDock, TaskTrail); nothing old changes.

## Not checked
The real seed in the database (Relief's DB window), complete_lesson awarding XP on the 12th stage (unit-tested evidence
shape only), sound cues by ear, motion clips, a person on a real keyboard/touch screen, dark mode.
