# G2 fix round 2 — GPT self-score (rule 11/25), head 5013c144

Fixes (Relief REVIEW 15:09): 1. HKICO Blockly block picture gets the kit Zoom button (ZoomViewer trigger="button"). 2. Thai trace tool tab outline clipped at 1920/3840.
Served: 5189 (vite preview of this worktree's build, demo.student.ready, writes stubbed). Capture: `capture.cjs`, OUT_DIR shots-r9 (Blockly 16 views + trace TH), shots-r9t (trace TH measurements), shots-r9z (Zoom dialog, PROBE=zoom).
Look sheets opened by GPT: grids-r9/bl-en-wide.png, bl-en-narrow.png, bl-th-wide.png, bl-th-narrow.png. Also opened full size: shots-r9/posn-trace-th-1920.png, posn-trace-th-3840tv.png, posn-trace-th-1440.png, hkico-bl-th-1440.png; shots-r9z/hkico-bl-th-1440-zoom.png, hkico-bl-th-375-zoom.png.
Mocks opened: docs/plan/pictures/mock/t1-lesson.png (PC), t1-lesson-phone.png (phone).
Measured (report.json): every view 0 overflow, 0 small targets, 0 cut text, 0 overlaps, 0 low contrast, Thai line height ok; Zoom trigger found in all 16 Blockly views.

| Screen | Size | Lang | Mock | Live | What is wrong (first) | Score |
|---|---|---|---|---|---|---|
| hkico-bl | 3840tv | EN | t1-lesson.png | shots-r9/hkico-bl-en-3840tv.png | Empty paper under the three zones (short Guess step; same as gated C2 layout). Zoom under the blocks. | 92 |
| hkico-bl | 2560 | EN | t1-lesson.png | shots-r9/hkico-bl-en-2560.png | Same empty space below; small at scale 1 (as gated). Zoom present. | 91 |
| hkico-bl | 1920 | EN | t1-lesson.png | shots-r9/hkico-bl-en-1920.png | Empty space below the zones. Zoom present. | 92 |
| hkico-bl | 1440 | EN | t1-lesson.png | shots-r9/hkico-bl-en-1440.png | Nothing new found; Zoom right-aligned under the blocks. | 93 |
| hkico-bl | 1366 | EN | t1-lesson.png | shots-r9/hkico-bl-en-1366.png | "Pick an answer first" wraps to two lines beside Focus (pre-existing). | 92 |
| hkico-bl | 768 | EN | t1-lesson-phone.png | shots-r9/hkico-bl-en-768.png | Answer choices start under the fold (stacked, as gated). Zoom 48 px. | 92 |
| hkico-bl | 390 | EN | t1-lesson-phone.png | shots-r9/hkico-bl-en-390.png | Nothing new found; dock keeps Check visible. | 92 |
| hkico-bl | 375 | EN | t1-lesson-phone.png | shots-r9/hkico-bl-en-375.png | Nothing new found. | 92 |
| hkico-bl | 3840tv | TH | t1-lesson.png | shots-r9/hkico-bl-th-3840tv.png | Empty space below the zones. Zoom "ขยายดู". | 92 |
| hkico-bl | 2560 | TH | t1-lesson.png | shots-r9/hkico-bl-th-2560.png | Same empty space; small at scale 1. | 91 |
| hkico-bl | 1920 | TH | t1-lesson.png | shots-r9/hkico-bl-th-1920.png | Empty space below the zones. | 92 |
| hkico-bl | 1440 | TH | t1-lesson.png | shots-r9/hkico-bl-th-1440.png | Nothing new found. | 93 |
| hkico-bl | 1366 | TH | t1-lesson.png | shots-r9/hkico-bl-th-1366.png | Nothing new found. | 93 |
| hkico-bl | 768 | TH | t1-lesson-phone.png | shots-r9/hkico-bl-th-768.png | Choices under the fold (stacked, as gated). | 92 |
| hkico-bl | 390 | TH | t1-lesson-phone.png | shots-r9/hkico-bl-th-390.png | Nothing new found. | 92 |
| hkico-bl | 375 | TH | t1-lesson-phone.png | shots-r9/hkico-bl-th-375.png | Nothing new found. | 92 |
| hkico-bl Zoom dialog | 1440 | TH | t1-lesson.png | shots-r9z/hkico-bl-th-1440-zoom.png | Blocks 2x in the dialog; lots of white to the right of short programs. Escape returns focus to Zoom (measured). | 92 |
| hkico-bl Zoom dialog | 375 | TH | t1-lesson-phone.png | shots-r9z/hkico-bl-th-375-zoom.png | Nothing found; blocks fill the dialog width. | 93 |
| posn-trace | 3840tv | TH | t1-lesson.png | shots-r9/posn-trace-th-3840tv.png | Fixed: tabs one line, bar 60 px, Hints outline whole (tab y925-977, fold y991). | 93 |
| posn-trace | 2560 | TH | t1-lesson.png | shots-r9/posn-trace-th-2560.png | Tab detail too small on the sheet; measured tab y935-987 inside bar, fold y1351. | 92 |
| posn-trace | 1920 | TH | t1-lesson.png | shots-r9/posn-trace-th-1920.png | Fixed as 3840 (same measures). | 93 |
| posn-trace | 1440 | TH | t1-lesson.png | shots-r9/posn-trace-th-1440.png | Tabs still two lines (narrower zone) but below the fold, whole once scrolled (bar y975-1054, fold y811). | 92 |
| posn-trace | 1366 | TH | t1-lesson.png | shots-r9/posn-trace-th-1366.png | As 1440 (bar y1087-1166, fold y679). | 92 |

Not checked: EN Zoom dialog pictures (measured only: dialog opens, picture 1076x188 at 1440, 299x158 at 375; Escape closes, focus on Zoom); Zoom on later Blockly steps (Fix/Write use the editor, not this picture); keyboard walk.
Look change: Thai Jump tab label 'กระโดดไปรอบไกล' → 'ข้ามไปรอบไกล'; Blockly block picture gains a Zoom button.
