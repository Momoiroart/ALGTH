# C3 Coding Knight game zone + GZ4b Kit: Claude self-score (rule 11 / 25)

Head: claude/c3-ck-template @ 5c1751dc (capture run on this head; report.json beside the shots).
Targets: approved C1 sheets (`.worktrees/claude-ck-design/art/knight/design/sheet-hero.png`, `sheet-m1.png`) for layout and
story; Kit's look = the Owner-approved cute concept (Owner, this session ~13:40: "new set of art ... is approved"; concept
`art/knight/concepts/kit-concept.png`, branch claude/c3-ck-design-hero), which replaces the C1 Blender Kit.
Owner picks 15:10 (OWNER APPROVAL 15:17): phone win = compact strip, Kit visible; Pong stays in the stage card.

Scope note: the lesson opens at the first unfinished stage of demo.student.ready (stage 8 of 12, 9x5). Win state is measured
on the kit page demo (same GameZone + MoveDock + Kit sprite), because finishing a real stage saves stars.

## What is wrong (written before the scores)

1. Landscape art is still our own simple SVG layers, plainer than the sheet's scene (C4 Module art, with the new Desert
   Island set). Most visible at 1920.
2. Kit's portrait and Pong's card sit below the board on 768 and phones (stacked layout); the child sees the board, keys and
   trail first. The board character itself carries the moves.
3. The 12 progress ticks in Pong's card wrap 9 + 3 at every size (FaceCard piece, unchanged here).
4. Keyboard hint shows in phone captures (headless Chromium reports a fine pointer; hidden on touch, pointer: coarse).
5. "Fewest: 26" can read as moves still needed (copy, unchanged here).
6. Desktop win card still dims the whole scene (Owner picked the change for phones only).

Fixed in this round (re-measured after the fix): Pong on the board -> Kit (Meshy rig strips, faces the player, sword shows,
concept purple, fills the frame); Kit's reacting face + name in the stage card; Pong no longer repeats the stage heading
(start nudge TH/EN); Kit stands 132% of a tile (150% on phones); phone win = bottom strip, Kit visible; Thai name written
with an escaped word joiner (hidden-characters guard green).

## Measured (report.json, 12 lesson views + 4 kit views)

- Board inside its slot at every size, also 9x5 and 6x5 resized: yes. Page horizontal overflow 0, page errors 0 everywhere.
- Dock bottom in the first view: 924/1080, 874/900, 730/768, 924/1024, 669/844, 669/812.
- Parallax: all 3 landscape layers moved after taps at every size.
- Win (kit, TH+EN, 1440+375): dock same size before/after, focus on Play again, Enter restarts.
- 'cut' 3/14/15 at 768/390/375 = stage-trail stops scrolled out of the trail's own scroller (by design, same as before).
- Small targets: 2 at desktop sizes, both shell header items (44 px staff-size), not in C3.

## Score per view (looks / code checks)

| View | Mock | Live | Wrong | Looks | Code |
|---|---|---|---|---|---|
| lesson EN 1920x1080 | sheet-m1 + Kit concept | lesson-en-1920x1080.png | 1, 3, 5 | 88 | 100 |
| lesson TH 1920x1080 | same | lesson-th-1920x1080.png | 1, 3 | 88 | 100 |
| lesson EN 1440x900 | same | lesson-en-1440x900.png | 1, 3, 5 | 90 | 100 |
| lesson TH 1440x900 | same | lesson-th-1440x900.png | 1, 3 | 90 | 100 |
| lesson EN 1366x768 | same | lesson-en-1366x768.png | 1, 3, 5 | 90 | 100 |
| lesson TH 1366x768 | same | lesson-th-1366x768.png | 1, 3 | 90 | 100 |
| lesson EN 768x1024 | same | lesson-en-768x1024.png | 1, 2 | 89 | 100 |
| lesson TH 768x1024 | same | lesson-th-768x1024.png | 1, 2 | 89 | 100 |
| lesson EN 390x844 | same | lesson-en-390x844.png | 1, 2, 4 | 88 | 100 |
| lesson TH 390x844 | same | lesson-th-390x844.png | 1, 2, 4 | 88 | 100 |
| lesson EN 375x812 | same | lesson-en-375x812.png | 1, 2, 4 | 88 | 100 |
| lesson TH 375x812 | same | lesson-th-375x812.png | 1, 2, 4 | 88 | 100 |
| kit win EN 1440 | sheet-hero | kit-en-1440-win.png | 6 | 90 | 100 |
| kit win TH 1440 | sheet-hero | kit-th-1440-win.png | 6 | 90 | 100 |
| kit win EN 375 | sheet-hero | kit-en-375-win.png | - | 91 | 100 |
| kit win TH 375 | sheet-hero | kit-th-375-win.png | - | 91 | 100 |

Lowest 88 (1920, 768, 390, 375: plain landscape, card below the board on narrow screens). Not a look pass: the landscape
art (C4) is the remaining gap; the hero gap that held C3 at 84 is closed.

## Pictures I opened myself (all 16, on head 5c1751dc)

lesson-{en,th}-{1920x1080,1440x900,1366x768,768x1024,390x844,375x812}, kit-{en,th}-1440-win. The kit-{en,th}-375-win pictures
were opened on the run after 5315592e (same CSS; this head only changed Thai string escapes). Not opened this round: the
zone-*-9x5 / zone-*-6x5 measurement shots (numbers only).
