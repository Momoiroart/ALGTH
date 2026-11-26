# Cast redesign — Wun, Tao, Tumtum, Mok

Status: **draft** (Owner 2026-11-26: "let put it in document and use it as old cast redesign").
Owner of the work: Claude lane (character art). Gate: Relief, then the Owner.
This document does not change `PLAN_NOW.md`.

## What this is

A higher-detail redesign of the four companion characters. Two Meshy models were generated on
**2026-11-25** and have been sitting in the repo unrecorded — `mok-new.glb` and `tumtum-new.glb`.
They are now documented in `provenance.json` under `redesignCandidates` and adopted as the
**redesign baseline** for the cast.

**The r2 cast stays live until this pass is finished and gated.** Nothing here is shipped.

## What is live today (r2 cast)

All four are cohesive chibi characters at healthy web budgets. Rigging and animation are already
done — this is the part that must **not** be redone.

| Character | Look | Rig | Animation | Budget |
|---|---|---|---|---|
| **wun** | green sprout blob + basket | local — new full-volume sculpt bound to the existing body/sprout rig | local (idle/count/hop/wave, original) | 0.2 MB / 14.7k tris |
| **tao** | turtle postman, cap and uniform | **Meshy rig** (task `01a12d19`, 5 cr, walk/run included) | local (idle/load/timetable/wave) | 0.5 MB / 15.9k tris |
| **tumtum** | grey cloud-bear, straw hat | **Meshy rig** (task `01a12d18`, 5 cr, walk/run included) | **Meshy** (4 clips: idle, plant, fits, wave) + local look/walk | 0.5 MB / 14.9k tris |
| **mok** | purple fluffy | **none, by design** — "runtime group float only, no paid humanoid rig" | local group float | 0.2 MB / 9.2k tris |

Meshy character budget at the time: **178 of 180 credits spent**.

## The redesign models

| Raw source (Meshy) | Optimized | Replaces | Raw size / tris | Optimized size / tris | Skins | Clips |
|---|---|---|---|---|---|---|
| `tumtum-new.glb` | **`tumtum-redesign.glb`** | tumtum | 87.5 MB / 2,993,400 | **1.80 MB / 30,000** | 0 | 0 |
| `mok-new.glb` | **`mok-redesign.glb`** | mok | 18.4 MB / 562,130 | **1.18 MB / 30,000** | 0 | 0 |

**Tumtum wiring is DONE (2026-11-26).** `models.ts` now loads `tumtum-redesign.glb`:
1.53 MB, 27,360 triangles, one skeleton, and clips `idle`, `wave`, `fits`, `plant`, `look`,
`celebrate`, and `walk`. The free walk clip was retargeted by matching all 24 bone names. The
runtime plant contact is measured at 2.5 seconds and passed through `tumtumMotionClips(clips, 2.5)`.
The original `tumtum.glb` remains in the folder as rollback. Journey model, asset, scene, and motion
tests pass. A browser visual review is still owed.

**Optimization is DONE (2026-11-26).** Offline meshoptimizer pass
(`scripts/art/stage-meshy-glbs.mjs`), seam-aware, weighted by UV and normals. No service call, no
credits. Tumtum is **48.5× smaller / 100× fewer triangles**; Mok **15.6× smaller / 19× fewer**.
Both were rendered in Blender after decimation and the detail survived — Tumtum keeps his hat,
apron and tool; Mok still reads as fluffy. The raw Meshy exports are kept as the source of record.

The optimized files are **still not shippable**: they have no rig and no animation, and are
referenced by neither `manifest.json` nor the app. The r2 cast stays live.

## What must happen before either model can ship

1. ~~**Optimize to a web budget.**~~ **DONE** — see above. Targets met: under 2 MB, 30k triangles.
2. **Rig** — Meshy rig (5 cr each) or Blender. Decide per character.
3. **Animate** — Meshy clips (3 cr each) or locally authored in Blender.
4. **Mok needs a design decision first:** the r2 Mok is deliberately **not** humanoid-rigged; it
   floats as a whole group. Keep that decision, or change it on purpose.
5. **Keep the look consistent** with Kit the Knight and the Toybox 3D house style (Owner 2026-11-26).
6. **Re-provenance on ship**, and update `manifest.json` in the same change.
7. **Gate:** render A/B against the live r2 cast, TH+EN, desktop and phone, then Relief, then the Owner.

## What was NOT optimized, and why

The live r2 cast (wun 0.25 MB, tao 0.47 MB, tumtum 0.5 MB, mok 0.16 MB) is **already at a healthy
web budget** — and it is rigged and animated. Running the offline optimizer over it would strip the
rigs, so it must not be used on those files.


## Hard rules for this work

- **Do not regenerate** anything already rigged and animated — wun, tao and tumtum's rigs are done,
  and tao/tumtum's Meshy rigs are paid for. Re-rigging them is wasted money.
- **Do not delete the r2 cast** until the redesign passes the gate.
- **Ask before spending Meshy credits** on rig or clips beyond what is listed above.
