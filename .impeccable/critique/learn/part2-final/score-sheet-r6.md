# Rule 11 score sheet r6 — Phase 0 Part 2 (default Learn pages), Relief self-review

Candidate: `relief/tester-1120` @ `ae717859` (code). Captures `captures-r6/` (dev build via playwright.ck-gate.config.ts, synthetic CK learner slot 9, removed after; dark = the learner's saved theme_mode).
Mock/target: `docs/plan/pictures/built/s-courses-sea-old.png` (sea chart: parchment, grid, compass, plaques, routes) + PLAN_NOW MAP measures; lobby has no mock picture (plan text + the Part 1-approved Lantern Isles look). AppSheet: bca20099, 096da4b4, 54dd2030, BUG-001, IMP-001.
Opened by Relief: all 72 views via 18 2x2 sheets (`.scratch/part2-capture-r6/sheets/`), plus the target. No averaging; defects written first.

**Result: NEEDS WORK.** Relief's first pass scored every view 90-92; that is WITHDRAWN. The independent Impeccable Assessment A on the same captures (impeccable-assessment-A-r6.md) scores every view group 80-87 (map desktop 80, tablet 80, phone 86, Lite 84; lobby 85-87), and Assessment B (impeccable-assessment-B-r6.md) found defects this sheet did not record. Per Rule 11 a missed defect blocks the gate, so the per-row scores below are NOT a pass.
Open fix list (r6):
1. Desktop/tablet 3D chart is sepia line art with unlabelled filler discs; it differs from the coloured 2D chart, has no route or learner token, and the filler discs cover grid letters C/D (A P1, B P2).
2. Compass covers grid row label 4; at 768 islands are cut at the edges and the compass sits on an island (A P2, B P2).
3. Course shown twice on the map page; the second row is cut by the phone tab bar (A P2).
4. Words a child does not know: "Pause the island motion", "Switch to Rotate", "Hard step"; lesson titles say "Level 1" / Thai "ด่านที่" (stage), which clashes with the XP Level and IMP-001 (A P1/P2).
5. student-lobby.css: 27 raw hex values that stay light in dark mode; learner text 13-14px in Thai (B P1/P2).
6. Shell "My learning" pill small and low contrast, repeats the Learn nav (A P3, B P2; shell area).
7. "Test Garden" on Thai pages is the fixture's own world name (tests/support/local-db.ts studentAccountSql), learner data, not UI copy: recorded, not a code defect.
8. Hosted broken images bca20099 / 096da4b4: still not reproduced locally.
Code checks: tsc 0; web unit 4141/4141; ui 396/396; browser Part 2 3/3 (whole Knight art; fix list; fix pass 2: AA scan of every word light+dark, 48px controls, no sail/stage/island-number words, Lite badge, tablet fold, sea chart grid/compass/plaque/route, Knight island 3D+2D, plaque anchored). RED runs saved in fix-pass/ (red-1..10).
Still open, outside this pass: hosted broken-image reports bca20099/096da4b4 are not reproduced on the local candidate (Knight assets load, 200 valid WebP on the tester host anonymously); per the Owner, no tester-site sign-in, AppSheet is the source.
Kit pieces used: MapFrame, MapStop (new `plaque` prop), YouAreHere, SetOffBar, PlaceCardRow/PlaceCard, MapTrail (packages/ui/src/map.tsx). Assets: approved Toybox stills only (sea-map-r1/island-knight.webp, story-r12/waypoint-knight-*, quest-r16/course-knight) — no new, licensed or paid assets.

| Page | Size | Lang | Theme | Live picture | What is wrong (written first) | Score |
|---|---|---|---|---|---|---|
| /learn | 2560x1440 | EN | light | captures-r6/lobby-2560x1440-en-light.png | whole lantern; wide stage leaves empty sides, quest card in the corner (minor) | 90 |
| /learn | 2560x1440 | EN | dark | captures-r6/lobby-2560x1440-en-dark.png | whole lantern; wide stage leaves empty sides, quest card in the corner (minor) | 90 |
| /learn | 2560x1440 | TH | light | captures-r6/lobby-2560x1440-th-light.png | whole lantern; wide stage leaves empty sides, quest card in the corner (minor) | 90 |
| /learn | 2560x1440 | TH | dark | captures-r6/lobby-2560x1440-th-dark.png | whole lantern; wide stage leaves empty sides, quest card in the corner (minor) | 90 |
| /learn | 1920x1080 | EN | light | captures-r6/lobby-1920x1080-en-light.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1920x1080 | EN | dark | captures-r6/lobby-1920x1080-en-dark.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1920x1080 | TH | light | captures-r6/lobby-1920x1080-th-light.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1920x1080 | TH | dark | captures-r6/lobby-1920x1080-th-dark.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1440x900 | EN | light | captures-r6/lobby-1440x900-en-light.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1440x900 | EN | dark | captures-r6/lobby-1440x900-en-dark.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1440x900 | TH | light | captures-r6/lobby-1440x900-th-light.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1440x900 | TH | dark | captures-r6/lobby-1440x900-th-dark.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1366x768 | EN | light | captures-r6/lobby-1366x768-en-light.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1366x768 | EN | dark | captures-r6/lobby-1366x768-en-dark.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1366x768 | TH | light | captures-r6/lobby-1366x768-th-light.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 1366x768 | TH | dark | captures-r6/lobby-1366x768-th-dark.png | whole lantern, card clear of it; 'Hard step' chip still a placeholder count (minor) | 92 |
| /learn | 768x1024 | EN | light | captures-r6/lobby-768x1024-en-light.png | Side quests in greeting row; next lesson first, Continue on first screen; picture below (by design) | 91 |
| /learn | 768x1024 | EN | dark | captures-r6/lobby-768x1024-en-dark.png | Side quests in greeting row; next lesson first, Continue on first screen; picture below (by design) | 91 |
| /learn | 768x1024 | TH | light | captures-r6/lobby-768x1024-th-light.png | Side quests in greeting row; next lesson first, Continue on first screen; picture below (by design) | 91 |
| /learn | 768x1024 | TH | dark | captures-r6/lobby-768x1024-th-dark.png | Side quests in greeting row; next lesson first, Continue on first screen; picture below (by design) | 91 |
| /learn | 390x844 | EN | light | captures-r6/lobby-390x844-en-light.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 390x844 | EN | dark | captures-r6/lobby-390x844-en-dark.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 390x844 | TH | light | captures-r6/lobby-390x844-th-light.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 390x844 | TH | dark | captures-r6/lobby-390x844-th-dark.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 375x812 | EN | light | captures-r6/lobby-375x812-en-light.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 375x812 | EN | dark | captures-r6/lobby-375x812-en-dark.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 375x812 | TH | light | captures-r6/lobby-375x812-th-light.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn | 375x812 | TH | dark | captures-r6/lobby-375x812-th-dark.png | round Side quests, 48px rail, Continue above bar (707<722 TH 375); picture below first screen (by design) | 91 |
| /learn/courses | 2560x1440 | EN | light | captures-r6/courses-2560x1440-en-light.png | 3D sea chart; very wide sea with unlabelled scenery islands; Move/Rotate and card row below first screen (allowed) | 90 |
| /learn/courses | 2560x1440 | EN | dark | captures-r6/courses-2560x1440-en-dark.png | 3D sea chart; very wide sea with unlabelled scenery islands; Move/Rotate and card row below first screen (allowed) | 90 |
| /learn/courses | 2560x1440 | TH | light | captures-r6/courses-2560x1440-th-light.png | 3D sea chart; very wide sea with unlabelled scenery islands; Move/Rotate and card row below first screen (allowed) | 90 |
| /learn/courses | 2560x1440 | TH | dark | captures-r6/courses-2560x1440-th-dark.png | 3D sea chart; very wide sea with unlabelled scenery islands; Move/Rotate and card row below first screen (allowed) | 90 |
| /learn/courses | 1920x1080 | EN | light | captures-r6/courses-1920x1080-en-light.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1920x1080 | EN | dark | captures-r6/courses-1920x1080-en-dark.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1920x1080 | TH | light | captures-r6/courses-1920x1080-th-light.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1920x1080 | TH | dark | captures-r6/courses-1920x1080-th-dark.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1440x900 | EN | light | captures-r6/courses-1440x900-en-light.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1440x900 | EN | dark | captures-r6/courses-1440x900-en-dark.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1440x900 | TH | light | captures-r6/courses-1440x900-th-light.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1440x900 | TH | dark | captures-r6/courses-1440x900-th-dark.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1366x768 | EN | light | captures-r6/courses-1366x768-en-light.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1366x768 | EN | dark | captures-r6/courses-1366x768-en-dark.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1366x768 | TH | light | captures-r6/courses-1366x768-th-light.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 1366x768 | TH | dark | captures-r6/courses-1366x768-th-dark.png | 3D sea chart restored (paper, grid, compass disc, plaque on Knight Toybox island); Open course / Play next lesson distinct; card row below fold (allowed) | 91 |
| /learn/courses | 768x1024 | EN | light | captures-r6/courses-768x1024-en-light.png | 3D sea chart with Knight Toybox island + plaque; grid letters C-E touch drawn island outlines at the top edge (minor); bar above fold | 90 |
| /learn/courses | 768x1024 | EN | dark | captures-r6/courses-768x1024-en-dark.png | 3D sea chart with Knight Toybox island + plaque; grid letters C-E touch drawn island outlines at the top edge (minor); bar above fold | 90 |
| /learn/courses | 768x1024 | TH | light | captures-r6/courses-768x1024-th-light.png | 3D sea chart with Knight Toybox island + plaque; grid letters C-E touch drawn island outlines at the top edge (minor); bar above fold | 90 |
| /learn/courses | 768x1024 | TH | dark | captures-r6/courses-768x1024-th-dark.png | 3D sea chart with Knight Toybox island + plaque; grid letters C-E touch drawn island outlines at the top edge (minor); bar above fold | 90 |
| /learn/courses | 390x844 | EN | light | captures-r6/courses-390x844-en-light.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 390x844 | EN | dark | captures-r6/courses-390x844-en-dark.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 390x844 | TH | light | captures-r6/courses-390x844-th-light.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 390x844 | TH | dark | captures-r6/courses-390x844-th-dark.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 375x812 | EN | light | captures-r6/courses-375x812-en-light.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 375x812 | EN | dark | captures-r6/courses-375x812-en-dark.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 375x812 | TH | light | captures-r6/courses-375x812-th-light.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses | 375x812 | TH | dark | captures-r6/courses-375x812-th-dark.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn Lite | 1440x900 | EN | light | captures-r6/lobby-1440x900-en-light-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; card clear of lantern | 91 |
| /learn Lite | 1440x900 | EN | dark | captures-r6/lobby-1440x900-en-dark-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; card clear of lantern | 91 |
| /learn Lite | 1440x900 | TH | light | captures-r6/lobby-1440x900-th-light-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; card clear of lantern | 91 |
| /learn Lite | 1440x900 | TH | dark | captures-r6/lobby-1440x900-th-dark-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; card clear of lantern | 91 |
| /learn Lite | 390x844 | EN | light | captures-r6/lobby-390x844-en-light-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; next lesson first, Continue above bar, lantern below first screen (by design) | 91 |
| /learn Lite | 390x844 | EN | dark | captures-r6/lobby-390x844-en-dark-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; next lesson first, Continue above bar, lantern below first screen (by design) | 91 |
| /learn Lite | 390x844 | TH | light | captures-r6/lobby-390x844-th-light-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; next lesson first, Continue above bar, lantern below first screen (by design) | 91 |
| /learn Lite | 390x844 | TH | dark | captures-r6/lobby-390x844-th-dark-lite.png | Lite: plain dark stage (no backdrop), badge solid deep gold, lantern whole; next lesson first, Continue above bar, lantern below first screen (by design) | 91 |
| /learn/courses Lite | 1440x900 | EN | light | captures-r6/courses-1440x900-en-light-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 1440x900 | EN | dark | captures-r6/courses-1440x900-en-dark-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 1440x900 | TH | light | captures-r6/courses-1440x900-th-light-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 1440x900 | TH | dark | captures-r6/courses-1440x900-th-dark-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 390x844 | EN | light | captures-r6/courses-390x844-en-light-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 390x844 | EN | dark | captures-r6/courses-390x844-en-dark-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 390x844 | TH | light | captures-r6/courses-390x844-th-light-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
| /learn/courses Lite | 390x844 | TH | dark | captures-r6/courses-390x844-th-dark-lite.png | 2D chart: grid A-F/1-4, compass disc, plaque on island, Pong dashed route; only one course so the sea is sparse vs target's five plaques (data, not design) | 90 |
