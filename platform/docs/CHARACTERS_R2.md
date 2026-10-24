# Character quality revision — 12 October 2026

Wun, Tumtum, Mok and Captain Tao have new textured, full-volume sculpts. Wun keeps the separate fruit basket and hop/count rig. Tumtum has a woven hat, apron and hand-bound trowel. Tao has a tailored coat, segmented shell, separate lantern and timetable. Mok has rounded back/side lobes and the original mildly grumpy face.

Source branch: `gpt/character-quality-r2`, based on `e1b8506779f94221c8dc31f6588f4462b88d7fec`. No merge or deployment. The older art remains intact for previous review candidates.

## Runtime and integration

`apps/web/src/features/auth/journey/models.ts` selects the four new GLBs from `assets/characters-r2/`. Both the full login loader and the subset loader used by the lobby select them. Existing pause/reduced-motion, optional load, abort/disposal and static fallback remain. No login fields, lesson correctness, progress or permissions changed.

| Character | Clips | Integration note |
|---|---|---|
| Wun | idle, count, hop, wave | Original body/sprout/basket bones and genuine hop displacement retained. |
| Tumtum | idle, plant, fits, wave, look | New24-bone rig. Clips stay in place and close back to their first pose. Plant's human crouch was limited for the short body/large head. |
| Tao | idle, load, timetable, wave | New24-bone rig; local gestures preserve existing names. Props follow the hands. |
| Mok | none | Animate the scene group; do not expect humanoid clips. |

**Claude:** lesson source is untouched. Copy these exact four GLBs and manifest/provenance, or adopt the shared model loader on your feature branch. Preserve your real code actions, cancellation/disposal, avatar choice and low-tier gates. Do not replace the runtime with raw masters. These files do not by themselves complete the Train/lesson player work. The shell shape and detailed hat matter in side/back views; keep silhouettes visible.

Every GLB has one material, one mesh primitive and one1024 KTX2 atlas; each is under500KiB and16000triangles. The complete active login pack passes the3.5MiB transfer cap including full Basis binaries and800KiB JS reserve, plus24MiB conservative decoded texture cap. Scene draw/frame/GPU gates still belong to Relief. The outline adds a draw per character as before.

## Provenance and reproduction

`assets/characters-r2/provenance.json` records original input, concept, raw/rig/clip and derivative hashes and private task IDs. `manifest.json` pins shipped hashes and gltfpack version/flags. Raw downloads, concepts, original reference copies and `.blend` milestones are retained in the ignored `D:/prototype1/review/2026-10-12_character-quality-r2/` folder. No signed download links or secrets are committed.

Owner approved private original artwork uploads and180 additional credits. Actual178 = four9-credit concepts + four30-credit models + two5-credit rigs + four3-credit clips;2unused. No Community publication or paid retry. Shared balance296→83 includes35 of other movement that remains unattributed; requested reconciliation in TEAM_CHAT. This pass's178 and the previous allowance's separate16unused are not combined.

From the feature worktree, using the retained raw inputs:

```powershell
python platform/scripts/art/characters-r2/build.py --review D:/prototype1/review/2026-10-12_character-quality-r2 --blender 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
python platform/scripts/art/characters-r2/provenance.py --review D:/prototype1/review/2026-10-12_character-quality-r2
python platform/scripts/art/characters-r2/inspect_runtime.py --review D:/prototype1/review/2026-10-12_character-quality-r2 --blender 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe'
python platform/scripts/art/characters-r2/sheets.py --review D:/prototype1/review/2026-10-12_character-quality-r2
```

No service call is part of these commands. The inspection decodes the shipped compressed geometry and textures using the application's Meshopt/Basis decoders before rendering. `runtime-overview.jpg`, `runtime-five-angles.jpg`, three `*-runtime-clips.jpg` sheets and `offline-images.json` are **offline art evidence**, not the accepted application review deck.

## Checks and handoff to Relief

Builder checks:51affected unit tests pass, TypeScript/build/chunk isolation pass. Actual compressed assets are checked for hashes, volumes, clip identities, skin deformation, loop closure, horizontal drift and full-pack budgets. All four KTX2 files also undergo offline decoder/render inspection. No browser, DB, hosted, physical-device or all-role acceptance claimed.

A caught defect: raw human planting motion put Tumtum's head at−0.572m at25% of the clip. Blender source inspection reproduced the same result (head-weighted vertex), ruling out compression. Local trunk/head flexion limiting fixes the motion; the tightened floor check at17samples per clip now passes. Source/raw failures remain traceable; no extra paid generation was needed.

**Relief:** review the exact feature commit, compose with Claude's current Train work, check TH/EN PC/tablet/phone, reduced motion/pause/context recovery and all-role routes, measure Low/Medium drawing/frame budgets, then make the accepted numbered review deck. Pay special attention to Tumtum's planting hat clearance/short feet and character silhouettes at small scene sizes. Rendering skinning offline does not replace these checks.

Existing comparison URLs: http://127.0.0.1:5230/login (previous reviewed login) and http://127.0.0.1:5229/login (older Train/login). **Neither serves this revision; current availability and new combined roles are unverified.** Relief must provide the exact new candidate URL before the Owner tests this change.

All accounts below are local synthetic demos, password **LocalDemo!2026**:

| Role | Login choice | Username/email | What to inspect on the new candidate |
|---|---|---|---|
| Student | Student → Sign in now | demo.student.ready | Login friends, lobby friends, revised lesson characters after Claude wiring; real code actions and saved avatar identity. |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Login and family schedule route. |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Login, studio and calendar route. |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Login, operations/class/calendar route. |

Prior role passes on5230 do not approve this new candidate. Netlify is unchanged.
