# Relief re-gate round 3: S sign-in, claude/t1-kit-s-p1 @ 35a779e4: APPROVED (4 minors)

- **Target:** PLAN_NOW S, `docs/plan/pictures/built/login-old.png` (opened again this round).
- **Old fix list:** `gate-S-5c4f74ab.md`, fixes 1-3.
- **Pictures:** `review/2026-11-14_s-regate3/`.
  - Contact sheets: `sheets/` (22).
  - Loader probe: `loaderbox/` (1366x768), `loaderbox-1280/` (1280x609) and `loaderbox-1366/`, frames at 400-6000 ms with `boxes.json`.
  - Motion: `clips/` (2 webm, plus a 1 fps frame strip of each that I made to look at them).
  - Every measure: `facts.jsonl`.
- **Who looked:** I opened all 22 contact sheets, the loader frames named below, both clip strips and the mock myself. Helpers did not take part this round.
- **Build:** my gate worktree `relief-s-gate` at 35a779e4, `vite preview` on 5180. Capture: `tests/review/capture-s-gate.cjs` and `s-loaderbox.cjs` (relief-hkr3b).
- **Code checks:** from Claude's HANDOFF: tsc 0, build OK, journey vitest 119/119; full vitest 11296 pass, with 3 files failing under load that pass alone (97/97). I did not rerun them.
- **Not run by me:** e2e and db reset. No data changed: the 4 role sign-ins only read data and then signed out; the wrong-password tries change nothing.

## Fixes 1-3, rechecked at 35a779e4
1. **Loader card whole at short heights: PASS.**
   - 1280x609: `.kit-orbital` 393x106 at 568,326, bottom at y 432; the board starts at y 444. The label (26 px high) is at y 396, in view.
   - 1366x768: the card ends at about y 505; the board starts at about y 524.
   - Frames opened: `loaderbox-1280/` run 1 at 900 ms, `loaderbox-1366/` run 1 at 900 ms, `loaderbox/` run 1 at 1500 ms and run 2 at 2500 ms. The whole card shows in each; no half cream box.
2. **Moon clear of the "Sign in as" pills: PASS.**
   - 1440x900: disc at about 683,220; the pills end at about y 157.
   - 1366x768: disc at about 645,210. 1920 and 1536: below the pills. 768: top left, clear of the pills.
   - 1280x609, 1366x657 and 375: the disc is behind the mountains or low in the sky, with no overlap.
3. **Phone Pause shows its word: PASS.**
   - 375 door view: EN 177x48, TH 202x48. First view: 165x48.
   - Back and Pause now wrap to two rows on the phone.

## Claude's "not checked" items, measured by me
- **Calm and lite (375 and 1440):** no Pause button, `data-calm=true`, still island. Lite: the card list and the Previous / Next bar work.
- **@110% (1366x657):** first view, both doors and the paused view fit; Sign in is in view in EN and TH.
- **Adult door:** "Parent, teacher or admin" asks for Email, with the admin help line under the password. Seen at every size, EN and TH.
- **Wrong password (375 TH):** the red error sits under the password field, the username is kept, focus goes to `login-password`, and Sign in stays in view.
- **Also measured:**
  - No sideways scroll in any view.
  - First view runs at 20 fps (the idle wake, on purpose); door views run at about 60 fps. Pause sets calm=true.
  - Keyboard: the first stop is "Skip to content" with a 3 px outline. The door opens, focus moves to `login-identifier`, and Escape closes it.
  - Back and refresh return to /login. An expired session shows sign-in with no errors.
  - All 4 roles land (/learn, /teach, /family, /admin/today) and sign out to /login.
  - Thai "หมอก" at line height 1.4 is a heading (minimum 1.35), so it passes.

