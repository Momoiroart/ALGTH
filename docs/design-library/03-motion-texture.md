# Algorithmics Thailand — Motion, Loading & Texture Pattern Catalog

> **Date:** 2026-11-11  
> **Catalog ID:** `03-motion-texture.md`  
> **Status:** Active Reference for Platform UI Overhaul  
> **Governing Rules:** Owner Design-Reference Rule (9 Nov 2026), CLAUDE.md, Accessibility Standards (WCAG 2.2 Level AA / prefers-reduced-motion)

---

## Source Verification & Fetch Audit

| # | Reference Source | Primary Method | Fetch Status & Fallback Notes |
|---|---|---|---|
| 1 | `https://loadmo.re` | WebFetch | **Completed (Curated Archive)** — The site serves as a curated digital gallery of experimental mobile interactions and unconventional waiting/loading states. Fallback WebSearch was applied to verify standard mobile loading mechanics, rhythmic loaders, and elastic progression patterns. |
| 2 | `https://grainient.supply` | WebFetch | **Completed (Direct)** — Extracted core techniques: noise/grain overlays, dither gradients, mesh gradients, volumetric god rays, and real-time shader dynamics. Augmented with procedural SVG `feTurbulence` / CSS blend parameters. |
| 3 | `https://designspells.com` | WebFetch | **Completed (Direct)** — Extracted micro-interaction "spells": latency mini-games, morphing state anchors, tactile controls, and spring bounces. Augmented with specific verified interaction patterns (Linear progress, Figma spring toggles, Arc library toss). |
| 4 | `https://wonderlist.design` | WebFetch | **Completed (Curated Bundle)** — Extracted component motion structures: expanding accordions, live time-counters, sheet reveals, and filter chips. Fallback WebSearch applied to catalog card cascading, drawer deceleration, and layout transitions. |

---

## Pattern Catalog

### 1. [Elastic Progress Stepper] — src: loadmo.re
- **What:** Segmented progress track where the active segment stretches elastically in width before snapping into place upon milestone confirmation.
- **Mechanics:**
  - *Duration:* 420ms per segment transition.
  - *Easing / Spring:* `cubic-bezier(0.34, 1.56, 0.64, 1)` (overshoot spring profile) or spring `mass: 1, tension: 280, friction: 18`.
  - *Stagger:* 60ms delay between consecutive segment updates.
  - *Visual Transform:* `transform: scaleX(1.12)` during movement, settling to `scaleX(1.0)`.
- **Why it works:** For children, linear progress feels clinical and sluggish. Elastic overshoot creates a sensation of kinetic momentum and physical effort, making incremental code compilation or test execution feel responsive.
- **Reduced motion:** Remove scale transformation and spring overshoot. Transition segment width linearly over 150ms using `transition: width 150ms ease-out` or instant snap.
- **Adapt for us:** Student Lesson Stage (HKICO Scratch/Blockly execution bar). When the student hits "Run Code", this stepper indicates parsing, block assembly, test case 1, and test case 2.

---

### 2. [Orbital Pulsing Ring Loader] — src: loadmo.re
- **What:** Three concentric circular strokes that pulse and radiate outward from a central icon anchor, fading into transparency.
- **Mechanics:**
  - *Duration:* 1400ms infinite loop.
  - *Easing:* `cubic-bezier(0.25, 1, 0.5, 1)` (smooth logarithmic deceleration).
  - *Stagger:* 220ms delay between inner, middle, and outer rings.
  - *Scale & Opacity:* `scale(0.85)` at `opacity: 0.8` -> `scale(1.45)` at `opacity: 0.0`.
  - *Stroke Width:* Constant 2px vector stroke to avoid raster blurring.
- **Why it works:** Radiating pulses mimic radar or energy beacons, holding attention around a single focal point without causing dizzying rotational motion.
- **Reduced motion:** Replace continuous pulsation with a static ring at 60% opacity accompanied by a crisp, localized text indicator (e.g., "กำลังเตรียมด่าน 3D... / Preparing 3D Stage...").
- **Adapt for us:** Three.js 3D Desert Stage asset loading (Buggy robotics and Luau/Roblox arena preloading). Displays around the central Buggy mascot while WebGL textures compile.

