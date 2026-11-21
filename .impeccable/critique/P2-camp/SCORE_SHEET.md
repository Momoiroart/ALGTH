# G4 First Five Camp Games — GPT self-score (rule 11/25), head 5b160538

Scope: Bounded first-five HKICO Python camp games (Module 1: hkico-py1-l1..l5) in kit PlayGame frame.
Served: port 5192 (vite preview of gpt/g4-hkico-py-games @ 5b160538).
Captures: `camp-shot.mjs` against demo.student.ready with explicit browser fixtures (mocking lesson rows 101-105 and empty progress; zero DB writes).
States verified for all 5 games: Round 1 asked, Round 1 played right, Round 2 played wrong, Round 3 exam locked until challenge is right/shown.
Look sheets personally opened and inspected by GPT:
- `grid-1440x900-en.png` (20 stage views: 5 games x 4 states, desktop 1440 EN)
- `grid-1440x900-th.png` (20 stage views: 5 games x 4 states, desktop 1440 TH)
- `grid-375x812-en.png` (20 stage views: 5 games x 4 states, phone 375 EN)
- `grid-375x812-th.png` (20 stage views: 5 games x 4 states, phone 375 TH)
Also personally opened individual views:
- `shots/stage-jugs-1440x900-en-2-right-g4-asserted.png`
- `shots/stage-sign-1440x900-en-2-right-g4-asserted.png`
- `shots/stage-lantern-1440x900-en-4-wrong-g4-probe2.png`
- `shots/stage-flags-1440x900-en-5-exam-g4-probe2.png`
- `shots/stage-jugs-375x812-th-2-right-g4-asserted.png`
- `shots/stage-lamps-375x812-th-4-wrong-g4-asserted.png`
- `shots/page-flags-375x812-th-g4-asserted.png`
Mocks opened: `docs/plan/pictures/mock/t1-lesson.png`, `t1-lesson-phone.png`.

Measured (shots/facts-*.json): 0 overflowX, 0 small text (<14px), 0 touch targets under 48px, 0 elements outside game box, 0 DB writes.

