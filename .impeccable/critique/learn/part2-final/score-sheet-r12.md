# Rule 11 score sheet r12 — Phase 0 Part 2, Relief self-review — NEEDS WORK

Candidate `relief/tester-1120` @ `cb7703df`. Captures `captures-r12/` (72 views; Relief opened all 18 2x2 sheets). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent Impeccable A r12 (binding): map desktop 84, tablet 82, phone 90, Lite 88; lobby desktop 90, tablet 85, phone 89, Lite 86 — six of eight groups under 90. Impeccable B r12: detector 0 on 5 files; no P0/P1; 34 text samples all >= 4.5:1 (lowest 4.74); 1 P2, 6 P3.
Code: tsc 0; web 4151/4151; ui 396/396; stage3d 19/19; Part 2 browser tests 10/10 run one at a time. Fix pass 9 closed r11 defects 1-9 test-first (red-27..29).

Defects (before scores):
1. Full-mode map plainer than the target: no sand frame / wave lines (phone and Lite have them); big beige clouds read as a stain and are cut at the frame (A P1, B P3).
2. Move/Turn bar sits on the chart; plaque close to the tower; tablet crop (A).
3. Lite map: no still islets/shoal; island small at 1440 (A).
4. 768 lesson path: star stop hidden in a sideways scroll, current ring cut at the left (B P2); path label placement (A).
5. "Test Garden" chip and bubble outside the art panel (A); the name itself is synthetic account data (B P3).
6. Tablet/phone greeting wraps to two lines (by design since pass 9 — whole name wins; A still counts it).
7. Thai tile notes break mid-sentence ("ถึง / เลเวล 2", "เปิด / เกาะสวน"): phrases whole, sentence split (Relief + A).
8. Thai course card shows "ชุดที่ 1 · จุดไฟให้แคมป์" (module label + lesson name) vs lessons "บทที่ N" (A).
9. Lite light: dark circle behind the lantern on the lilac panel (A).
10. Header Learn chip looks selected on Home; compass "N" hard-coded and unreadable; two radii off-token; 2560 no max width (B P3).
Hosted bca20099 / 096da4b4: still not reproduced; open (no tester-site sign-in).

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560-1366 | EN,TH | light,dark | captures-r12/courses-*.png | 1,2,10 | 84 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r12/courses-768x1024-*.png | 1,2 | 82 |
| /learn/courses | 390,375 | EN,TH | light,dark | captures-r12/courses-3*.png | — (A 90) | 90 |
| /learn/courses Lite | 1440,390 | EN,TH | light,dark | captures-r12/courses-*-lite.png | 3 | 88 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r12/lobby-*.png | 10 (A 90) | 90 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r12/lobby-768x1024-*.png | 4,5,6,8 | 85 |
| /learn | 390,375 | EN,TH | light,dark | captures-r12/lobby-3*.png | 6,7,8 | 89 |
| /learn Lite | 1440,390 | EN,TH | light,dark | captures-r12/lobby-*-lite.png | 9 | 86 |
