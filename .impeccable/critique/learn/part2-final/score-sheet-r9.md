# Rule 11 score sheet r9 — Phase 0 Part 2, Relief self-review — NEEDS WORK

Candidate `relief/tester-1120` @ `1dc38f19`. Captures `captures-r9/` (72 views; Relief opened all 18 2x2 sheets). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent Impeccable A r9 (binding): map desktop 83, tablet 82, phone 76, Lite 82; lobby desktop 87, tablet 87, phone 84, Lite 86 — every group under 90. Impeccable B r9: detector 0, no P0/P1, 7 P2.
Code: tsc 0; web 4143/4143; ui 396/396; browser Part 2 + CK save 6/6; pgTAP ck_titles_plain 3/3 (local).

Defects (before scores):
1. Map hint says "Press Turn" while Move/Turn sit below the first screen at 768-1920 (A P2, B P3).
2. Phone course sign breaks mid-phrase ("Coding / Knight", "ทำแล้ว 0 / จาก 12") (A P2, B P2).
3. Phone/Lite 2D chart is a bare grid; not richer than the target; corner shading muddy on 3D (A P1).
4. Filler islands read as flat green discs on the 3D chart (A P1).
5. Lobby repeats "Light the camp" three times (lesson title + module title) (A P2).
6. One place has three names: nav Learn, header pill "My learning", heading "My lessons" (A P2).
7. Empty weekday marks under 3:1 (1.71 light, 1.97 dark) (B P2); 15 raw rgba() in student-lobby.css (B P2).
8. Phone: Side quests / Sign out icon-only (A P2; both have accessible names).
9. Thai bottom nav tight at 390 / two lines at 375 (A, B; earlier 16px rule).
10. Wide lobby: next-lesson card far bottom-right (A P3). Test Garden = account data (recorded only).
Hosted bca20099 / 096da4b4: still not reproduced; open.

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560-1366 | EN,TH | light,dark | captures-r9/courses-*.png | 1,3,4,6 | 83 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r9/courses-768x1024-*.png | 1,3,4 | 82 |
| /learn/courses | 390,375 | EN,TH | light,dark | captures-r9/courses-3*.png | 2,3,9 | 76 |
| /learn/courses Lite | 1440,390 | EN,TH | light,dark | captures-r9/courses-*-lite.png | 2,3 | 82 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r9/lobby-*.png | 5,6,7,10 | 87 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r9/lobby-768x1024-*.png | 5,7 | 87 |
| /learn | 390,375 | EN,TH | light,dark | captures-r9/lobby-3*.png | 5,7,8,9 | 84 |
| /learn Lite | 1440,390 | EN,TH | light,dark | captures-r9/lobby-*-lite.png | 5,7 | 86 |
