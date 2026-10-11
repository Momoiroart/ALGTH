# Journey P2 asset pack

P2 supplies art files, editable Blender scenes, named in-place clips, six Lite
background plates and an asset-only inspection catalog. The application remains
the approved P1 journey. P3 will dress it after the art gate; this branch changes
no login, rail, authentication, lesson, migration or shared-master source.

Owner approvals: TEAM_CHAT 11 Oct 12:46 (motion/art GO), direct 13:06
“Approve up to 89 credits”, and Relief's 13:07 remaining-balance/Full3D relay.
Actual new spend **65 credits**; balance **649**, checked through Meshy. No paid
animation, boat job or retry. All four task IDs, input/output hashes and rejected
milestones are in `assets/provenance.json`. Private API assets, never Community
publication. The garden's earlier 110 is not counted again.

## Assets and use

Under `apps/web/src/features/auth/journey/assets/`:

| Model | Identity and animation |
| --- | --- |
| `characters/wun.glb` | Original local sprout jelly, two leaves, separate woven longan basket; idle/count/hop/wave. No invented arms or legs. Five-bone rigid/soft-volume rig; separate eyes for a later blink. |
| `characters/tao.glb` | Original full-volume turtle, domed shell, blue conductor coat/cap, gold badge, lantern and timetable; idle/load/timetable/wave. Seven bones. |
| `characters/young.glb` | Inspected private Meshy purple sprout jelly, local one-bone squash/hop/wave rig; texture atlases resized to 512px. |
| `characters/tumtum.glb` | Byte-identical approved garden reuse, with its source provenance. 24 bones; idle/plant/fits/look/wave. |
| `environment/{dock,meadow,garden,train,fog,beacon}.glb` | Six original islands with docks, store, beds/moon gate, rails/platform, fog stones and beacon. |
| `environment/{boat,engine,carriage}.glb` | Original curved open skiff, paddle/benches/lantern; teal train and carriage with independent wheel meshes. |
| `lite/*.webp` | Six static environment background plates, below 60KiB each; no renderer/decoder needed. Resident friend art can remain a separate static overlay. |
| `turntables/*.webp` | Five-angle identity/depth sheets; Wun/Tao/young start/key/end clip sheets. Offline art inspection, **not** Relief's review deck. |

Editable `.blend` milestones sit beside the three new friends and scenery. Sources
are in `scripts/art/journey/`. Blender authoring: Z up, front -Y; GLB: Y up,
front +Z. New local clips: 30fps, idle3s, count2s, hop/load0.8s (key at0.4s),
timetable0.9s, wave1.2s, neutral starts/ends, no horizontal root motion.
These actions do not read code, answers, correctness or progress. Claude's Director
chooses/cuts them later; P2 provides no learning outcome logic.

`verification.json` pins hashes, byte/triangle/bone/primitive/texture counts. New
friends fit 600KiB/8,000 triangles/40 bones and <=1024px textures. **Reuse exception**:
the unchanged Relief-approved Tumtum is 657,692 bytes / 9,688 triangles. Keeping
the already-gated rig avoids a new deformation risk; the complete Medium pack,
including a 400KiB renderer/decoder reserve, still fits 3.5MiB. Relief must judge
this explicit exception at the P2 gate. No hidden budget increase.

Relief's 14:37 art review accepted the model identities, budgets and unchanged
Tumtum reuse exception. Its required fingerprint fix is returned here: JSON,
SVG and `.gitignore` text is hashed with canonical LF line endings in both the
generator and checker; binary files remain byte-exact. Before the fix, the local
Tumtum provenance CRLF bytes matched the pin but Git's LF blob failed. After it,
all **62 Git artifact blobs** match the regenerated pins and focused CPU tests
pass **8/8**, including both text checkout forms, changed text and binary damage.
The app/catalog models and viewer are unchanged; no browser rerun by GPT.

Remaining P3 art work from that review: atlas/outline/meshopt/KTX2 pipeline and
Wun hop squash at take-off/landing with stretch in the air. Address these before
runtime dressing, which still waits for the Owner's model look. The independent
critique helper-choice response and Relief's return gate remain pending.

Mok is deliberately absent from the GLBs. The Owner chose his 2D-derived code
model; Claude owns its shared-stage export. Do not revive the retired Meshy Mok.

## Inspection findings and source decisions

