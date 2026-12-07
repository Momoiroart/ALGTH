# Quest banner - mobile crop fixture and checklist (synthetic only)

ALGTH-Student-UX, 2026-12-07. Geometry reference: Art `SHOT-NOTES.md` (v3, not accepted). No v3 art file is copied,
referenced or wired; the product layer map (`QUEST_BANNER_LAYER_SETS`) stays empty and Atlas stays unwired.

Fixture: `platform/apps/web/src/features/student/quest/BannerMobileCrop.test.ts` generates a labelled 1800x700 SVG
data-URI (safe frame, horizon, hero bases, TH/EN alt) and checks the phone crop arithmetic at 320 and 390.

## Numbers used

| Item | Value |
|---|---|
| Plate / safe frame | 1800x700 / x 100-1700, y 50-650 |
| Horizon | y = 196 (0.28 of height) - the banner's object-position y |
| Hero bases (M1 / M2) | lamp 1220,600; Kit 880,640; tower 1220,560; dragon 1150,330 |
| Phone art box | 180 px tall (`@media (max-width: 720px) .quest-banner-backdrop`) |
| Layer bleed / parallax cap | 22 px / 18 px (4/8/12/18 px per layer) |
| Object-position, all layers + still | 50% 28% |

## Crop result (computed, not eyeballed)

| Phone width | Scale | Visible source width | Visible source x | Height shown |
|---|---|---|---|---|
| 320 | 0.2571 | ~1245 px | ~277-1522 | full 700 |
| 390 | 0.2571 | ~1517 px | ~141-1659 | full 700 |

Consequences:
- The phone crop is **horizontal only**; every base above is inside the window and ≥18 px clear of its edges.
- Because the full plate height is shown, the copy panel (title, progress, Explore) sits **below** the 180 px art box,
  so no title/Explore/character-card overlay can cover a hero base inside it.
- Vertical positions inside the art box: horizon 0.28, dragon 0.47, tower 0.80, lamp 0.86, Kit 0.91. Bases sit low by
  design (grounded); they are visible, but the bottom ~10% of the art box is where they stand - see the checklist.
- The still is aligned by construction: same box + same object-position, so Lite/reduced shows the identical crop.
- No edge can show: the 22 px bleed exceeds the 18 px cap; after a full move ≥4 px of cover remains on each side.

## Checklist for the first real captures (Heavy Slot, after Director accepts the art)

At 320x568 and 390x844, TH and EN, Full / Lite / reduced motion:
1. Horizon sits at ~28% of the art box on every mode (layer stack and still match).
2. Lamp and Kit bases visible and unobstructed at both widths; tower/dragon likewise for M2.
3. No sky/ground seam or empty edge appears while moving the pointer to the extreme corners (18 px cap).
4. Title, progress and Explore sit below the art box and never overlap a hero base.
5. Lite and reduced motion show one still only, same crop, no transition and no parallax.
6. TH and EN alt text present on the character layer and the still; other layers decorative.
7. Text stays legible over the copy panel's own background in both languages.
8. No horizontal page scroll at either width.

Open product gates: Art v3 not accepted (ART-051/asset use pending), product map empty, Atlas unwired, no build or
browser run in this prep.
