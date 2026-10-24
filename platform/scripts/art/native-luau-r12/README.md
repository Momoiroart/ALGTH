# Authored Luau workshop R12

Editable sources: `art/native-luau-r12/luau-authored.blend` (scene `Luau Workshop R12 Authoring`) and `hardhat-authored.blend` (`Luau Hardhat R12 Authoring`). The source is a deliberately composed native scene, not a runtime scenery generator. Dock's original rounded native foliage is reused with copied meshes; other workshop, rock, plank, gate and tool details are authored locally. No uploads or paid calls.

The fixed canWalk rectangles, lesson part centres, camera and replay logic remain unchanged. Every bridge plank, beam and bolt belongs to Platform or Platform2; all gate surfaces belong to Gate. Their neutral vertex palette preserves programmable colour/opacity. Garden/Pond/Lookout use only existing unlocks. Raised details sit outside walking footprints; the pond is a shallow inlay. The broad usable floors are intentionally clear for explorer movement and reward placement.

Final environment: 118684 bytes, 17468 triangles, eight draws, zero textures. Hardhat: 17812 bytes, 2180 triangles, one draw, zero textures. Environment + hat + existing explorer7786 =27434 triangles before retained selection/reward effects. The existing explorer asset is unchanged.

Export each saved source in a fresh Blender5.2 background process with `export_world.py` or `export_hat.py`; these batch evaluated native meshes by semantic owner, not rebuild art. Compress using gltfpack0.25 `-cc -si 0.85 -se 0.002 -sp -vn 10 -kn -r <report>` and run `scripts/art/journey/unpack.mjs` for exact packed inspection. Delivery names must remain unique; a fresh process prevents Blender suffix collisions.

Run `node scripts/art/native-luau-r12/check_world.mjs` and `check_hat.mjs`. World checks2751 floor samples against actual packed geometry, semantic ownership and budget. Hat checks12 actual packed idle/walk/run poses and writes ignored posed geometry for `render_hat.py`. The hat binds to the actual Head bone while retaining its initial fitted world transform; turns and head movement no longer leave it behind. Reward hats retain their existing behavior.

`render_world.py -- --out <directory>` renders four angles; `render_hat.py` renders the12 clay fit frames. Author inspected all16 final images. Native proof: `review/2026-10-13_luau-r12/native-final` and `hat-poses`. Earlier native-first/corrected/refined captures preserve diagnosis of copied hidden foliage and coplanar surfaces; those defects are repaired. This is geometry/fit evidence, not browser or account acceptance.

40 affected unit tests and typecheck pass. Root owns combined build and the existing numbered EN/TH PC/tablet/phone browser handoff. Actual auth/adults/persistence/RLS/physical/hosted remain unverified; no DB work performed.

