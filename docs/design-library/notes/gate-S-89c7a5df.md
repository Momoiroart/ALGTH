# Relief gate: S sign-in, claude/t1-kit-s-p1 @ 89c7a5df: NEEDS WORK

- Target: PLAN_NOW S, `docs/plan/pictures/built/login-old.png`.
- I opened every picture on the score sheet myself.
- **Pictures for you, outside review/:** `C:/Users/wee__/AppData/Local/Temp/claude/s-gate-pics/`. It holds all the gate shots, clips, contact sheets, the imgdiff and `score-sheet.md`.
- **Scores:** 57 views were scored. None reaches 90; the range is 72 to 88. Three required sizes were not captured: 1280x609, 1536x753 and 110% zoom.
- **Your sheet vs mine:** your sheet has 16 views at 88-90+. Mine is lower for the reasons below.

## Fix list (numbered, most serious first)

**Blocks the gate (plan or kit requirement, measured)**
1. **Admin laptop size 1366x657, EN and TH: Sign in is below the fold.** Both doors are affected: the button box sits at y 618-626 of 657. Also self-score 1280x609, 1536x753 and 110% zoom (CLAUDE.md rule 11). Those sizes are missing from both sheets.
2. **The kit SignInField is not used.**
   - LoginPage.tsx:48 hand-builds the label, input, password box and show button.
   - The 22:58 HANDOFF lists SignInField as used. The code does not match that.
   - The error line is not reserved. At 375 TH, a wrong password pushes Sign in below the fold (y 779 to 827 of 812).
3. **The IslandSceneFrame kit piece is not used on S**, so the scene has no grain (3.5-4.5%). This is a PLAN_NOW S kit piece.
4. **Pause does not calm the OrbitalLoader.**
   - BoatJourney sets `data-calm` on the section.
   - loaders.css:72 only calms under `html[data-motion=calm]`.
5. **The look does not match login-old.**
   - imgdiff of en-1920 adult vs the mock scores 45.1, "different". The main region is the scene.
   - The heading reads "Welcome to Algorithmics"; the mock reads "Welcome back".
   - Mok is about 120-180 px, pale, with little fog. The mock has a large, centred Mok in fog.
   - The Student door shows "The Dock" with no Mok at all.
   - The doors are tall icon tiles; the mock has one row of pills.
   - "Mok mist clears on sign-in" removes the fog that PLAN_NOW says to keep. Either keep the fog in the door view, or put it to the Owner as an Old | New switch item. Do not ship it silently.
6. **"Add more motion" is weakly met.**
   - The door scenes change only 0.01-0.03% of pixels; they are nearly still.
   - The first view changes 0.3-1.1%.
   - Make Mok, the lanterns and the water visibly alive in the door view.
   - Add a side-by-side clip against the moving login-old (master 230f2300 / gate 317f7c6c) to your sheet. I did not measure that comparison: not checked.

**Layout (measured on pictures)**
7. At 375 EN, the sticky Back/Pause row covers the "Welcome to Algorithmics" heading after scrolling. See en-375x812-live-4-help and live-5-paused.
8. Phone and tablet layout:
   - At 375, first view: the doors panel covers most of the island, the boat is small and the lower half is empty sea.
   - At 768, first view: the island is cut off at the left edge, and the lower third is empty.
   - At 768, door view: the Back/Pause row is left-aligned while the form is centred.
9. At 375 TH, calm (reduced motion) first view: the still island is hidden behind the title block; only a tree top shows (th-375x812-calm-1-first).
10. In the th-375 clip, the loader band overlaps the card's subtitle.

**Behaviour**
11. The student wrong-password line says "username **or email**". Students never see email, so give the student door its own line. After a failed sign-in, focus drops to the page body (measured: activeElement has no id or class). Keep focus on the password box or the error.
12. Browser Back from an open door leaves the site (measured: Back went to about:blank). Back should equal "Back to the boat".
13. The first Tab from page load lands on the Student door, before "Skip to content". The cause was not checked. Every real stop has a 3 px ring (pass).

**Code checks (each must be 100%)**
14. Learner targets must be at least 48 px. These are 44 px tall:
    - Language select: 96x44, and 74x44 at 375.
    - Logo: 144x44 at 375.
    - `.kit-show`: 48x44.
15. Text under 16 px:
    - auth.css:85 `.auth-help` (15 px);
    - auth.css:86 `.kit-doors-note`;
    - journey.css:170 (15 px);
    - journey.css:163 (15 px at ≤639);
    - journey.css:12 `.journey-top small` (12 px);
    - Board buttons (13 px at 375);
    - form labels (14 px).
16. Icon stroke must be 2.25 on student screens:
    - Eye, EyeOff and Blocks in LoginPage.tsx:48 have no strokeWidth;
    - BoatJourney.tsx :258, :286, :299, :303, :304, :311 and :313 use the default stroke.
17. Nested cards: journey.css:154 is a doors panel card holding card doors (Impeccable detect).
18. Mok's friend panel (station 4) has no Pause.
19. signIn.tsx:37 `key={current}` remounts the aria-live note, so announcements can be lost.
20. Kit Thai line height is 1.5-1.6 at sign-in.css:34, 35, 40, 45, loaders.css:11 and stage.css:21. Raise these to 1.65 or more.

**Proof**
21. Your self-score sheet must cover:
    - every size in rule 11, including the 3 admin laptop sizes and 110% zoom;
    - the error state;
    - calm and lite on phone.
    Open both pictures for every row.
22. Answer on `.impeccable/config.json` ignoreValues (`design-system-font` on var(--font-code)): it may stay. Add the reason next to it, or remove it.

## Measured passes (keep these)
- No sideways scroll at any size, including long Thai.
- Two doors, each with its own path: Username (text) and Email (email). The word "card" does not appear.
- All 4 demo flows land correctly: /learn, /teach, /family and /admin/today. Each makes one token post, then signs out to /login. No data was left behind.
- Pause shows its pressed state and motion stops (0 changed pixels). Calm and lite have no canvas and no running animation.
- Enter on a door opens the form and focuses the field. Escape closes it.
- The loader shows at 300, 1200 and 2500 ms and when sign-in opens.
- The lite 6-island grid works. Thai island headings have line height 1.4.
- vite build exit 0 at 89c7a5df.
