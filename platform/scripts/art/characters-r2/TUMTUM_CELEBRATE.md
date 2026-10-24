# Tumtum celebration, 14 October 2026

Asset-only addition from gate c320ebba. `celebrate` is 900 ms: anticipation at 0-80 ms, raised arms by 240 ms, held through 650 ms, eased settle at 900 ms. Eight sampled rotation keys affect both upper arms, both forearms and the head. Both endpoints match idle. No Hips or root translation/spin, so Claude's runtime remains the sole jump/spin owner. Full-end feedback may repeat or hold this clip; round feedback plays once within its 900 ms cap. Reduced motion remains runtime-owned.

Canonical and Garden model bytes are identical: SHA256 63917547f84dc28fb228eff5b1131f98adae44970edb1cb35225951598a4e320; 511988 bytes, below the unchanged 512000-byte cap. Every original binary byte, model/skin/material descriptor and six existing clips is preserved. No geometry, texture, rig or normals were repacked. The preservation test rolls back only the appended arrays and proves the original document/binary hashes.

The existing flat sprites were NOT rebaked. Their actual spriteSource hash stays 0d1435e55f221c7f494558fc2ed52bfbb6be815862a796f59bc01aa5895b4998. An explicit animationOnlyDerivative pin identifies the new full GLB; the original rendered geometry and clips remain byte-identical.

Mok checked and unchanged: SHA883e66d25bc4a1efd87ddd04df05381ae07521d4e77012fda6370e2b074f57b4. Celebrate lasts 900 ms, has real happy morph and authored 0.40 m lift, and settles exactly. Do not stack another whole-character jump over that clip.

Reproduce: decode original Tumtum with decode_for_inspection.mjs, then `node tumtum_celebrate.mjs original.glb decoded.glb output.glb`. Original source hash is pinned in characters-r2/manifest.json. For offline evidence run celebrate_inspection.py with --file decoded-candidate.glb --out review-folder --size 160 --clips --clip celebrate. It captures nine times from three angles, plus rest angles. Evidence is in review/2026-10-14_tumtum-celebrate; contact.png shows the actual packed poses. No browser acceptance is claimed.

Validation: 20 tests passed across assets.test.mjs and lantern-art/tumtum.test.ts in 9.69 s. The shared dependency link points to an older lantern-art package lacking ./models; the committed bounded vitest.local.config.ts aliases that one export to this worktree's source. Initial normal-config run stopped at resolution (four sprite tests passed), not an asset failure. CPU clip probes: Tumtum max vertex movement1.023m/settled; Mok0.634m/settled. Original payload invariants, fixed size cap and canonical/lesson identity all pass.

Current Relief baseline: http://127.0.0.1:5233/login (candidate not integrated). All synthetic passwords LocalDemo!2026. Student choice demo.student.ready; adult choice demo.parent.a@example.test / demo.teacher.a@example.test / demo.admin.a@example.test. Auth/role flows unverified here. After Claude wiring and Relief integration, inspect one round cheer and full-end cheer in Garden, no double jump, no spoon/face occlusion, exact idle return, Lite/reduced-motion still. No runtime edits, browser, DB, merge, deploy or paid calls.

Skills: game-feel informed distinct bilateral success and return to rest; motion-design added two easing samples inside the asset cap; Blender provides offline multi-angle inspection. This is original local rig authoring, not a renamed wave.
