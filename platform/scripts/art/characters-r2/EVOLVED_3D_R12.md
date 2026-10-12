# Earned companion 3D forms — R12 art specification

Status: authored asset work remains unfinished. This document specifies a bounded next implementation; it is not evidence of a remodeled model, visual acceptance, or progression change. No paid generation is needed. Use editable Blender objects and existing original artwork. Accessory work is a meaningful earned silhouette/detail pass, not a claim that the underlying sculpt has been completely redesigned.

## Reference and identity

Paths below are relative to `platform/` in `gpt/island-story-r12`.

Original illustration directory: `apps/web/src/features/student/chart/assets/story-r12/`.
For each of `wun`, `tumtum`, `mok`, `tao`, inspect both `companion-<name>-base.webp` and `companion-<name>-evolved.webp`. The complete exact reference names are:

- `companion-wun-evolved.webp`: cream longan blossoms, short leaf cape and golden fruit basket.
- `companion-tumtum-evolved.webp`: moonflowers and sage leaves on the hat band, apron flower motif and ochre seed satchel.
- `companion-mok-evolved.webp`: softly curved mist tuft and close-fitting golden star pin.
- `companion-tao-evolved.webp`: celestial cap badge, fine gold uniform trim and pearly rounded shell detail.

`companion-provenance.json` in that directory contains the original prompts, source PNG paths, hashes and references; `delivery.json` records the WebP conversion and hashes. These are original generated illustrations, not supplied Aniimo assets. Adopt softness, charm and readable progression without copying another game's character design. Keep each existing species, face, proportions and signature costume recognizable. Do not substitute a hue shift, generic crown or floating particle halo for the illustrated form.

Current runtime bases: `apps/web/src/features/auth/journey/assets/characters-r2/{wun,tumtum,mok,tao}.glb`. Check fresh hashes before authoring; surface fixes have already changed these files. Preserve the original rig, animation, body geometry and texture unless a separately documented concrete defect requires changing them.

## Native authoring packages and observed sockets

CPU inspection of current GLB JSON on 2026-10-13 confirms the following joint names. Names are observed; attachment offsets, axes and clearance are NOT yet validated. Resolve names, never rely on numeric joint indices. Author in the actual imported bind pose and save local transforms in a manifest. Include a named root and socket metadata in an editable `.blend` per companion, plus an independently packed accessory GLB. A cape or trim crossing moving joints must be skinned deliberately, not rigidly pasted across them.

| Companion | Deliberate authored detail | Observed attachment candidates | Pose checks |
| --- | --- | --- | --- |
| Wun | Three-dimensional cream blossoms with rounded petals nestled among the sprout leaves; short overlapping leaf cape with shaped edges; several modeled golden longan fruits fitted into the existing basket. Keep belly and face open. | `sprout`, `body`, `basket`; do not attach to `left-eye`/`right-eye`. | `idle`, `wave`, `hop`, `count`: sprout movement, basket rim, cape/body intersection and unobscured eyes. |
| Tumtum | Small moonflower/leaf cluster following the hat band, a shallow modeled apron motif, and rounded seed satchel with a sewn rim and visible seed pair. Preserve the straw brim and planting arm workspace. | `Head` for hat; `Spine01`/`Spine02` for apron; `Hips` for satchel, subject to fitted bind-pose inspection. | `idle`, `look`, `walk`, `plant`, `fits`, `wave`: brim/flowers, hand/tool contact, thigh/satchel and kneeling clearance. |
| Mok | A small flowing, rounded multi-lobe mist tuft and beveled star pin seated on one side puff. Smooth surfaces and restrained warm pin emission; no detached cloud halo hiding the face. | No skin or animation clips. Attach to the model's local root, inside the existing runtime motion group. | Runtime bob/rotation/squash extremes from `mok3d.ts` and guest motion; no assumed bone. |
| Tao | Modeled moon-and-star cap badge, restrained piping/buttons and shallow rounded shell accents. Avoid a second shell obscuring the original silhouette. Uniform recolor is not required to deliver these details. | `Head` for cap; `Spine02` for upper coat; `Spine`/`Hips` for shell after actual pose inspection. | `idle`, `load`, `timetable`, `wave`: ticket/hand clearance, head turn, cap badge and shell/coat motion. |

Tumtum and Tao also contain `head_end`, `headfront`, `neck`, limb and hand joints. Their availability does not establish which joint drives a particular painted surface. Inspect actual weighting and animation before choosing sockets. Do not rename original joints or regenerate existing animation tracks.

## Conservative incremental budgets

These are proposed hard limits for accessory packages, not permission to relax existing scene caps. Values include every visible detail and its extra draw calls; no automatic outline duplicate for tiny accessories. Use smooth vertex-colored or plain material surfaces with no new texture downloads.