---

### 3. [Morphing Shape Shifter] — src: loadmo.re
- **What:** Geometric polygon spinner that morphs continuously between fundamental geometric shapes (triangle, square, hexagon, circle) while rotating gently.
- **Mechanics:**
  - *Shape Morph Duration:* 600ms per vertex transition (`cubic-bezier(0.65, 0, 0.35, 1)`).
  - *Rotation:* Continuous 360-degree rotation over 3600ms linear.
  - *Size:* 32px to 48px box; stroke 3px rounded joints (`stroke-linejoin="round"`).
- **Why it works:** Ever-changing geometry engages children's curiosity and visual tracking better than a sterile circular spinner, reducing perceived waiting time during network latency.
- **Reduced motion:** Freeze the shape at a rounded square. Disable continuous rotation; use a static branded glyph with an adjacent text message.
- **Adapt for us:** Student IDE workspace when switching lessons or reloading block libraries in HKICO competition stages.

---

### 4. [Shimmer Skeleton Ribbon] — src: loadmo.re
- **What:** Content placeholder cards illuminated by a soft, angled specular highlight sweeping horizontally across the surface.
- **Mechanics:**
  - *Duration:* 1500ms cycle with a 400ms pause between sweeps.
  - *Easing:* `cubic-bezier(0.4, 0, 0.2, 1)`.
  - *Gradient Angle:* 105 degrees.
  - *Stops (Dark Mode):* `transparent 20%, rgba(255, 255, 255, 0.06) 50%, transparent 80%`.
  - *Stops (Light Mode):* `transparent 20%, rgba(0, 0, 0, 0.04) 50%, transparent 80%`.
  - *Performance:* Handled on pseudo-element `::after` with `will-change: transform; transform: translateX(-100%) to translateX(100%)`.
- **Why it works:** Outlines interface structure in advance, setting visual expectations for layout dimensions and minimizing perceived content pop-in.
- **Reduced motion:** Keep skeleton containers at a static background tint (`--surface-muted`) with no moving highlight or shimmer sweep.
- **Adapt for us:** Parent & Teacher dashboard data tables (student roster scores, attendance logs, homework submission lists) during initial Supabase query fetching.

---

### 5. [Perlin Noise Micro-Grain Overlay] — src: grainient.supply
- **What:** Subtle procedural noise overlay applied across elevated panels and canvas viewports to remove color banding and add handcrafted tactile warmth.
- **Mechanics:**
  - *Noise Engine:* Inline SVG procedural filter:
    ```xml
    <svg width="0" height="0">
      <filter id="micro-noise">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.045 0" />
      </filter>
    </svg>
    ```
  - *Opacity Range:* 3.5% to 5.0% maximum.
  - *Blend Mode:* `mix-blend-mode: overlay` (dark theme) or `mix-blend-mode: soft-light` (light theme).
  - *Layer Setup:* Fixed overlay element with `pointer-events: none` and `z-index: 1`. Zero layout reflow impact.
- **Why it works:** Pure flat digital colors feel sterile and clinical. Micro-grain grounds the interface in physical material reality, bridging the gap between digital code and toy/clay textures.
- **Reduced motion:** Static noise has zero motion impact. In low-power GPU mode or on battery saver, toggle off via CSS class to conserve fill-rate.
- **Adapt for us:** Card surfaces across all themes (Algorithmics Purple, Ocean Teal, Sunrise Warm, Momoiro Berry) and the border frame surrounding the 3D Three.js viewport.

---

