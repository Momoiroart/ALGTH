# G2 item 6 — what I saw in each picture (GPT, opened personally, no scores)

Evidence sets: shots-r4 (posn-py, hkico-sc, hkico-bl, hkico-py at f696560d), shots-r3 (posn-trace EN at 3d8d9f10),
shots-r3b (posn-trace TH at b0f4274b). shots-r2 / shots-r3 step-player pictures are superseded.

## Found and fixed during review (re-captured after the fix)
- shots-r2 hkico-sc th-2560: Pong's printed speech cut "70 ↵ x: 70, y: 0, direc…" -> wraps (3d8d9f10).
- shots-r2 posn-trace: code font drew "<=" as one "≤" -> ligatures off in code (3d8d9f10).
- shots-r3 posn-trace TH all sizes: tool tabs + round chip line-height 1.2 (phones 1.15) -> 1.4 (b0f4274b).
- shots-r3 hkico-py en-1440: lettered answers "3.5 3." / "3.5 3" scrolled out of sight in 3-a-row cards -> two a row when long (f696560d).

## posn-trace EN (shots-r3)
- en-1440: 3 zones, Zoom button under code, step names whole, game not clipped, one Pong card with 2 ticks. Nothing cut.
- en-3840tv: as 1440. DEFECT: tool bar, the selected Hints tab outline covers the end of "Scratch paper".
- en-2560: code box narrower than its zone (Zoom right of it) — fine. DEFECT: sticky "Hand in my answer" row half under the "More below" band.
- en-1920: DEFECT: same Scratch paper / Hints tab overlap as 3840.

## posn-py EN (shots-r4)
- en-3840tv: 3 zones, Zoom button under code, 4 answer cards one row, Focus + Check in task foot, Pong card 9 ticks. Nothing cut or covered. Note: lots of empty space below the zones at TV size (zones end at content).
- en-2560: same as 3840; small type at 2560 x1 (the page is not scaled up at 2560). Nothing cut.
- en-1920: clean. Nothing cut.
- en-1440: clean; scene is the flat picture (3D not shown at this size); "More below" in task zone; answers 3+1. Nothing cut.
- en-1366: clean, answers 2x2, flat scene, Pong 9 ticks. Nothing cut.
- en-768: code + task stacked, task foot (Focus / Check) fixed at the bottom, stage below (scroll). Nothing cut.
- en-390 / en-375: DEFECT (fixed e212d232, phones recaptured in shots-r6): top bar step label cut "Step 1 of" / "Step 1 c" while "Try saving again" shows (save-error state; the capture blocks writes, so every capture is in that state).

## Evidence sets after e212d232
- Phones (390, 375) for all 5 lessons: shots-r6. Desktop/tablet: shots-r4 (step players), shots-r5 (trace, 8f603818).
- th-1440: clean; Thai answer "เกิดข้อผิดพลาด" wraps to 2 lines in its card (whole words). Minor: in "เลือกสิ่งที่ขึ้นบนจอ" the Thai line with code chips (input(), cat, Enter) spreads its pieces with wide gaps when it wraps (Phrases layout, pre-existing). Not cut.
- th-1366: clean, answers 2x2. Nothing cut.
- th-768: clean; the same Thai line reads on one line here. Nothing cut.
- th-1920 / th-3840tv: clean; "เกิดข้อผิดพลาด" wraps in its card at these widths (4 a row), whole words. Nothing cut.
- th-2560: clean, one line each. Nothing cut.
- focus th-1440: 2 zones (stage hidden), Show the game button in the foot, answers 4 a row. Nothing cut.
- focus en-1440 (r4): 2 zones, Show the game in the foot, answers 4 a row. Nothing cut.

## hkico-sc EN (shots-r4; superseded by shots-r7 after 806a0e65 — Pong's line)
- en-1440: C2 items 1-2 fixed: readings (x position / y position / direction) sit between the canvas and Pong's card, no stray dot; Pong card whole; whole signs "x position = 70". DEFECT (fixed 806a0e65): Pong's line in a normal lesson talked about "this test".
- en-1366: readings 2 rows, Pong card continues under "More below" in the stage zone (scrolls). Same Pong-line defect.
- en-768: NOT MINE / known: the fixed dock's "Check my code" sits at the screen bottom edge, cut — Claude fixed this in C2 2128a9b1 (Relief PASS 10:22), not on the G2 branch.

## hkico-bl (shots-r4)
- en-1366: clean; answers A-E two a row (whole values), flat-free 3D desert, Pong 8 ticks. Nothing cut.
- en-768: blocks drawn small in the code zone (~14 px text) — readable, no zoom on block pictures (minor). Nothing cut.
- th-1440: clean; answers two a row; Thai copy whole. Nothing cut.
- en-1440: answers two a row (f696560d), all values whole. Nothing cut.
- en-1920: answers three a row, whole. Nothing cut.
- th-768: clean. Minor (pre-existing copy wrap): "ทีละอัน" breaks after "ที" at the line end.
- en-2560 / en-3840tv: clean, three a row; blocks small at 2560 (no page scale-up at 2560 x1). Nothing cut.
- th-1366: clean; same "ทีละ / อัน" Thai wrap as 768 (minor, copy). Nothing cut.
- th-1920: clean, answers three a row. Nothing cut.
- th-2560 / th-3840tv: clean. Nothing cut.

## hkico-sc (shots-r7, final after 806a0e65)
- en-1440: Pong line now reads "Run your code and watch the stage. I cheer for every step you get right." (no "this test"!). Readings cleanly above Pong's card; Pong card intact with 8 ticks; whole sign "x position = 70". Clean.
- th-1440: Thai reads "ลองรันโค้ดแล้วดูบนเวทีนะ ป๋องจะเชียร์ทุกขั้นที่ทำถูก", clean.

## hkico-py (shots-r4)
- en-1440 / en-1366: answer cards stand 2x2 + 1 (f696560d), so long values like "3.5 3.5 1" and "3.5 3 0.5" stay whole and never scroll out of sight. Zoom button under code. Pong card 7 ticks. Nothing cut.
- en-768: answers 2x2 + 1, clean.
- en-1920 / en-2560 / en-3840tv: answers 3 + 2, whole. Nothing cut.
- th-1440 / th-1366 / th-768 / th-1920 / th-2560 / th-3840tv: Thai answers 2x2 + 1 (1440/1366) and 3+2 (wide), whole. Nothing cut.
