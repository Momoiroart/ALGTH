# Static contact-shading candidate

The live guest renderer keeps its existing hemisphere intensity so character faces remain readable. This separate art candidate adds gentle, short-range occlusion to the static garden only. It does not add shadow passes, affect actors or darken the whole scene.

`bake_garden_contact.py` reads the decoded **accepted packed** garden, casts32 deterministic cosine-weighted hemisphere rays from each vertex (0.60m maximum range, 5mm surface offset), and stores a neutral multiplicative color in `ContactAO`. It clamps darkening to0.72. No random scatter, mesh creation, topology edits or runtime geometry is involved. Current artist and accepted delivery files are preserved.

The separate `garden-contact-delivery.blend` preserves that baked POINT color attribute alongside the exact packed mesh's existing UVs/materials. View the attribute in Vertex Paint or the exported GLB; Blender's source material graph intentionally retains its original base color to avoid double-applying vertex color during export. `export_vertex_color=NAME` makes the GLB apply it once as COLOR_0.

`pack_garden_contact.py` restores the original accepted WebP byte streams by image name, then packs without simplification. It asserts only upward-facing grass/soil/paver/bench primitives carry COLOR_0; other full-white attributes are optimized out, triangle/draw counts remain26,744/19, and both texture byte hashes are unchanged. The separate candidate adds4,552 transfer bytes and zero texture memory; no global budget is increased. The contact manifest pins its SHA and the baseline SHA.

Reproduce with Blender background `--python platform/scripts/art/island-world-r12/bake_garden_contact.py`, then `python platform/scripts/art/island-world-r12/pack_garden_contact.py --gltfpack <v0.25 executable>`. Inspect the exact packed candidate with the existing `render_review.py --asset garden-contact-inspect.glb --out <ignored review folder>`, opened from the preserved garden delivery file for its reference camera/light rig.

This is ambient contact depth, not sunlight or moving-character contact shadows. Offline inspection and actual browser A/B are required before adoption. Keep current accepted garden intact until those show an improvement. Native source, packed GLB, bake/pack reports, manifest and these scripts are candidate commit files; raw/prepared/decoded files are ignored and reproducible.


The first whole-static-surface candidate was rejected in actual browser comparison: broad shore-side gradients became diagonal/scalloped bands and contact gain was too subtle. Its files and metadata remain in ignored review/contact-rejected. The revised candidate explicitly excludes shore walls, foam, foliage, flowers and glow; only upward-facing grass, soil, pavers and bench surfaces are eligible (normal Z above0.65, fully weighted above0.90 in Blender). This confines the effect to526 of15,826 vertices. Sparse ground topology limits how much localized contact can be represented; no stronger effect or runtime acceptance is claimed.