### 6. [Mesh Gradient Radiant Glow] — src: grainient.supply
- **What:** Multi-focal radial glow blending two to three harmonious theme hues softly behind major card containers and milestone banners.
- **Mechanics:**
  - *Structure:* Composed CSS background:
    ```css
    background: 
      radial-gradient(circle at 18% 24%, var(--glow-primary) 0%, transparent 48%),
      radial-gradient(circle at 82% 76%, var(--glow-secondary) 0%, transparent 52%),
      var(--surface-base);
    ```
  - *Color Tokens:* `--glow-primary: rgba(106, 40, 189, 0.16)`, `--glow-secondary: rgba(7, 93, 128, 0.12)`.
  - *Filter:* Optional `backdrop-filter: blur(24px)` on overlying glass sheet.
- **Why it works:** Diffuse colored light creates hierarchy and spatial depth without introducing heavy drop-shadows or high-contrast border lines.
- **Reduced motion:** Fully static by default; zero motion concern.
- **Adapt for us:** Student Quest Hub cards, active lesson stage header, and Parent portal student milestone summary card.

---

### 7. [Volumetric God-Ray Light Sweep] — src: grainient.supply
- **What:** Semi-transparent directional light beam drifting across completion banners, evoking achievement and discovery.
- **Mechanics:**
  - *Technique:* CSS linear-gradient at a 130-degree slant with slow translational drift:
    ```css
    background: linear-gradient(130deg, transparent 35%, rgba(255, 230, 150, 0.12) 50%, transparent 65%);
    ```
  - *Duration:* 7000ms infinite alternate drift.
  - *Easing:* `cubic-bezier(0.45, 0.05, 0.55, 0.95)` (slow sine wave).
  - *Transform:* `transform: translateX(-4%) rotate(-0.5deg)` to `transform: translateX(4%) rotate(0.5deg)`.
  - *Blend Mode:* `screen` (dark mode) / `soft-light` (light mode).
- **Why it works:** Natural sunlight metaphors trigger feelings of warmth, accomplishment, and organic reward, especially resonant for younger students finishing hard programming challenges.
- **Reduced motion:** Freeze gradient position at `transform: none` with static 8% opacity.
- **Adapt for us:** Desert 3D stage horizon transition (Buggy lesson complete) and HKICO competition certificate presentation screen.

---

### 8. [Dithered Quantized Gradient] — src: grainient.supply
- **What:** Retro-computed pixelated dither texture that breaks smooth color gradients into crisp, stepped dot matrices reminiscent of 8-bit computing.
- **Mechanics:**
  - *Grid Pattern:* 4x4 pixel Bayer matrix pattern tiled via SVG data-URI.
  - *Quantization Steps:* 4 distinct opacity steps (0%, 25%, 50%, 75%, 100%).
  - *Blend Mode:* `multiply` over light backgrounds; `screen` over dark backgrounds.
  - *Scale:* Pixel-snapped; crisp rendering via `image-rendering: pixelated`.
- **Why it works:** Connects directly to the visual culture of early computing, pixel art, and video games. For students learning Scratch and POSN Python, it validates coding as an authentic hacker/builder activity.
- **Reduced motion:** Inherently static texture; zero motion impact.
- **Adapt for us:** Terminal window backgrounds for POSN Python lessons, arcade mini-game badges, and teacher robotics diagnostic panels.

---

### 9. [Celebration Confetti Toss & Spring Squeeze] — src: designspells.com
- **What:** Primary action button squeezes inward on press, springs outward with a playful overshoot on release, and launches small confetti particles toward a target badge.
- **Mechanics:**
  - *Press Phase:* 100ms `transform: scale(0.93) translateY(2px)`, `cubic-bezier(0.4, 0, 0.2, 1)`.
  - *Release Phase:* 450ms spring overshoot `transform: scale(1.06)` settling to `scale(1.0)`, spring `mass: 0.8, tension: 420, friction: 14`.
  - *Particle Trajectory:* 600ms parabolic arc (`translateY(-48px) translateX(var(--spread-x))` with gravity decay and 180-degree rotation). 8 to 12 DOM or canvas particles max.
