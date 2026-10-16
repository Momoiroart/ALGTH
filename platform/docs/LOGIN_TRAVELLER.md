# Login boat traveller

Follow-up to the Owner's login introduction request. This adds the original rigged explorer to the boat; it does not replace a signed-in learner's saved avatar. No new paid generation, private upload or lesson change.

The traveller stands between the benches, at floor height 0.265 m, with a 1.15 m body. It idles while travelling and waves once at each arrival. Pause/reduced motion freezes its animation. Existing Run demos still drive Wun's hops, Tumtum's plants and Tao's train cars. Arrival cameras still concentrate on the island friend, so the traveller is principally visible during travel.

`assets/traveller/manifest.json` pins the derivative, source and gltfpack executable. The source is the retained original `review/2026-10-12_overnight-art/derived/player-animated-atlas.glb`; its original task/provenance remains in the overnight art records. Rebuild from the platform directory:

```powershell
python scripts/art/journey/traveller.py --source D:/prototype1/review/2026-10-12_overnight-art/derived/player-animated-atlas.glb --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe --out apps/web/src/features/auth/journey/assets/traveller --scratch D:/prototype1/review/2026-10-12_login-traveller/derived
```

Only idle/wave clips are retained; the texture limit is 384 pixels. The 158,268-byte model has 7,786 triangles. The full active login pack, including the traveller, must pass the existing 3.5 MiB transfer and 24 MiB decoded-texture tests. Lobby/chart subsets do not request this model. It uses the existing abort/disposal path; cloned skeletons and outline materials are released with the scene.

Offline inspection: decode boat and traveller with `scripts/art/characters-r2/decode_for_inspection.mjs`, then run Blender with `scripts/art/journey/inspect_traveller.py --derived <decoded-directory> --out <composition-directory>`. Four PNG views and the Blender scene are preserved in `review/2026-10-12_login-traveller/composition`. These are shipped-model art renders, not application screenshots or an accepted review deck.

Builder checks: journey units and actual compressed asset tests (including bounded feet, idle/wave, pause, repeated arrival, unchanged source clone, loader subsets and budgets), typecheck, build and chunk isolation. Relief must check TH/EN PC/tablet/phone travel visibility, greetings, pause/reduced motion, Lite/load/context recovery, Run actions and Low/Medium scene budgets. The release candidate remains separate until Relief's integration gate.

Review URL for this follow-up is pending. Existing `http://127.0.0.1:5230/login` is Relief's frozen candidate and does **not** contain this traveller. Hosted preview unchanged. Do not use the shared local demo DB during Relief's open window.

All-role synthetic handoff (password `LocalDemo!2026`):

| Role | Login choice | Username/email | Inspect |
|---|---|---|---|
| Student | Student → Sign in now | demo.student.ready | Login traveller, Run actions, Lite/pause, then learner landing |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Login and family/schedule route |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Login and studio/calendar route |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Login and operations/class/calendar route |

Browser/device/GPU, role smoke, native and hosted acceptance remain unverified by GPT for this follow-up.
