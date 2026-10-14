# A1 cast reaction delivery

Feature branch: gpt/cast-finish-a1. Local art only; application visual acceptance is pending Relief. Preserve the approved cel look.

The original Wun, Tao, slime and traveller mesh, texture, rig and animation binary payloads are retained. `reaction_clips.mjs` appends short eased poses, anticipation and recovery. Secondary sprout/arm motion distinguishes success from thought. Mok retains the cloud identity and painted eyes, with authored calm/happy/look shape keys plus root movement. Editable source: `platform/art/cast-a1/mok-expressions.blend`; reproducible authoring: `mok_expressions.py`.

| Actor | Added clips | SHA256 |
|---|---|---|
| Wun | look, fits, celebrate | 2c72d06c55309cb3239f84f2204094aefe57f6c4c52c3cf30fd14dac2b97da0f |
| Tao | focus, fits, celebrate | 64adcd8e1094e0677c3bb3bd5968a1b70367a6a6f5bffc100f4aa1c9f97ac530 |
| Slime | look, fits | 934cd906f13c41fad69913acf7798ce690908353eca577e6dcbca5b07bd4dcae |
| Traveller | look, fits | d42b4501d57385bf64cdf12f0015646df55a9ce81ddd52e61e82775c12195f9e |
| Mok | idle, focus, hold, look, fits, celebrate | a5d0f83b40446eb8d6576918c8ab3180f117476276e225465466fe81888b9e60 |

Reaction beats last 600–900ms, settle exactly to the initial pose and do not translate grounded rigs. Mok idle lasts two seconds. Course event wiring and the Tumtum queue/transition regression are Claude's A9 work; this branch does not copy assets into course packages. Claude must synchronize these exact bytes before the one-version gate. Existing revised stills retain their actual render-source hashes: they have not been newly rendered.

Checks: 15 focused asset tests pass. CPU clip probes cover finite vertices, movement, bounds, duration and return to rest. Offline packed asset renders are in `D:/prototype1/review/2026-10-13_cast-a1/`; they do not establish web lighting, event timing or device acceptance. No sculpt/texture replacement is claimed for Wun: its existing contour and normal invariants still pass. No new paid calls.

Reproduce appended clips from the parent commit's asset: decode with `decode_for_inspection.mjs`, then `node reaction_clips.mjs original.glb decoded.glb <actor> candidate.glb`. The source asset hash and pre-append counts are stored under `reactionA1` in each manifest. For Mok, run Blender with `mok_expressions.py --source decoded-mok.glb --out output`, then gltfpack 0.25 `-i output/mok-expressions.glb -o mok.glb -cc -kn -af 30`.

Skills applied: game-design (five distinct interaction moments), game-feel and motion-design (anticipation and eased recovery), level-design (retain silhouettes and prop clearance), Blender (editable facial shapes and packed pose inspection). Visual strengths and amplitude still require Relief's in-app check, especially small-scale reactions.

## Review correction — stronger reactions

Relief rejected the initial subtle poses at 21:14. The follow-up uses visible whole-body hops/droops, raised props/arms, sparse happy/puzzled facial morphs and 405–440ms celebration holds. The original compressed binary remains preserved, but mesh descriptors now include explicitly added facial targets. Wun also has focus; Tao and traveller carry focus/act/fits/look/celebrate. Slime now has facial variants. These are revised candidates, not Relief-approved art. Use current manifests for hashes; the table above records the superseded first pass.

Scripts: reaction_clips.mjs (Wun/slime), wun_face.mjs (their sparse expressions), humanoid-reactions.mjs (Tao/traveller). Offline evidence folders: wun-final-poses, young-final-poses, humanoid-return/tao-poses and humanoid-return/traveller-poses. Humanoid sheets include colour and silhouette comparisons. Pose inspection now activates all glTF animation slots, including facial keys, and leaves space above the character for hops.

New reactions deliberately lift the feet; original idle/wave still obey their previous grounded limits. All15focused asset tests pass. Lesson action/transition timing still needs Claude wiring and Relief's app gate.

## Mok follow-up: visible success, 13 October 22:17

The exact-byte contact sheet exposed weak facial change despite happy morph weight=1. This follow-up tightens the mouth mask so it cannot pull the eye region, adds a U-smile and restrained squint, and makes calm less anxious. The original sculpt basis and paint are retained; geometry is repacked (maximum rest-bounds deviation 0.00048m). Success rises 0.30m / 0.40m; celebrate holds 432ms and settles within 900ms. Look retains a worried tilt. MokReaction rest transform is unchanged.

Current Mok SHA256: 883e66d25bc4a1efd87ddd04df05381ae07521d4e77012fda6370e2b074f57b4; 161444 bytes; 9174 triangles; one textured mesh. Editable source and recipe updated. Reproduce by decoding prior a5d0f83b Mok, running mok_expressions.py, packing with -cc -kn -af 30. This source clears existing shape keys before authoring new keys and removes old imported roots after retaining world-space basis.

Checks: 15/15 focused asset tests pass (5.32s); five non-idle clip probes settle exactly; 30 root-attached A2 accessory samples remain finite and within bounds. World-preserving MokReaction.attach leaves the 4228-byte accessory's rest placement unchanged. Accessory SHA c048e98f65887654513f748a6db6620853db22d8bda5a145bd5a7ecf14704e35 is unchanged; its manifest's qualification base hash should update on integration. No other branch manifest was changed here.

Evidence: review/2026-10-13_cast-a1/mok-followup/mok-160-colour-silhouette.png supersedes the weak original contact sheet. Packed 320px source poses and accessory rest views are alongside it. This is offline art verification, not Relief app acceptance. Baseline http://127.0.0.1:5231/login?look=cel excludes this candidate. Synthetic password LocalDemo!2026; student choice demo.student.ready; adult choice demo.parent.a@example.test / demo.teacher.a@example.test / demo.admin.a@example.test. Browser/auth flows unverified; inspect correct outcome wiring, pause/reduced motion and accessory follow after integration.
