# Stage B — Direction Board and Execution Specification

**Task:** CK8-STAGE-AB-20261202 · **Date:** 2 December 2026 · **Author:** Relief
**Authority:** `platform/docs/CURRENT_FOCUS_CODING_KNIGHT.md` plus the Owner's 2 Dec direction. This specification does not reopen the settled eight-world requirement.

## 1. Shared art language

### Materials
- Tactile, matte stylized PBR: warm paper-cream bases, amethyst accents, pine staff accents reused only on staff surfaces.
- Per-world tint applied as material variation, not a recoloured whole scene.
- No pure-black props on cream; outlines use Midnight Ink at reduced opacity.
- Lantern glow uses emissive amethyst/amber, never bloom that washes the scene.

### Character proportions
- Kit: consistent height ratio to tile (about 1.1–1.3 tiles tall), oversized head, readable silhouette at 48 px.
- Companion (Pong): same style family, no photoreal fur.
- Enemies/creatures: one silhouette rule per world (spiders low and wide; stone monsters blocky; dragons long-necked).
- All characters share one eye/face treatment.

### Lighting and camera
- One key light from upper-left, one soft fill, one rim; baked where possible.
- Orthographic-ish perspective (28–35° FOV) for map islands; 35–45° for banners.
- Camera fits loaded model **bounds** plus UI overlays, with a fixed margin rule.
- Each world has one canonical hero camera preset and one stage camera preset.

### UI language
- One dock component reused in every lesson, with world-coloured command blocks.
- Buttons: 48 px learner targets; 56 px primary.
- Type: Nunito + Sarabun; Thai line-height ≥1.5 body, ≥1.35 headings (implemented at ≥1.5 where practical).
- Tokens only; no raw hex in new CSS.

## 2. Per-surface composition

| Surface | Composition rule | Live element |
|---|---|---|
| Lobby hero | Full island, horizon band, course title left-aligned on paper panel | Ambient island animation + optional prop interaction |
| Course card | 4:3 crop rendered from the world's hero camera; one landmark visible | Restrained focus response |
| Coding Knight map | Eight islands in reference order; dotted sea routes | Companion travel, selection/arrival |
| World banner | Wide 21:9 scene crop with foreground, midground, sky | Ambient loop, world-logo beat |
| Lesson picker | Story path with the companion walking between destinations | State-driven prop reactions |
| Playable stage | Board fills the game zone; dock below; compact companion card | Character and prop animations per action |

## 3. Named UI/motion reference adaptations

| Reference | Observed behaviour | Lantern Isles adaptation | Shared-kit location | Acceptance evidence |
|---|---|---|---|---|
| `Transition.md` (repo root) | Recorded transitions | Scene-to-lesson crossfade with shared element (island → board) | `packages/ui` game zone | Screen recording of the transition |
| `Jiro Components Motion Guide.md` | Motion timing/easing guidance | 420 ms elastic stepper, 180 ms press, calm fallback | `packages/ui` tokens | Timing measured in browser |
| `.scratch` reference captures | Reference board/control layout | Dock/button shapes, not copied art | `packages/ui` dock | Side-by-side screenshot |
| React Bits free parts | Text/background reveal patterns | Trophy and completion reveals, licensed MIT | `packages/ui` celebration | Licence note + clip |

Exact component-level clips from the design library were not inspected this pass; each adaptation above must cite its source clip before implementation.

## 4. Performance tiers

| Tier | Trigger | Behaviour |
|---|---|---|
| Live 3D | Default on capable desktop/tablet | Full scene, ambient motion, interactions |
| Live-reduced | `prefers-reduced-motion` | Static camera, interaction-triggered motion only |
| Lite poster | `data-lite` / low-power | Matching intentional render, no continuous motion, Pause hidden |
| WebGL failure | Context loss / no WebGL | Explicit fallback poster + retry, never disguised as loading |

