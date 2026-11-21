# Algorithmics Thailand — Design Pattern & Asset Library

> **Date:** 2026-11-11  
> **Status:** Active reference for the Full Platform UI Overhaul  
> **Governing rules:** Owner design-reference rule (9 Nov 2026, CLAUDE.md), Owner verbatim harvest directive (11 Nov 2026), TEAM_HANDBOOK Section 1.

---

## 1. Purpose & Legal / Craft Boundary

This library gathers patterns, layouts, motions, component structures, typography pairings, and licensed code across all 18 approved design-reference sources so our three agents (Claude, GPT, Relief) can pull from a single unified palette during the platform-wide UI/UX overhaul.

### The Boundary (Owner Direction, 9 Nov + 11 Nov 2026):
- **What we take:** abstract ideas about patterns, motion curves, grid mathematics, component hierarchy, typography pairings, and spacing rhythm.
- **What we replicate:** everything we use is recreated in our own original visual style, colors, and branding. We are not copying anyone's whole layout, text, or artwork. Once re-implemented in our own tokens and style, it belongs fully to Algorithmics Thailand.
- **What code we copy directly:** ONLY code with permissive licenses from its official origin:
  1. **React Bits** (`reactbits.dev` / `DavidHDev/react-bits` on GitHub) — MIT + Commons Clause licence: use inside our product is allowed, selling or redistributing the components themselves is not. Keep the licence header.
  2. **lucide-react** (`lucide.dev` / `lucide-icons/lucide` on GitHub) — ISC licence. Keep the licence header.
  *Never copy React Bits or Lucide code from secondary mirrors or scrapers.*
- **What we NEVER copy:** proprietary artwork, brand names, logos, illustrations, marketing copy, whole page layouts, or copyrighted assets.
- **Decision authority:** every change must still pass our design gate (**UI/UX Pro Max + Impeccable**) and be presented to the Owner on the living visual roadmap with an Old|New switch before it ships.

---

## 2. The 18 Approved Reference Sources

| # | Source | Domain / Focus | Our Catalog Location |
|---|---|---|---|
| 1 | **bentogrids.com** | Bento-box grid layouts, modular dashboards | `01-layout-structure.md` |
| 2 | **getlayers.ai** | Depth, layered composition, spatial UI | `01-layout-structure.md` |
| 3 | **styles.refero.design** | UI style systems, real app sections | `01-layout-structure.md` |
| 4 | **jiro.build** | Modern site-builder layouts, grid flow | `01-layout-structure.md` |
| 5 | **navbar.gallery** | Navigation bar patterns & mobile sheets | `02-components-sections.md` |
| 6 | **footer.design** | Footer patterns, site maps, trust bands | `02-components-sections.md` |
| 7 | **cta.gallery** | Call-to-action sections, conversion strips | `02-components-sections.md` |
| 8 | **404s.design** | 404 / empty-state / error pages | `02-components-sections.md` |
| 9 | **supahero.io** | Hero sections, above-the-fold punch | `02-components-sections.md` |
| 10 | **appshot.gallery** | App screenshot & feature presentation | `02-components-sections.md` |
| 11 | **loadmo.re** | Loading animations, skeletons, progress | `03-motion-texture.md` |
| 12 | **grainient.supply** | Grain, noise, gradient textures | `03-motion-texture.md` |
| 13 | **designspells.com** | Micro-interactions, delightful details | `03-motion-texture.md` |
| 14 | **wonderlist.design** | Curated interaction & motion details | `03-motion-texture.md` |
| 15 | **typewolf.com** | Typography pairings, scale, font craft | `04-type-productui-licensed-code.md` |
| 16 | **mobbin.com** | Real-world product UI flows (public) | `04-type-productui-licensed-code.md` |
| 17 | **reactbits.dev** | Open-source React animation components | `04-type-productui-licensed-code.md` |
| 18 | **lucide.dev** | Open-source icon system (`lucide-react`) | `04-type-productui-licensed-code.md` |

---

## 3. Catalog Structure

1. **`01-layout-structure.md`** — Bento grids, layered depth, split screens, sticky rails, master-detail layouts. Mapped to: Student Lesson Stage, Student Dashboard, Parent Portal, Teacher Today, Admin Console.
2. **`02-components-sections.md`** — Top bars, footers, CTAs, 404s, empty states, heroes, screenshot cards. Mapped to: Staff top bar, Student lesson bar, Parent invite landing, Class wizard, Error/Closed states.
3. **`03-motion-texture.md`** — Loading spinners, skeletons, step celebrations, physics-based springs, grain/gradient overlays, reduced-motion fallbacks. Mapped to: Kids' game loading, 3D stage prep, step success modals.
4. **`04-type-productui-licensed-code.md`** — Typography pairings (EN + Thai loopless considerations), product-UI onboarding flows, React Bits component index with cost/risk analysis, Lucide icon system rules.

