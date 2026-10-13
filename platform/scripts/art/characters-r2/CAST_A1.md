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
