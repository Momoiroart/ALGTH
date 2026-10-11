# Lantern Isles environment revision

Owner feedback relayed by Relief on 11 October at 16:30: characters approved;
environments need more work. This branch revises the nine environment assets
and their static evidence only. Approved character bytes and application runtime
stay frozen. No paid generation: **0 credits**; no external art downloads.

Priority: improve environment silhouettes and place identity, inspect each export,
then update the asset catalog for the Owner's look. Character runtime dressing,
transition work and the character pipeline are separate tasks.

| Piece | Revision |
| --- | --- |
| Lantern Dock | Curved shoreline, stepped timber landing, mooring ropes, lantern entrance, foreground reeds and a sheltered path into the trees. |
| Longan Meadow | A pitched-roof orchard stall, baskets and fruit, two heights of orchard trees, winding stepping stones and low flower patches. |
| Moon Garden | Terraced planted beds, a gate behind the field, water/foam at the shore and lanterns leading toward the beds. |
| Lantern Station | A covered platform, pitched canopy, clock, luggage and a distinct rail line with a planted bank behind it. |
| Fog Isles | Broken stepping stones across low water, layered rock shoulders, branched trees and small warm lanterns as the focal points. |
| Home Beacon | A tapered striped lighthouse, glazed lantern room, balcony, curved steps, a small keeper's cottage and a sheltered garden. |
| Lantern skiff | A deeper painted hull with a visible inner well, keel/ribs, raised prow and stern, curved gunwale, benches and a hanging lantern. |
| Train engine | Rounded boiler with bands, smokebox, brass front lamp, cab/window frames, a curved roof and connected wheel details. |
| Carriage | Open cream-lined passenger well, curved canopy on posts, framed side panels, entry step and matching wheels/couplings. |

Use one dusk palette: moon-blue water, slate shoreline, sage/jade planting,
warm honey timber, ochre brass and cream lantern hearts. Layer larger rear
silhouettes, medium landmarks and small near-shore plants. Lanterns provide
local bright accents; scenery must leave the character readable. The catalog
uses warm low key light and cool fill; sky, moon and distant hills belong to the
future shared runtime composition, not duplicated inside each portable island.

Budget remains **3.5 MiB for all model files plus a 400 KiB renderer reserve**,
six Lite plates below 60 KiB each, no change to the accepted friend exceptions.
Static meshes merge by material; articulated wheels remain separate. Geometry
is deliberately low resolution, with small foliage instead of large textures.
Atlas/outline/meshopt/KTX2 remains the explicit P3 pipeline gate before runtime
dressing; this catalog is an art milestone, not a claim that pipeline is done.

Evidence: five export angles including rear and top, six static Lite plates,
CPU geometry/texture/hash/budget checks. The catalog is not the formal review
deck. Relief owns code review, native browser/performance/axe and numbered
Thai/English PC/tablet/phone evidence. The Owner approves the revised environment
look before these assets enter the journey.

## Delivery and reproduction

All nine native/GLB pairs are revised. The four approved character GLBs, native
scenes, master inputs and character pose sheets remain byte-identical to
f34c4829. The original environment milestone also remains in that commit and
`D:/prototype1/tmp/journey-environment-r1-f34c4829`.

Builder checks: **17/17 CPU asset tests**, TypeScript **exit 0**, catalog viewer
production bundle **exit 0** (installed Vite), Python syntax checks, **71 artifact
fingerprints**, and offline inspection of **54 renders** (five angles and a larger
composition for each model). Impeccable's HTML detector reports **zero findings**;
the earlier independent critique helper-choice response is still pending, so no
independent design critique is claimed. App source is unchanged; its previous
full suite/build evidence belongs to f34c4829, not a new app test run here.

All 13 models total **2,948,448 bytes**, plus **409,600 bytes** reserved for the
renderer/decoder: **3,358,048 / 3,670,016 bytes**. Six Lite WebPs total **35,198
bytes**, each 5–7 KiB. Static scenery has no textures/UV export; foliage uses
small smooth meshes, material batches, and separate vehicle wheels. No paid
task was run and the previous 175-credit shared spend is unchanged.

The local Blender processes returned 1 after their normal `Blender quit` line,
despite complete exports and renders and no Python traceback. The output files
were independently reimported and checked above; this is not a zero-exit DCC
pipeline claim. Native browser/GPU playback, performance, axe, auth and the
formal numbered review deck remain Relief's checks.

From `platform`, use the existing Blender executable and Python/Pillow:

```powershell
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' --background --factory-startup --python-exit-code 3 --python scripts/art/journey/environment.py -- --out apps/web/src/features/auth/journey/assets/environment
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' --background --factory-startup --python-exit-code 3 --python scripts/art/journey/catalog.py -- --assets apps/web/src/features/auth/journey/assets --out D:/prototype1/tmp/journey-environment-r2-final-renders --environment-only
python scripts/art/journey/pack.py --renders D:/prototype1/tmp/journey-environment-r2-final-renders --assets apps/web/src/features/auth/journey/assets
python scripts/art/journey/verify.py --assets apps/web/src/features/auth/journey/assets
pnpm exec vitest run scripts/art/journey/assets.test.mjs
python scripts/art/journey/preview.py --assets apps/web/src/features/auth/journey/assets --out D:/prototype1/tmp/journey-environment-r2-preview-draft
@'
import { build } from 'vite';
await build({configFile:false,publicDir:false,build:{outDir:'D:/prototype1/tmp/journey-environment-r2-preview-draft',emptyOutDir:false,lib:{entry:'scripts/art/journey/preview.mjs',formats:['es'],fileName:()=> 'preview.js'},minify:true}});
'@ | node --input-type=module
```

Catalog: **http://127.0.0.1:5191/**, no login. Inspect each revised environment's
large image, front/side/rear/top sheet and live 3D depth. New environments await
the Owner's look and Relief's review; P3 pipeline/runtime dressing is still open.
The preview's `build.json` identifies the exact source and served hashes.

Unchanged P1 app: **http://127.0.0.1:5209/login**. All passwords below are local
synthetic **LocalDemo!2026**; no role sign-in was rerun for this art-only delivery.

| Role | Login choice | Username / email | Inspect |
| --- | --- | --- | --- |
| Student | Student → Sign in now | `demo.student.ready` | Existing journey and POSN lessons; revised environments are not mounted. |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Existing family view. |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Existing teaching studio. |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Existing operations console. |
