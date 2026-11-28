# Impeccable Assessment A - r15 - Coding Knight lesson stage (Desert L1, Frost L6, Star L8)

Code head under review: dbdd3eeb (from capture set). Reviewer: Assessment A (design review, read-only).
Method: Impeccable critique (Assessment A only) + UI/UX Pro Max checklist + game-ui-ux / game-feel lens.
Standard: PLAN_NOW Coding Knight game-zone template (one fixed game area, same size every stage, only the board changes, button panel at the very bottom of the game area, stage card on the right, module theme colour + story) and design.md "Lantern Isles" (48 px learner targets, Thai line height >= 1.35 headings / >= 1.5 body, tokens).
Measurements are pixel reads off the PNGs (approximate, +-2 px); nothing was run in a browser. Not checked: motion, sound, reactions, keyboard focus, real contrast ratios with a meter (estimates only).

## Pictures opened (all personally)

Sheets (24/24):
- `.scratch/part2-capture-r15/sheets/lesson-desert-{2560x1440,1920x1080,1440x900,1366x768,768x1024,390x844,375x812,tv3840x2160}.png`
- `.scratch/part2-capture-r15/sheets/lesson-frost-{2560x1440,1920x1080,1440x900,1366x768,768x1024,390x844,375x812,tv3840x2160}.png`
- `.scratch/part2-capture-r15/sheets/lesson-star-{2560x1440,1920x1080,1440x900,1366x768,768x1024,390x844,375x812,tv3840x2160}.png`

Full-size captures (`.impeccable/critique/learn/part2-final/captures-r15/`):
- `lesson-frost-1440x900-en-dark.png`
- `lesson-frost-1920x1080-en-light.png`
- `lesson-star-tv3840x2160-th-dark.png`
- `lesson-star-390x844-th-dark.png`

Older reference (problem baseline): `C:/prototype1/review/2026-11-25_ck-batch1-gate/ck-l6-planplayer-en-desktop.png`, `ck-l8-star-board-en-desktop.png`.

## What is fixed since the reference pictures

- Frost: no visible inset frame. The snow painting runs edge to edge of the game area at every size (frost sheets, all 8).
- Star: no hard layer boundary between sky and rock plates. The sky, aurora and rocks read as one painting (star sheets, all 8; star TV TH dark full size).
- Tour no longer covers the board or dock in the captured first screen (tour skipped; nothing overlaps).
- Dark mode: the old white-on-cream chips are gone. "0 queued / Fewest" chips are dark text on cream and read well.
- Board readability: cream tiles + white flag tile read clearly on all three backgrounds, light and dark.

## Frozen findings list (one complete list)

