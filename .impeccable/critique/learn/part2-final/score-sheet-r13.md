# Rule 11 score sheet r13 — Phase 0 Part 2, Relief self-review — NEEDS WORK

Candidate captured: `relief/tester-1120` @ `2fbc5d8f` (fix pass 10). Captures `captures-r13/` (72 views; Relief opened 12 of the 18 2x2 sheets covering both pages, every size, EN/TH, light/dark and Lite). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent Impeccable A r13 (binding): map desktop 84, tablet 85, phone 88, Lite 86; lobby desktop 87, tablet 87, phone 88, Lite 76 — all eight under 90. Impeccable B r13: detector 0 on 5 files; 23 text samples all >= 4.5:1; 1 P1 (Lite hard square), 1 P2, 5 P3.
Code at 2fbc5d8f: tsc 0; web 4151/4151 (one gsap timer flake on the first run, clean rerun); ui 396/396; stage3d 19/19; browser Part 2 11/11 one at a time. Fix pass 10 closed the eight r12 defects test-first, each rerun alone (CK_DEFECT).
After the capture: the Lite hard-square regression (A P1, B P1) is fixed test-first in the next commit (red-31 then GREEN); its views are NOT yet recaptured or rescored.

Defects (before scores):
1. Lite lobby: the lantern picture's navy square shows on the light lilac panel (A P1 76, B P1); fixed after capture, not yet re-shot.
2. Map poorer than the target chart: no dashed sea routes, rhumb lines, shoals or aged-paper edge; ~80% empty sea (A P1).
3. Course plaque covers the lantern tower at 1366/1440/768 (A P1).
4. Paper clouds cut at the frame and crowding the column letters (A P2, B P3).
5. Pong pin has no "You are here" label (A P2).
6. Mixed names: "Module 1" vs "3 units"; "Play next lesson" vs "Continue" (A P2).
7. Header "Learn" pill looks active on Home; contrast 4.62 (A P2, B P3).
8. Old token names var(--ink)/var(--surface); raw corner radii; Thai "วันนี้" touches the ring; 375 map labels crowd (B P2/P3).
Hosted bca20099 / 096da4b4: still not reproduced; open (no tester-site sign-in).

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560-1366 | EN,TH | light,dark | captures-r13/courses-*.png | 2,3,4,5 | 84 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r13/courses-768x1024-*.png | 2,3,4,5 | 85 |
| /learn/courses | 390,375 | EN,TH | light,dark | captures-r13/courses-3*.png | 2,5,8 | 88 |
| /learn/courses Lite | 1440,390 | EN,TH | light,dark | captures-r13/courses-*-lite.png | 2,5 | 86 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r13/lobby-*.png | 6,7 | 87 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r13/lobby-768x1024-*.png | 6,7,8 | 87 |
| /learn | 390,375 | EN,TH | light,dark | captures-r13/lobby-3*.png | 6,8 | 88 |
| /learn Lite | 1440,390 | EN,TH | light,dark | captures-r13/lobby-*-lite.png | 1 | 76 |