| Package | Packed accessory bytes maximum | Added triangles maximum | Added draws maximum | New texture memory |
| --- | ---: | ---: | ---: | ---: |
| Wun | 18,432 | 1,400 | 2 | 0 |
| Tumtum | 20,480 | 1,600 | 2 | 0 |
| Mok | 10,240 | 700 | 2 | 0 |
| Tao | 16,384 | 1,000 | 2 | 0 |

Total download ceiling 65,536 bytes if all four are eventually requested; load only the visible earned companion. Reuse existing body assets rather than duplicating their textures/rigs in four full variant GLBs. Current bases are Wun 212,896 B, Tumtum 510,044 B, Mok 178,920 B and Tao 445,460 B. These are observations, not additive budget allowances. Garden's pair would add at most 2,300 triangles/4 draws and must still pass its full simultaneous scene calculation. Train's existing Low reserve is tight: do not activate Tao there until total geometry remains within the existing limit, including cars, effects and outlines. Guest tour remains unchanged and base-only; do not add earned packages to its unconditional inventory or raise its transfer cap.

## Smallest coherent placement

Keep ModuleStory's current small portraits as inexpensive, immediate story art. Do not create a constantly running 3D canvas merely to replace each 128px picture. First deliver an optional, clearly labeled companion inspection opened from the earned-form story area: one shared stage, enough space to appreciate the authored details, existing idle motion and a replayable short greeting, with close/keyboard focus and reduced-motion support. Use the current portrait during load, on WebGL failure and on reduced-capability devices. It must not obstruct the lesson journey or become a prerequisite for starting a lesson. Show the garden pair coherently together or with an explicit companion switch, not an arbitrary guide.

This first placement exercises all four earned assets without changing lesson rendering or authenticated data ownership. A later compact lobby enhancement may supply an explicit derived form to `DockHero.tsx` and `dock/scene.ts`, using the existing canvas instead of creating another. The lobby's selected guide/module must match the form being shown; no cross-module reward borrowing. Active `IslandChart.tsx` uses raster DOM; old `chart/scene.ts::mountChart` currently has only test callers and is not an integration destination.

Lesson-world forms are a later integration step: `LessonPage.tsx` currently enables course-map loading only after award/finish, and POSN scene props do not carry canonical module completion. Introduce presentation data deliberately if needed; never derive earned form from a local worksheet verdict, demo run, animation completion, or successful code execution.

## Completion contract — retain exactly

`apps/web/src/features/student/chart/companionProgress.ts::getCompanionProgress` is the existing display-only authority. `courseMap.ts` obtains safe map rows and the student's stored lesson progress; `StudentHome.tsx` scopes them by class/course/module before `LessonJourney.tsx` and `ModuleStory.tsx`.

- POSN canonical module IDs ending `0004`, `0005`, `0006` under `e1310000-0000-4000-8000-...` map to meadow 16 tasks (Wun), garden 20 tasks (Tumtum and Mok), train 1 task (Tao).
- Every expected canonical slug must have completed/mastered records. Missing, contradictory duplicates or unknown extra content keeps base form. Duplicates do not count twice. Unknown/empty curricula are ineligible.
- Recompute after authoritative refresh; reverting a task to incomplete removes the earned display. No persistent client unlock flag, new achievement, XP write, score threshold, access change or new database schema.
- Keep the existing illustrated form and 3D form driven by the same result. A failed 3D load cannot alter progress or hide the portrait/text.

## Required evidence before calling assets finished

1. Save editable native source, socket manifest, export/pack commands and hashes. Inspect the actual packed model, not only a Blender source render.
2. Compare base/earned front, side and rear views with the exact reference. Show face, silhouette, costume and detail at the intended display size. Name any remaining base sculpt/paint defects; accessories do not resolve them automatically.
3. Sample every listed clip through beginning, quarter, middle, three-quarter and end, including transition blends. Check both visual fitting and bounding/contact probes; ensure original animation bytes and skin connections remain intact.
4. Validate actual packed bytes, triangles, material draws and no new texture memory. Include active scene's total budget, not accessory-only counts.
5. Keep `companionProgress.test.ts` and `chart.test.ts` cases. Add stage tests for base/earned/reverted refresh, paired garden guides, unknown curriculum, late load after unmount, retry/fallback, disposal and reduced motion.
6. Use the existing numbered EN/TH PC/tablet/phone review format for the chosen inspection surface and its close/focus behavior. Clearly label synthetic completion fixtures; they do not prove real authentication, persistence or RLS. No database reset or cloud action is part of this art task.

No implementation, new assets, GPU review or product test run accompanies this specification.
