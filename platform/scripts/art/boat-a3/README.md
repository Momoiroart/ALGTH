# A3 authored boat candidate

Preserves the approved hull silhouette, 0.265m standing floor, 0.600m benches, lantern height and port oar. Adds deliberate floor joins, brass bench ends, hull inlays, rope/fender and mooring details. `art/boat-a3/boat-authored.blend` retains individually editable full-detail parts; `boat-low-editable.blend` retains the compact native parts. These are isolated art scenes, not changes to the user's open Blender scene.

The shipped Low pack is deliberately modest: 1,792 triangles, three primitives, 25,780 bytes, no textures. Fine fasteners, underwater keel and extra collars are omitted; some small fittings disappear during packing. The full-detail source is preserved, but is not claimed to fit today's runtime budget. The more aggressive 1,608-triangle trial damaged thin edges and was rejected. No global cap was raised. Complete scene tests pass, with only two triangles of measured allowance remaining at the tightest login stop; rerun after cast/scene integration.

Reproduce from the saved baseline blob `61ebda5423bc28704de66c2d9684bdb76295392a6d1e0638b0fe6525b648bd48` (pre-A3 runtime boat):

1. `node scripts/art/journey/unpack.mjs <baseline.glb> <decoded.glb>`
2. Background Blender: `--python scripts/art/boat-a3/author_boat.py -- --source <decoded.glb> --out <directory> --compact`. Omit `--compact` for the editable full-detail source.
3. gltfpack 0.25: `-i <directory>/boat-authored.glb -o <boat.glb> -cc -kn -si 0.25 -se 0.05 -sp`.

`BoatOarPivot` identifies the actual paddle hinge, so decorative fittings cannot be captured by the old disconnected-part heuristic. Existing row period, easing and pause behavior are preserved.

Offline actual-packed front/reference/side/back/top images: `review/2026-10-13_boat-a3/clean-final`. Actual shared explorer placement: `clearance-final` in the same review folder, rendered with `inspect_traveller.py`; feet remain on the standing floor between benches. This is source/geometry inspection, not Relief's app gate. 25 focused CPU tests and full typecheck passed. Relief still owns visual/device/interaction acceptance.

Baseline only: http://127.0.0.1:5231/login?look=cel does not contain this branch. Synthetic password all roles: `LocalDemo!2026`. Student choice: `demo.student.ready`. Adult choice: `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. Candidate flows unverified. Inspect boat silhouette, clearance and rowing after approved integration.
