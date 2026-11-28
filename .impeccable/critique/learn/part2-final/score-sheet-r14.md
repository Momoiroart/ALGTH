# Rule 11 score sheet r14 — Phase 0 Part 2, Relief self-review — NEEDS WORK (fix pass 13 follows)

Candidate captured: `relief/tester-1120` @ `a290d643` (fix passes 11-12). Captures `captures-r14/` (72 views + classic). Sheets `.scratch/part2-capture-r14/sheets/` — **Relief opened all 18 sheets personally** (both pages; 2560, 1920, 1440, 1366, 768, 390, 375; EN/TH; light/dark; Lite 1440/390). Target `docs/plan/pictures/built/s-courses-sea-old.png`.
Independent Impeccable A r14 (binding scores, opened target + 18 sheets + 9 captures): map desktop **91**, tablet **86**, phone **89**, Lite **90**; lobby desktop **90**, tablet **88**, phone **87**, Lite **85**. Four groups pass, four do not.
Impeccable B r14: detector 0 findings on 5 files, 6 advisory type-ramp notes on student-lobby.css; 40 text samples, minimum 5.20:1 (all AA); 0 P0/P1, 3 P2, 4 P3.
Code at a290d643: tsc 0; web 4155/4155; ui 396; stage3d 22; browser Part 2 11/11 (3 lanes). Part 3 XP-once test green on desktop + phone (green-38).

Frozen list (Owner speed-up, decisions.md #7). Defects before scores:
1. REGRESSION P2 — 768 EN: "You are here" caption runs into the row "3" badge (A F1, B).
2. MOCK P2 — Lite dark lobby: lantern picture is a hard navy band, no frame (A F2, B; Lite light was fixed).
3. MOCK P2 — "Test Garden" shown on the lobby: a test name in front of a child (A F3). Cause: the synthetic fixture's world name.
4. TASTE P2 — sea reads empty; one island (A F4). Ruling: a learner with one course sees one island; no invented courses. Round 1 of 2 under the taste rule.
5. MOCK P3 — Thai "วันนี้" touches its ring outline at 390 (A F5; our gap check measured from the ring, not its outline).
6. MOCK P3 — narrow chart: the sign sits on the lantern top (A F7).
7. TASTE P3 — phone Side quests count dot outside the pill; EN greeting wraps to two balanced lines at 768/phone (A F8).
8. MOCK P3 — aged-paper edge not visible (A r13 item 2 remainder).
9. P2 — dev-blog link text hard-coded in StudentLobby.tsx (B).
10. P3 — six font sizes off the type ramp; `transition: all` on three controls; birds cut at the frame at 768 (B).
Hosted bca20099 / 096da4b4: still not reproduced; open (no tester-site sign-in).

| Page | Sizes | Langs | Themes | Live pictures | What is wrong | Score |
|---|---|---|---|---|---|---|
| /learn/courses | 2560-1366 | EN,TH | light,dark | captures-r14/courses-*.png | 4, 8 | 91 |
| /learn/courses | 768x1024 | EN,TH | light,dark | captures-r14/courses-768x1024-*.png | 1, 6, 8, 10 | 86 |
| /learn/courses | 390,375 | EN,TH | light,dark | captures-r14/courses-3*.png | 6, 8 | 89 |
| /learn/courses Lite | 1440,390 | EN,TH | light,dark | captures-r14/courses-*-lite.png | 8 | 90 |
| /learn | 2560-1366 | EN,TH | light,dark | captures-r14/lobby-*.png | 3 | 90 |
| /learn | 768x1024 | EN,TH | light,dark | captures-r14/lobby-768x1024-*.png | 3, 7 | 88 |
| /learn | 390,375 | EN,TH | light,dark | captures-r14/lobby-3*.png | 3, 5, 7 | 87 |
| /learn Lite | 1440,390 | EN,TH | light,dark | captures-r14/lobby-*-lite.png | 2, 3 | 85 |

Next: fix pass 13 — items 1, 2, 3, 5, 6, 8, 9 test-first ("Part 2 fix pass 13: r14 defects" + part2KnightArt unit). Items 4 and 7 are taste (Owner question if still under 90 next round). Item 10 P3 deferred to the list.
