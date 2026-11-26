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

| File | Replaces | Size | Triangles | Skins | Clips | Look |
|---|---|---|---|---|---|---|
| `tumtum-new.glb` | tumtum | **87.5 MB** | 2,993,400 | 0 | 0 | upright brown bear in a straw sunhat — much more detailed |
| `mok-new.glb` | mok | **18.4 MB** | 562,130 | 0 | 0 | purple fluffy creature, fluffier and more detailed |

Both are raw Meshy exports: **unrigged, unanimated, and 40–175× too heavy to ship.** They are
referenced by neither `manifest.json` nor the app.

## What must happen before either model can ship

1. **Optimize to a web budget.** Target roughly the r2 numbers: under ~2 MB and under ~30k triangles.
   The earlier offline pass reached ≈30k tris / ≈2 MB, but that output is **static** — no skins, no clips.
2. **Rig** — Meshy rig (5 cr each) or Blender. Decide per character.
3. **Animate** — Meshy clips (3 cr each) or locally authored in Blender.
4. **Mok needs a design decision first:** the r2 Mok is deliberately **not** humanoid-rigged; it
   floats as a whole group. Keep that decision, or change it on purpose.
5. **Keep the look consistent** with Kit the Knight and the Toybox 3D house style (Owner 2026-11-26).
6. **Re-provenance on ship**, and update `manifest.json` in the same change.
7. **Gate:** render A/B against the live r2 cast, TH+EN, desktop and phone, then Relief, then the Owner.

## Hard rules for this work

- **Do not regenerate** anything already rigged and animated — wun, tao and tumtum's rigs are done,
  and tao/tumtum's Meshy rigs are paid for. Re-rigging them is wasted money.
- **Do not delete the r2 cast** until the redesign passes the gate.
- **Ask before spending Meshy credits** on rig or clips beyond what is listed above.
