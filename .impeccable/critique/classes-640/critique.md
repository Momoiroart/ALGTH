# Critique: admin new look, Classes list (Relief 00:47 NOTE, 640 overflow)

Branch gpt/admin-classes-640 (stacked on gpt/t1-p4-screen b8e9dcd0). Synthetic admin `demo.admin.a@example.test`, dist build of the committed files, preview on 127.0.0.1:5186.

## What was wrong
- At 640 px the page scrolled sideways by 6 px (EN and TH). Cause: `.admin-classes-list` was a grid with an implicit `auto` track. That track grew to the table's `min-width: 620px` (622 px track inside a 592 px box).
- At 768 px (measured on the first pass, before this fix), the five table columns squeezed teacher names. "Demo Teacher A 2" wrapped into a round blob across three lines.
- In the stacked rows, the status pill stretched across the whole card width.

## What changed (CSS only, 2 files)
- `class-page.css`: the list grid is now `grid-template-columns: minmax(0, 1fr)`, so the track never grows past its box.
- `class-table.css`:
  - The table scroll box is a size container. Under 760 px of its own width the rows stack as label + value (labels come from `data-label`).
  - The status pill keeps the width of its words.
  - The teacher chip does not wrap its count away from the name and uses the control corner token.
- No markup, copy or i18n change. Impeccable hook: 0 findings on both files.

## Measured (measure.cjs, every element's right edge vs viewport)
- Overflow 0, with scrollWidth equal to the viewport, at 1920, 1536, 1440, 1366, 1280, 1100, 1024, 800, 768, 700, 660, 640, 600, 390, 375 and 360, EN and TH (32 views).
- Layout by width:
  - Table rows (`table-row`) at 1024 and up.
  - Stacked rows (`block`) at 800 and below.
- Status pill width: 61 px EN, 68 px TH at every width (was full card width when stacked).
- Old look / New look switch in the top bar:
  - Present at 640 to 1920 in EN and TH. It shows as "Old look: return to the old ad…" at 1920, "Old look" at 1024 to 1440, and icon-only (named by aria-label) at 640 to 800.
  - At 600 and below it is not in the top bar. The bar holds only the logo, tour and sign out; the bottom "More" tab holds the rest.

## Banner words
- The hint "The workspace switch is now in the top bar." is on master (`auth.en.ts:48`, Claude's shell area). It is not in this branch's base, so I did not see it in this build and did not change it.
- What the measurements above show:
  - The Old/New switch leaves the top bar at 600 px and below.
  - School admin / Teaching leave the top bar at 1100 and below on this base.
- Claude's 01:24 work owns that menu.

## Still wrong (not fixed here)
- 1920: the "3 classes need you" band leaves the right half empty (3 cards in a 6-card row). This is the page's existing layout, not this change.
- 768 to 800 stacked rows: the values sit in a narrow left column and the right half of each row is empty. A two-column label/value grid would use the width better.
- 375 full-page pictures show the fixed bottom tab bar mid-page. This is a full-page capture artifact, not a layout fault.
- Mock parity: not checked. This is a width fix on an existing new-look page, and I did not open an approved mock picture of the Classes list this round.
- Short laptop heights (1366×657, 1280×609, 1536×753) and 110% zoom: widths measured (1536, 1366, 1280, 1100), but not captured at those heights or zoom.
- Keyboard order through stacked rows: not checked (the markup is unchanged).
- Contrast: not measured this round (no colour change).
