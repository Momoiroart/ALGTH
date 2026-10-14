# Login Garden uses the authored lesson sprout

The lesson already loads the nine-part `activity-r12.glb`. This change extracts only `activity-sprout` for the login demo: 164 triangles, one material/primitive, no texture, 3,312 bytes. It is requested only with the Garden stop. Existing native source is `art/island-world-r12/garden-activity-authored.blend`; no duplicate art or procedural replacement was made.

Source and output SHA256 are in `login-sprout-manifest.json`. Reproduce by unpacking the source with `journey/unpack.mjs`, selecting with `extract_login_sprout.mjs`, then gltfpack0.25 `-cc -kn -vpf -vnf`. The CPU comparison verifies every resulting world-space vertex against the original authored template within 0.000001m, equal vertex count, 164 triangles and retained authored vertex colours.

The stop controller preserves the two-row demo contacts, completed-count timing, pause, planting and celebration behavior. It clones/bakes the template's local transform once into scene-owned geometry; cached loader geometry is not changed or disposed. The upright sprout is scaled to .8 height/.65 width for its existing plot spacing. No seeded answer or extra idle plant is introduced.

The strict complete-scene test now exercises all ten completed Garden plants. Before plants the measured Garden totals were 55,761 Low / 78,322 Medium; ten authored sprouts add1,640 triangles (57,401 /79,962), including the existing route/effect reserve and boat09fd1c4f. Both unchanged caps pass. 35 affected tests and typecheck pass. Separate lesson activity manifest remains unchanged: 16-row conservative estimate56,924Low/96,506Medium before remaining effects. These are CPU inventories, not browser draw-call acceptance.

Packed offline source images: `review/2026-10-13_garden-demo/packed`. Relief owns application visual/device gates. Baseline http://127.0.0.1:5231/login?look=cel excludes this branch. Password all synthetic roles `LocalDemo!2026`; student choice `demo.student.ready`; adult choice `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. Candidate flows unverified; inspect ten-plant planting/replay/pause and cached stop reload after integration.

Integration: keep A4's narrowed model glob plus this sprout mapping, A3 shared URLs and boat hinge. Preserve root A1 assertions in `characters-r2/assets.test.mjs`; this branch only adds the maximum-Garden-demo tick to that test.
