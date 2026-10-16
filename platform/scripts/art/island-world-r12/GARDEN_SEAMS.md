# Bounded inherited trunk repair

The four-angle review revealed black root tears in both inherited branch meshes. Their 98 open edges form intersecting boundary loops; a generic hole-fill operation did not close them. The repair traces each loop and adds six explicit native cap polygons per tree (82 triangles each), leaving the accepted terrain and props untouched. The same restrained matte bark as Meadow replaces only the two noisy trunk materials and matching caps. The unused bark image is removed; original soil WebP bytes and approved contact colors are retained.

Reproduce with Blender background on `garden-authored-refined.blend`, running `repair_garden_seams.py`, then run `pack_garden_seams.py --gltfpack <v0.25 executable>`. Render from `garden-delivery-refined.blend` using `render_review.py -- --asset garden-seams-inspect.glb --out <folder>`. The repaired editable source and separate delivery are preserved; no accepted baseline file is overwritten.

Qualified offline output: 26,908 triangles, 21 draws, 354,632 bytes, one original 1024 soil texture. Full SHA and native hashes are in `garden-seams-manifest.json` and `garden-seams-repair.json`. Exact four-angle proof is `review/2026-10-12_island-world-r12/garden-matte-seams/`; the initial mixed-material cap proof is preserved separately. Actual runtime and browser acceptance remain parent integration work.

Commit the two `garden-seams-*.blend` sources, packed GLB, manifest, pack report and repair provenance, plus these scripts. Keep raw/prepared/decoded GLBs ignored and reproducible. Earlier Garden native/packed assets remain available for rollback and comparison.