| # | Tag | Sev | Finding | Pictures |
|---|-----|-----|---------|----------|
| 1 | MOCK-MISMATCH | P1 | **Game area is not the same size on every stage.** Desert (one-button dock) fits in the viewport; Frost and Star add a "Repeat count" row so the dock grows and runs past the bottom of the viewport. The keyboard hint line is cut in half and the button row sits on the viewport edge at 1920x1080, 1440x900, 1366x768 and TV. Plan: one fixed game area, only the board changes. | frost/star 1920, 1440, 1366, tv sheets; lesson-frost-1920x1080-en-light; lesson-star-tv3840x2160-th-dark |
| 2 | MOCK-MISMATCH | P1 | **Play / Clear are not in the bottom button panel.** The queued-program bar with Play and Clear floats at the top centre of the game area; the arrows and the action button are at the bottom. The child queues at the bottom then has to travel up to press Play. Plan: button panel at the very bottom of the game area. | frost/star all sizes |
| 3 | REGRESSION | P1 | **Dark mode controls are low contrast again (Owner's earlier note).** In dark mode the dock buttons turn pale lavender with white "Sword" text (estimated about 2:1). The disabled Play chip is muted purple on dark slate, and the Clear chip is grey text on grey (about 2-2.5:1). The arrow icons on pale lavender are OK; the text labels are not. | frost/star 1440 dark (full size lesson-frost-1440x900-en-dark), 1366/1920/2560/768/390/375 dark quadrants, star TV TH dark |
| 4 | MOCK-MISMATCH | P1 | **Phone: the program bar covers half the stage.** At 390 and 375 the "Queued program" bar wraps into a two-row, translucent white sheet over the top half of the game area (light) and a dark slab (dark). Frost and Star backgrounds are mostly hidden and the board is pushed down onto the rock edge. This is a new framed layer: the kind of hard plate the Owner rejected. | frost/star 390x844, 375x812 sheets; lesson-star-390x844-th-dark |
| 5 | MOCK-MISMATCH | P1 | **Phone and tablet: the stage card (the task) is below the fold.** At 390, 375 and 768 the first screen shows the board and dock but not the instruction ("Repeat 6 times..."). Only "Stage 1 of 12" peeks in at the bottom. Students cannot see what to do in 5 seconds. | all 390, 375, 768 sheets |
| 6 | MOCK-MISMATCH | P1 | **Tablet 768: the dock is cut at the bottom on Frost and Star.** The Sword/Torch row is half off-screen in the first view. | frost/star 768x1024 |
| 7 | MOCK-MISMATCH | P2 | **Module theme colour is barely visible.** All three modules use the same midnight dock, the same purple buttons and the same lavender stage-card header. The only theme cue is Star's red Torch button. Plan: each module has its own theme colour. | all sheets |
| 8 | MOCK-MISMATCH | P2 | **The story (knight on the way to save the princess) is absent from the first screen.** The stage card gives only the mechanic ("march right across the snow"). Nothing on screen says why Kit is in this place. | all sheets |
| 9 | REGRESSION / consistency | P2 | **Lesson title format differs by stage.** Desert shows "Lesson 1 · Light the camp"; Frost and Star show "Coding Knight · Lesson 6 · Snowy peaks". The breadcrumb chip also duplicates the title one line above. On phone the Star EN title wraps and left-aligns ("The dragon / tower") while the others are centred. | desert vs frost/star all sizes; star 390/375 EN |
| 10 | REGRESSION / consistency | P2 | **The stepper differs at 768/390.** Frost and Star have prev/next arrows and a "Swipe for more stages" hint; Desert has neither and the 11th dot is clipped at the edge. | 768, 390, 375 sheets |
| 11 | MOCK-MISMATCH | P2 | **Some controls are under 48 px tall** (learner rule). Measured on lesson-frost-1440x900-en-dark: Play/Clear chips about 46 px; repeat-count select about 54x46; "Reset stage" about 46 px; stepper dots about 46 px. | lesson-frost-1440x900-en-dark, lesson-frost-1920x1080-en-light |
| 12 | MOCK-MISMATCH | P2 | **Thai: the Torch label "คบเพลิง" is crammed** under the flame icon in a 48 px button. The text touches the bottom edge on phone and TV (clip risk for vowels and tone marks). In the Desert TH heading, the last word "ธง" sits alone on the second line. | star 390/375 TH, star TV TH dark; desert TH all desktop sizes |
| 13 | MOCK-MISMATCH | P2 | **Dark mode: the inactive stepper numbers and dashed rings are dim grey on navy** (about 3:1). The "Pong the sand seal" name and the secondary hint line in the stage card are also dim. | all dark quadrants |
| 14 | TASTE | P3 | **The board is small for the game area at desktop/TV.** The tile strip is about 35-37% of the stage width, so a large empty sky or sand surrounds a thin strip. The stage reads as a backdrop rather than a place Kit walks in. | 2560, 1920, TV sheets |
| 15 | TASTE | P3 | **The Pong block in the stage card has a deep left indent.** The text column starts at the avatar's right edge for every line, and the avatar is centred vertically, so the block looks unanchored. The Desert 12 progress circles repeat the stepper. | all desktop sheets |
| 16 | TASTE | P3 | **The desktop stage card is short with an empty column below it.** The card ends at about 45% of the game-area height, leaving a blank right rail beside the dock. | 1920, 2560, TV sheets |

Counts: REGRESSION 3 (#3, #9, #10); MOCK-MISMATCH 10 (#1, #2, #4, #5, #6, #7, #8, #11, #12, #13); TASTE 3 (#14-#16). Severity: P0 0, P1 6, P2 7, P3 3.

## Group scores (pass mark 90, no averaging)

| Group | Score | Points lost to |
|---|---|---|
| Lesson desktop (2560/1920/1440/1366) | 76 | #1 dock cut / game area size differs (-8), #2 Play at the top (-6), #7 theme colour (-3), #9 title inconsistency (-2), #11 sub-48 controls (-2), #8/#14-16 (-3) |
| Lesson tablet 768 | 68 | #5 task below the fold (-10), #6 dock cut (-8), #2 (-5), #10 stepper inconsistency (-3), #7/#8 (-3), #11 (-3) |
| Lesson phone 390/375 | 60 | #4 program sheet covers the stage (-14), #5 task below the fold (-10), #2 (-5), #9 title wrap (-3), #12 Thai Torch label (-3), #10 (-2), #11 (-3) |
| Lesson dark (all sizes) | 72 | #3 low-contrast dock text and Play/Clear (-14), #13 dim stepper and secondary text (-5), plus #1/#2 inherited (-9) |
| Lesson TV 3840x2160 | 77 | #1 dock cut at the bottom (-8), #2 (-5), #14 small board (-4), #12 Thai Torch label (-3), #7 (-3) |

No group passes.

## Nielsen heuristics (summary)

1 Status 3 · 2 Real world 3 · 3 Control 3 · 4 Consistency 2 · 5 Error prevention 3 · 6 Recognition 2 · 7 Flexibility 3 (keyboard hints) · 8 Minimalist 2 · 9 Recovery n/a (no error state captured) · 10 Help 3 = 24/36 (67%, Acceptable).

## Top fixes (in order)

1. Make the game zone one fixed size and move the whole control set (queue strip, Play, Clear, repeat count, arrows, action) into the bottom dock. One fixed dock height fits the viewport at 1366x768 and up, for every stage.
2. Dark-mode dock: keep the buttons saturated Lantern Amethyst with white text (or dark text on pale lavender). Give Clear and disabled Play at least 3:1 visible boundaries and 4.5:1 text.
3. Phone and tablet: no overlay sheet on the stage. Put a compact one-line task banner above the game area so the instruction is visible on the first screen. Keep the dock fully visible.
4. One title format and one stepper pattern on every stage. Make every learner control at least 48 px tall.
5. Add a module theme tint (dock top edge, stage-card header, action button) and one line of story in the stage card.
