---
target: login sign-in sheet
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:C:\\prototype1\\.worktrees\\relief-tester\\platform\\apps\\web\\src\\features\\auth\\journey\\BoatJourney.tsx"
target_fingerprint: "sha256:5aeb30877934a6d191d1c387d506f24efb772efaa2c50c7ef5590d40c4043848"
target_path: "C:\\prototype1\\.worktrees\\relief-tester\\platform\\apps\\web\\src\\features\\auth\\journey\\BoatJourney.tsx"
timestamp: 2026-11-27T06-56-39Z
slug: src-features-auth-journey-boatjourney-tsx-f570ad93
---
Method: dual-agent (A: design-review subagent · B: detector subagent), run on build 5235 before the fixes.

Design specificity: authored for this product (live 3D island, named companion Mok, "Back to the boat"); the form card itself is generic.

Heuristics (A): 3,3,3,2,3,3,2,3,3,3 = 28/40 (Good).
Cognitive load: 3 fails (adult door default - capture artefact; dark primary/selected-door same fill; too much above the form on phones).

Priority issues and disposition:
- P1 Sign in below the fold at 375 EN (B measured 827 > 812) - FIXED: phone strip 14dvh + Back/Pause on one row; test RED->GREEN.
- P1 dark Sign in looks disabled - KEPT: #ab93df/#15213a about 7:1, design.md 4.6 contrast guard.
- P2 adult door default - NOT A DEFECT: the sheet was opened through the adult door.
- P2 Thai gap above Sign in - KEPT: #login-password-note reserves 2 lines so errors do not move the button.
- P3 form lost at 2560 - FIXED: zoom 1.3 at >=2200px; test RED->GREEN.

Detector (B): 0 source findings. Overlay (CSP bypass, 1440): icon-tile-stack (brand mark), cream-palette (design.md Sunlit Paper), bounce-easing (design.md elastic stepper) - all false positives for this design system.
Contrast 6.09-15.3:1; no control under 44px; focus visible on every tab stop; focus contained in the sheet.
