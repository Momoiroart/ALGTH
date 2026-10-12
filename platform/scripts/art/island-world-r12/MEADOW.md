# Longan Meadow native rework — in progress

This is an authored scene, not a replacement scenery generator. Preserve the accepted Garden and original Meadow assets. The new source is `meadow-authored.blend`; its initial coastal pieces are only a starting point and are not an accepted layout.

## Fixed layout

Guest ground surface Y0.27. Wun foot(-0.8,0.27,1.2), height2.05. Slime feet(-2,0.27,1.9),(-0.35,0.27,2.7),(1.25,0.27,1.85) after the parent fixed the phone occlusion, height0.78, idle bob≤0.18. Protect X[-2.3,1.5], Z[-0.4,3.1] and all face/tag sightlines. The opening camera aims at(-0.8,1.35,1.2) with offset(4.5,1.8,7.5); phone uses(3.2,0.8,10.5), focused desktop uses(2.4,0.6,4.8).

The separate lesson layout uses groundY0, Wun(0,0,-1.6), slime lanes X[-3.2,-1.6,1.6,3.2] and Z-0.15 idle/-0.75 fits. Keep X[-4,4],Z[-2.4,0.8] clear, including labels atY1.0 and pose travel. Current land spans X±9,Z[-8,6]. Camera38° FOV uses initial look(0,0,-2), offset(0,2.9,6.3). Never stretch guest geometry to relocate actor coordinates.

## Deliberate composition

An asymmetric curved shore frames a quiet orchard clearing. Two rear longan trees have dimensional leaf layers, fitted fruit clusters and distinct crown heights. A low left picking crate/basket tells the harvesting story; loose fruit remain at that nook, never in the learner lanes. Pale arrival stones curve toward the open clearing. Small flowers and rounded rocks form a few selected edge pockets. Tall foreground vegetation is excluded.

Source reuse: editable rounded shore and leaf-volume cages plus original project tree branches from `garden-authored-refined.blend`; refine their shape/placement for orchard identity. Retain original Wun/slime identities. No random scatter, paid generation or new external artwork.

## Budget before authoring

Guest actor/boat/traveller/route reserve=38,666 triangles, leaving21,334 below the60k Low ceiling. Target environment18k triangles and150–250KB, vertex palette with no textures. Current old Meadow is9,832tri/74,200B. Latest full-tour ledger~4.898MB leaves room for this bounded replacement under5MiB; later worlds need a renewed inventory before expansion. A candidate beyond the measured target must be reported before changing any global cap.

All models remain offline candidates until exact packed four-angle/contact inspection and actual bilingual/device integration. No runtime adapter or scene source edits are owned by this art task.

## Guest qualified offline candidate

The final guest mesh is 19,767 triangles, 98,976 bytes, two draws and zero textures; full guest Low including the 4,500-triangle route reserve is 58,433. The shape preserves the rectangular activity envelope from decoration, while ground testing uses the actual four occupied foot discs and centre corridor (181 rays). Empty corner points outside the curved grass boundary are not presented as actor positions. Maximum landing-height error is 0.000251 m.

Exact packed four-angle views are in `review/2026-10-12_island-world-r12/meadow-final`. They exposed and drove repairs for inherited open root seams and unsupported arrival stones; earlier rejected renders are preserved. The packed SHA and editable source hashes are pinned in `meadow-provenance.json`. Runtime copy, actual character framing and browser acceptance belong to the parent integration task.

Reproduce: Blender background on `meadow-authored.blend` with `export_meadow.py`; run `pack_meadow.py --gltfpack <pinned v0.25 executable>`; run Blender on the authoring source with `render_meadow.py -- --out <review folder>`. Normalize the delivery library by opening it, selecting `Meadow-Delivery`, then saving the main file. Commit only the six explicit files in provenance plus these reproducible scripts; keep raw/inspection GLBs and native milestones ignored.
