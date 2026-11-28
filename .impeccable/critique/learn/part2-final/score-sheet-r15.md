# Rule 11 score sheet r15 — Phase 0 (Parts 2-4), Relief self-review — NEEDS WORK

Captured on `relief/tester-1120` @ `dbdd3eeb`: `captures-r15/` (177: Learn pages 72 + classic, Knight lessons Desert L1 / Frost L6 / Star L8 at 2560, 1920, 1440, 1366, 768, 390, 375 and school TV 3840x2160 (1920x1080 @2x), TH/EN, light/dark; TV for both Learn pages). Sheets `.scratch/part2-capture-r15/sheets/` (44).
Relief opened personally: lesson sheets frost/star/desert 1440, frost 1366, frost 768, star 1920, star 390, desert 390, desert TV; page sheets lobby 1440 Lite, courses 768, lobby TV (12 of 44). **Not every sheet opened by Relief this round: the gate cannot pass on r15.**
Independent Impeccable A r15 pages (all 20 page sheets): map desktop 88, tablet 84, phone 90, Lite 86, TV 91; lobby desktop 90, tablet 89, phone 88, Lite 86, TV 91.
Independent Impeccable A r15 lessons (all 24 lesson sheets): desktop 76, tablet 68, phone 60, dark 72, TV 77.
Impeccable B r15 (31 captures, 58 contrast samples): every active text >= 4.5:1 (dock 6.05-7.31, chips 12.06, Saved 7.13/10.47); no baked background frame (worst line 43%); no P0.
Code at dbdd3eeb: tsc 0, web 4156, ui 396, stage3d 22, all 20 Phase 0 browser tests green. After capture, a5949b02 fixed "game area below the fold" + phone two-row program bar (Part 4 test red-42 -> green-42) — not yet recaptured.

Defects (frozen list; A estimates overruled by B's measurements where they disagree — dock contrast is measured 6-7:1, not 2:1):
Lessons
1. MOCK P1 — Frost/Star game area ran past the first screen (dock hint cut) at 1920/1440/1366/768/TV. FIXED after capture (a5949b02), needs recapture.
2. MOCK P1 — Play / Clear sit at the top of the game area; the plan puts the button panel at the very bottom of the game area.
3. MOCK P1 — phone: program bar was a two-row sheet over half the stage. FIXED after capture (a5949b02), needs recapture.
4. MOCK P1 — phone/tablet: the task card is below the fold (the stage card follows the game area).
5. MOCK P2 — module theme colour barely shows; no visible story line (plan: each module its own theme colour and story).
6. MOCK P2 — title format differs: "Lesson 1 · …" (L1) vs "Coding Knight · Lesson 6 · …" (L6/L8).
7. P2 — trail ‹ › buttons 32x48 (learner 48 px rule); grid.css raw hex for dark done/now trail states and 2 raw radii (B).
8. TASTE P2 — disabled Play/Clear read as missing to a child (WCAG-exempt).
9. P3 — Thai: "ธง" alone on a line in the L1 heading; "คบเพลิง" tight in the Torch key.
Learn pages
10. REGRESSION P2 — 768: the lone course sign covers column letters C/D (pass 13 moved it above the tower).
11. REGRESSION P2 — Lite lobby: the discovery bubble runs over the lantern window frame; dark-on-dark in Lite dark.
12. TASTE P2 — sea reads empty (one course = one island). Second round under 90 -> Owner question.
13. TASTE P3 — phone Side quests count dot half outside its pill; EN greeting on two lines at 768/phone. Second round -> Owner question.
14. TASTE P2 — 2560 map page leaves the lower half blank.
15. Ruling — "Lantern Garden" chip stays English on Thai pages: it is the learner's own world name (data), not UI copy; not translated.
Hosted bca20099 / 096da4b4: not reproduced; open (no tester-site sign-in).

| Surface | Group | Live pictures | What is wrong | Score (A) |
|---|---|---|---|---|
| /learn/courses | desktop 2560-1366 | captures-r15/courses-* | 12, 14 | 88 |
| /learn/courses | tablet 768 | courses-768x1024-* | 10, 12 | 84 |
| /learn/courses | phone 390/375 | courses-3* | — | 90 |
| /learn/courses | Lite | courses-*-lite | 12 | 86 |
| /learn/courses | TV | courses-tv3840x2160-* | — | 91 |
| /learn | desktop | lobby-* | — | 90 |
| /learn | tablet | lobby-768x1024-* | 13 | 89 |
| /learn | phone | lobby-3* | 13 | 88 |
| /learn | Lite | lobby-*-lite | 11 | 86 |
| /learn | TV | lobby-tv3840x2160-* | — | 91 |
| Knight lesson | desktop | lesson-*-{2560..1366}-* | 1, 2, 5, 6, 7 | 76 |
| Knight lesson | tablet 768 | lesson-*-768x1024-* | 1, 2, 4 | 68 |
| Knight lesson | phone | lesson-*-3* | 3, 4 | 60 |
| Knight lesson | dark | lesson-*-dark | 8 | 72 |
| Knight lesson | TV | lesson-*-tv3840x2160-* | 1, 2 | 77 |

Next: fix pass 14 test-first — lessons 2, 4, 5, 6, 7, 9; pages 10, 11; then r16 capture with every sheet opened by Relief; Owner questions on 12 and 13.

Owner decisions 29 Nov (TEAM_CHAT OWNER APPROVAL): item 12 -> keep one island; item 13 -> keep as is. Both closed.