## Minors (not blocking; fix when you next touch S)
- **(a) 375x812 EN adult door: Sign in starts at y 779, so about 15 px of it is below the fold.** The wrapped Back / Pause rows push it down. TH fits. The page scrolls, so it can still be reached.
- **(b) 375: "Welcome back" sits about 10 px under the Pause row.** It looks tight next to the 16-24 px gaps elsewhere.
- **(c) 1440 lite: the second row of cards is cut by the scroll box** (as last round). Previous / Next shows.
- **(d) Cold load: about 1-2 s of plain paper before the loader shows** (EN 1920 clip, frames at 0 s and 1 s; 1 fps, so this is approximate). The loader card and islands follow; the TH 375 clip shows the loader from its first frame.

## Relief score sheet (rule 11)
Mock for every row: `docs/plan/pictures/built/login-old.png`. Live: `review/2026-11-14_s-regate3/sheets/<file>`.

| Screen | Size | Lang | Live picture | What is wrong (written first) | Score |
|---|---|---|---|---|---|
| S | 1920x1080 | EN | en-1920x1080.png, clips/en-1920-* | Cold load shows plain paper for about 1-2 s (minor d). Moon below the pills. | 91 |
| S | 1920x1080 | TH | th-1920x1080.png | Nothing blocking. Thai fits. | 91 |
| S | 1440x900 | EN | en-1440x900.png, en-1440.png | Lite second card row cut (minor c). Moon clear (fix 2). Loader card whole at 300-2500 ms and in the sign-in view. | 91 |
| S | 1440x900 | TH | th-1440x900.png | As EN. | 91 |
| S | 1366x768 | EN | en-1366x768.png, en-1366.png, loaderbox/, loaderbox-1366/ | Nothing blocking. Loader card whole (fix 1); Skip ring shows on the first Tab. | 91 |
| S | 1366x768 | TH | th-1366x768.png | As EN. | 91 |
| S | 1366x657 | EN | en-1366x657.png | Nothing blocking. Moon hidden behind the mountains; Sign in in view. | 90 |
| S | 1366x657 | TH | th-1366x657.png | As EN. | 90 |
| S | 1280x609 | EN | en-1280x609.png, loaderbox-1280/ | Nothing blocking. Loader card whole, 12 px above the board (fix 1). | 90 |
| S | 1280x609 | TH | th-1280x609.png | As EN. Thai help line fits on one line. | 90 |
| S | 1536x753 | EN | en-1536x753.png | Nothing blocking. | 91 |
| S | 1536x753 | TH | th-1536x753.png | Nothing blocking. | 91 |
| S | 1366x657 @110% | EN | en-1366x657z110.png | Nothing blocking. Sign in in view in both doors. | 90 |
| S | 1366x657 @110% | TH | th-1366x657z110.png | Nothing blocking. | 90 |
| S | 768x1024 | EN | en-768x1024.png | Some empty sea low in the first view (as before). Door view complete. | 90 |
| S | 768x1024 | TH | th-768x1024.png | As EN. | 90 |
| S | 375x812 | EN | en-375x812.png | Sign in about 15 px below the fold in the adult door (minor a); "Welcome back" tight under Pause (minor b). Pause has its word (fix 3). | 90 |
| S | 375x812 | TH | th-375x812.png, th-375.png, clips/th-375-* | Tight heading gap (minor b). Long Thai username fits; wrong password error under the field with Sign in in view; loader card whole. | 90 |
| S calm | 375x812 | EN/TH | en-/th-375x812.png (calm rows) | Still island, no Pause, calm=true. Nothing blocking. | 90 |
| S lite | 375x812 | EN/TH | en-/th-375x812.png (lite rows) | Card list and Previous / Next work. | 90 |
| S calm/lite | 1440x900 | EN | en-1440x900.png | Lite second card row cut (minor c). | 90 |
| Flows | 1440x900 | EN/TH | flows.png | All 4 roles land and sign out to /login. | pass |

**Result:** every view scores 90 or more, code checks are clean in Claude's run, and there is no open code-review defect. **S is APPROVED by Relief at 35a779e4.** Minors (a)-(d) can go in with the P1 work on the same branch; I recheck them in the P1 gate pictures. S is the first part of Tranche 1; the Owner's tranche gate (rule 25) comes after P1, P1·B, P2, MAP, P3, P4 and P4·B also pass.
