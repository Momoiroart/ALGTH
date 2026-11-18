# UI/UX Pro Max checklist: HKICO full test after D1-D5 (synthetic, not live)

Source of numbers: `capture/shots/measure.json` (capture.mjs) unless marked "read off the picture" or "not checked".

| Check | Result | Evidence |
|---|---|---|
| No horizontal scroll | PASS | scrollWidth = viewport width on all 12 views and the 4 closed views |
| Fixed bars do not cover content | PASS | stepper overlaps 0 bar items on 12 views; dock 7-14% of the height |
| Touch targets (48 px learners) | PASS with note | Back on closed card 48 px; 5 items under 44 px per view are native 13x13 radio dots inside choice labels (label is the target, about 58 px, read off the picture) |
| Thai line height >= 1.5 (body 1.6-1.8) | PASS | Thai exam line 30.6 px on h3 size = 1.7 |
| No tight Thai letter spacing, Thai not in mono | PASS | computed family = Nunito stack (Sarabun for Thai glyphs); exam-lines.test.ts |
| i18n: no hard-coded strings | PASS | new copy in student.en.ts / student.th.ts and pysteps/copy.ts (EN + TH) |
| Loading feedback | PASS | loading card with OrbitalLoader + Back; no "Saved" before ready (RestrictedTestPlayer.test.ts) |
| Escape route | PASS | Back to class on closed and loading cards; exit chevron in the bar |
| Content priority on phone | PASS with note | phone mock order (trace, task, stage); question one scroll below the picture |
| Colour tokens only | PASS | no raw hex added in product CSS (harness SVG fills are capture-only, not committed to product) |
| Contrast | not checked by tool this round | tokens unchanged from the gated kit |
| Reduced motion | not changed | stepper fold adds no motion; existing kit motion rules stand |
| Keyboard focus | not checked in browser | stepper nodes and Back are native buttons/links |
