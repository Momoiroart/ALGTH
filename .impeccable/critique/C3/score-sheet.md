# C3 Coding Knight game zone: Claude self-score (rule 11 / 25)

Head: claude/c3-ck-template @ 64b8edac (pictures from the capture run after it; same CSS).
Target (pass mark): approved C1 design sheets `.worktrees/claude-ck-design/art/knight/design/sheet-hero.png` and
`sheet-m1.png` (C1 D5 approval 20 Nov 20:54: layout, story, names; knight + background to be upgraded).
Live pictures: `.impeccable/critique/C3/capture/shots/` (lesson-*, zone-*, kit-*-win). Measurements: `shots/report.json`
(written by `capture/c3.mjs`).

Scope note: the lesson opens at the first unfinished stage for demo.student.ready (stage 8 of 12, 9x5 board). 6x5 and 9x5 fit
was also measured by resizing the real board's DOM in the page (measurement only). Win state is measured on the kit page
demo (same GameZone + MoveDock pieces), because finishing a real stage saves stars to the demo account.

## What is wrong (written before the scores)

1. The hero on the board is still Pong (seal sprite) standing in for Kit the Knight. The approved sheet shows Kit. Fix =
   step C3·GZ4b (knight upgrade, Blender then Meshy, plan posted 10:20). This is the main reason no view reaches 90.
2. 1920x1080: lots of plain landscape around the board (the board keeps a 72 px tile cap); the scene reads emptier than
   the sheet's richer scene. Landscape art is our own simple SVG layers, not yet the sheet's richness (C4 art).
3. The keyboard hint shows in phone captures because headless Chromium reports a fine pointer; on a touch phone it hides
   (pointer: coarse rule). Not checked on a real touch device.
4. Pong's face card uses one still portrait for every mood (no separate faces yet; part of GZ4b art).
5. The win card's Thai title can leave one short word on its own line (375: "... ไปถึงธง / แล้ว"). Words are whole.

Fixed during this self-check (re-measured after the fix): dock below the first view at 1440x900 and 1366x768 (now 874/900
and 730/768); Thai win title split inside a word (text-wrap balance removed); white path tiles fought the desert (now pale
sand inside the game zone); move keys swapped for Next/Replay on a win (now the same dock stays, disabled, win card over
the board, focus moved to its main button, returned to the dock after).

## Measured (all 12 lesson views + 4 kit views, report.json)

- Board inside its slot at every size, also at 9x5 and 6x5: yes (0 failures). Knight on the board: yes.
- Scene height follows the viewport only: 560 (1920x1080, 768x1024), 510 (1440x900), 378 (1366x768), 300 (390, 375).
- Dock bottom inside the first view on PC/laptop sizes: 924/1080, 874/900, 730/768.
- Page horizontal overflow: 0 at every size. Page errors: 0.
- Parallax: all 3 landscape layers move after two taps (GSAP, no polling); calm/reduced motion: CSS forces them still (rule
  present, test passes; not captured in calm mode).
- Win (kit, TH+EN, 1440+375): dock and scene sizes identical before/after; focus on Play again; Enter restarts.
- Move keys 56 px desktop / 48 px phone; small targets on the page: 2, both in the app shell header (44 px staff-size
  "My learning" and "Check again"), not in C3.

## Score per view (looks / code checks)

| View | Mock | Live | Wrong (see list) | Looks | Code |
|---|---|---|---|---|---|
| lesson EN 1920x1080 | sheet-hero, sheet-m1 | lesson-en-1920x1080.png | 1, 2, 4 | 84 | 100 |
| lesson TH 1920x1080 | same | lesson-th-1920x1080.png | 1, 2, 4 | 84 | 100 |
| lesson EN 1440x900 | same | lesson-en-1440x900.png | 1, 4 | 86 | 100 |
| lesson TH 1440x900 | same | lesson-th-1440x900.png | 1, 4 | 86 | 100 |
| lesson EN 1366x768 | same | lesson-en-1366x768.png | 1, 4 | 86 | 100 |
| lesson TH 1366x768 | same | lesson-th-1366x768.png | 1, 4 | 86 | 100 |
| lesson EN 768x1024 | same | lesson-en-768x1024.png | 1, 4 | 86 | 100 |
| lesson TH 768x1024 | same | lesson-th-768x1024.png | 1, 4 | 86 | 100 |
| lesson EN 390x844 | same | lesson-en-390x844.png | 1, 3, 4 | 85 | 100 |
| lesson TH 390x844 | same | lesson-th-390x844.png | 1, 3, 4 | 85 | 100 |
| lesson EN 375x812 | same | lesson-en-375x812.png | 1, 3, 4 | 85 | 100 |
| lesson TH 375x812 | same | lesson-th-375x812.png | 1, 3, 4 | 85 | 100 |
| kit win EN 1440 | sheet-hero | kit-en-1440-win.png | 1 | 87 | 100 |
| kit win TH 1440 | sheet-hero | kit-th-1440-win.png | 1 | 87 | 100 |
| kit win EN 375 | sheet-hero | kit-en-375-win.png | 1 | 86 | 100 |
| kit win TH 375 | sheet-hero | kit-th-375-win.png | 1, 5 | 85 | 100 |

Lowest 84. No view reaches 90: the template (layout, sizing, dock, win, motion) is done; the look gate waits for GZ4b.

## Pictures I opened myself

Final run: lesson-th-1366x768, zone-th-375x812-6x5, zone-en-1440x900 (after the tile fix), kit-en-1440-win, kit-th-375-win.
Earlier runs of the same views (before the tile tint and/or dock-height fix): lesson-en-1440x900, lesson-en-1366x768,
lesson-th-375x812, lesson-th-1920x1080, lesson-en-768x1024, lesson-en-390x844. Not opened in any run: lesson-en-1920x1080,
lesson-th-1440x900, lesson-th-768x1024, lesson-th-390x844, lesson-en-375x812, kit-en-375-win, kit-th-1440-win, and the
zone-*-9x5 / zone-*-6x5 files other than the one above. Their scores rest on the measurements and the matching size/language
I did open; Relief should open them.
