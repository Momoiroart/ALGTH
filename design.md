---
name: Algorithmics Thailand Lantern Isles
description: Tactile, story-driven learning across educational island modules and clear school operations
colors:
  primary: "#663bc4"
  primary-soft: "#eee7fb"
  paper: "#fbf8f3"
  surface: "#ffffff"
  ink: "#1b2440"
  ink-muted: "#5b6275"
  edge-card: "#cbbfae"
  edge-input: "#8c8576"
  meadow: "#2ba59a"
  meadow-deep: "#0f766e"
  garden: "#5a9e3a"
  garden-deep: "#3f7a25"
  train: "#e2a33a"
  train-deep: "#8a5a12"
  desert: "#e2c28a"
  desert-soft: "#f4e3bc"
  desert-deep: "#8a5a2b"
  dark-bg: "#151b2b"
  dark-surface: "#20283b"
  dark-ink: "#ecf0fb"
  dark-border: "#404b64"
  school-primary: "#195b4e"
  school-soft: "#ddece5"
  school-ink: "#193c37"
  school-bg: "#f3f6f4"
  school-dark-primary: "#a3dcc0"
  school-dark-soft: "#304c40"
  school-dark-ink: "#e6f1eb"
  school-dark-bg: "#152421"
  status-solved: "#166534"
  status-solved-soft: "#dcfce7"
  status-warn: "#9a3412"
  status-warn-soft: "#ffedd5"
  status-danger: "#9c263d"
  status-saved: "#334155"
typography:
  display:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "clamp(32px, 3.6vw, 48px)"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "normal"
  headline:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "clamp(26px, 2.8vw, 36px)"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "normal"
  title:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "clamp(20px, 2vw, 26px)"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "normal"
  section:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "clamp(20px, 1.6vw, 22px)"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "normal"
  h3:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: "normal"
  body:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  label:
    fontFamily: "Nunito, Sarabun, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "normal"
  code:
    fontFamily: "'JetBrains Mono', ui-monospace, 'Cascadia Mono', Consolas, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
rounded:
  control: "14px"
  card: "20px"
  stage: "24px"
  chip: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
  button-soft:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "44px"
  card-island:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "11px 13px"
    height: "48px"
  chip-status:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "2px 10px"
    height: "28px"
---

# Design System: Algorithmics Thailand Lantern Isles

## Overview

**Creative North Star: "The Lantern Archipelago & Expedition Compass"**

The visual world of Algorithmics Thailand is an archipelago of playful discovery and warm tactile guidance. Learners do not navigate cold data tables; they set sail across distinct educational islands — from the verdant Meadow of introductory logic to the Orchard Garden of sequential programming, the Desert Dunes of algorithmic problem-solving, and the industrial Steam Train line of data structures. Each island module tells its own vibrant visual story with dedicated character companions, authentic challenges, and thematic motifs, all united by the comforting glow of the Lantern expedition compass.

The interface balances tactile delight for young learners with calm clarity for staff and parents. Layered paper surfaces (`#fbf8f3`), chunky rounded geometries (`14px` controls, `20px` cards), and warm physical card shadows with crisp inset highlights establish a physical, touchable presence. When administrators and teachers step into school operations, the platform transitions gracefully into a scholarly Forest Pine environment (`#195b4e`), preserving cognitive focus and professional ergonomics while retaining familiar navigational rhythms.

Confirmed visual anti-references: Reject cold, clinical wireframe aesthetics, sterile gray-on-gray SaaS dashboards, razor-sharp rectangular corners, and unanchored dark voids. Avoid tiny touch targets that frustrate developing motor skills or rushed classroom teachers.

**Key Characteristics:**
- Warm sunlit physical surfaces layered over cream paper with inset-highlighted cards.
- Chunky, tactile, and confident controls with minimum 44px (and 48px learner) hit targets.
- Distinct module-based storytelling accents (Meadow, Garden, Desert, Train) guided by the central Royal Lantern Amethyst.
- Bilingual typographic harmony between rounded Latin type (Nunito) and the looped Thai school-book face (Sarabun) with generous line heights; code in JetBrains Mono.
- Purposeful adaptive environments: vibrant archipelago for students, focused pine workspace for educators.

## Colors

