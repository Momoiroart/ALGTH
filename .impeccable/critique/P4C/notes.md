# P4·C self-score notes (GPT, 20 Nov), written as each look sheet in grids/ is opened

Mock: `.impeccable/critique/P4C-target/out-en/P4C class page EN.png` and `out-th/P4C class page TH.png` (1440×900, AUTO-APPROVED 20 Nov 12:05).
Live: Demo Class A, branch gpt/t1-p4c-1120 @ d6b709c6, preview 5188. Pictures `shots/`, look sheets `grids/`.
States: overview = class fully set up (4 ticks); nolink = target state (parent-links read answered empty in the browser);
next = after pressing the band's Next; add = "Add a pupil at the school" open; teacher = "Change teacher" open.

Common to every view (not repeated per row):
- Shell is the real admin shell (top bar, side nav), not the mock's simplified one (Relief build note 1: keep the real shell).
- Course is "Luau Lab · Robotics" (the seed's class course); no pay line because that course has no pay rule in the
  local seed (the mock shows a pay line for HKICO Python). Not a defect of the page; Lessons card shows pay when a rate exists.
- The facts line + "No weekly time is saved" hint sit between the band and the tabs (existing page parts kept); the mock has none.
  Pushes the cards ~150 px lower than the mock.

| View | What is wrong | Score |
|---|---|---|
| overview en 3840tv | Matches mock structure; band 4 ticks; cards two columns. Wide gap right of the pupil card text at TV width; head "Book meetings" stays the main button when ready (correct). | 92 |
| overview en 2560 | Same as 3840tv at 100%; type looks small relative to screen (100% at 2K, by rule). Pupils card shorter than side column: empty area under it. | 91 |
| overview en 1920 | Close to mock. Extra facts line + hint (common). | 93 |
| overview en 1440 | Mock size. Differences from mock: "New first password" sits under the name (the pill takes the row width), "Add a pupil without a login" is a quiet third button on its own line (mock has 2 add buttons; the no-login way is kept on purpose). Cards a bit lower (common). | 92 |
| overview en 1366 | Same as 1440, side column narrower; all Change buttons whole. | 92 |
| overview en 768 | One column: band 2×2, pupils, lessons, details; Change buttons right. Top of pupils card below the first window (facts + hint between). | 91 |
| overview en 390 | One column, every button full width 44 px, band one part per row. Account settings in the shell top bar wraps to 2 lines (shell, not this page). Bottom tab bar over the page end: checked by probe-bottom (see below). | 90 |
| overview th 3840tv | Thai words whole, no clipped vowels/tone marks; same layout as EN TV. | 92 |
| overview th 2560 | As EN 2560; small at 100% on 2K. Empty area under the pupils card. | 91 |
| overview th 1920 | Close to mock TH; Thai buttons whole. | 93 |
| overview th 1440 | Mock size TH. Same differences as EN 1440. | 92 |
| overview th 1366 | Whole Thai labels; "เปลี่ยนเวลาเรียน" fits beside its value. | 92 |
| overview th 390 | One column; Thai 2-line hint wraps fine; shell "ตั้งค่าบัญชี" squeezed (shell). | 90 |
| overview th 375 | As 390; facts line wraps to 3 rows. | 90 |
| overview th 768 | One column, band 2×2; Thai hint wraps 2 lines beside its button. | 91 |
| overview en 1366x657 | Laptop: only head + band above the fold (cards start ~595 px); Book meetings in view. | 90 |
| overview en 1280x609 | Same; side column narrower, all buttons whole. | 90 |
| overview en 1536x753 | Fine; cards start below the fold except the band. | 91 |
| overview en 1366x657z110 | 110%: "Link another parent" drops under the parent (left); all whole. | 90 |
| overview th 1366x657 | Fine, Thai whole. | 90 |
| overview th 1280x609 | DEFECT D1: "เปลี่ยนเวลาเรียน" wraps under its value and sits LEFT while the other Change buttons are right. Fix: detail button pushed to the end when it wraps. | 86 → recheck |
| overview th 1536x753 | Fine. | 91 |
| overview th 1366x657z110 | DEFECT D1 again (Change times left-aligned under value). | 86 → recheck |
| nolink th 1440 | Target state TH: band amber Parents part, "เหลืออีก 1 อย่าง", Next ถัดไป: เชื่อมผู้ปกครอง in view; pupil row missing-parent words amber (not red, Relief note 2) + ringed Link button. Same differences as overview 1440. | 92 |
| nolink en 390 | Band one part per row, Next full width inside the band, missing-parent words + Link a parent full width. | 91 |
| nolink th 375 | As 390; Thai missing words wrap 2 lines cleanly. | 90 |
| nolink en 3840tv | Matches target closely (wide). | 93 |
| nolink en 2560 | As TV at 100%; small type on 2K. | 91 |
| nolink en 1920 | Closest to the mock: band, ringed Link a parent, cards. | 94 |
| nolink en 1366 | Band "Teacher, room, times" wraps to 3 lines in a narrow part (Next takes the room); still readable. | 90 |
| nolink en 1440 | Mock size, target state: matches the mock's band, ringed pupil row and cards; differences = shell, facts+hint, 3rd add button, New first password under the name. | 92 |
| nolink en 768 | Band 2×2 + full-width Next inside the band; pupil row with Link a parent right; slice 2 = page end. | 91 |
| nolink en 375 | Band one per row, Next full width; missing-parent words wrap; Link a parent full width. Slice 2 = page end. | 90 |
| nolink en 1366x657 | Next in view on the fold; band Class details sub wraps to 2 lines. | 90 |
| nolink en 1280x609 | Same as 1366x657, narrower; everything whole. | 90 |
| nolink en 1536x753 | Fine. | 91 |
| nolink en 1366x657z110 | 110%: Next in view; band sub wraps; all whole. | 90 |
| nolink th 3840tv | Thai target state whole; missing words one line at TV. | 92 |
| nolink th 2560 | As TV at 100%; small on 2K. | 91 |
| nolink th 1920 | Thai target state whole, matches mock. | 93 |
| nolink th 1366 | DEFECT D2: band part name "รายละเอียดชั้นเรียน" breaks mid-word (รายละเอียดชั้น / เรียน) next to the Next button. Fix: band names never break inside a word. | 85 → recheck |
| nolink th 768 | Band 2×2 + full Next; Thai missing words 2 lines; fine. | 91 |
| nolink th 390 | One per row; fine. | 90 |
| nolink th 1280x609 | DEFECT D2 (worse): with Next beside the 4 parts, every Thai part is squeezed: "ให้แล้ว 3 จาก 35 / บท", "เชื่อมแล้ว 0 จาก 1 / คน", "รายละเอียดชั้น / เรียน" break mid-phrase. D1 also (Change times left). Fix: below 1400 px the band puts Next under the four parts (parts get the full width). | 80 → recheck |
| nolink th 1366x657z110 | DEFECT D2 same as 1280x609 ("ครู ห้อง เวลา / เรียน"); D1 (Change times left). | 80 → recheck |
| nolink th 1536x753 | Parts whole; missing words wrap "คนนี้ / ไม่ได้" in the pupil row (natural Thai break, fine). | 90 |
| next en 1440 | After Next: scrolled to the pupil row, ring on the row, focus on it (measured: DIV#pupil-…). Matches the target's "ringed row". | 93 |
| next th 375 | Same on phone; ringed row with Link button in view above the tab bar. | 91 |
| next en 390 | Same. | 91 |
| add en 1440 | "Add a pupil at the school" opens a box under the buttons with its heading (focused), the existing pick + "Add to class", and "Done adding". The pick is the old plain select (reviewed form, kept). | 90 |
| add th 375 | Box full width; select text cut by its own width ("demo.stu…", native select). CAPTURE ARTIFACT: skip link + bottom bar drawn mid-page (pointer at 1,1; fixed bar in full-page picture) - capture fixed for r2. | 89 → recheck |
| teacher en 1440 | "Change teacher" opens the box with the existing class form (name, dates, teacher, status, code, branch, platform, Save). Long and plain next to the kit cards; helper lines 13 px (old form). Capture artifact: skip link. | 88 → recheck |
| teacher th 390 | Same; artifact (skip link + bar mid-page). | 88 → recheck |
| overview en 375 | Same as 390; facts line wraps to 3 rows ("1 student" alone). Slice 2 is only the page's end (grey filler). | 90 |
