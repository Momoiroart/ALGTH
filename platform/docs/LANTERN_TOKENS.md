# Lantern Isles S3 tokens

Base: current master after the letter-train merge (fa8b8170). S3 changes visual tokens and CSS only. No data, route, payment, sound, scene model or layout logic changes.

The approved brief's section 3 is the source of palette, type, depth and motion decisions. UI/UX Pro Max was consulted for accessible children’s UI and shallow clay depth; its suggested palette/fonts do not replace the approved brief. The design-system skill supplies the primitive → semantic → component token structure.

`packages/ui/src/tokens.css` provides the reusable contract. `apps/web/src/lantern.css` applies it to the shell, parent and operations cards and controls, with no grid, positioning or dimensions changes. Existing dynamic primary palettes still come through ThemeSync; the primary contrast calculation now includes the warm paper. Dark ink/surface values remain in platform-shell.css, with a stronger dark input boundary. Calendar branch fills, cancellation black and status words stay in their existing rules.

Display is Nunito 800 with Noto Sans Thai fallback, pending the S4 font comparison. No new font dependency or remote font request. Body and code have independent tokens. The font picker is a later approved task after the default decision.

The focus ring is ink, 3 px with a 2 px contrasting separation; forced-colours uses the OS Highlight. The auth recovery button is explicitly excluded: its existing primary 3 px ring, 4 px offset, fill, spinner and busy colours stay under auth.css/app.css. Role tabs preserve their existing keyboard logic and receive an underline as well as colour. The selected route tabs retain aria-current. Lite removes gradients, shadows, filters and backdrop filters app-wide, except that recovery control; calm duration tokens finish immediately, and neither mode changes sound.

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

## S3 recovery safeguard return (10 October, Relief 11:44)

Repro: `pnpm exec vitest run apps/web/src/features/auth/LoadFailed.test.ts` failed its ring and paint pins. The new global focus/lite rules reached the recovery button; the deliberately conservative CSS scanner also treated `:is()` and attribute-only selectors as possible button selectors. Running only the initial 98 scoped checks omitted this safeguard.

Fix on `gpt/lantern-s3`: explicitly exclude `.auth-retry` from S3's ring and paint rules, preserving the existing recovery contract. Teach `reachesHere` only the exact exclusion on the styled compound, while still treating ancestor exclusions and alternatives inside `:is()` as possible matches. Regression examples falsify those unsafe shortcuts. The original 12 checks plus that exclusion regression and theme/token checks pass (46 total). Rendered dark/custom/lite recovery visibility still belongs to Relief's browser pass.

## Phone navigation return (Relief 12:21)

Repro ledger: the new `lanternNavigation.test.ts` resolved the shipped font declarations at 390/639/640/834/1440 px. Before the fix, the two phone cases failed (14-px token replaced the shell's 11-px compact label); the three larger widths passed. A control removing only S3's nav selector restored 11 px with every unrelated S3 rule still present, ruling out the body/font palette and Thai leading as the cause of that override. The fail path is selector specificity: `.app-frame :is(... .app-navigation a)` beats the phone shell selector. Browser layout is Relief-owned, so the builder reproduction is a scoped CSS cascade unit, not a browser claim.

The nav token now applies only from 640 px; the existing phone geometry/type survives. Thai 1.6 leading is limited to h1/h2 rather than resizing buttons/inputs/small labels throughout staff/family screens. Dark tab track uses the dark background, keeping the selected surface, border and underline distinguishable. Lite ops-task/family-tile boundaries use the already contrast-tested input edge. Recovery controls remain explicitly excluded from new paint rules.

UI/UX Pro Max searches for mobile label clipping did not return a verified navigation-specific match (one retry). General guidance: preserve complete operable labels and the accepted compact navigation; rendered TH/EN checks remain Relief's responsibility. The full unit suite includes the original recovery and palette safeguards. No database/browser/deck run by GPT.