---

## 4. How Builders & Relief Use This Library

1. **Before writing UI code:** Check the relevant catalog for approved pattern mechanics, spacing, and motion curves.
2. **When creating a mock/comp:** Pick named patterns from the library (e.g. `[Bento-3x2-Asymmetric]`, `[Pill-Floating-Nav]`, `[Celebration-Particle-Burst]`) and document them in the comp's metadata.
3. **During review / gating:** Relief evaluates whether the built surface honors the mechanics documented in these catalogs and whether it passed Impeccable + UI/UX Pro Max standards.
4. **Owner Review:** Any pattern selected for a live surface appears with an **Old | New** toggle on the living visual roadmap so the Owner can inspect and decide in one pass.

---

## 5. Real Examples, Real Code and the Kit Gate (added 12 November 2026)

The four catalogs above are notes. Since the Owner's direction of 12 November 2026 ("copy, learn, adapt to our style, then delete what is not ours before live") the library also holds the real things:

| What | Where | Tracked in git |
|---|---|---|
| Rules for the reference folder | `reference/README.md` | yes |
| Index of every capture (site, link, date) | `reference/sources.json` | yes |
| Pictures, scroll clips and page text from the 18 sites | `reference/raw/<site>/` | no, local study copies |
| Every free React Bits component, official repository, commit `9d9c687d`: source, official preview clips (dark and light), usage code, demo set-up | `reference/raw/reactbits-src/` | no, local study copy |
| One contact sheet (four frames of the preview clip) per React Bits component | `reference/raw/rb-sheets/` | no, local study copy |
| React Bits inventory: 218 components with packages, WebGL or WebGPU, reduced motion, outside addresses, device paths (camera, microphone, tilt), fit with our stack | `reference/reactbits-inventory.json` | yes |
| React Bits clips index: which of the 218 have a clip, light clip, usage code and demo; clip length and size | `reference/reactbits-clips.json` | yes |
| React Bits motion notes: one per component (what moves, trigger, technique, default timing with file and line, reduced motion, port work, where it could fit, risk). Study notes, not measured facts | `reference/reactbits-motion.json` | yes |
| The Owner's own jiro collection: motion guide, 17 GIFs (13 buttons, 4 backgrounds), 24 pictures of featured landing pages | `reference/raw/jiro-owner/` | no, local study copy |
| The gate Relief runs on the adapted kit | `KIT_GATE.md` | yes |
| Our adapted kit | `platform/packages/ui/` (built by Claude after Relief's handoff) | on the kit branch |

Where a catalog note and the source disagree, the source wins. `04-type-productui-licensed-code.md` has a source check for its React Bits table.

---

## 6. Kit index: notes to real components (added 13 November 2026, S + P1 + P1·B)

Each row links Relief's study note to the component that was built from it. Sources, licences and what we changed: `platform/packages/ui/provenance.json`. Working gallery with the study pictures beside each piece (local dev server only, never shipped): `platform/apps/web/kit.html`, open `http://127.0.0.1:5175/kit.html` (add `?lang=th` for Thai). Gate: `KIT_GATE.md`.

| Piece | Note | Component (`@algorithmics/ui`) | Files in `platform/packages/ui/src/` |
|---|---|---|---|
| S1 island scene frame | `notes/picks-S-P1.md` S1 | `IslandSceneFrame` | `signIn.tsx`, `sign-in.css` |
| S2 guide face card | `notes/picks-S-P1.md` S2 | `FaceCard`, `useGuideReaction` | `stage.tsx`, `stage.css` |
| S3 orbital loader | `notes/picks-S-P1.md` S3; `03-motion-texture.md` 2 | `OrbitalLoader`, `formatElapsed` | `loaders.tsx`, `loaders.css` |
| S4 door choice | `notes/picks-S-P1.md` S4 | `DoorChoice` | `signIn.tsx`, `sign-in.css` |
| S5 sign-in field | `notes/picks-S-P1.md` S5 | `SignInField`, `ShowPasswordButton` | `signIn.tsx`, `sign-in.css` |
| S6 pause motion switch | `notes/picks-S-P1.md` S6; `03-motion-texture.md` 12 | `PauseMotionButton` | `signIn.tsx`, `sign-in.css` |
| P1-a top bar, stepper, save state, island badge | `notes/picks-S-P1.md` P1-a; `02-components-sections.md` 1.1; `03-motion-texture.md` 1 | `LessonTopBar`, `LessonStepper`, `SaveState`, `IslandBadge` | `lessonShell.tsx`, `lesson-shell.css` |
| P1-b code lines and variable watch | `notes/picks-S-P1.md` P1-b | `CodeLines`, `VariableWatch` | `trace.tsx`, `trace.css` |
| P1-c task card | `notes/picks-S-P1.md` P1-c; `03-motion-texture.md` 14 | `TaskCard` | `taskCard.tsx`, `task-card.css` |
| P1-d action dock | `notes/picks-S-P1.md` P1-d | `ActionDock`, `DockButton` | `lessonFlow.tsx`, `lesson-flow.css` |
| P1-e stage frame | `notes/picks-S-P1.md` P1-e | `StageFrame` (+ `FaceCard`) | `stage.tsx`, `stage.css` |
| P1-f side tray | `notes/picks-S-P1.md` P1-f | `SideTray` | `lessonShell.tsx`, `lesson-shell.css` |
| P1·B-a lesson skeleton | `notes/picks-S-P1.md` P1B-a; `03-motion-texture.md` 4 | `LessonSkeleton`, `Skeleton` | `loaders.tsx`, `loaders.css` |
| P1·B-b stage loading | `notes/picks-S-P1.md` P1B-b; `03-motion-texture.md` 10 | `StageLoading` | `loaders.tsx`, `loaders.css` |
| P4-a wizard frame and step rail | `notes/gate-P4-aa3525ae.md`; mocks `w11-wizard.png`, `t1-wizard.png` | `WizardFrame`, `StepRail` | `wizard.tsx`, `wizard.css` |
| P4-b choice chips and cards | mocks `w11-wizard.png`, `t1-wizard.png` | `ChoiceGroup`, `ChoiceChip`, `ChoiceCard` | `wizard.tsx`, `wizard.css` |
| P4-c schedule mode cards | mock `t1-wizard.png` | `ModeCard` | `wizard.tsx`, `wizard.css` |
| P4-d buttons and footer | `notes/gate-P4-aa3525ae.md`; mock `w11-wizard.png` | `WizardButton`, `WizardNav` | `wizard.tsx`, `wizard.css` |
| P4-e summary | mock `w11-wizard.png` | `SummaryPanel` | `wizard.tsx`, `wizard.css` |
| P4-f pay preview | mock `w11-wizard.png` | `PayPreview` | `wizard.tsx`, `wizard.css` |
| P4-g clash warning | `notes/gate-P4-aa3525ae.md`; mock `t1-wizard.png` | `ClashWarning` | `wizard.tsx`, `wizard.css` |
| P4-h done screen | mock `w11-wizard.png` | `Confirmation` | `wizard.tsx`, `wizard.css` |
| P4-i labelled name, date and class-code fields | approved mocks [`w11-wizard.png`](../plan/pictures/mock/w11-wizard.png), [`t1-wizard.png`](../plan/pictures/mock/t1-wizard.png); follow-ups [`gate-P4kit-bcb67faf-code.md`](notes/gate-P4kit-bcb67faf-code.md) | `TextField`, `DateField`, `CodeField` | `wizard.tsx`, `wizard.css` |
| P4-j start time, number with step buttons, compact select and meeting plan | mock `t1-wizard.png` | `SelectField`, `TimeField`, `NumberField`, `MeetingList` | `wizard.tsx`, `wizard.css` |
| P4-k status band | target `P4C-target` | `StatusBand` | `classPage.tsx`, `classPage.css` |
| P4-l section card | target `P4C-target` | `SectionCard` | `classPage.tsx`, `classPage.css` |
| P4-m pupil row | target `P4C-target` | `PupilRow` | `classPage.tsx`, `classPage.css` |
| P4-n detail row | target `P4C-target` | `DetailRow` | `classPage.tsx`, `classPage.css` |
| P4-o course card (wizard step 1) | target `P4C-target` | `CourseCard` | `classPage.tsx`, `classPage.css` |
| P1-g focus toggle and zoom viewer | week plan 20 Nov | `FocusToggle`, `ZoomViewer` | `lessonZoom.tsx`, `lessonZoom.css` |
| C3-a game-zone template | week plan 20 Nov | `GameZone` | `gameZone.tsx`, `gameZone.css` |

P4-i adapts our mock fields into labelled native controls: help/error association, localized date display with one native calendar and visible picker words, read-only code with Copy outcome words, body-size prose and phone-stacked actions. No outside code, text or artwork copied. Session-duration choices reuse P4-b `ChoiceGroup` / `ChoiceChip`; no duplicate duration-field component.

Also in the kit: the 3-zone layout (`LessonWorkspace`, `ZonePanel`, `useKeepInView` in `lessonShell.tsx`) and the shared timings in `motion.ts`. Unit tests: `kitPieces.test.ts`, `lessonShell.test.ts`.
