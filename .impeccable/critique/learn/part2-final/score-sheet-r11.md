# Rule 11 score sheet r11 — Phase 0 Part 2, Relief self-review — NEEDS WORK

Candidate `relief/tester-1120` @ `d9b1bc11`. Captures `captures-r11/` (72 views + classic ref; Relief opened all 18 2x2 sheets, plus 1:1 crops of the phone bottom bar). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent Impeccable A r11 (binding): map desktop 83, tablet 85, phone 88, Lite 87; lobby desktop 85, tablet 85, phone 84, Lite 85 — every group under 90. Impeccable B r11: detector 0 on 5 files; no P0/P1; text contrast all >= 4.74:1 measured; 4 P2.
Code: tsc 0; web 4151/4151; ui 396/396; stage3d 18/18; Part 2 browser tests run ONE AT A TIME on d9b1bc11: whole Knight art, fix list, passes 2-5 pass (browser-rerun-d9b1bc11-tests-1-6.txt); passes 6 and 8 pass after the greeting fix (green-24, green-25/26); pass-8 test RED on the old code (red-25).
Fixed this round (Owner list): Thai phone bottom menu one short word per tab (ตาราง, โลก; full name for screen readers) on both pages; Side quests a labelled 48 px pill on phones.

Defects (before scores):
1. Desktop 3D island pale/clay-like vs the gold phone/Lite island: two looks for one map (A P1).
2. Unlabelled decor islets (green chain E2-E4) read as extra courses (A P1).
3. Dark-mode Open course: white on light lilac, est. < 3:1 (A P1, not measured by B — B's 25 measured spots >= 4.74).
4. 3D grid lines drawn over the island; faint ghost ring left of it (B P2).
5. Phone/tablet greeting truncated "Hello, CK L…" (A, B P2).
6. Header "Learn" pill 44-45 px and looks selected on Home (B P2, shell).
7. Lesson-path card tall (~140 px) pushes the hero down; week squares look like checkboxes; no "today" label (A).
8. Thai orphans "เลเวล 2", "เกาะสวน"; Side quests badge outside the pill (A).
9. Lite light-mode hero a flat heavy navy block (A).
10. Test Garden chip = synthetic account data (recorded only).
Hosted bca20099 / 096da4b4: still not reproduced; open (no tester-site sign-in).

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560-1366 | EN,TH | light,dark | captures-r11/courses-*.png | 1,2,3,4,6 | 83 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r11/courses-768x1024-*.png | 1,2,3,4 | 85 |
| /learn/courses | 390,375 | EN,TH | light,dark | captures-r11/courses-3*.png | 3 | 88 |
| /learn/courses Lite | 1440,390 | EN,TH | light,dark | captures-r11/courses-*-lite.png | 3 | 87 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r11/lobby-*.png | 6,7 | 85 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r11/lobby-768x1024-*.png | 5,7 | 85 |
| /learn | 390,375 | EN,TH | light,dark | captures-r11/lobby-3*.png | 5,7,8 | 84 |
| /learn Lite | 1440,390 | EN,TH | light,dark | captures-r11/lobby-*-lite.png | 7,9 | 85 |
