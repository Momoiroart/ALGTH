# UI/UX Pro Max checklist: HKICO full test after R1-R4 (synthetic, not live)

The numbers come from `capture/shots/measure.json` (question 1) and `measure-q4.json` (question 4), both written by
capture.mjs, unless a row is marked "read off the picture" or "not checked".

| Check | Result | Evidence |
|---|---|---|
| Content priority: choices in the first screen (R1) | PASS on desktop | First choice top / limit: 1920 402/929 (TH) and 402/990 (EN); 1440 461/749; 1366 413/617. Same at q4. |
| Nested scroll regions (`scroll-behavior`) | PASS | No box scrolls on its own inside the task zone, on any view; the zone body is the one scroller. |
| No horizontal scroll | PASS | scrollWidth = viewport width on all 12 views at q1 and q4, and on the 4 closed views. |
| Consistent footer (R2) | PASS | Every phone view has the status line over the buttons; dock 91-92 px. The 375 TH q4 bucket count of 3 was checked on the picture: same footer. |
| Full-height panels (R3) | PASS | Zone bottoms are equal: 1064 x3 at 1920, 884 x3 at 1440, 752 x3 at 1366. |
| Thai wrapping, no mid-word break (R4) | PASS | `.lf-phrase` spill is 0 on every view. Closed TH 1440 and 375 pictures checked by eye: breaks only between phrases. |
| Images load, space reserved | PASS | Picture options load 5/5 on every q4 view. |
| Touch targets (48 px learners) | PASS with note | Back and main buttons are 48 px. The 5 items under 44 px are native radio dots inside full-card labels (the label is the target). |
| Thai line height >= 1.5 | PASS | Thai exam line 30.6 px at 18 px = 1.7. |
| i18n: no hard-coded strings | PASS | New copy is in pysteps/copy.ts (EN + TH). `lessonFlow.test` checks the kit holds no copy of its own. |
| Colour tokens only | PASS | The full-test CSS block has no raw hex (full-test-layout.test); the lesson-flow sheet has no raw colour (lessonFlow.test). |
| Focus states | PASS with note | Every control keeps its focus ring. The heading's programmatic-focus ring shows at load (see critique). |
| Contrast | not checked by tool this round | Tokens are unchanged from the gated kit. |
| Reduced motion | not changed | No motion was added this round. |
