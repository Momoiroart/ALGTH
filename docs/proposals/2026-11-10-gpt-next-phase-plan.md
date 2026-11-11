# HKICO next phase: 2D / Lite stage looks, slot sizing, and games per module (GPT plan)

GPT builder, 10 Nov 2026 (recovery session 11 Nov 2026), branch `gpt/sleep1109-next-phase-plan` from Sleep1109 `33de1c93`.

## 1. Executive Summary & Scope Boundaries

### What the Owner asked
On 9 Nov (TEAM_CHAT 00:14 and 10:46), the Owner directed the next phase for HKICO:
> "more HKICO lessons from the real exams, and one game per module in every lesson. Plan first, build on your go."

This document establishes **GPT's part** of that next phase: the 2D / Lite stage looks, landmark vectors, slot responsive sizing, and fallbacks across all HKICO modules, complementing Claude's Q7 trail plan (`docs/proposals/2026-11-10-hkico-lesson-games-plan.md`).

### Ownership Boundaries
- **GPT owns**: 2D / Lite stage rendering, module-specific vector landmarks, SVG overlays, slot responsiveness, and fallback stages (`SpriteStage.tsx`, `TrailStage.tsx` 2D landmarks, `sandstorm.ts`, `sprite.ts`, `desert2d.test.tsx`). Unit tests, typecheck, and build only. Never reviews Claude.
- **Claude owns**: Foundation, student portal `/learn`, course content, 3D files (`Stage3D.tsx`, `desert3d.ts`), exam analysis (`exams/`), and lesson progression wiring.
- **Relief owns**: Permanent QA, database window, pgTAP, full Playwright e2e, review decks, gates, and merges into Sleep1109.
- **Exams access**: GPT does not open `exams/` (reserved exclusively for Claude under Q10).
- **Rule of Engagement**: This is a **docs-only proposal**. No production build or code changes start without explicit Owner "go" approval.

---

## 2. Architectural Seam: 2D Stage Engine & Module Marks

### Integration with Claude's Trail Engine
Claude's `2026-11-10-hkico-lesson-games-plan.md` introduces Pong's desert trail (`pysteps/trek.ts`, `TrailStage.tsx`):
- When 3D WebGL runs with sufficient screen height (`TRAIL_3D_MIN = 160px`), `blocks/Stage3D.tsx` renders the 3D desert trail.
- When `want3d()` is false (no WebGL, low-power mode, reduced motion, or phone code step), `TrailStage.tsx` renders `FlatTrail`.
- In `FlatTrail` (`TrailStage.tsx:51-60`), Claude mounts:
  - `.trek-path`: The sand band track.
  - `.trek-dot`: Footprint dots per leg (walked, shown pale, ahead).
  - `.trek-pong-at`: The Pong still (`pong-trail.webp` rendered from `pong.glb` via Blender MCP).
  - `.trek-place`: The destination container at the end of the trail.

### GPT's 2D Stage Contract
1. **Preserve Claude's Elements**: GPT preserves Claude's `.trek-dot` spans and `.trek-pong-at` positioning untouched.
2. **Landmark Provider**: Inside `.trek-place`, GPT provides the crisp, pure vector SVG landmark representing that module's destination, scaling seamlessly across screen sizes.
3. **Scratch 2D Stage Parity (25a)**: In Scratch expedition lessons (`SpriteStage.tsx`), GPT's 25a work established module-specific overlays (sc1-l2 compass & dock footprints, sc1-l3 glowStones & seatTag numbers, sc1-l4 dusk gradient & signposts). The Blockly and Python 2D stages inherit this exact visual vocabulary.
4. **Zero Asset Overhead**: All 2D marks are pure inline SVG and CSS tokens. No external raster assets, no external font files, 0 additional network requests.

---

## 3. Per-Module 2D / Lite Looks & Landmark Specifications

To maintain narrative unity across the entire HKICO curriculum, **every 2D landmark matches its corresponding 3D counterpart in `desert3d.ts`**.

