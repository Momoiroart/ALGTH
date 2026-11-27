# Rule 11 score sheet r10 — Phase 0 Part 2, Relief self-review — NEEDS WORK

Candidate `relief/tester-1120` @ `6b85e07a`. Captures `captures-r10/` (72 views; Relief opened all 18 2x2 sheets). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent Impeccable A r10 (binding): map desktop 84, tablet 84, phone 87, Lite 83; lobby desktop 85, tablet 88, phone 87, Lite 87 — every group under 90. Impeccable B r10: detector 0; 1 P1 (hard-coded English aria-labels "Explorer status"/"Voyage ribbon" + second banner landmark), P2s; all text >= 4.74:1 measured.
Code: tsc 0; web 4145/4145; ui 396/396; browser Part 2 6/6.

Defects (before scores):
1. 3D chart lost the parchment look: teal sea, grey vignette, grey grid, no paper frame; filler islets are green lily pads cut at edges (A).
2. Map pan/turn tools below the first screen at 1366-1920 (A).
3. Phone map missing the "Tap a course" instruction line (A).
4. Lite map nearly empty sea (A).
5. Wide lobby: tall empty hero; next-lesson card pinned far bottom-right (A).
6. Hard-coded English aria-labels + extra banner landmark in StudentLobby.tsx (B P1).
7. Voyage stops lack a text name; 15 raw rgba() in student-lobby.css (B P2).
8. Header pills 44px; Thai bottom nav two lines at 375 (B P2, shell).
9. Phone Side quests icon only; greeting wraps at 768; Thai orphans "2"/"สวน" (A).
10. Dotted underline under the progress caption looks like a link (A).
Hosted bca20099 / 096da4b4: still not reproduced; open.

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560-1366 | EN,TH | light,dark | captures-r10/courses-*.png | 1,2 | 84 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r10/courses-768x1024-*.png | 1,2 | 84 |
| /learn/courses | 390,375 | EN,TH | light,dark | captures-r10/courses-3*.png | 3,8 | 87 |
| /learn/courses Lite | 1440,390 | EN,TH | light,dark | captures-r10/courses-*-lite.png | 4 | 83 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r10/lobby-*.png | 5,6,7,10 | 85 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r10/lobby-768x1024-*.png | 6,7,9 | 88 |
| /learn | 390,375 | EN,TH | light,dark | captures-r10/lobby-3*.png | 6,7,8,9 | 87 |
| /learn Lite | 1440,390 | EN,TH | light,dark | captures-r10/lobby-*-lite.png | 5,6,7 | 87 |
