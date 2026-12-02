# Stage A — Asset Matrix

**Task:** CK8-STAGE-AB-20261202 · **Date:** 2 December 2026 · **Author:** Relief
**Method:** GLB headers/chunks read offline with a read-only script (no Blender scene changes). File sizes and geometry counts measured. Images opened where listed. Everything else marked as recorded metadata or NOT INSPECTED.

## 1. 3D models (product assets) — measured

| File | Bytes | Meshes | Triangles | Materials | Textures | Skin | Animations |
|---|---|---|---|---|---|---|---|
| desert-map-r1/camp.glb | 28,852 | 1 | 266 | 13 | 0 | none | none |
| desert-map-r1/tent.glb | 25,860 | 1 | 312 | 11 | 0 | none | none |
| desert-map-r1/oasis.glb | 30,416 | 1 | 597 | 8 | 0 | none | none |
| desert-map-r1/workshop.glb | 30,596 | 1 | 376 | 13 | 0 | none | none |
| desert-map-r1/yard.glb | 20,524 | 1 | 208 | 9 | 0 | none | none |
| desert-map-r1/rider.glb | 236,092 | 1 | 6,123 | 10 | 1 webp | none | none |
| island-world-r12/beacon.glb | 62,512 | 3 | 8,551 | 2 | 0 | none | none |
| island-world-r12/dock.glb | 78,860 | 2 | 13,368 | 1 | 0 | none | none |
| island-world-r12/fog.glb | 93,432 | 3 | 17,806 | 2 | 0 | none | none |
| island-world-r12/garden.glb | 355,876 | 3 | 26,908 | 20 | 2 png/webp | none | none |
| island-world-r12/meadow.glb | 97,812 | 2 | 20,163 | 1 | 1 png | none | none |
| island-world-r12/route.glb | 10,468 | 2 | 562 | 2 | 0 | none | none |
| island-world-r12/sprout.glb | 3,312 | 1 | 164 | 1 | 0 | none | none |
| island-world-r12/train.glb | 71,912 | 2 | 6,458 | 1 | 1 png | none | none |
| sea-map-r1/knight.glb | 111,700 | 1 | 1,432 | 10 | 0 | none | none |

**Findings**
- These are lightweight *diorama* models (164–26,908 triangles), suitable as island bases and props.
- **None is rigged and none carries an animation clip.** Any character motion must be added in Blender or done as transform animation in Three.js.
- Materials are mostly flat-colour; only 5 files carry a texture.
- `knight.glb` is a 10-material static lantern island, not a character.
- These are source material, not final art: at close banner scale the low-poly silhouettes and flat materials are the reason the lobby reads as a simple poster-like object, not as the detailed living world the Owner requested.

## 2. 2D art inventory (scoped product folders)

| Group | Path (product) | Status / use |
|---|---|---|
| Kit sprite strips + faces | `players/knight/kitSprite.ts`, `art/pong-face-*.webp` | Present; used by all knight players |
| Companion faces | `chart/assets/story-r12/companion-*.webp` | Present; story cards |
| Quest course covers | `chart/assets/quest-r16/course-{knight,posn,luau}.webp` | Present; 3 covers only — HKICO/other cards fall back to desert/island pictures |
| World story art | `chart/assets/story-r12/module-knight-{1,-2,-3}.webp` | Present; module banners |
| Sea-map island stills | `chart/assets/sea-map-r1/island-*.webp` | Present; includes knight/beacon/meadow |
| Desert place stills | `chart/assets/desert-map-r1/place-*.webp` | Present; HKICO covers |
| Frost props | `players/knight/art/prop-ice-block.webp`, `prop-gold-key.webp`, `prop-baby-dragon.webp` | Present; **opaque dark square backgrounds**, currently shown inside circular frames |
| Theater scene art | `players/knight/art/ws-scene-{curtain,bridge,bell,spotlight}.webp` | Present; **each already contains Kit** — not clean stage plates |
| Archive candidates | registry metadata: desert, kingdom, kit, dao, chest | `pending-license` / `unverified` only; archive paths NOT opened |

**Provenance:** product packs carry per-pack `provenance.json` for outside CC0 assets. The four theater illustrations and frost props are internal art; licence status was not re-verified in this pass.

## 3. Owner-supplied UI/motion references found by bounded path

| Reference | Observed behaviour | Proposed adaptation |
|---|---|---|
| `Transition.md` (repo root) | Recorded transition patterns | Camera/scene entry transitions in the shared kit |
| `Jiro Components Motion Guide.md` (repo root) | Motion principles/recipes | Motion timing and easing tokens |
| `docs/design-library/notes/*.md` (gate notes) | Prior gate measurements and patterns | Avoid re-introducing already-rejected treatments |

Exact component-level clips were **NOT INSPECTED** in this pass. The design-library `reference/raw/` folder is local-only and was not opened.

## 4. Video sampling (three exact playthrough files)

Frames extracted with ffmpeg into `.scratch/ck8-ref-frames/video/{m1l1,m1,m2}/` at fixed intervals (m1l1: every 20 s, 7 frames; m1: every 40 s, 11 frames; m2: every 20 s, 9 frames). Three frames were opened: a spider-cave board with the character mid-route, a circuit board with components, and the castle's diamond-link path.

**Limits:** interval sampling is not continuous playback. It confirms board style, control-bar layout and scene variety, not exact timing, animation easing or every success/failure transition. Those need continuous review in Stage C.

## 5. Tool readiness (measured this session)

| Tool | Result |
|---|---|
| **Tripo MCP** | Connected and signed in (`/mcp`). Tools registered: text/image/multiview generation, rigging, retarget, text-to-motion, texture, PBR, remesh, UV unwrap, export, asset/task listing. **No balance or cost-query tool is exposed**, so credit cost cannot be read here and must be quoted in the Tripo console before spending. **No generation called; 0 credits spent.** |
| **Blender MCP** | Connected, Blender 5.3.0; add-on protocol **16** vs expected **17**; libraries Poly Haven/Sketchfab/Poly Pizza **off**; generators Tripo/Hunyuan/Hyper3D/Meshy **off** (standalone Tripo is separate); telemetry off. |
| **Blender Agent Studio** | **CONNECTION_CLOSED**, retries cached 15 min. Not repaired. |
| Craft CLIs | All 13 executable paths present; individual features not re-tested. |

## 6. Asset verdict

- Existing models are usable as **island bases and props**, but they cannot alone deliver the detailed, animated living world requested.
- There are **no rigged/animated character or creature assets** among them.
- New/updated art is required for each of the eight worlds: terrain silhouette, landmark, palette, prop set, and at least one animated creature/character beat.
- Everything new must pass Blender asset QA (z-fighting, normals, non-manifold, UV/scale) before export.
