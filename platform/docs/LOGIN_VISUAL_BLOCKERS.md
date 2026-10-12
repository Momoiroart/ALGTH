# Login visual blockers: reproduction and review ledger

Owner rejected the release candidate's login on 12 October. Relief withdrew approval at 08:53. This branch starts at traveller `649baf92`, which includes release fixes `7d372612`. No release or visual acceptance is claimed by builder checks.

## Reproduction and mechanism

Relief's actual Edge/GPU screenshot `review/2026-10-12_login-blockers/longan-fhd.png` shows empty character shadows, a huge yellow ball above the boat, and a dark band across the sky, despite successful GLB requests.

1. **Missing friends:** the actual compressed GLBs passed isolated decode/pose tests, but those tests did not clone and assemble them as the scene does. A new test loads all shipped assets, calls `dressStations`, animates them and measures their world-space geometry. Before the fix, Wun's cloned bounds measured only **0.000147 m** tall; `fitHeight` used its minimum 0.001 divisor and set scale to **2050**. Once the skeleton updated, Wun measured over **3258 m** tall. Camera/texture/network tweaks cannot fix this. Refreshing world matrices alone did not fix the cached box. Updating the complete cloned hierarchy, then recomputing skinned bounding boxes and spheres before fitting, restores the intended height. The regression also checks the three slimes, traveller, all four friends and Low/Medium triangle budgets. This shared helper also serves the lobby and chart.
2. **Yellow sphere:** `scene.ts` created the lantern glow at scale 0.09, then overwrote it each frame with 1 (or 1.8 while held). The multiplier now preserves the 0.09 base. The rigged Meshy explorer from `649baf92` remains the actual traveller.
3. **Dark band / scene finish:** the oversized skinned geometry can surround the camera; eliminating that must be checked against the original screenshot. The scene additionally has a camera-centred dusk gradient with sparse static stars instead of a flat clear colour. It has no image download and one draw call, respects still mode and has no animated background. The fog and horizon share a colour. Relief must confirm the band is gone in the real renderer at all stops and in transit.
4. **404:** local HTTP inspection confirmed `/favicon.ico` returns 404 and the HTML declares no icon. A local SVG app icon is now declared. Relief must confirm the observed browser 404 is eliminated and report any other failing URL.

## Evidence and checks

- `tmp/login-visual-repro.log`: real scene-assembly regression fails on the old sizing path.
- `tmp/login-visual-disproof.log`: world-matrix refresh alone leaves the incorrect cached bounds; explicit bound recomputation recovers 1.54998 m before fitting.
- `tmp/login-visual-fit.log`: fixed assembly test passes alongside existing journey checks.
- `tmp/login-visual-unit.log`, `login-visual-type.log`, `login-visual-build.log`: current builder validation.
- Existing revised Meshy assets are reused without paid tasks or uploads. Low tier omits the duplicate outline pass, preserving all characters while respecting 60k triangles. Medium retains outlines within 120k. Texture/transfer caps unchanged.

## Required application evidence

Relief owns real-browser captures and the accepted numbered deck: each of six stops in TH/EN on PC, tablet and phone, plus a mid-transition image. Inspect actual pictures for character faces/silhouettes, three slimes, traveller/lantern separation, sky coverage, scene composition, readable overlays and Run-driven actions. Include pause, reduced motion, Lite, load/context recovery, all-role sign-in, console/network failures and measured Low/Medium budgets. Do not treat a loaded asset, source assertion, offline Blender render or successful login as visual acceptance.

The current comparison URL `http://127.0.0.1:5230/login` still serves the rejected candidate until Relief explicitly rebuilds it. This branch has no live verified URL yet. All local synthetic passwords: `LocalDemo!2026`.

| Role | Login choice | Username/email | Inspect |
|---|---|---|---|
| Student | Student → Sign in now | demo.student.ready | Login journey, Run demos, learner landing |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Login and family/schedule |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Login and studio/calendar |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Login and operations/classes/calendar |

Owner visual approval, merge and Netlify upload remain pending. Builder source fixes are not a release declaration.
