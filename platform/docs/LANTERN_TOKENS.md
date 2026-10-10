# Lantern Isles S3 tokens

Base: current master after the letter-train merge (fa8b8170). S3 changes visual tokens and CSS only. No data, route, payment, sound, scene model or layout logic changes.

The approved brief's section 3 is the source of palette, type, depth and motion decisions. UI/UX Pro Max was consulted for accessible children’s UI and shallow clay depth; its suggested palette/fonts do not replace the approved brief. The design-system skill supplies the primitive → semantic → component token structure.

`packages/ui/src/tokens.css` provides the reusable contract. `apps/web/src/lantern.css` applies it to the shell, parent and operations cards and controls, with no grid, positioning or dimensions changes. Existing dynamic primary palettes still come through ThemeSync; the primary contrast calculation now includes the warm paper. Dark ink/surface values remain in platform-shell.css, with a stronger dark input boundary. Calendar branch fills, cancellation black and status words stay in their existing rules.

Display is Nunito 800 with Noto Sans Thai fallback, pending the S4 font comparison. No new font dependency or remote font request. Body and code have independent tokens. The font picker is a later approved task after the default decision.

The focus ring is ink, 3 px with a 2 px contrasting separation; forced-colours uses the OS Highlight. Role tabs preserve their existing keyboard logic and receive an underline as well as colour. The selected route tabs retain aria-current. Lite removes gradients, shadows, filters and backdrop filters app-wide; calm duration tokens finish immediately, and neither mode changes sound.

Scene consumers: `.trace-game` exposes game-paper, game-ink, game-tag, game-soil/edge and fits/look/saved colour pairs. S5/S6/S9/S10 can consume these without importing the web app, expected traces or C-specific code. The shared package also exports island accent/ink tokens for future HKICO, Python and practical-exam modules. No game art or animation is created in S3; it follows S4's Owner gate.

## Verification / Relief handoff

`tokens.test.ts` measures WCAG contrast from the actual CSS values (including aliases): brief text pairs ≥4.5:1, input boundaries ≥3:1, dark boundaries, and a 216-colour sweep in each theme against paper/surface/soft/on-primary. Existing theme, calendar and device-preference units also run. Unit checks do not prove rendered layout or focus visibility.

Relief: review checks 30, 31, 34, 36a, 44 (plus affected layout/forced-colours checks). Verify PC 1440×900/780, tablet 834, phone 390, TH/EN, all roles, default/custom/dark/lite. Watch for feature CSS loaded after lantern.css and for selected tabs and inputs retaining their borders. Verify no information depended on a gradient removed in lite.

Candidate live URL: unavailable until Relief serves **this branch**. Do not use 5181 or 5190 as S3 evidence without checking their source. No role sign-ins verified for S3. Synthetic demo references, password `LocalDemo!2026` for each:

| Login choice | Username/email | Inspect |
|---|---|---|
| Student | demo.student.ready | home and POSN; custom colours, dark/lite, tabs and input ring |
| Adult: parent | demo.parent.a@example.test | family home, child cards and calendar |
| Adult: teacher | demo.teacher.a@example.test | operations home/calendar/report forms |
| Adult: admin | demo.admin.a@example.test | operations home, class register and booking/edit forms |

Relief owns authenticated browser/DB runs and the standard numbered review deck. No DB/reset/merge/deploy performed.
