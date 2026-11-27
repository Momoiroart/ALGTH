# Lantern Isles kit list — S · Sign-in

Design file: `platform/DESIGN.md` = "Algorithmics Thailand Lantern Isles" (Impeccable `context` resolves it; the
plugin PostToolUse hook rewrote `.impeccable/hook.cache.json` on this run's CSS edits, e.g. 10:03 after `sign-in.css`).

Kit pieces from `@algorithmics/ui` (`platform/packages/ui/src`), all on the sign-in route:

| PLAN_NOW S kit piece | Component | File | Used in |
|---|---|---|---|
| Island scene frame | `IslandSceneFrame` | `signIn.tsx` | `BoatJourney.tsx` (live / paused / still states) |
| Orbital-ring loader | `OrbitalLoader` | `loaders.tsx` | `BoatJourney.tsx` (island loading, sign-in loading) |
| Door choice (two big doors) | `DoorChoice` | `signIn.tsx` | `LoginPage.tsx` (Student / Parent, teacher or admin) |
| Sign-in field with label and error line | `SignInField` ×2 | `signIn.tsx` | `LoginPage.tsx` (username or email, password) |
| Show password | `ShowPasswordButton` | `signIn.tsx` | `LoginPage.tsx` |
| Pause motion button | `PauseMotionButton` ×2 | `signIn.tsx` | `BoatJourney.tsx` (landing footer, live sign-in) |

Tokens only. Part 1 CSS changes and the tokens they use:
- `journey.css` live place name: `color: var(--ink)` (fixed scene ink, sky is bright in both themes).
- `journey.css` phone doors: accessible-only lead (visually hidden pattern), no colour.
- `journey.css` journey panel/glass/edge: `var(--color-surface)`, `var(--color-border)` (the pre-existing diff).
- `platform-shell.css` dark scene topbar: `background: var(--color-surface)`.
- `sign-in.css` Pause track edge: `box-shadow: inset 0 0 0 1px var(--color-input-border)`.

Checked: no raw hex added in any changed CSS line; no import from `docs/plan`, mocks or pictures in changed code.
Detector (`impeccable detect --json`): 0 findings on `BoatJourney.tsx`, `LoginPage.tsx`, `signIn.tsx`,
`ThemeSync.tsx`; advisories only on `journey.css` (17 font-size + 7 radius steps off the documented ramp, pre-existing
clamp() endpoints) and `sign-in.css` (2 `bounce-easing` advisories on the Pause squish, kept: DESIGN.md names the
squish switch and the 120 ms linear calm fallback disables it under reduced motion). Raw output: `detector.txt`.
