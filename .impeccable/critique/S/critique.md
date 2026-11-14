# S · Sign-in · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14, gate S fixes 1-22)

Design file: `design.md` "Lantern Isles" (hook on, reads Lantern Isles). Mode: Experience on the first view, Operate on the sign-in pane.
Target: PLAN_NOW S, `docs/plan/pictures/built/login-old.png` (1920 EN adult door). Gate notes: `docs/design-library/notes/gate-S-89c7a5df.md`.
Captures: `capture/s-self-capture.cjs` (9 sizes × TH/EN, live; calm + lite at 1440 and 375; error at 1440, 1366x657, 1280x609, 768, 375; paused at 1440 and 375; one clip), `capture/montage-self.cjs` (sheets), `capture/s-motion-measure.cjs` (changed pixels). Numbers in `capture/measure.json`, `capture/motion.json`.

## What the target asks
Live 3D island, Mok the fog spirit large and centred in fog, lanterns, "Welcome back", one row of two pills (Student / Parent, teacher or admin) on one line, username or email + password, one Sign in button, one help line, "Back to the boat", a visible Pause, orbital loader, nothing loops when calm or paused.

## Critique (what changed and what is still off)
1. **Look vs mock (gate #5).** Both doors now show Mok in his fog (fog kept, no "mist clears"); the camera sits closer so Mok fills the centre of the scene pane; heading "Welcome back"; doors are one row of two pills (kit DoorChoice `look="pills"`), the short Student pill takes its own width so the long adult pill stays on one line on laptop and tablet sizes. On sign-in the fog stays but eases to a thinner, smaller ring round Mok (`SIGN_IN_MIST` alpha .5, scale .62; fog.test checks it never clears) instead of a veil over the close camera, and the dusk lowers the cel tone-mapping exposure from 1.3 to .82 (`EVENING_EXPOSURE`; scene.test checks it and that Back restores 1.3). Measured pixel samples at 1920 (sea / ground / lower sea / sky, mock 99,136,164 / 240,196,129 / 99,136,164 / 147,162,177): before 130,155,172 / 170,195,168 / 163,176,182 / 178,186,191, now 108,134,151 / 149,176,147 / 142,155,162 / 158,167,173. Still off: the approved cel look reads a little greyer and greener than the mock painting, the mock's warm sand path is not in the 3D island, and Mok is a little smaller than the mock at 1920.
2. **Motion (gate #6).** Camera drift + Mok bob in the door views. Changed pixels per second (`motion.json`): 1440 live first 0.59%, student 2.49%, adult 3.56% (was 0.01-0.03%); 375 live 0.65 / 0.82 / 0.92%. Paused: 0.00% in every view. Side-by-side clip against the old moving login (master 230f2300): **not checked** (not made).
3. **Short laptops (gate #1).** At 1366x657, 1280x609, 1536x753 and 110% zoom the pane compacts (smaller gaps, logo tile hidden) so Sign in is above the fold in both doors and in the error view. First view on short heights (min-width 901, max-height 700: 1366x657, 1280x609, 110% zoom): the stacked board card covered the dock and the boat, so there it becomes one low row (name + hint left, the two Board buttons right, no wrapping); dock and boat clear in the recaptured pictures.
4. **Phone and tablet (gates #7-10).** Back/Pause is a plain row above the form, not sticky, so it never covers the heading; at 768 it lines up with the form. Tablet camera is wider so the whole dock island is in view (dockCamera test checks it). Phone first view: the place pill is hidden while the board card shows (the board already names Lantern Isles); still island and loader end above the board. Phone boat stays small: the landing and the boat need the current strip.
5. **Where am I / what next.** Place label (The Dock / Mok), "Welcome back", door pills with a note under them naming what to type, one primary button, one help line per door.

## UI/UX Pro Max checklist (priority 1-8)
- Accessibility: PASS (measured). First Tab = Skip link (#13). Wrong password: student door says "username" only, focus stays on the password box (#11, `active` in measure.json). aria-live note no longer remounts (#19). Focus ring 3 px.
- Touch: PASS (measured). smallTargets = 0 in every view: logo, language select and eye button 48 px (#14).
- Performance: PASS. Quality probe → Lite still grid on weak devices; calm and lite have no canvas.
- Style: PASS. Tokens only; lucide stroke 2.25 everywhere on S (#16); no nested cards (#17, pills replace the card doors).
- Layout: PASS (measured). sideways = 0 in every view; Sign in inside the viewport in every view incl. error at 1366x657 / 1280x609 / 375.
- Type and colour: PASS (measured). minFont ≥ 16 in every view (#15); kit Thai line height 1.65 (#20).
- Motion: PASS (measured). Grain 4% via IslandSceneFrame layer (#3); Pause calms the OrbitalLoader (`data-calm`, #4); Pause on Mok's panel (#18); browser Back = Back to the boat (#12).
- Forms: PASS. Kit SignInField with a reserved note line, so the error never pushes Sign in down (#2); show/hide password; help line with a recovery path; no word "card".
- Not checked: the side-by-side clip against the old login (#6).

## Hook disclosure (#22)
`.impeccable/config.json` ignoreValues, both with a reason in the file:
1. `design-system-font` on `var(--font-code)`: the code font token is JetBrains Mono, approved by the Owner 13 Nov in design.md.
2. `design-system-font` "*" scoped to `platform/packages/ui/src/kitPieces.test.ts` only: the test's regex checks that loaders.css uses `var(--font-code)`; the detector reads the regex text as a font.

## Re-gate 14 Nov 07:29 (gate-S-5c4f74ab.md, fixes 1-3)
- #1 Loader cut at 1366x768 / 1280x609: before boarding, the still panel ends at the measured top of the board card at every width (`--journey-board-space`), the island picture shrinks first and the loader card never shrinks. Measured whole in 16/16 views (`capture/s-regate2.cjs`).
- #2 Moon behind the "Sign in as" pills: the moon is no longer fixed in the world; each frame it is placed in open sky just under the measured top bar (`--journey-top-end`), in the gap between the place card and the doors on wide screens, on the left on narrow ones, and on phones it allows for the camera's view offset. Pills clear in all 16 first views (sheet opened); at 1366x657, 1280x609 and 375 the far mountains hide it.
- #3 Phone Pause had no word: the switch keeps "Pause motion" / "หยุดการเคลื่อนไหว"; the bar wraps to a second row (48 px high, no sideways scroll).
- UI/UX Pro Max: touch 48 px (Pause 177x48 / 202x48 at 375), no colour-only state (Pause has its word again), `reduced-motion` unchanged (calm skips the moon drift; placement still runs so the still frame is clear), no horizontal scroll.
- Not checked this round: calm / lite / @110% / adult door / wrong-password views (no change to those code paths other than the CSS rules above).