- **Why it works:** Provides immediate, high-satisfaction tactile and visual payoff for effort. The physical squeeze-and-pop mirrors physical toy buttons.
- **Reduced motion:** Replace particle explosion and scale bounce with a subtle 150ms border-color flash and a solid checkmark icon transition.
- **Adapt for us:** "Run Code / ส่งคำตอบ" step completion button in the student lesson player; fires when test cases turn green.

---

### 10. [Latency Interactive Micro-Toy (Waiting Game)] — src: designspells.com
- **What:** Embedded micro-interaction widget (such as a bouncing ball clicker or block-stacker) that activates only when backend processing or asset download exceeds 1200ms.
- **Mechanics:**
  - *Activation Delay:* Triggers after a 1200ms threshold timer if async job has not resolved.
  - *Interaction:* Spacebar or click increments a small bounce counter; response time <16ms via CSS transform `transform: scale(1.2) -> scale(1.0)` over 160ms `cubic-bezier(0.175, 0.885, 0.32, 1.275)`.
  - *Dismissal:* Instant collapse upon async completion without blocking UI handoff.
- **Why it works:** Transforms negative waiting friction into active play. Prevents students from clicking away, reloading, or assuming the platform crashed during long 3D scene builds.
- **Reduced motion:** Offer a passive, non-animating trivia / coding tip card with a "Next Tip" button instead of an action mini-game.
- **Adapt for us:** Long compilation periods in Python POSN (running extensive test fixtures) and large Three.js texture unpacking for HKICO stage changes.

---

### 11. [Morphing State Anchor] — src: designspells.com
- **What:** A compact UI element (such as an execution pill or step badge) expands continuously into the verdict drawer rather than opening an abrupt, detached modal dialog.
- **Mechanics:**
  - *Technique:* FLIP animation (First, Last, Invert, Play) over layout coordinates.
  - *Duration:* 300ms.
  - *Easing:* `cubic-bezier(0.2, 0, 0, 1)` (expressive modern deceleration).
  - *Content Cross-fade:* Trigger icon fades out at 100ms; full verdict detail fades in at 180ms (`opacity: 0 -> 1`).
- **Why it works:** Preserves spatial object constancy. Children understand where information came from and where it lives, avoiding disorientation caused by popups.
- **Reduced motion:** Cross-fade content in place over 150ms without physical size expansion or spatial transformation.
- **Adapt for us:** Right-hand verdict sidebar in the student lesson player, expanding from the "Step 2 Complete" pill into the full success summary.

---

### 12. [Elastic Toggle Squeeze / Aspect Snap] — src: designspells.com
- **What:** Segmented controls and theme/language switches deform elastically along their axis of movement when dragged or clicked before settling into a crisp rounded pill.
- **Mechanics:**
  - *Duration:* 240ms.
  - *Spring Params:* `mass: 0.6, tension: 500, friction: 22`.
  - *Kinetic Squish:* `transform: scaleX(1.22) scaleY(0.88)` during lateral transit, snapping back to `scale(1.0)`.
  - *Haptic / Audio Pair:* Optional 8ms crisp UI click sound on student devices.
- **Why it works:** Organic, elastic physics feel friendly and responsive, inviting exploration of bilingual EN/TH options and theme preferences.
- **Reduced motion:** Move indicator position with a standard 120ms linear transition with zero scale deformation.
- **Adapt for us:** Language toggle (EN / TH) and Theme selector (Space, Ocean, Sunrise, Berry) in the learner top bar and preferences dialog.

---

### 13. [Smooth Contextual Sheet Slide & Squeeze] — src: wonderlist.design
- **What:** Drawer panel slides upwards or inwards while subtly compressing the parent page slightly, establishing an unmistakable parent-child spatial hierarchy.
- **Mechanics:**
  - *Drawer Entry:* 340ms `cubic-bezier(0.16, 1, 0.3, 1)`, moving from `translateY(100%)` to `translateY(0)`.
  - *Backdrop Scale:* 340ms concurrent transition shrinking base canvas from `scale(1)` to `scale(0.97)` with `border-radius: 16px`.
  - *Backdrop Dim:* Overlay opacity ramps to 0.40 using `background: rgba(10, 16, 26, 0.4)`.