The Lantern Isles palette marries sun-drenched natural paper neutrals with gemstone expedition accents and dedicated scholarly operating frames.

### Primary
- **Royal Lantern Amethyst** (`#663bc4`): The foundational brand beacon. Used for primary calls-to-action, active learner navigation trails, focus highlights, and key educational milestones.
- **Soft Lantern Glow** (`#eee7fb`): The tinted ambient glow surrounding active elements. Used for interactive hover states, selected card backgrounds, active rail pill highlights, and soft badges.

### Secondary
- **Lush Meadow Teal** (`#2ba59a`, deep `#0f766e`): Introductory module accent. Represents welcoming open fields, beginner block sequences, and early milestone triumphs.
- **Orchard Garden Green** (`#5a9e3a`, deep `#3f7a25`): Intermediate logic accent. Denotes growth, looped iterations, and budding computational confidence.
- **Steam Train Ochre** (`#e2a33a`, deep `#8a5a12`): Advanced algorithmic accent. Embodies mechanical precision, data conduits, and rigorous competition tracks (POSN).
- **Desert Dune Sand** (`#e2c28a`, soft `#f4e3bc`, deep `#8a5a2b`): The HKICO island accent, taken from the approved desert map. Sand for map ground and island markers, pale sand for soft fills, deep for text and buttons on Sunlit Paper (about 5.5:1).

### Tertiary
- **Forest Scholar Pine** (`#195b4e`, soft `#ddece5`, ink `#193c37`, bg `#f3f6f4`): The dedicated teacher and school administrative palette. Provides an organic, grounding workplace atmosphere that separates teaching administration from student gaming environments.
- **Dark School Emerald** (`#a3dcc0`, soft `#304c40`, ink `#e6f1eb`, bg `#152421`): The dark-mode counterpart for educators, maintaining serene legibility during evening grading sessions. Tokens: `school-dark-primary`, `school-dark-soft`, `school-dark-ink`, `school-dark-bg` (primary on its background about 10:1).

### Neutral
- **Warm Sunlit Paper** (`#fbf8f3`): The universal canvas for student learning and light mode pages. Emulates clean sketchbook paper rather than sterile monitor white.
- **Pure Cloud Surface** (`#ffffff`): Elevated card and stage containers. Provides crisp contrast against the warm paper backdrop.
- **Midnight Ink** (`#1b2440`): Primary high-contrast typography and structural icons. A deep warm navy that avoids the harshness of pure black `#000000`.
- **Slate Mist** (`#5b6275`): Secondary supportive typography, metadata labels, and subtle breadcrumbs.
- **Sandstone Card Edge** (`#cbbfae`): Card border and divider outline. Grounds floating surfaces with an earthy physical boundary.
- **Earth Clay Input Edge** (`#8c8576`): Form field and input borders, providing clear 3:1 boundary contrast for interactive inputs.
- **Deep Abyssal Slate** (`#151b2b`): Universal dark mode canvas background.
- **Obsidian Vault Surface** (`#20283b`): Elevated container surface in dark mode.
- **Starlit Pearl Ink** (`#ecf0fb`): Dark mode primary text and interactive contrast elements.
- **Deep Harbor Border** (`#404b64`): Subtle structural dividing borders in dark mode.

### Named Rules
**The 4.6 Contrast Guard Rule.** Any runtime theme adaptation or user-selected accent color must dynamically verify at least a 4.6:1 contrast ratio against its background. If contrast falls short, the engine automatically steps the hue toward midnight ink in light mode or pure pearl in dark mode until safe.
**The Two-Mode Canvas Rule.** Light mode rests strictly upon warm paper (`#fbf8f3`), never pure `#ffffff` or cool gray. Dark mode rests strictly upon deep abyssal slate (`#151b2b`), never pitch black.
**The Island Motif Rule.** Module-specific accent colors (Meadow, Garden, Desert, Train) are reserved for course progress, island markers, and curriculum badges; they never displace Royal Lantern Amethyst on core system-level destructive or authentication buttons.

## Typography

**Display Font:** Nunito, Sarabun, sans-serif  
**Body Font:** Nunito, Sarabun, sans-serif  
**Label Font:** Nunito, Sarabun, sans-serif  
**Code Font:** "JetBrains Mono", ui-monospace, "Cascadia Mono", Consolas, monospace  