Rules: pause offscreen scenes; dispose on world switch; one principal scene at a time on mobile; cache shared models/materials; budget target ≤180 KB per island GLB after compression (existing models are 10–356 KB).

## 5. Accessibility

- Keyboard: every destination and control reachable; focus visible via shared app ring.
- Touch: 48 px minimum; drag never the only way (tap/keyboard equivalents).
- Contrast ≥4.5:1 for text; command blocks use shape/icon + colour.
- TH/EN parity for every learner string; Thai line-height ≥1.5.
- Calm/reduced motion: no confetti, shake or ambient loop; static composition still communicates state.
- Screen reader: state labels, announcements, no icon-only unnamed controls.

## 6a. World 3 scope — Owner decision, 2 December 2026

- Worlds **1 and 2 are accepted**; their reference mechanics and world identity are the standard.
- **World 3 is a full rework built from reference world 3, `world_3_spider_cave`.**
- Required World 3 elements from the captures: dark cave interior, torch action, spiders as the enemy, pits/traps, revealed routes, and a shown-program stage where the child follows it.
- The ScratchJr theatre / worksheet implementation is **not** World 3 and is excluded as a baseline. Do not carry its presentation into the rework.
- Reference World 3 has 11 captured stages; all 11 boards were opened and are recorded in `STAGE_A_EIGHT_WORLD_MATRIX.md`.
- World 3's art: cave rock silhouettes, blue-teal path tiles, red-black spiders, torch light radius, pit darkness, moody lighting; must remain in the shared stylized 3D family.

## 6. Saved-progress mapping from the rejected theater

- Keep `ck-ws-2026-11-v1` response rows intact; do **not** reinterpret them as eight-world mastery.
- Preserve attempts, completion and XP-once behaviour.
- Plan: map World 3 completion to the new Module 3 equivalent only after explicit content mapping; until then show completed stages as complete and the new adventure as additional content.
- Any mapping requires a documented migration decision; no silent reset.

## 7. Production allocation

| Asset | Source |
|---|---|
| Island bases (desert/island packs) | **Existing**, adapted/retopologised where needed |
| World terrain, landmarks, props | **Blender-built** (primary) |
| Creature/character rigs + animation | **Blender-built**, possibly **Tripo generation + Blender cleanup** |
| Covers/poster renders | Blender camera renders from the live scenes |
| UI icons | Lucide + VectorCraft |
| Sound | Existing cue system + SoundCraft |

### Tripo cost note
No balance or cost-query tool is exposed by the connected MCP. **No credits were spent and no cost is stated as fact.** Before any Tripo job: record the exact prompt/model/quality, read the price in the Tripo console, post it, and wait for the required approval. Everything else in this plan can proceed with Blender and existing assets without paid generation.

## 8. Owner decisions required before Stage C

1. **APPROVED (2 Dec):** shared direction (materials/camera/UI above).
2. **APPROVED (2 Dec):** World 1 uses the circuit/computer identity. Worlds 1 and 2 are the accepted baseline.
   **World 3 rework approved:** full rebuild from reference world 3 (`world_3_spider_cave`); the ScratchJr theatre is not World 3.
3. **Missing reference stages** (W2 s11–12, W5 s12, W6 s12) — approve reconstructing from the videos or leaving explicit gaps.
4. **Saved-progress mapping** — approve preserve-and-add, or a specific mapping of old Module 3 completions.
5. **Paid generation policy** — whether Tripo may be used for creatures/characters, with cost posted first.

## 9. Conflicts with protected docs/PLAN_NOW

- `docs/PLAN_NOW.md` still carries the previous order and the retracted Phase 0 gate text. This plan records that the eight-world direction is newer; it does not edit the protected plan.
- Protected rule files (`CLAUDE.md`, `AGENTS.md`, `docs/DATA_RULES.md`, `docs/PLAN_NOW.md`) are already modified in this worktree from before this task; authorship unverified, untouched, excluded from commits.
- Old peer messages asking for continued Phase 3 theater work conflict with the Owner's rejection; they are superseded.
