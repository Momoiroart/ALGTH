# Layout and Structure Pattern Catalog

- **Date:** 2026-11-11
- **Author:** Design Research Agent (Platform UI Overhaul)
- **Target Platform:** Algorithmics Thailand (Kids 8–15, Python/POSN, Scratch/HKICO, Luau/Roblox; Roles: Student, Parent, Teacher, Admin; Bilingual EN/TH; Light + Dark themes; React 18 + CSS Variables + Three.js)
- **Sources Covered:**
  1. `https://bentogrids.com` — Bento grid layouts & tile modularity (**Fetch Status:** Client-side rendered shell on direct fetch; structural layout surveyed via WebSearch fallback [bentogrids.com](https://bentogrids.com))
  2. `https://getlayers.ai` — Layered/depth composition, showcase rhythms, process walkthroughs (**Fetch Status:** Direct WebFetch successful)
  3. `https://styles.refero.design` — Filterable design catalog, style chips, interstitial conversion banners (**Fetch Status:** Direct WebFetch successful)
  4. `https://jiro.build` — Modern builder patterns, step progression, comparison matrix, interactive tools (**Fetch Status:** Direct WebFetch successful)

---

## 1. Asymmetric Anchor Hero Tile (2x2 with Satellite 1x1s) — src: bentogrids.com
- **What:** An asymmetric bento layout anchored by a double-width, double-height primary card flanked by single-cell utility modules.
- **Mechanics:** 
  - CSS Grid with `repeat(3, 1fr)` or `repeat(4, 1fr)` on desktop (min-width: 1024px), `grid-auto-rows: minmax(180px, auto)`, `gap: 20px` to `24px`.
  - Hero card: `grid-column: span 2; grid-row: span 2;` containing dynamic rich media or primary telemetry.
  - Flanking cards: `grid-column: span 1; grid-row: span 1;` containing quick metrics, status pills, or sub-actions.
  - Mobile (<768px): Collapses to `grid-template-columns: 1fr`, overriding all spans to `auto`.
- **Why it works:** Fixes the eye immediately on the most critical operational widget without overwhelming the user, while keeping secondary contextual tools accessible in peripheral vision.
- **Adapt for us:** 
  - **Student Dashboard:** The 2x2 anchor hosts the active HKICO island map or live 3D character/stage preview. Surrounding 1x1 cards hold daily streak counter, next badge progress, and quick-launch practice module.
  - **EN/TH & Dark Mode:** Thai text requires an extra ~15% line-height budget (`line-height: 1.55` vs `1.35`); tile heights must rely on `minmax()` rather than fixed `px` heights. In dark mode, card surfaces use `var(--surface-layer-1)` with 1px border `var(--border-subtle)` to prevent optical bleed.

---

## 2. Horizontal Panorama Metric Strip (2x1 Span Card) — src: bentogrids.com
- **What:** Wide-aspect ratio bento tile dedicated to progressive, linear data such as timelines, code execution steps, or milestone bars.
- **Mechanics:**
  - CSS Grid cell set to `grid-column: span 2; grid-row: span 1;` within a 3-column or 4-column parent container.
  - Aspect ratio approx 2.5:1 or 3:1. Internal layout uses `display: flex; justify-content: space-between; align-items: center;` with a horizontal sparkline or step progression rail.
  - Spacing: Internal padding `20px` (or `var(--space-5)`), internal sub-item gap `12px`.
- **Why it works:** Human visual scanning naturally tracks wider horizontal fields for temporal progression; it creates breathing room between dense square tiles.
- **Adapt for us:**
  - **Parent Dashboard / Teacher Today:** Displays student submission streaks across the 12-week POSN term, or live classroom progress during an active lab lesson (who is on step 1, 2, 3, or verdict).
  - **EN/TH & Dark Mode:** Labels must be placed above or below progress nodes rather than squeezed inline to accommodate Thai script without truncation. High-contrast step indicators in dark mode use glowing accents (`var(--accent-glow)`).

---

## 3. High-Density Vertical Telemetry Tower (1x2 Span Card) — src: bentogrids.com
- **What:** A tall, single-column card spanning multiple vertical rows designed for stacked queues, real-time logs, or leaderboard standings.
- **Mechanics:**
  - CSS Grid cell set to `grid-column: span 1; grid-row: span 2;`.
  - Internal layout: `display: flex; flex-direction: column; height: 100%;` with an internal scrollable list or 3–5 vertically stacked milestone blocks.
  - Border radius: consistent `var(--radius-lg)` (16px to 24px) shared across the bento system.
- **Why it works:** Balances wide horizontal elements, breaking visual monotony and providing dedicated vertical runway for ranking or event queues.
- **Adapt for us:**
  - **Student HKICO Competition View & Teacher Console:** Serves as the live lesson leaderboard, student help queue ("Needs assistance on Step 4"), or Python POSN automated test-case checklist (`Test 1 Passed`, `Test 2 Passed`, `Test 3 Failed`).
  - **EN/TH & Dark Mode:** Ensure list item labels support multi-line wrap gracefully so long Thai student names or compound technical terms do not break overflow boundaries.

---

## 4. Cadenced Showcase Carousel with Category Anchors — src: getlayers.ai
- **What:** A modular page section rhythm alternating between structured preview grids and infinite horizontal marquees/carousels to modulate cognitive pacing.
- **Mechanics:**
  - Standard section: Left-aligned section header + eyebrow kicker (`font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;`), right-aligned "View All →" link.
  - Sub-grid: 3 or 4 uniform columns (`grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))`, `gap: 24px`).
  - Transition zone: Followed immediately by a full-bleed horizontal marquee (`display: flex; overflow: hidden; gap: 16px;`) cycling accent components.
- **Why it works:** Alternating between static decision grids and continuous horizontal motion relieves visual fatigue during long browsing or evaluation sessions.
- **Adapt for us:**
  - **Student Course Explorer & Project Showcase:** Showcase HKICO exam modules (Stage 1 to 4) followed by a scrolling marquee of student-created games and robotics simulations.
  - **EN/TH & Dark Mode:** Eyebrow kickers in Thai should not use Latin-style all-caps; use bold weight with small subtle background badges (`var(--badge-surface)`) instead.

---

## 5. Overlay Metadata Badge Stacking — src: getlayers.ai
- **What:** Multi-layer card composition where status pills, prompt counts, and tier badges float on z-index layers above rich background visual media.
- **Mechanics:**
  - Card container: `position: relative; overflow: hidden; border-radius: 16px;`.
  - Base layer (`z-index: 1`): Canvas, 3D viewport, or thumbnail image.
  - Floating badge layer (`z-index: 2`): `position: absolute; top: 12px; left: 12px; right: 12px; display: flex; justify-content: space-between;`.
  - Badges: Frosted glass effect (`backdrop-filter: blur(8px); background: rgba(0, 0, 0, 0.45); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 9999px; padding: 4px 10px; font-size: 11px;`).
- **Why it works:** Maximizes functional data density without expanding card vertical footprint; information sits in the dead zones of background visuals.
- **Adapt for us:**
  - **Student Lesson Cards & 3D Stage Select:** Floats lesson status ("Solved ✓", "3 Stars", "HKICO 2024") directly over the interactive 3D Three.js level preview.
  - **EN/TH & Dark Mode:** Ensure the frosted pill background remains dark enough in light mode (or shifts to `rgba(255, 255, 255, 0.85)` with dark text) to ensure WCAG AAA contrast for both Latin digits and Thai glyphs.

---

## 6. Alternating Asymmetrical Feature Split (50/50 Narrative Axis) — src: getlayers.ai
- **What:** Two-column feature modules alternating left-to-right down a page, balancing technical explanatory copy on one side with live interactive mockups or video viewports on the other.
- **Mechanics:**
  - Two-column CSS Grid: `grid-template-columns: 1fr 1fr; gap: 48px to 64px; align-items: center;`.
  - Alternating rhythm via CSS: `:nth-child(even) .visual-container { order: -1; }`.
  - Breakpoint: Collapses to single column (`1fr`) below 900px, pinning text above media for logical hierarchy.
- **Why it works:** Rhythmic alternation forces the eye into a dynamic zig-zag scanning pattern, keeping attention engaged across complex multi-feature explanations.
- **Adapt for us:**
  - **Parent Course Overview & Marketing Hub:** Explaining curriculum transitions (HKICO Scratch Block to POSN C++/Python to Luau Roblox Engine). Left side highlights pedagogical outcomes; right side embeds an interactive mini-sandbox.
  - **EN/TH & Dark Mode:** Thai descriptions often run 20% longer than English equivalents; maintain generous minimum column widths (min 380px) before wrapping to prevent extreme vertical height divergence between the two columns.

---

## 7. Interactive Device Juxtaposition & File-Tree Skeuomorphism — src: getlayers.ai
- **What:** Depth composition that pairs responsive multi-device frames (e.g., desktop browser viewport overlapping a mobile viewport) next to an IDE-style nested file directory tree.
- **Mechanics:**
  - Layering: Parent container `position: relative;`. Desktop frame sits at base (`z-index: 1`), phone frame sits overlapping in foreground (`z-index: 2; margin-left: -40px; margin-top: 40px; box-shadow: var(--shadow-deep);`).
  - Accompanying structural widget: A monospace IDE directory tree with indent lines (`border-left: 1px solid var(--border-subtle)`), folder chevrons, and color-coded file extension pills.
- **Why it works:** Grounds abstract web concepts in tangible, recognizable physical devices and professional developer tools, giving young students a feeling of "real coder" authenticity.
- **Adapt for us:**
  - **POSN Student Workspace & Teacher Lesson Inspector:** Shows the student's Python file hierarchy (`solution.py`, `tests/test_1.in`) alongside real-time mobile/desktop output viewports.
  - **EN/TH & Dark Mode:** Code trees strictly use monospace fonts with balanced Thai comment support (`Fira Code` / `Noto Sans Thai Looped`). High dark-mode contrast is essential for depth shadows (`box-shadow: 0 20px 40px -10px rgba(0,0,0,0.6)`).

---

## 8. Sticky Filter & Pill Tab Header Strip — src: styles.refero.design
- **What:** A persistent horizontal filtering strip combining categorized tag pills with quick-sort segmented controls directly under the page hero.
- **Mechanics:**
  - Position: `position: sticky; top: 0; z-index: 30; backdrop-filter: blur(12px); background: var(--bg-surface-translucent);`.
  - Spacing & Layout: `display: flex; justify-content: space-between; align-items: center; padding: 12px 24px; gap: 16px; border-bottom: 1px solid var(--border-subtle);`.
  - Left Cluster: Horizontally scrollable chip rail (`display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none;`).
  - Right Cluster: Segmented control (`display: inline-flex; padding: 4px; border-radius: 8px; background: var(--surface-muted);`).
- **Why it works:** Keeps navigational controls at the user's fingertips during long vertical catalog scans without requiring round-trip scrolls back to top.
- **Adapt for us:**
  - **Student HKICO/POSN Problem Bank & Teacher Asset Library:** Filter problems by Topic ("Loops", "Arrays", "Recursion"), Competition ("HKICO Final 2023", "POSN Camp 1"), or Difficulty ("Beginner", "Gold"), with sorting by ("Most Solved", "Newest").
  - **EN/TH & Dark Mode:** Pill chips must allow horizontal scroll with fade masks on mobile devices. Thai text chips require `padding: 6px 14px; line-height: 1.4` to avoid clipping ascenders/descenders (วรรณยุกต์).

---

## 9. Interstitial Conversion & Milestone Banner (Mid-Grid Breakout) — src: styles.refero.design
- **What:** A full-width spanning card injected directly into the middle of a dense card gallery to break monotony and prompt a specific high-value action.
- **Mechanics:**
  - In a multi-column CSS Grid: `grid-column: 1 / -1; margin: 32px 0;`.
  - Internal layout: Asymmetrical 2-column or 3-column banner with distinct contrast background (`background: var(--surface-accent-gradient); border-radius: var(--radius-xl); padding: 36px 48px;`).
  - Left content: Prominent value proposition or milestone badge + large action button. Right content: Graphic vector or 3D character illustration.
- **Why it works:** Prevents "catalog blindness" where users endlessly scroll through identical cards without taking action.
- **Adapt for us:**
  - **Student Course Catalog & Parent Portal:** Inserted after Lesson 6 in a module list: "Ready for the Mock Exam? Test your HKICO Stage 1 skills with instant automatic grading!" or Parent registration for upcoming seasonal camp.
  - **EN/TH & Dark Mode:** Contrast must strictly conform to WCAG 2.1 AA even when gradients are used. In dark mode, avoid blinding white banners; use deep indigo/slate with glowing border accents (`var(--brand-glow)`).

---

## 10. Sequential 4-Stage Operational Step Rail — src: jiro.build
- **What:** A horizontal numbered step progression rail (`01 → 02 → 03 → 04`) with connected graphical flow markers guiding multi-stage workflows.
- **Mechanics:**
  - Grid setup: 4-column desktop grid (`grid-template-columns: repeat(4, 1fr); gap: 20px;`).
  - Card anatomy: Top counter numeral (`font-family: var(--font-mono); font-size: 28px; font-weight: 800; color: var(--text-muted);`), card title, step description, and supporting UI screenshot or code snippet.
  - Connector line: Pseudo-element `::after` on each step card creating a subtle connecting rail between 01, 02, 03, and 04.
  - Mobile (<768px): Switches to vertical step stack with connected vertical border-left rail.
- **Why it works:** Translates complex mental models into digestible bite-sized operational phases; relieves anxiety for novice learners.
- **Adapt for us:**
  - **Student Lesson Verdict Flow & POSN Debugger Workflow:** 
    - `01 Read Specification` → `02 Write Logic / Blocks` → `03 Run Local Test Cases` → `04 Submit to Judge`.
  - **EN/TH & Dark Mode:** Step numbers remain universal Latin numerals (`01`, `02`). Step descriptions in Thai require slightly larger card min-height to maintain equal card row alignments (`min-height: 220px`).

---

## 11. Comparative Workflow Split Matrix — src: jiro.build
- **What:** A high-contrast side-by-side comparison table contrasting negative/legacy workflows against the platform's streamlined workflow.
- **Mechanics:**
  - 2-column desktop layout (`grid-template-columns: 1fr 1fr; gap: 32px;`).
  - Column 1 ("Before / Manual"): Muted background (`var(--surface-subtle)`), crossed-out or warning icons, muted text.
  - Column 2 ("With Algorithmics"): Accent border (`1px solid var(--brand-primary)`), checkmark badges, elevated shadow, high-contrast text.
  - Internal rows: Paired item-by-item comparison points aligned vertically via sub-grid or matched flex items.
- **Why it works:** Direct visual juxtaposition accelerates decision making and reinforces clarity of expectations.
- **Adapt for us:**
  - **Student Code Review & Teacher Grading Deck:** Comparing "Brute Force Solution (Time Limit Exceeded)" vs "Optimized Dynamic Programming (100% Pass)", or Parent progress review comparing current student speed vs national competition average.
  - **EN/TH & Dark Mode:** Clear semantic color coding (`var(--color-error-subtle)` vs `var(--color-success-subtle)`) with icon indicators so colorblind users are not excluded.

---

## 12. Interactive Action Drawer / Clipboard Dock — src: jiro.build
- **What:** A focused, high-utility interactive command bar featuring code endpoints, connection status indicators, and one-click copy/run actions with instant affirmative feedback.
- **Mechanics:**
  - Fixed or inline dock container: `display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-radius: 12px; background: var(--surface-code); border: 1px solid var(--border-code);`.
  - Left zone: Status dot (`width: 8px; height: 8px; border-radius: 50%; background: var(--color-success); box-shadow: 0 0 8px var(--color-success);`) alongside target text/endpoint.
  - Right zone: Interactive trigger button with state change (`"Copy"` → `"✓ Copied!"` with micro-animation).
- **Why it works:** Isolates high-frequency technical actions into a clean, distraction-free cockpit widget.
- **Adapt for us:**
  - **Student POSN Terminal & Luau/Roblox Connection Bar:** Connecting local Roblox Studio or VS Code to the platform runtime; copying competition boilerplate or terminal run commands (`g++ -O3 solution.cpp`).
  - **EN/TH & Dark Mode:** Button width must be locked (`min-width: 100px`) so that switching between English ("Copy" / "Copied!") and Thai ("คัดลอก" / "คัดลอกแล้ว!") does not cause layout jitter.

---

## 13. Deep Directory Taxonomy Footer — src: jiro.build
- **What:** A comprehensive multi-column directory grid providing structured site taxonomy, documentation links, and operational utilities at the bottom of complex consoles.
- **Mechanics:**
  - 4-column to 5-column grid: `grid-template-columns: repeat(4, minmax(160px, 1fr)); gap: 40px; padding: 64px 0 32px;`.
  - Each column: Bold category header (`font-size: 14px; font-weight: 600; margin-bottom: 16px; color: var(--text-primary);`) followed by a vertical stack of links with `12px` row gaps.
  - Bottom legal ribbon: `display: flex; justify-content: space-between; border-top: 1px solid var(--border-subtle); padding-top: 24px; margin-top: 48px;`.
- **Why it works:** Acts as a safe floor for deep web apps, allowing power users, teachers, and admins to jump directly to any resource without traversing deep menus.
- **Adapt for us:**
  - **Platform-wide Shared Footer (Student, Parent, Teacher, Admin):** Structured into: 1. Curricula (HKICO, POSN, Roblox), 2. Competition Prep (Past Papers, Practice Judge), 3. School Resources (Teacher Portal, Parent Reports), 4. Support & Documentation (System Status, Shortcuts, Contact).
  - **EN/TH & Dark Mode:** Multi-column links in Thai must use crisp font smoothing (`-webkit-font-smoothing: antialiased`) and generous hit targets (minimum 36px touch height) for mobile accessibility.

---

## Top Picks for Our Overhaul

The following 3 patterns yield the highest immediate payoff across our student learning experience and staff administrative consoles:

1. **Pattern 1: Asymmetric Anchor Hero Bento Tile (bentogrids.com)**
   - *Why:* It solves our primary student dashboard challenge: giving the 3D HKICO island/stage view the dominant visual anchor it deserves (2x2 span) while neatly bundling daily streaks, upcoming competitions, and quick practice links into structured adjacent cells without clutter.

2. **Pattern 10: Sequential 4-Stage Operational Step Rail (jiro.build)**
   - *Why:* Ideal for both student problem progression (`Spec → Code → Test → Submit`) and the teacher evaluation workflow (`Queue → Diff → Verdict → Feedback`). It eliminates confusion for young learners (ages 8–15) by making progress physical, visual, and directional.

3. **Pattern 8: Sticky Filter & Pill Tab Header Strip (styles.refero.design)**
   - *Why:* The problem library and question bank (HKICO stages, POSN camp archives, Scratch mini-games) are dense. A sticky, horizontally scrollable filter strip enables students and teachers to instantly slice by topic, difficulty, or competition year on both desktop and iPad viewports.