Wun's Meshy mesh had full volume but repeated painted faces and a fused/misplaced
basket. The 5-credit humanoid rig returned 24 bones, but that skeleton and mesh
were not adopted for an arm-less jelly. Tao's generated model was almost flat
(depth0.128 for height1). Both were rejected after five-angle inspection; raw
files remain in ignored `D:/prototype1/tmp/journey-p2-raw/`. The source designs,
not the defective generated forms, determine the local replacements. Young's
volume and single front face passed the same inspection.

Local native milestones preserve the corrected shape and animation data. The
grass cap was raised above the rock volume after top views exposed rock poking
through. Wun's leaf lens width was corrected perpendicular to its stem. Final
angle and clip sheets are generated from the exported GLBs, not source renders.

## Reproduce

Use Blender5.2.2 LTS and Python3.14 + Pillow. `masters.tsx` bundles with installed
esbuild to render unchanged FriendArt SVGs; `raster.py` uses isolated resvg-py0.5.0
for exact white PNG inputs. The committed input files and hashes preserve that
source. No browser is used in the builder art pipeline.

From the platform directory, with task-specific absolute paths:

```powershell
$blenderExe='C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe'
$assetDir=(Resolve-Path apps/web/src/features/auth/journey/assets).Path
$renderDir='D:/prototype1/tmp/journey-p2-final-renders'
$env:TEMP='D:/prototype1/tmp/journey-blender-temp'
$env:TMP=$env:TEMP
& $blenderExe --background --factory-startup --python-exit-code 3 --python scripts/art/journey/environment.py -- --out $assetDir/environment
& $blenderExe --background --factory-startup --python-exit-code 3 --python scripts/art/journey/characters.py -- --out $assetDir/characters --raw D:/prototype1/tmp/journey-p2-raw
& $blenderExe --background --factory-startup --python-exit-code 3 --python scripts/art/journey/catalog.py -- --assets $assetDir --out $renderDir
python scripts/art/journey/pack.py --renders $renderDir --assets $assetDir
python scripts/art/journey/verify.py --assets $assetDir
pnpm exec vitest run scripts/art/journey/assets.test.mjs
```

The accepted raw young source is the private Meshy task in provenance; the packed
native young scene also retains its geometry, textures, rig and actions. Existing
Tumtum is copied unchanged from `claude/garden-v3` c5c2c576 (same GLB as b47b8af4).
Do not rerun paid tasks to reproduce exports. Native Blender files are the saved
milestone when private raw downloads are unavailable.

Texture-encoder environment finding: under the restricted Windows token,
`tempfile.TemporaryDirectory` creates a 0700 directory whose ACL denies the
encoder/cleanup. Moving TEMP into the workspace alone reproduced the denial;
the same exporter with an approved normal process token and workspace-only TEMP
succeeded. No permissions or application credentials were changed. The first
typecheck also found missing per-course dependency links in the new worktree;
local links to the frozen P1 dependency tree corrected that setup issue.

## Review handoff

Asset catalog: **http://127.0.0.1:5191/**, no login. Open each model, choose every
angle and clip; inspect leaf/basket silhouettes, Tao's side/back depth, his
lantern/timetable attachments, neutral action timing, texture quality and the
separate wheel meshes. Reduced motion starts paused. This preview is an art tool;
Relief still produces the accepted numbered EN/TH PC/tablet/phone review pack.

Builder verification: full unit suite **225 files / 5,482 passed + 1 skipped**,
Luau **37/37**, Robotics **35/35**, typecheck **0**, build **0**, and the focused
CPU asset checks **7/7** after final rear-angle evidence was packed. All 13 models
total **2,641,512 bytes**; the six Lite plates total **27,752 bytes**. A 400KiB
renderer/decoder reserve keeps the Medium total below 3.5MiB.

Source audit of the separate art viewer corrected late-load texture disposal and
explicit WebGL context disposal; a lost context now names the reopen recovery.
The angle sheets were corrected to include the rear rather than two front-quarter
views. Impeccable engine0.1.14 scanned the generated catalog HTML: **zero findings**.
Its independent design critique is pending the Codex helper-choice response;
this source handoff does not claim that critique or Relief's browser art gate.

Approved P1 app stays **http://127.0.0.1:5209/login**. Synthetic accounts, all
passwords **LocalDemo!2026**:

| Role | Login choice | Username / email |
| --- | --- | --- |
| Student | Student → Sign in now | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

P2 native browser playback, axe, mobile performance, auth and final integration
are **unverified by GPT**. Builder checks are CPU GLB loading/skinning/animation,
format/image/hash budgets, unit/typecheck/build and offline Blender angle/pose
inspection. Relief owns browser/DB/deck gates. No merge or deployment.
