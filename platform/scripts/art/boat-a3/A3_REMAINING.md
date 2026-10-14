# A3 source inventory after shared models and boat

Bounded source audit against Relief's 13 October 20:29 plan. Not a visual acceptance claim; no broad redesign performed.

| Surface | Current authored source | Remaining concrete work |
| --- | --- | --- |
| Login, lobby, module charts | Six `island-world-r12` GLBs plus route; native sources/manifests in `art/island-world-r12` | Already authored rather than old R3 terrain. No evidence here that every building/vegetation/prop meets Owner quality. Relief's all-stop/device picture gate remains open. Preserve approved cel direction. |
| Boat | A3 native and packed runtime boat | Compact pack stays inside existing cap, but full native fittings cannot all survive the very tight scene allowance. Visual gate must judge the honest compact result; full-detail source remains available. |
| Train engine/cart | Shared `packages/lantern-art/assets/models` | Login and POSN now use the same URLs. Integration with Claude A6 material pass still needed; no claim rendering matches yet. |
| Traveller | Shared explorer with original rig, reactions, walk/run | Login and Luau use one file. Claude A7 action/cosmetic behavior remains separate. |
| POSN Meadow/Garden/Train | Three dedicated R12 environments and native manifests | Working level coordinates differ intentionally from login. Claude A6 material pass is outstanding. GardenScene always supplies activity-r12.glb; garden3d uses the nine authored activity templates. Primitive declarations are legacy branches. No duplicate native kit is needed. |
| Luau | `World.tsx` loads `world-r12.glb` and `hardhat-r12.glb` | Legacy box terrain and primitive avatar are still constructed, then hidden after authored assets load. Learner-spawned objects and flower expansions still use boxes/spheres/octahedra. These are A7-linked teaching objects; replacements must preserve actual code effects and coordinates. |
| Failure paths | POSN `TrainScene.tsx` still names station-library + station-library-low; Meadow includes old generated scenery helpers | Claude/A4 must finish agreed flat-fallback removal and prove reachability after combined integration. Do not call these dead solely because normal loading succeeds. |

The R12 README is corrected in the follow-up branch. The login demo sprout is now extracted from the same lesson template; the prior inventory incorrectly inferred missing lesson art from primitive declarations without following the activity return branch. Old fallback reachability remains A4/A8 work. Full-world beauty cannot be established by source filenames or CPU budget checks.

Priority after this bounded handoff: integrate exact shared/boat assets under Owner approval; finish A6/A7 teaching-object/material contracts; then Relief's full scene/device gate identifies concrete visual fixes. Do not start an unrelated replacement world or reset approved art direction.
