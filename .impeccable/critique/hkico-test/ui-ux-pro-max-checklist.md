# UI/UX Pro Max checklist: HKICO full test, round 3 (synthetic, not live)

The numbers come from `capture/r3/measure.json` (q1), `measure-q4.json`, `measure-gloss.json` and `measure-empty.json`,
all written by capture.mjs, unless a row says "read off the picture" or "not checked".

| Check | Result | Evidence |
|---|---|---|
| Content priority: task rows in the first screen (fix 1) | PASS on desktop, text choices | Last row / limit: 1920 751/989, 1440 774/809, 1366 657/677 (gloss 658/677). q4 picture choices: rows below "More below" (noted). |
| Choices in the first screen | PASS on desktop | First choice in the first screen on every desktop view, q1, q4, gloss and empty. |
| Chip/card reflow, TH = EN (N1, `chip-collection-reflow`) | PASS | Cols = 2 in TH and EN with the gloss at 1920, 1440, 1366, 768; odd last card spans. |
| Image sizing (fix 3) | PASS | Picture width / zone: 471/505, 338/372, 318/352, 560/704 (768), 317/343 (375). Aspect kept, `object-fit:contain`. |
| Empty state (fix 4, `empty-states`) | PASS | Icon 32 px, centred = yes on 10 of 10 empty views; wording true stacked or side by side (read off the pictures). |
| Consistent footer (fix 5) | PASS | Dock rows: 1 on desktop and 768, 2 on phone (status over the button, by design). |
| Nested scroll regions | PASS | Only the zone body scrolls (q4 lists `kit-zone-body`, the designed scroller). |
| No horizontal scroll | PASS | scrollWidth = viewport width on all 46 captured views. |
| Thai wrapping | PASS | `.lf-phrase` spill 0 on every view; gloss wraps inside its spanning card (read off the pictures). |
| Touch targets (48 px learners) | PASS with note | Buttons 48 px; the 5 items under 44 px are native radio dots inside full-card labels. |
| Thai line height >= 1.5 | PASS | Exam line 1.7; 1366 short block sets the step name to 1.35 (heading, allowed). |
| i18n | PASS | New copy (`noImage`, `have`, `heldCheck`, `doneWhen`) is in pysteps/copy.ts, EN + TH. |
| Colour tokens only | PASS | full-test-layout.test: no raw hex in the full-test block. |
| Accessibility of hidden text | PASS | At 1366 "Choose 1" is visually hidden with clip-path; the fieldset legend still names it. |
| Focus states | PASS with note | Heading programmatic-focus ring shows at load (unchanged). |
| Contrast | not checked by tool this round | Tokens unchanged from the gated kit. |
| Reduced motion | not changed | No motion added. |
| Focus not obscured (round 4 F1, `focus-not-obscured`, `focus-not-obscured-enhanced`, `fixed-element-offset`) | PASS | capture/r4/focus.json: every focus move at 768x1024, 390x844, 375x812 TH+EN, q1 text and q4 pictures, plus the q1 Thai gloss: card bottom <= dock top (min 12 px) and the input centre and card bottom edge hit the card. Margin off: 12 fails. |
