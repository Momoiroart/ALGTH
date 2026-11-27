# Rule 11 score sheet: S · Sign-in sheet, Phase 0 Part 1 (Relief self-review)

- Candidate: `relief/tester-1120`, committed in the same commit as this sheet; guarded local production build on port 5238. The sheet is captured through the adult door at Mok's fog, which is the state shown in the target.
- Target: `docs/plan/pictures/built/login-old.png`, the approved sign-in. The orange box in it is a mock note and was not built. Plan text for S: keep the moving 3D island, the two doors and "Back to the boat", and add a visible Pause motion button.
- Opened by Relief: all 32 live views, in the per-size 2×2 sheets (`sheet-*.png`, EN light / EN dark / TH light / TH dark). Phone sheets are at full CSS scale; desktop sheets are at about half scale. The target was opened at full size.
- Measured per view (`measures.json`): Sign in fully on the first screen 32/32, horizontal overflow 0, page errors 0, station kept 32/32.
- Code gate: typecheck exit 0; auth + shell 502/502; character art + motion + kit 127/127; journey browser review 7/7. Those 7 include three new tests (Sign in on the first screen, Back and Pause on one row, 2K scale), each RED first.
- Independent input:
  - Impeccable Assessment A (design review subagent): NEEDS WORK on the earlier build. Its two fixable P1 items are fixed here, and the 2K P3 item is fixed.
  - Its "dark Sign in looks disabled" item stands as designed: #ab93df on #15213a measures about 7:1, which is design.md's 4.6 contrast guard.
  - Its "wrong default door" item is a capture artefact: this sheet was opened through the adult door.
  - Assessment B (detector): 0 source findings; text contrast 6:1 or higher; no control under 44 px; visible focus on every tab stop; focus held inside the sheet.

| Screen | Size | Lang | Theme | Live picture | What is wrong (written before the score) | Score |
|---|---|---|---|---|---|---|
| S | 2560×1440 | EN | light | login-2560x1440-en-light.png | Form sits high, with empty space under it (target is the same); fog dulls the island a little | 91 |
| S | 2560×1440 | EN | dark | login-2560x1440-en-dark.png | Same as light; the selected door and Sign in share the lavender fill | 90 |
| S | 2560×1440 | TH | light | login-2560x1440-th-light.png | Reserved error-note band above Sign in shows as a gap | 90 |
| S | 2560×1440 | TH | dark | login-2560x1440-th-dark.png | Gap as TH light; the door and Sign in share a fill | 90 |
| S | TV 3840×2160 (1920 CSS, DPR 2) | EN | light | login-tv-3840x2160-en-light.png | Sharp; the right panel is empty below the form, as in the target | 92 |
| S | TV | EN | dark | login-tv-3840x2160-en-dark.png | The door and Sign in share a fill | 91 |
| S | TV | TH | light | login-tv-3840x2160-th-light.png | Reserved-note gap | 91 |
| S | TV | TH | dark | login-tv-3840x2160-th-dark.png | Gap; shared fill | 90 |
| S | 1920×1080 | EN | light | login-1920x1080-en-light.png | Closest match to the target; the Pause pill is added as the plan asks | 92 |
| S | 1920×1080 | EN | dark | login-1920x1080-en-dark.png | Shared fill | 91 |
| S | 1920×1080 | TH | light | login-1920x1080-th-light.png | Reserved-note gap | 91 |
| S | 1920×1080 | TH | dark | login-1920x1080-th-dark.png | Gap; shared fill | 90 |
| S | 1440×900 | EN | light | login-1440x900-en-light.png | Slight fog wash over Mok | 92 |
| S | 1440×900 | EN | dark | login-1440x900-en-dark.png | Shared fill | 91 |
| S | 1440×900 | TH | light | login-1440x900-th-light.png | Reserved-note gap | 91 |
| S | 1440×900 | TH | dark | login-1440x900-th-dark.png | Gap; shared fill | 90 |
| S | 1366×768 | EN | light | login-1366x768-en-light.png | The brand tile is hidden at this height (intended space saving); the heading sits close under the Back/Pause row | 90 |
| S | 1366×768 | EN | dark | login-1366x768-en-dark.png | As light; shared fill | 90 |
| S | 1366×768 | TH | light | login-1366x768-th-light.png | Tile hidden; Thai heading close to the bar; reserved-note gap | 90 |
| S | 1366×768 | TH | dark | login-1366x768-th-dark.png | As TH light; shared fill | 90 |
| S | 768×1024 | EN | light | login-768x1024-en-light.png | The caption card overlays the scene corner; empty space under the form | 91 |
| S | 768×1024 | EN | dark | login-768x1024-en-dark.png | As light; shared fill | 90 |
| S | 768×1024 | TH | light | login-768x1024-th-light.png | Caption overlay; reserved-note gap | 90 |
| S | 768×1024 | TH | dark | login-768x1024-th-dark.png | As TH light | 90 |
| S | 375×812 | EN | light | login-375x812-en-light.png | Adult door label wraps to two lines (accepted at an earlier gate); Mok is small in the 114 px strip | 90 |
| S | 375×812 | EN | dark | login-375x812-en-dark.png | As light; shared fill | 90 |
| S | 375×812 | TH | light | login-375x812-th-light.png | Thai adult label wraps; 2-line forgot note | 90 |
| S | 375×812 | TH | dark | login-375x812-th-dark.png | As TH light | 90 |
| S | 390×844 | EN | light | login-390x844-en-light.png | Adult label wraps; small Mok | 90 |
| S | 390×844 | EN | dark | login-390x844-en-dark.png | As light; shared fill | 90 |
| S | 390×844 | TH | light | login-390x844-th-light.png | Everything on one line; small Mok | 91 |
| S | 390×844 | TH | dark | login-390x844-th-dark.png | Shared fill | 90 |

**Result:** every view scores 90 or more, with no averaging, and the code checks are 100%. This is Relief self-review only: the earlier build failed an independent design review, and this candidate has not had one. Many views sit exactly on 90.

**Not covered by this sheet:**
- the student-door sheet at every size; it was covered only by the functional matrix and the fold test;
- admin laptop sizes, which do not apply to sign-in;
- 110% zoom;
- the hosted tester site;
- a physical TV.

**Known items left as designed:**
- the reserved Thai error-note band;
- the dark Sign in lavender;
- the selected door sharing the primary fill. This is the kit pill pattern; changing it is a kit-wide decision for the Owner.
