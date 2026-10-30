# Sun-Grass Safari — first art checkpoint

Original Blender art, no Meshy calls or external model assets. This checkpoint
delivers **Nana**, **Pong (ป๋อง)** and **Waterhole Crossroads** for Owner direction.
It is not the whole safari, a finished level, or an application acceptance gate.
The Owner's 18 October 10:14 naming decision replaces the earlier meerkat name.

## Delivery

The three `*-authored.blend` files are the canonical editable sources, with named
parts, packed palette images, rigs, actions and saved inspection lighting.
Earlier milestones remain in the ignored working folder. Do not rebuild a
reviewed sculpt from the initial authoring script to make a small correction.

| File | Triangles | Use |
| --- | ---: | --- |
| nana-packed.glb | 14,280 | Full-detail giraffe ranger, 9 bones |
| nana-low.glb | 7,853 | Low-tier variant, same rig/clips |
| pong-packed.glb | 10,408 | Full-detail meerkat scout, 9 bones |
| pong-low.glb | 5,724 | Low-tier variant, same rig/clips |
| waterhole-packed.glb | 16,720 | Static first-location set and 6 sockets |

Every delivery has one mesh primitive, one material and one 64px WebP palette
atlas. Characters are below 500 KiB each; exact sizes/hashes are in
`delivery-manifest.json`. No KTX2 decoder or data: model URL is required.
Fetch the GLBs as external files, using the existing Meshopt decoder/asset cache.

Blender is Z-up, front -Y; exported GLB is Y-up, front +Z. No implicit rescaling
is necessary. Nana is 2.927m tall; Pong is 1.615m. Origins sit between the feet.
All actor props follow the character skin, including the journal and pencil.

Clips: Nana `idle`, `wave`, `write-log`; Pong `idle`, `wave`, `pop-point`.
They return to the first pose, stay in place and are authored at 30fps. Blend
actions rather than snapping; pause/reduced motion belong to the existing stage.
Nana's writing contact and a restrained stroke are saved in `log-contact.json`.
Pong's point is a raised paw/forearm silhouette, not humanoid finger articulation.

Environment sockets (GLB Y-up coordinates):

| Node | Position | Purpose |
| --- | --- | --- |
| spawn-rover | 0, .25, 3 | Foreground arrival |
| actor-nana | -1.9, .18, .4 | Ranger standing area |
| actor-pong | .7, .18, 1.55 | Scout standing area |
| decision-origin | 0, .22, .6 | Branching route decision |
| route-dry | .2, .22, -3 | Dry route endpoint |
| route-water | 3.6, .22, -2.6 | Water route endpoint |

The three layers are a quiet arrival, a visible crossroads/pool activity and a
raised ranger shade/acacia backdrop. Wordless sign arrows leave localized route
labels and lesson decisions to Claude. This asset does not infer answers,
unlock routes, move the rover or award progress. The waterhole is opaque painted
geometry; runtime water effects are not included.

The two Low characters plus both outline passes and the location total **43,874
triangles**, estimated 5 mesh draws. This is an arithmetic envelope, not GPU or
frame-time evidence. The remaining 16,126 triangles/55 draws must also cover any
rover, Wun, other cast, sea, effects and UI; do not silently increase the 60k/60
Low limits. Full-detail versions must not both replace Low actors unconditionally.

## Checks and known limits

- New installed Blender skills used: core, workflow recipes, character rigging,
  animation, asset QA, game optimization, export pipelines and lighting/lookdev.
- All three authored assets pass the skill's game-profile geometry/UV/weights QA.
  No inverted surfaces, z-fighting, detached parts, zero-area UV faces or invalid
  weights remain in those reports.
- Accepted warnings: stacked UVs intentionally share flat painted atlas cells;
  these UVs are not suitable for unique AO/normal baking. Waterhole's buried
  support faces remain for editable independent pieces, costing 26 hidden face
  pairs; these are not visible coplanar surfaces. Its -.65m lowest point is the
  deliberate cliff underside; actor/path surfaces are near +.18m, not ground 0.
- Geometry fixes include vest/ear/satchel contact, grounded reeds, a single
  outlined Y-path (instead of intersecting tubes), and real journal contact.
- Packed-file inspection caught and fixed a lost-color defect caused by mixed
  UV-layer names. Every part now exports the same active `Palette` UV layer.
- Actual packed full/Low files were decoded and reimported: palette survives,
  one mesh/skin per actor, dimensions preserved. Decoded checks cover clip-loop
  endpoints, nonnegative ordered key times, normalized weights and palette regions
  after applying KHR_texture_transform. Meshopt may remove constant channels.
- Four-angle appearance, parts-color and wire sheets are offline art evidence,
  **not** the accepted app review deck. Thin wireframe-helper streaks in the
  environment sheet are inspection-only modifier artifacts; no inspection
  modifiers are present in the delivery.
- No claim of animation blend acceptance, actual app cel lighting, WebGL/phone
  performance, hosted load, physical-device or role-flow acceptance. Nana's
  writing clip needs an in-app contact/transition check; her book is rigid.

Offline images are retained in
`D:/prototype1/review/2026-10-18_safari-first-look/offline/`. Relief produces the
numbered bilingual/device review deck after the current boss-delivery priority,
and the Owner decides the art direction before multiplying this first look.

## Reproduce exports and inspection

From `platform/`, with Blender 5.2 and existing gltfpack 0.25:

1. `blender --background --python scripts/art/safari/export_saved.py -- nana`
   (repeat for `pong`, `waterhole`; exports from the saved authored files).
2. `python scripts/art/safari/pack_and_check.py --gltfpack <gltfpack.exe>`.
3. Decode each of the five packed GLBs with `node scripts/art/journey/unpack.mjs
   <packed-file> art/safari-first-look/<name>-inspect.glb`; e.g. nana-packed becomes
   nana-inspect, nana-low becomes nana-low-inspect.
4. `python scripts/art/safari/verify_decoded.py`.
5. `blender --background --python scripts/art/safari/inspect_saved.py -- nana`
   (repeat for `pong`, `waterhole`). Uses the installed
   `~/.claude/skills/blender-asset-qa/scripts` for mandatory review sheets.

No application source changed or imports these assets yet. Course wiring is
Claude-owned. Existing baseline https://algth-preview.netlify.app/login does
**not** show this safari. Relief supplies the candidate URL after integration.

Local synthetic roles only, all passwords `LocalDemo!2026` (unverified for this
unserved art checkpoint; never use as hosted credentials):

| Role | Login choice | Account | Inspect after integration |
| --- | --- | --- | --- |
| Student | Sign in now | demo.student.ready | Safari first look, motions, route/sign clarity, Low/calm |
| Parent | Parent or teacher? | demo.parent.a@example.test | Existing adult/family path unchanged |
| Teacher | Parent or teacher? | demo.teacher.a@example.test | Existing studio path unchanged |
| Admin | Parent or teacher? | demo.admin.a@example.test | Existing course/class setup unchanged |

Left after this art checkpoint: four herd species and walk/idle, Sun-Grass
Landing landmark, six further location sets, reusable standalone kit props and
Wun's safari hat. Art approval, app integration, Relief gate, merge and deploy
are separate. No paid generation is authorized or performed here.