(Owner 13 Nov: Nunito for English, Sarabun for Thai, JetBrains Mono for code. Only these three faces.)

**Character:** Friendly, rounded geometry with humanist warmth. The pairing of Nunito with Sarabun, the looped Thai face children read in school books, provides an approachable, highly legible reading experience that puts young learners at ease while rendering complex code exercises with geometric clarity.

### Hierarchy
- **Display** (800 ExtraBold, `clamp(32px, 3.6vw, 48px)`, line-height 1.25): Island hero welcomes, celebratory milestone dialogs, and game stage banners.
- **Headline** (700 Bold, `clamp(26px, 2.8vw, 36px)`, line-height 1.35): Major section headers, course titles, and modal titles.
- **Title** (700 Bold, `clamp(20px, 2vw, 26px)`, line-height 1.4): Lesson challenge titles, card headings, and wizard step labels.
- **Body** (400 Regular / 600 SemiBold, `16px` desktop / `17–18px` mobile, line-height 1.6–1.8): Story instructions, challenge briefings, teacher notes, and feedback explanations. Maximum line length kept under 70ch for comfortable scanning.
- **Label** (600 SemiBold / 800 ExtraBold, `14px`, line-height 1.5, `letter-spacing: normal`): Interactive buttons, tabs, status pills, and form input labels.

### Named Rules
**The Thai Tone Clearance Rule.** Thai typography strictly mandates a line-height of at least 1.5 for Thai headings and 1.6 to 1.8 for body text. Negative letter-spacing (`letter-spacing: -0.0Xem`) is completely prohibited on Thai text to prevent vertical clipping of upper/lower tone marks (`ไม้เอก`, `ไม้โท`, `สระอิ`, `สระอุ`).
**The Code-Prose Separation Rule.** Code blocks, variable tokens, and execution traces must strictly render in the code font (`JetBrains Mono`, falling back to `ui-monospace`), which keeps 0/O and 1/l apart, with explicit horizontal scroll containers; code syntax must never wrap or share inline styling with narrative story prose.

## Layout

### Phase 0.5 requirements — 2 December 2026

The 1 December blueprint, adopted in `docs/PLATFORM_DESIGN_BLUEPRINT.md`, supplies these additive acceptance requirements, not proof of implemented UI. Preserve existing tokens, approved targets and protected release gates. Coding Knight serves ages 5–7; Grade 5–9 remains the core-course audience. Parent identity is unchanged; pine remains the teacher/admin identity.

- Cover StudentLobby, CourseChart, ModuleSea, ModuleStory, LessonJourney, GridPlayer, PlanPlayer and WorksheetPlayer through platform-relative surface briefs. `/learn/courses?course=...&unit=...` retains existing routing/context; do not invent a `module` query parameter.
- Whole-island framing at 320, 375, 768, 1440 and 1920px+; designed calm/Lite/failed-3D fallbacks keep every action functional. Eight assigned course cards in the target scenario have illustrated covers; no fabricated assignments.
- Desktop ≥500px retains the living sea chart. Below 500px the target is a vertical scrollable adventure list/path, with no overlapping pins. This mobile list is future work, not implemented by context refresh.
- World 1 Linear Algorithms (Lantern Isles), World 2 Loops (Frost Peak & Dragon Tower), World 3 ScratchJr Adventure / ผจญภัย ScratchJr: registry-owned TH/EN World 1–3 titles across all consumers. World 3's future painted theater, animated Kit/props and draggable Motion/Looks/Control blocks are not delivered by renaming WorksheetPlayer. Worlds 4–8 remain future.
- Waypoint artwork must have transparent alpha or an integrated themed frame. No solid-black square stickers. Asset registry entries do not prove alpha, license, geometry or camera acceptance.
- WCAG 2.2 AA at 320–1920px supplements, never shrinks, the existing TH/EN/light/dark matrix: 375/390 phones, 768 tablet, 1366/1440 laptops, 1920 PC, 2560×1440 and TV 3840×2160 at 200% display scale. Keep admin-only laptop sizes and 110% zoom. Text ≥4.5:1, focus never under bottom navigation, zero serious/critical axe findings, zero target-size/color-contrast violations and zero console errors.
- Learner targets ≥48×48px on every device, staff ≥44×44px. Thai line-height ≥1.5 everywhere (body 1.6–1.8); Nunito + Sarabun + JetBrains Mono, no Noto Sans Thai substitution. All product copy and accessible names use TH/EN i18n, with age-appropriate natural Thai.
- Reduced motion / `data-motion="calm"` means zero shake or animation, with functional static feedback and visible mute/pause controls. Lite retains sprites and meaningful backgrounds; it never indiscriminately hides lesson imagery or controls.
- Future mechanics only: true command drag/drop, hold-to-repeat, `--tile`-sized ghost paths (not board-width percentages), ~60% text reduction, tactile springs, tiered hit-stop/trauma-decay shake/SFX and celebratory stars/confetti/fanfare/badge. Foundation changes do not implement these or change `ck-ws-2026-11-v1`, progress or XP-once.
- Exact-candidate typecheck, unit suite, build, browser screenshots, accessibility, tool proof and Owner gate remain required; no acceptance claim follows from updating these files.