- **Why it works:** Squeezing the background signals that the student has not left their work—their code and stage are safe right behind the helper sheet.
- **Reduced motion:** Disable background scaling and corner-radius deformation. Fade drawer into place over 180ms with a simple vertical shift of 8px.
- **Adapt for us:** Student Hint Drawer, plain-language Glossary helper (for API, Boolean, luminance), and Teacher student-inspect slideout.

---

### 14. [Staggered Cascading Card Unfurl] — src: wonderlist.design
- **What:** Grid items and lesson cards cascade into the view sequentially with micro-delays, guiding the eye in reading order.
- **Mechanics:**
  - *Item Duration:* 280ms per card.
  - *Easing:* `cubic-bezier(0.22, 1, 0.36, 1)` (gentle ease-out).
  - *Displacement:* Starts at `translateY(14px)` and `opacity: 0`, reaching `translateY(0)` and `opacity: 1`.
  - *Stagger Interval:* 35ms between items.
  - *Batch Cap:* Maximum 6 staggered items (total cascade ceiling capped at 210ms to prevent user blocking).
- **Why it works:** Prevents a sudden visual wall of content upon route navigation, giving the impression of an orderly, prepared classroom space.
- **Reduced motion:** All cards appear simultaneously at full opacity with 0ms delay and zero vertical translation.
- **Adapt for us:** Student Island Map lesson nodes, Teacher Today class schedule cards, and Parent Portal assignment lists.

---

### 15. [Tactile Accordion Spring Reveal] — src: wonderlist.design
- **What:** Expandable instructional drawers animate open using CSS grid-template-rows interpolation while the chevron indicator snaps with a slight spring overshoot.
- **Mechanics:**
  - *Drawer Expansion:* 260ms `cubic-bezier(0.25, 1, 0.5, 1)` animating `grid-template-rows: 0fr -> 1fr`:
    ```css
    .accordion-body {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 260ms cubic-bezier(0.25, 1, 0.5, 1);
    }
    .accordion-body.open {
      grid-template-rows: 1fr;
    }
    ```
  - *Indicator Spring:* Chevron rotates 180 degrees over 220ms with spring overshoot (reaches 195 degrees, settles at 180 degrees).
- **Why it works:** Unlike `max-height` hacks, animating CSS grid rows provides mathematically exact frame timing regardless of interior text length in Thai or English.
- **Reduced motion:** Snap accordion open instantly (`transition: none`); toggle chevron rotation without overshoot.
- **Adapt for us:** Lesson instruction steps ("Do / Have / Done-when / Check") and Teacher lesson plan guidance drawers.

---

## Top Picks for Our Overhaul

These three patterns provide the highest perceptual payoff for a bilingual kids' programming platform with robotics, Blockly, and 3D scenes:

1. **Top Pick 1: `[Celebration Confetti Toss & Spring Squeeze]` (src: designspells.com)**  
   *Why:* Direct reinforcement loop for children. Coding is demanding; getting a green checkmark must feel like opening a treasure chest. The button squeeze, tactile rebound, and micro-particle toss give students instant joy when completing hard HKICO or POSN challenges without patronizing them.

2. **Top Pick 2: `[Elastic Progress Stepper]` (src: loadmo.re)**  
   *Why:* Code execution and test runner feedback must feel live and kinetic. The elastic stretch and snap visually breaks down the mysterious lag between clicking "Run Code" and seeing the result in the 3D world, replacing anxiety with anticipation.

3. **Top Pick 3: `[Perlin Noise Micro-Grain Overlay]` (src: grainient.supply)**  
   *Why:* Immediate platform-wide craft upgrade at zero animation cost. Applying a subtle 4% SVG fractal noise overlay eliminates color banding across cards and softens the 3D viewport canvas, uniting modern flat UI with the warm, tactile feel required by our kid-friendly design contract.
