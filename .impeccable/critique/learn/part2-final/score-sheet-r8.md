# Rule 11 score sheet r8 — Phase 0 Part 2, Relief self-review — NEEDS WORK

Candidate `relief/tester-1120` @ `30a33c30`. Captures `captures-r8/` (72 views; Relief opened all 18 2x2 sheets). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent review (binding over Relief's eye): Impeccable A r8 scores every view group under 90 — map desktop 80, tablet 80, phone 78, Lite 70; lobby desktop 82, tablet 83, phone 80, Lite 81. Impeccable B r8: detector 0 findings, no P0/P1, 2 P2, 6 P3. No view passes; no averaging.
Code checks: tsc 0; web 4143/4143; browser Part 2 tests 4/4 + fix pass 3 GREEN.

Defects (written before any score; all view rows below score < 90 until fixed):
1. Map hint says "Press Turn", but Move/Turn and the arrow pad are below the first screen at 768-1920 and absent on phone (A P1, B P3).
2. Light-mode 3D chart has a heavy dark vignette; reads murky vs the target's light parchment (A P1).
3. Unlabelled scenery islets on the map look tappable; one labelled course (A P1, partly test data: one course).
4. "Level" names both the XP level and the lesson ("Level 1 · Light the camp" / "ด่านที่ 1"); lobby "Lesson 1 of 5" vs map "0 of 12" (A P1). Lesson/module titles are course content in the DB -> OWNER DECISION.
5. Lite map is a flat teal grid without paper texture or scenery (A P1).
6. Thai bottom nav wraps at 375/390; Thai XP card wraps "2" at 390 (A P2, B P3).
7. Phone map hides the instruction line; phone pin lacks "0 of 12 done" (A P2, B P3).
8. Lobby hero empty at 1920/2560; lantern art not obviously Knight (A P2).
9. "All courses" chip unclear (A P2); "My learning" pill low contrast in light (B P3).
10. Dev "Supabase connected" strip visible at 2560 (A P3, B P2; shell).
11. "Test Garden" / "CK Learner" English in Thai views: synthetic account data, not UI copy (recorded only).
Hosted bca20099 / 096da4b4: still not reproduced; open.

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560,1920,1440,1366 | EN,TH | light,dark | captures-r8/courses-*.png | 1,2,3,4,9,10 | 80 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r8/courses-768x1024-*.png | 1,2,3 | 80 |
| /learn/courses | 390x844,375x812 | EN,TH | light,dark | captures-r8/courses-3*.png | 1,6,7 | 78 |
| /learn/courses Lite | 1440x900,390x844 | EN,TH | light,dark | captures-r8/courses-*-lite.png | 5,7 | 70 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r8/lobby-*.png | 4,8,9 | 82 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r8/lobby-768x1024-*.png | 4 | 83 |
| /learn | 390x844,375x812 | EN,TH | light,dark | captures-r8/lobby-3*.png | 4,6 | 80 |
| /learn Lite | 1440x900,390x844 | EN,TH | light,dark | captures-r8/lobby-*-lite.png | 4 | 81 |
