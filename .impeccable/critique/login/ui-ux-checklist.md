# UI/UX Pro Max checklist — S · Sign-in (login journey)

Tool proof (Rule 13): `python ~/.claude/skills/ui-ux-pro-max/scripts/search.py` focused `--domain ux` queries, raw output in
`uiux-search.txt` (accessible authentication, focus not obscured, dark-mode contrast pairs, reduced motion, form labels).
Every row below was measured on the guarded production build (`local-csp-server.mjs`, port 5232, local demo stack,
synthetic `demo.student.ready` only). Not hosted, not a physical device.

| Rule (priority) | Check on this screen | Evidence | Result |
|---|---|---|---|
| accessible-authentication (1) | Paste allowed, password manager hints | `#login-identifier autocomplete=username`, `#login-password autocomplete=current-password`; no paste blocking | Pass |
| password-toggle (8) | Show/hide password | kit `ShowPasswordButton` (`kit-show`, 48 px) | Pass |
| input-labels / form-labels (1, 8) | Visible label above each field | `label[for=login-identifier]`, `label[for=login-password]` in all 48 form views | Pass |
| color-contrast (1) | Text ≥ 4.5:1 | form heading/labels 15.3:1 light, 12.9:1 dark; primary button 7.03:1 light, 6.08:1 dark | Pass |
| color-contrast over scene (1) | Text drawn on the 3D sky | live place name 7.30:1 min light, **was 1.65:1 dark → 7.30:1** after fix | Fixed (RED→GREEN) |
| icon contrast / non-text 1.4.11 (1) | Pause switch track visible | track edge `inset 0 0 0 1px var(--color-input-border)` both themes; fill alone was 1.17–1.18:1 | Fixed (RED→GREEN) |
| keyboard-nav / focus-not-obscured (1) | Tab order, focus visible | username → password → show → Sign in → Back to the boat, all in viewport, 3 px primary ring | Pass |
| touch-target-size / web-target-size (2) | ≥ 44×44 | 0 controls under 44 px across 24 live views (`facts.json`) | Pass |
| horizontal-scroll (5) | No page overflow | 0 overflow across 24 live views | Pass |
| readable-font-size (5) | No text under 14 px | 0 across 24 live views | Pass |
| content-priority / mobile (5) | Phone: scene not squeezed by doors | doors now one row, lead kept as accessible group name | Fixed (RED→GREEN) |
| dark-mode-pairing (4) | Dark tokens, not a grey wash | dark topbar now `var(--color-surface)`; mean luminance 0.122 → < 0.05 | Fixed (RED→GREEN) |
| reduced-motion / auto-rotation-controls (1) | Pause stops motion; OS reduce = still | live canvas changes frame-to-frame; after Pause it does not; reduced motion renders the still plate, no canvas, 0 infinite animations | Pass |
| loading-states (7) | Orbital loader while island loads | `.journey-login-loader` / still `data-loading` shown ~2.6–3.1 s, then cleared | Pass |
| escape-routes (1) | Way back from the form | "Back to the boat" on every form view | Pass |
| no-emoji-icons / icon-style-consistent (4) | Icons | lucide stroke icons (Anchor, GraduationCap, Users, ChevronLeft/Right, Volume) | Pass |
| color-semantic / token-driven theming (6) | No raw colour in changed CSS | changed rules use `var(--ink)`, `var(--color-surface)`, `var(--color-input-border)` only | Pass |

Open, not fixed in Part 1 (recorded, scored as defects in `score-sheet.md`):
- Dark-mode primary buttons use the theme-derived lavender fill with dark ink (6.08:1, AA). Legible; design-system
  decision on amethyst-vs-lavender in dark is the Owner's (`DESIGN.md` 4.6 Contrast Guard Rule produces this colour).