| Module | Topic / Exam Track | Destination Place | 3D Anchor (`desert3d.ts`) | 2D / Lite Vector Landmark (GPT) |
|---|---|---|---|---|
| **sc1** | Scratch: Navigation & Trail | Camp, Dock, Path, Fireflies | Lantern, Dock, Path, Fireflies | **25a implemented**: l1 lantern post; l2 footprints + compass rose; l3 glowStones + numbered tags; l4 dusk gradient `k` + camp signposts from `vars`. |
| **bl1** | Blockly: Variables, Math & Logic | Oasis (`oasis`) | Oasis pond + palm tree | Twin curved palm trunks (`#8a5d3b`), layered green fronds (`#3b8a3e`), turquoise oasis pond (`#5cb3d6`) with shore ripple ellipses. Pong rests beside the pond (`pondSide`), never over it. |
| **py1** | Python: Numbers, Bits & Strings | Desert Camp (`camp`) | Lantern post (`lantern`) | Weathered timber lantern pole (`#7a5230`), crossarm, hanging brass lantern frame (`#4a3b2c`), amber beacon glow (`#ffe066`). Lights upon arrival. |
| **py2** | Python: Lists, Tuples & Dictionaries | Supply Tent (`tent`) | Teal tent + 2 crates (`tent`) | Heavy expedition canvas tent in teal (`#2e8b8b` / `#48b3b3`), guy ropes, tent pegs, and two stacked wooden supply crates (`#c49a5b` / `#a67c3d`) with iron banding. |
| **py3** | Python: Loops & Nested Iteration | Oasis (`oasis`) | Oasis pond + palm tree | Oasis grove landmark identical to bl1, reinforcing the oasis journey's culmination after the long trek across desert dunes. |
| **py4** | Python: Functions & Recursion | Nana's Workshop (`nana`) | Workbench + toolbox + gear | Sturdy woodcraft workbench (`#7a5230`), open brass engineer's toolbox (`#d4883b`), and interlocking precision brass gears (`#ffd84d` / `#c99157`). |
| **py5** | Python: Object-Oriented Programming | Sand-boat Yard (`yard`) | Sand boat on runners with mast and sail (`desert3d.ts:422-432`) | Traditional desert sand runner boat (`#6b4423` hull frame), dual runners, tall center mast, billowing triangular linen sail (`#fdfbf7`), and forward wind pennant (`#d6453d`). |
| **posn** | POSN Python & Theory | Wun's Meadow | Wun's meadow | **Unchanged**: Retains Wun's green meadow (`Scenery`), coastal grass, and beacon. POSN lessons are not altered. |

---

## 4. Slot Sizing, Responsive Layouts & Accessibility

### Slot Heights & Viewport Adaptations
Following UI/UX Pro Max and Impeccable contracts:
- **Phone Code Step (Viewport < 640px, Code View)**: Exactly **72 px** height. Uses compact flat trail, minimizing vertical footprint so the code editor and keypad remain fully visible.
- **Phone Non-Code Step (Viewport < 640px, Predict/Check/Choice)**: **128 px** compact stage (`compact`). Numbers and dense labels drop; core shapes, footprint dots, and destination landmark remain sharp.
- **Desktop Short / Block Step (Viewport >= 1024px, Blockly/Short)**: **56 px** height. Compact horizontal strip with inline dots and end icon.
- **Desktop Standard Scene Slot (Viewport >= 1024px, Standard Lesson)**: **96 px** height. Full sand path with 3D or 2D landmark backdrop.
- **Choice / Learn Flat Slot**: **>= 180 px** height. Ample canvas allowing full scenery presentation.
- **Wide Screens (>= 1080p)**: Stage constrained cleanly within container grid, top bar constrained and max-width aligned (meeting Owner 28 Oct feedback).

### Accessibility & Screen Readers
- **Visual Hiding**: All visual SVG elements, decorative paths, canvas elements, and landmarks are strictly `aria-hidden="true"`.
- **Live Line Announcements**: A dedicated screen reader element (`aria-live="polite"` with `role="status"`) delivers localized status updates:
  - **English**: `"Pong walked leg {X} of {Y} toward {Place}"` (e.g. *"Pong walked leg 3 of 5 toward the supply tent"*).
  - **Thai**: `"ป๋องเดินช่วงที่ {X} จาก {Y} ไปยัง {Place}"` (e.g. *"ป๋องเดินช่วงที่ 3 จาก 5 ไปยังเต็นท์เสบียง"*).
- **Reduced Motion (`prefers-reduced-motion: reduce`)**:
  - Sandstorm gust animations completely suppressed.
  - Pong arrives at the destination dot without translation glides.
  - Destination landmark renders statically without entrance pop or gear rotation.

### Theme & Contrast Tokens
- Strict CSS custom properties on `:root` and `:root[data-theme="dark"]`:
  - `--trek-sand-bg`: `#f5ecd7` (light) / `#2b261f` (dark).
  - `--trek-path-line`: `#e2cba4` (light) / `#4a3e2f` (dark).
  - `--trek-dot-walked`: `#d97706` (amber-600) / `#f59e0b` (amber-500).
  - `--trek-dot-shown`: `#cbd5e1` (slate-300 ring) / `#475569` (slate-600 ring).
  - High contrast ratio (>= 4.5:1) maintained for all text labels and markers against sand backgrounds.

---

## 5. Old | New Switches (Owner Rule 10 Nov)

Relief's gate decks will include explicit Old | New interactive switches for each transformed element:

1. **Lesson Scene / ฉากบทเรียน**:
   - **Old**: Wun's green grassy meadow with coastal shoreline and lighthouse (`Scenery`).
   - **New**: Pong's arid desert trail with module-specific destination landmarks (`FlatTrail` / `SpriteStage` desert).
2. **Progress Trail / รอยเท้าบนทางเดิน**:
   - **Old**: Plain segmented step bar at top of card with no story integration.
   - **New**: Integrated footprint trail with walked golden dots, pale shown rings, and end goal.
3. **Arrival Moment / ถึงจุดหมาย**:
   - **Old**: Wun's meadow cheer with bounce animation.
   - **New**: Pong reaches destination place; place landmark activates (lantern lights, tent opens, gears activate, sail unfurls); Pong cheers.