The platform employs a responsive split-frame spatial model. On desktop screens, navigation anchors to a stable left rail (`206px` student rail, `192px` school rail), paired with a compact `76px` header and a generous `28px` content canvas. Lessons are the exception: they use the 3-zone lesson layout below and have no left rail.

On intermediate tablet viewports (`768px – 1024px`), secondary sidebars fold into tabbed selectors or in-flow grids to preserve critical workspace real estate for code editors and 3D/2D visual scenes. On mobile devices (`< 640px`), the navigation rail transforms into a fixed `64px` bottom navigation bar with safe-area hardware insets, keeping interactive thumbs within easy reach.

Grid layouts use fluid auto-fill cards (`minmax(240px, 1fr)`) with standard `16px` gutters.

### Lesson workspace: two templates (Owner 20 Nov)
- **Base template (3-zone lesson — Python, Blockly, Scratch, POSN, Luau):** three zones side by side at `1440px` and wider, with no left rail; its button placement stays (one home per button).
  - **Top bar:** `56px` tall, content fills the screen width with `16px` side margins, like the zones (Owner 14 Nov: "Fill the screen"; was `1680px` max). Island and step progress, saved state, TH / EN, Focus / full-screen toggle, Next lesson.
  - **Zone 1 · Trace:** code lines in their own scroll with sticky line numbers and a live variable watch. In block lessons the block editor takes the place of the code lines here, and zone 1 grows wider; Back / Step / Reset stay under it.
  - **Zone 2 · Task:** **lesson content + a hint only** (the 5-part Do / You have / Done when / Check / You'll learn card is dropped everywhere, Owner 20 Nov).
  - **Zone 3 · Stage:** the game fills the whole stage zone (`240–340px` tall, never squeezed); story/description text leaves the stage and goes to Pong's face card or the task side. **Pong's face card** sits under the game everywhere (including the Set 6/7 test adaptation): talks with small hints, reacts to right/wrong, and shows tick/cross marks per step. The game zone reacts and tells a story tied to the lesson idea.
  - **Focus & Zoom (all lessons):** a Focus / full-screen button hides the game zone so lesson content and choices fill the page (with a clear way back); tapping a picture or code block opens a zoom viewer.
  - **Sizes:** Trace | Task | Stage side by side at `1440px` and wider. Tablet stacks Trace and Task first, then the Stage. Phone follows the approved phone mock's zone order, with the lesson actions in the lower `120px` (Safe-Thumb Anchor Rule).
- **Game-zone template (Coding Knight, Mars Academy):** the game area is the main zone — one fixed game area with a living, interactive 2D background (same size on every stage and lesson; only the board inside changes, scaled to fit), button panel at the very bottom of the game area, stage card on the right, Pong sidekick face card, and each module's own theme colour and story progression.
- **3D loading & performance (Owner 20 Nov):** each 3D scene shows a designed Blender poster while loading (live 3D fades in only when fully drawn; the same poster replaces the still-picture grid on slow PCs). Island/lesson scenes use baked lighting and KTX2 textures; game-zone boards use pre-rendered sprites; auto sharpness and draw-only-on-change keep frame rate ≥ 30 fps.

### Named Rules
**The Safe-Thumb Anchor Rule.** On mobile viewports under 640px, all primary lesson progress actions, run triggers, and main navigation destinations must anchor within the lower 120px thumb zone.
**The No-Horizontal-Bleed Rule.** All layout containers must strictly enforce zero horizontal page scrolling at all responsive breakpoints. Code traces, tables, and stepper bars must handle internal overflow gracefully via localized scroll containers.

## Elevation & Depth

Algorithmics Thailand utilizes Warm Tactile Layering. Rather than relying on heavy dramatic shadows or stark flat planes, physical surfaces appear stacked like smooth paper cards resting on a study desk.

Depth is achieved through a multi-tiered elevation vocabulary paired with a signature inset white card highlight that catches ambient light along the upper rim.

### Shadow Vocabulary
- **Subtle Rest (`--e1`):** `0 1px 2px rgb(27 36 64 / 0.08)`. Applied to resting chips, badges, and subtle inset dividers.
- **Raised Card (`--e2`):** `0 4px 12px -2px rgb(27 36 64 / 0.12)`. Applied to interactive lesson cards, operations panels, and modal containers.
- **Floating Dialog (`--e3`):** `0 16px 40px -12px rgb(27 36 64 / 0.25)`. Applied to celebratory completion modals, level-up overlays, and active popovers.
- **Card Highlight (`--card-highlight`):** `inset 0 1px 0 rgb(255 255 255 / 0.53)`. Inset rim light that sharpens card edges and creates a tactile bevel.
- **Lantern Card Composite:** `var(--e2), var(--card-highlight)`. The signature physical card depth.

### Named Rules
**The Tactile Bevel Rule.** Every elevated surface card in light mode must pair an ambient drop shadow (`--e2`) with an inset white highlight (`--card-highlight`) to simulate a clean chamfered card edge.
**The Lite Mode Demotion Rule.** When the user or system activates `data-lite` mode, all box shadows, 3D render planes, and backdrop blurs demote immediately to crisp 1px solid borders (`--edge-card`), ensuring optimal rendering on entry-level classroom tablets.

## Shapes

The form language is Chunky, Tactile & Confident. Sharp, prickly 90-degree corners are eliminated in favor of generous, approachable curves that feel welcoming to young learners while projecting modern design craft.

- **Interactive Controls:** `14px` border-radius (`--radius-control`). Buttons, text inputs, segmented choices, and dropdown triggers.
- **Surface Cards:** `20px` border-radius (`--radius-card`). Lesson journey tiles, challenge prompt cards, and dashboard metrics.
- **Game Stages & Viewports:** `24px` border-radius (`--radius-stage`). 3D island canvases, code execution trace windows, and Blockly workbenches.
- **Pills & Status Chips:** `999px` border-radius (`--radius-chip`). Status badges, filter tags, and operations action pills.

### Named Rules
**The Touch Floor Rule.** All interactive tap targets (buttons, links, toggles, checkboxes) must measure at least 44×44px in bounding area, with at least 48×48px on all learner interfaces, regardless of viewport.
**The Friendly Silhouette Rule.** No primary interactive element or content card may use a corner radius below 12px. Sharp corners are restricted solely to monospaced code line gutters.

## Components

### Buttons
- **Shape:** Chunky rounded control (`14px` radius, min-height `44px`, `48px` on learner screens).
- **Primary:** Royal Lantern Amethyst background (`#663bc4`), crisp white text (`#ffffff`), weight 800, padding `10px 16px`. Active press provides an immediate tactile feedback transition of `120ms` (`transform: scale(0.98)`).
- **Soft Action:** Soft Lantern Glow background (`#eee7fb`), Royal Amethyst text (`#663bc4`), weight 800. On hover, shifts to solid Amethyst outline.
- **School Staff Action:** Forest Scholar Pine (`#195b4e`), white text, weight 600, radius `14px` (the same control radius as everywhere) within the school administration portal.
- **Disabled State:** Opacity `0.55–0.65`, cursor `not-allowed`, box-shadow stripped.

### Chips
- **Style:** Pill shape (`999px` radius), min-height `28px`, padding `2px 10px`, font size `13–14px`, weight 600–700.
- **Solved / Mastered:** Solved green background (`#dcfce7`), deep forest text (`#166534`), subtle green border.
- **Warning / Review:** Amber soft background (`#ffedd5`), dark ochre text (`#9a3412`).
- **Neutral / Counter:** Pure white or surface background, slate mist text (`#5b6275`), sandstone card edge border (`#cbbfae`).

### Cards / Containers
- **Corner Style:** Rounded card (`20px` radius everywhere, the student journey included).
- **Background:** Pure Cloud Surface (`#ffffff`) in light mode; Obsidian Vault (`#20283b`) in dark mode.
- **Shadow & Edge:** Standard composite `--card-shadow` with sandstone border (`#cbbfae`).
- **Hover Lift:** Unlocked cards elevate `-4px` on hover with transition `transform 0.2s ease, box-shadow 0.2s ease`, deepening shadow to `0 12px 24px rgba(35, 20, 56, 0.12)`.
- **Internal Padding:** `20px` standard, scaling to `28px` on hero challenge briefs.

### Inputs / Fields
- **Style:** Minimum height `48px`, border-radius `14px`, padding `11px 13px`, background `#ffffff`, border 1px solid Earth Clay (`#8c8576`).
- **Focus:** One focus ring for everyone, learners and staff: 3px Midnight Ink outline with a 2px white gap (`box-shadow: 0 0 0 2px #fff, 0 0 0 5px #1b2440`), about 14:1 on Sunlit Paper.
- **Error / Invalid:** 2px Crimson Danger border (`#9c263d`), paired with immediate contextual helper error message below the input field.

### Navigation
- **Rail Links:** Left rail items measure `48px` tall, `14px` radius, font weight 800, text size `15px`.
- **Active State:** Soft Lantern Glow background (`#eee7fb`), Royal Amethyst text and icon (`#663bc4`), with high-contrast indicator.
- **Mobile Bottom Navigation:** Fixed `64px` height with bottom safe-area padding. 4–5 core destinations with clear 24px SVG icons and 12px labels.

### Contextual Stepper Top Bar & Trace Action Rail
- **Top Bar Stepper:** Dedicated progress HUD spanning the upper lesson stage. Displays the current island name, sequential step nodes (completed checkmarks, glowing active pulse, locked nodes), and language switcher (TH / EN).
- **Trace Action Rail:** Sticky operations bar for Python/Blockly step execution. Hosts Step Forward, Step Back, Run, and Reset controls with chunky 44px min-targets and active line highlights.

## Do's and Don'ts

### Do:
- **Do** anchor all light mode layouts to warm sunlit paper (`#fbf8f3`) with elevated pure white cards (`#ffffff`).
- **Do** provide generous vertical line height (at least 1.5 for Thai headings, 1.6–1.8 for body) and `letter-spacing: normal` for all Thai text to prevent tone mark truncation.
- **Do** maintain a strict 44×44px minimum touch target across all interactive buttons, links, and switches, expanding to 48px on learner surfaces.
- **Do** combine ambient box-shadow (`--e2`) with the inset white border highlight (`--card-highlight`) for tactile cards.
- **Do** verify at least a 4.6:1 contrast ratio whenever dynamic accent colors are customized or shifted.
- **Do** preserve the focused Forest Scholar Pine theme (`#195b4e`) for teachers and administrators while keeping students in the vibrant Lantern Amethyst world.
- **Do** support instant demotion to crisp 1px borders in `data-lite` mode for classroom tablet performance.

### Don't:
- **Don't** use generic cold blue or sterile gray wireframe aesthetics that make the platform feel like a corporate tool.
- **Don't** apply negative letter spacing (`letter-spacing: -0.0Xem`) or tight line heights to Thai script.
- **Don't** use sharp 90-degree rectangle corners on cards, buttons, or dialogs.
- **Don't** eliminate focus rings or replace them with subtle unnoticeable opacity shifts; maintain high-visibility keyboard navigation rings.
- **Don't** trap users in full-screen unclosable modal dialogs; always provide clear escape routes and breadcrumbs.
- **Don't** hardcode raw hex codes directly into component styles; always reference centralized CSS custom properties.
- **Don't** use emoji characters as functional interface icons; use crisp, accessible SVG icon assets.