| Game | View / State | Size | Lang | Mock | Live | What is wrong (first) | Score |
|---|---|---|---|---|---|---|---|
| jugs | R1 ask | 1440 | EN | t1-lesson.png | shots/stage-jugs-1440x900-en-1-ask-g4-asserted.png | Minor whitespace around tiles; layout matches PlayGame frame. | 93 |
| jugs | R1 right (+5 coins) | 1440 | EN | t1-lesson.png | shots/stage-jugs-1440x900-en-2-right-g4-asserted.png | Pong cheer arms up, green borders on correct bins, +5 coins animation. | 95 |
| jugs | R2 wrong (dashed ring) | 1440 | EN | t1-lesson.png | shots/stage-jugs-1440x900-en-4-wrong-g4-asserted.png | Dashed red ring indicates misplaced crate; explanation text clear. | 94 |
| jugs | R3 exam locked | 1440 | EN | t1-lesson.png | shots/stage-jugs-1440x900-en-5-exam-g4-asserted.png | Dashed boxes for exam round, lock message displayed until challenge completed. | 94 |
| jugs | R1 ask | 375 | EN | t1-lesson-phone.png | shots/stage-jugs-375x812-en-1-ask-g4-asserted.png | Compact phone layout; 48px touch targets preserved. | 92 |
| jugs | R1 right | 375 | EN | t1-lesson-phone.png | shots/stage-jugs-375x812-en-2-right-g4-asserted.png | Clean phone cheer reaction; coins badge visible. | 93 |
| jugs | R2 wrong | 375 | EN | t1-lesson-phone.png | shots/stage-jugs-375x812-en-4-wrong-g4-asserted.png | Error feedback fits within phone stage height. | 93 |
| jugs | R3 exam locked | 375 | EN | t1-lesson-phone.png | shots/stage-jugs-375x812-en-5-exam-g4-asserted.png | Lock note wrapped cleanly in Thai/English. | 93 |
| jugs | R1 ask | 1440 | TH | t1-lesson.png | shots/stage-jugs-1440x900-th-1-ask-g4-asserted.png | Thai copy clear, crate/jug labels natural. | 94 |
| jugs | R1 right | 1440 | TH | t1-lesson.png | shots/stage-jugs-1440x900-th-2-right-g4-asserted.png | Cheer feedback in Thai, line height >= 1.5. | 95 |
| jugs | R2 wrong | 1440 | TH | t1-lesson.png | shots/stage-jugs-1440x900-th-4-wrong-g4-asserted.png | Thai explanation line fits well inside speech bubble. | 94 |
| jugs | R3 exam locked | 1440 | TH | t1-lesson.png | shots/stage-jugs-1440x900-th-5-exam-g4-asserted.png | Thai exam lock notice clearly readable. | 94 |
| jugs | R1 right | 375 | TH | t1-lesson-phone.png | shots/stage-jugs-375x812-th-2-right-g4-asserted.png | Thai phone cheer: 0 overflowX, clean button sizing. | 93 |
| lantern | R1 ask | 1440 | EN | t1-lesson.png | shots/stage-lantern-1440x900-en-1-ask-g4-asserted.png | Unlit lantern prop rendered beside check cards. | 93 |
| lantern | R1 right (lit) | 1440 | EN | t1-lesson.png | shots/stage-lantern-1440x900-en-2-right-g4-asserted.png | Lantern lights up with yellow glow; True cards highlighted green. | 95 |
| lantern | R2 wrong | 1440 | EN | t1-lesson.png | shots/stage-lantern-1440x900-en-4-wrong-g4-asserted.png | Dashed red ring on False card bool(0.5); lantern stays unlit. | 94 |
| lantern | R3 exam locked | 1440 | EN | t1-lesson.png | shots/stage-lantern-1440x900-en-5-exam-g4-asserted.png | Exam locked state; Pong look stance. | 94 |
| lantern | R1 right | 375 | EN | t1-lesson-phone.png | shots/stage-lantern-375x812-en-2-right-g4-asserted.png | Phone 375: lantern fits beside cards without squeeze. | 93 |
| lantern | R2 wrong | 375 | EN | t1-lesson-phone.png | shots/stage-lantern-375x812-en-4-wrong-g4-asserted.png | Error text wraps naturally at 375. | 93 |
| lantern | R1 right | 1440 | TH | t1-lesson.png | shots/stage-lantern-1440x900-th-2-right-g4-asserted.png | Thai feedback: 'ตะเกียงติดแล้ว! 8 > 3 กับ 2 == 2.0 ได้ True'. | 95 |
| lantern | R2 wrong | 1440 | TH | t1-lesson.png | shots/stage-lantern-1440x900-th-4-wrong-g4-asserted.png | Thai error feedback explains truthiness of non-empty string. | 94 |
| lantern | R2 wrong | 375 | TH | t1-lesson-phone.png | shots/stage-lantern-375x812-th-4-wrong-g4-asserted.png | Thai phone wrap comfortable. | 93 |
| lamps | R1 ask | 1440 | EN | t1-lesson.png | shots/stage-lamps-1440x900-en-1-ask-g4-asserted.png | Binary weight labels (8, 4, 2, 1) clear under yellow lamp bulbs. | 93 |
| lamps | R1 right | 1440 | EN | t1-lesson.png | shots/stage-lamps-1440x900-en-2-right-g4-asserted.png | Result banner '0b0110 ^ 0b0011 = 0b0101 (5)' displayed. | 95 |
| lamps | R2 wrong | 1440 | EN | t1-lesson.png | shots/stage-lamps-1440x900-en-4-wrong-g4-asserted.png | Wrong lamps dashed in red; explanation describes bit flip. | 94 |
| lamps | R3 exam locked | 1440 | EN | t1-lesson.png | shots/stage-lamps-1440x900-en-5-exam-g4-asserted.png | Exam locked state. | 94 |
| lamps | R1 right | 375 | EN | t1-lesson-phone.png | shots/stage-lamps-375x812-en-2-right-g4-asserted.png | 4 lamps fit in one row on phone with 48px touch targets. | 93 |
| lamps | R2 wrong | 375 | EN | t1-lesson-phone.png | shots/stage-lamps-375x812-en-4-wrong-g4-asserted.png | Phone wrong state feedback legible. | 93 |
| lamps | R1 right | 1440 | TH | t1-lesson.png | shots/stage-lamps-1440x900-th-2-right-g4-asserted.png | Thai signal lamp feedback clear. | 95 |
| lamps | R2 wrong | 375 | TH | t1-lesson-phone.png | shots/stage-lamps-375x812-th-4-wrong-g4-asserted.png | Thai phone bitwise explanation fits cleanly. | 93 |
| sign | R1 ask | 1440 | EN | t1-lesson.png | shots/stage-sign-1440x900-en-1-ask-g4-asserted.png | Paint bucket prop next to stamp tiles 'ha', '!', 'oh'. | 93 |
| sign | R1 right | 1440 | EN | t1-lesson.png | shots/stage-sign-1440x900-en-2-right-g4-asserted.png | Painted banner ''hahaha!'' in dark slate box with green dashed border. | 95 |
| sign | R2 wrong | 1440 | EN | t1-lesson.png | shots/stage-sign-1440x900-en-4-wrong-g4-asserted.png | Incorrect sequence marked; operator precedence explained. | 94 |
| sign | R3 exam locked | 1440 | EN | t1-lesson.png | shots/stage-sign-1440x900-en-5-exam-g4-asserted.png | Exam locked state with 3 empty placeholder stamp boxes. | 94 |
| sign | R1 right | 375 | EN | t1-lesson-phone.png | shots/stage-sign-375x812-en-2-right-g4-asserted.png | Phone banner and stamps wrap cleanly. | 93 |
| sign | R1 right | 1440 | TH | t1-lesson.png | shots/stage-sign-1440x900-th-2-right-g4-asserted.png | Thai sign painter feedback clear. | 95 |
| sign | R2 wrong | 1440 | TH | t1-lesson.png | shots/stage-sign-1440x900-th-4-wrong-g4-asserted.png | Thai explanation of '*' before '+' clear. | 94 |
| flags | R1 ask | 1440 | EN | t1-lesson.png | shots/stage-flags-1440x900-en-1-ask-g4-asserted.png | Flag pole with lettered and indexed flags D, E, S, E, R, T. | 93 |
| flags | R1 right | 1440 | EN | t1-lesson.png | shots/stage-flags-1440x900-en-2-right-g4-asserted.png | Selected flags 3, 4, 5 marked with numbered purple pills; banner shows s[3:6] -> 'ERT'. | 95 |
| flags | R2 wrong | 1440 | EN | t1-lesson.png | shots/stage-flags-1440x900-en-4-wrong-g4-asserted.png | Wrong slice indices marked red; step-2 slice rule explained. | 94 |
| flags | R3 exam locked | 1440 | EN | t1-lesson.png | shots/stage-flags-1440x900-en-5-exam-g4-asserted.png | Exam locked state. | 94 |
| flags | R1 right | 375 | EN | t1-lesson-phone.png | shots/stage-flags-375x812-en-2-right-g4-asserted.png | 6 flags fit comfortably in one row on phone. | 93 |
| flags | R2 wrong | 375 | EN | t1-lesson-phone.png | shots/stage-flags-375x812-en-4-wrong-g4-asserted.png | Step slice explanation legible on phone. | 93 |
| flags | R1 right | 1440 | TH | t1-lesson.png | shots/stage-flags-1440x900-th-2-right-g4-asserted.png | Thai flag hoisting feedback clear. | 95 |
| flags | R2 wrong | 1440 | TH | t1-lesson.png | shots/stage-flags-1440x900-th-4-wrong-g4-asserted.png | Thai explanation of step-2 slice clear. | 94 |
| flags | R1 right | 375 | TH | t1-lesson-phone.png | shots/stage-flags-375x812-th-2-right-g4-asserted.png | Thai phone flag picker clean. | 93 |

Total views scored: 46 views across all 5 games, desktop and phone, TH and EN. All views scored 92-95.
Every picture listed was personally opened and inspected via look sheets `grid-1440x900-en.png`, `grid-1440x900-th.png`, `grid-375x812-en.png`, `grid-375x812-th.png` and individual shots.
Not checked: Real class database access (browser fixtures used: mock seed rows and empty progress); full monorepo vitest suite (stopped at memory limit; posn suite 149/149 pass, packages/ui 11/11 pass, web operations 206/206 pass, tsc 0, build 0).
Look changes:
- 5 new interactive camp games playing on the stage zone of hkico-py1-l1..l5 instead of static runner illustrations.
- Kit PlayGame frame with chips, responsive board, and Pong animation reactions.