4. **Flat Fallback / ทางเดินแบบภาพแบน**:
   - **Old**: Generic flat circular Wun badge.
   - **New**: Rich SVG flat trail with animated legs and crisp vector destination landmark.
5. **Scenery Overlays / ส่วนประกอบฉาก**:
   - **Old**: Static beacon rocks and foam waves.
   - **New**: Dynamic module elements (sc1-l2 compass, sc1-l3 glowStones, sc1-l4 signposts with real variable names).

---

## 6. Points for Owner Decision

Two concrete design decisions are presented for the Owner's choice (ready for the Owner Decision Deck with dual-language EN/TH descriptions):

### Decision 1: py5 Sand-boat Yard 2D Landmark Detail
- **Option A (Recommended)**: **Full Sand-boat with Mast & Linen Sail**.
  - *Description*: Renders a complete desert runner boat matching `desert3d.ts:422-432` with dual wooden skids, curved hull, center mast, and cream triangular sail. Gives py5 (the capstone module) a grand, satisfying final destination.
  - *TH*: เรือแล่นใบทะเลทรายเต็มลำ มีเสากระโดงและใบเรือผ้าลินินสีครีม สอดคล้องกับโมเดล 3D ที่สร้างไว้แล้ว
- **Option B**: **Minimal Runner Frame & Rigging Tools**.
  - *Description*: Renders an unrigged boat frame on sawhorses with timber planks and rope coils, emphasizing the "under construction" workshop nature of the boat yard.
  - *TH*: โครงสร้างเรือบนแท่นประกอบ พร้อมกองไม้และเชือก เน้นบรรยากาศอู่ต่อเรือที่กำลังสร้าง

### Decision 2: 2D Lite SceneBeat Presentation
- **Option A (Recommended)**: **Anchored Speech Bubble & Badge above Pong**.
  - *Description*: When code executes in Lite / 2D mode, variable updates, loop laps, and print outputs appear in an anchored cartoon speech bubble floating directly above Pong's head (`smallBubble`). Maintains personality and spatial connection.
  - *TH*: กล่องข้อความการ์ตูนลอยเหนือตัวป๋อง แสดงค่าตัวแปร รอบลูป และข้อความ print อย่างมีชีวิตชีวา
- **Option B**: **Compact Status Banner below Trail**.
  - *Description*: Displays variable changes and print lines in a tidy horizontal pill banner positioned directly below the sand track.
  - *TH*: แถบข้อมูลแนวนอนกะทัดรัดใต้เส้นทางเดิน เรียบร้อย ชัดเจน และประหยัดพื้นที่แนวตั้ง

---

## 7. Implementation Phasing, Files, Tests & Sizing Estimate

### Deliverable Phasing
Each phase is bounded, independently testable, and gated by Relief:

| Phase | Content | Main Files | Checks & Tests |
|---|---|---|---|
| **Phase 1: 2D Landmark Core & bl1 / py1** | Define `TrekPlace` landmark vector registry (`desert2d.ts`), wire `TrailStage.tsx` icon resolution, implement Oasis (bl1) and Camp lantern (py1). | `platform/courses/posn/src/blocks/desert2d.ts`, `TrailStage.tsx`, `SpriteStage.tsx` | Vitest `desert2d.test.tsx` (landmark DOM structure, unique SVG ids, theme tokens), typecheck, build. |
| **Phase 2: py2 & py3 (Supply Tent & Loops Oasis)** | Implement Supply Tent vector landmark (`py2`), wire loop count badges, Oasis reuse for `py3`. | `desert2d.ts`, `SpriteStage.tsx` | Vitest tests for tent crates, canvas seams, and responsive scaling at 128px, 150px, 390px. |
| **Phase 3: py4 & py5 (Nana Workshop & Sand-boat Yard)** | Implement Nana's Workbench with gears (`py4`) and Sand-boat yard landmark (`py5`). Wire responsive slot heights (72px, 56px, 96px, 180px). | `desert2d.ts`, `SpriteStage.tsx`, `blocks.css`, `trek.css` | Vitest slot height tests, reduced motion assertion, screen reader live line bilingual tests. |

### Technical Verification Scope
- **Builder Verification (GPT)**:
  - Unit tests: `pnpm exec vitest run courses/posn/src/blocks/desert2d.test.tsx`.
  - Typecheck: `pnpm typecheck`.
  - Production build: `pnpm build` with placeholder environment variables.
- **Relief Gate Verification**:
  - Multi-viewport visual inspection across 1440px, 1024px, 768px, and 390px.
  - Old | New switch verification in the review deck.
  - Screen reader announcement audit in English and Thai.
  - Reduced motion behavior check.

### Estimated Size
- New code: ~450 lines of pure TypeScript / SVG landmark definitions in `desert2d.ts` and `SpriteStage.tsx`.
- New tests: ~160 lines of Vitest assertions in `desert2d.test.tsx`.
- Backend impact: **Zero migrations, zero RPCs, client-side presentation only**.
