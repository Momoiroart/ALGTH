# Wun hop correction

Relief's 11 October 14:37 P3 finding: Wun compressed while rising and stretched
while falling. This return changes only the hop timing; it adds no runtime or
lesson logic and spends no credits. The approved environment branch ec32a626
remains frozen for its gate.

The 0.8-second, 30fps clip now rests at 0, compresses on the ground at 0.1s,
stretches while airborne at 0.2/0.4/0.6s, compresses on landing at 0.7s and
returns to neutral at 0.8s. Horizontal scale compensates for vertical stretch
to preserve volume. The hop stays in place and its apex remains 0.23 units.

`scripts/art/journey/wun_hop.py` patches the saved native scene, preserving its
mesh and rig. `characters.py` uses the same pose function for fresh authoring.
Independent GLB accessor checks confirm identical geometry/index/material data
and identical idle/count/wave animation sampler bytes before and after.
Other characters, environment models, master inputs and non-hop pose sheets
remain byte-identical to ec32a626. Original Wun native/GLB files are preserved in
`D:/prototype1/tmp/wun-hop-p3-original` and that Git commit.

Builder evidence: the exported-rig regression failed on the old clip; **17/17 CPU
asset tests pass** after correction, including ground/air/rest poses. Typecheck,
application build and catalog bundle exit 0; Python syntax and asset fingerprints
pass. The first typecheck exposed old ignored dependency junctions; only this
worktree's links were corrected to its current source. No dependency manifests
or shared targets changed. Five angles and seven hop phases were inspected from
GLB reimport. Blender warned that its thumbnail cache was unwritable; the native
scene and GLB saved and were independently reimported. No full app test-suite,
native browser/GPU/axe/auth/DB or formal review-deck claim.

Reproduce from `platform` with installed Blender and Python/Pillow:

```powershell
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' --background --factory-startup --python-exit-code 3 --python scripts/art/journey/wun_hop.py -- --native apps/web/src/features/auth/journey/assets/characters/wun.blend --out D:/prototype1/tmp/wun-hop-reproduced
pnpm exec vitest run scripts/art/journey/assets.test.mjs
```

Review catalog: **http://127.0.0.1:5244/**, no login; `build.json` identifies the
immutable source and served hashes. Inspect Wun's seven-phase sheet, then open
Wun, select hop and play. Environment catalog5191 remains the frozen R2 pack.
Relief owns native playback and the numbered Thai/English PC/tablet/phone deck.
Claude owns re-copying the course's Wun after Relief approves this source head.

App remains **http://127.0.0.1:5209/login**, P1; this hop is not mounted there.
All local synthetic passwords are **LocalDemo!2026**. Role sign-ins are unverified
for this art-only return; no demo DB was used during Relief's open window.

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student → Sign in now | `demo.student.ready` | Existing journey/POSN. |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Existing family view. |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Existing studio. |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Existing operations. |

Atlas, outline and meshopt/KTX2 preparation remain separate P3 work before runtime
dressing. This return does not claim them complete.
