# HKICO nine papers · self-score on app 226ea2e9 (probe commit 0875fba0; same app code)

Target: the SET 6–7 restricted test screen (Code / Task / Stage, approved earlier) and the pack's v2 papers. Live: `D:/ALGTH-Work/runs/Relief/hkico-papers/0875fba0/` (real local sign-in, real Edge restricted-lesson, real RPCs; synthetic local keys, never the real key). Self-score is not the gate.

| View | What is wrong (first) | Score |
|---|---|---:|
| Blockly 4 Q1 1440 EN (en-1440-2-blockly4-open) | Options read "A A … E E": the letter and an option text that is only the letter (choices are in the picture); Pong's stage says "desert" on a Blockly paper | 86 |
| Scratch 4 Q1 after Check 1440 EN (en-1440-2b-scratch4-right) | Same duplicated letters; the server mark "right" shows by the answer | 87 |
| Python 7 paused 390 TH (th-390-3-python7-paused) | The "not scored yet" line sits above the test and scrolls away on a phone; the per-question line says "locked, not marked" | 86 |
| Course list 390 TH (th-390-1-list) | Papers listed under one module at a time (Scratch first); the course card name "HKICO papers" is plain | 88 |

Measured (probe, TH 390 + EN 1440): 3 paper links listed in the Scratch module; Blockly 4 opens by direct link with no class; Scratch 4 Q1 'a' marked right by the server; Python 7 shows the not-scored line, answer saved with correct null, no "Mark my test"; DB read-back `1004:1:a:true 3007:1:b:null`; SET 6 still opens on its class path.
Not checked: all nine papers question by question, Scratch 8 Q4 label on screen (payload carries a–e/A–E per Engineer2; QA gate #88669), keyboard-only, finishing a round and its score page, dark theme. Real keys are the Owner's install.
