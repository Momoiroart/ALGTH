# Stage A — Eight-World Reference Matrix

**Task:** CK8-STAGE-AB-20261202 · **Date:** 2 December 2026 · **Author:** Relief
**Source:** `C:/Prototype1/exams/CodingKnight/Reference_Worlds_1-8/` (read-only; originals not modified or copied into the product)
**Method:** Every file in the eight world folders was listed by explicit path. Each `00_map.png` and **all 91 board captures** were opened as images (first at full size for World 1 stages 1/6/12, then as labelled per-world contact sheets built in `.scratch/ck8-ref-frames/sheets/`; contact sheets reduce resolution, so fine lettering was not treated as read). Counts below were measured from the filesystem, not taken from the README.

## Measured inventory

| World | Folder | Boards found | README stage count | Notes |
|---|---|---|---|---|
| 1 | world_1_circuit_computer | 12 | 12 | `world_1` is a duplicate folder, not audited |
| 2 | world_2_meadow_pond | 10 | 12 | **Missing dot_11, dot_12; dot_01 is blank/loading** |
| 3 | world_3_spider_cave | 11 | 11 | complete |
| 4 | world_4_autumn_forest | 12 | 12 | complete |
| 5 | world_5_volcano_lava | 11 | 12 | **Missing dot_12** |
| 6 | world_6_frost_peaks | 11 | 12 | **Missing dot_12** |
| 7 | world_7_gothic_castle | 12 | 12 | **dot_01 blank/loading** |
| 8 | world_8_final_tower | 12 | 12 | complete |

**Totals: 91 board captures opened · 4 authored stages captured nowhere (W2 s11–12, W5 s12, W6 s12) · 2 blank first boards (W2, W7).** No missing stage has been described as if seen.

Reference UI seen consistently: a top-left back arrow, a bottom control bar of round buttons (green arrows, red/pink action, grey `@`/gear), green check/trophy markers on the map, and animated grid boards with painted backgrounds. Stage 1 of most worlds drops one button and introduces it progressively.

## World 1 — circuit / computer (12/12)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | Single row of tiles; right arrow only; flag at the end | Circuit trace lines; skirted character | ck-l1 stage 1 (`tasks.ts:20`) — same idea |
| 2 | Flag on the opposite side; left arrow added | Larger board, circuit traces | ck-l1 stage 2 (`tasks.ts:22`) — same idea |
| 3 | Up arrow added; a lightning tile sits in the route | Resistor symbols, capacitor | ck-l1 stage 3 (`tasks.ts:24`) — ours uses rocks |
| 4 | Down arrow added; route bends around components | Chips, resistors | ck-l1 stage 4 (`tasks.ts:26`) — ours uses rocks |
| 5 | All four directions; obstacle field | Capacitors, resistors, boards | ck-l1 stage 5 (`tasks.ts:28`) |
| 6 | **Lightning button introduced** (pink); reveals a hidden route | Resistor/capacitor clusters | ck-l1 stage 6 (`tasks.ts:30`) — ours uses lanterns |
| 7 | Lightning with separated tile islands | Circuit components | ck-l1 stage 7 (`tasks.ts:32`) |
| 8 | Large board, long route, lightning | Many components | ck-l1 stage 8 (`tasks.ts:34`) |
| 9 | Large board, lightning in a side branch | Components; flag bottom-right | ck-l1 stage 9 (`tasks.ts:36`) |
| 10 | Maze-like long route, no lightning shown | Components | ck-l1 stage 10 (`tasks.ts:38`) |
| 11 | Separated zones, lightning needed to reveal | Components | ck-l1 stage 11 (`tasks.ts:40`) |
| 12 | Big branching board, two chips, lightning near flag | Chips, resistors | ck-l1 stage 12 (`tasks.ts:42`) |

**Verdict:** mechanic order matches ours closely; the *world identity* does not. We render a desert camp, not the circuit world.

## World 2 — meadow / pond (10 captured of 12)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | **NOT INSPECTED — blank capture** (confirmed low-contrast/blank by pixel check) | — | ck-l2 stage 1 (`tasks-oasis.ts:21`) |
| 2 | Large green board; action on marked tiles | Flowers on tiles | ck-l2 stage 2 (`tasks-oasis.ts:23`) |
| 3 | More marks; action variety | Flower, plant | ck-l2 stage 3 (`tasks-oasis.ts:25`) |
| 4 | Action on marked tiles | Flower, tree | ck-l2 stage 4 (`tasks-oasis.ts:32`) |
| 5 | Grid with several marked tiles | Trees, plants, flowers | ck-l2 stage 5 (`tasks-oasis.ts:38`) |
| 6 | Painted meadow background; tall props | Plant | ck-l2 stage 6 (`tasks-oasis.ts:43`) |
| 7 | Marks distributed across a wide board | Flowers | ck-l2 stage 7 (`tasks-oasis.ts:50`) |
| 8 | Wide board | Flower, tree, mountain | ck-l2 stage 8 (`tasks-oasis.ts:54`) |
| 9 | Marks with mountains | Mountain, plant | ck-l2 stage 9 (`tasks-oasis.ts:59`) |
| 10 | Marks with mountains | Mountain, flower, plant | ck-l2 stage 10 (`tasks-oasis.ts:66`) |
| 11 | **NOT CAPTURED** | — | ck-l2 stage 11 (`tasks-oasis.ts:69`) |
| 12 | **NOT CAPTURED** | — | ck-l2 stage 12 (`tasks-oasis.ts:74`) |

**Verdict:** our action set (plant on a bed) is narrower than the reference’s flower/tree/mountain actions; two stages are unrecoverable from captures and must be reconciled from video or left as an explicit gap.

## World 3 — spider cave (11/11)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | Dark cave; torch action available | Spiders, rock shelves | ck-l3 stage 1 (`tasks-cave.ts:22`) |
| 2 | Program shown; follow it | Spider beside the route | ck-l3 stage 2 (`tasks-cave.ts:24`) |
| 3 | Torch clears spiders | Multiple spiders | ck-l3 stage 3 (`tasks-cave.ts:26`) |
| 4 | Route with spiders on the path | Spiders | ck-l3 stage 4 (`tasks-cave.ts:29`) |
| 5 | Spider blocks a corridor | Spider, rocks | ck-l3 stage 5 (`tasks-cave.ts:31`) |
| 6 | Large board, several spiders | Spiders, pits | ck-l3 stage 6 (`tasks-cave.ts:33`) |
| 7 | Wide board, leg-like props | Spiders, dark pit | ck-l3 stage 7 (`tasks-cave.ts:35`) |
| 8 | Wide open board, lantern-like tile | Spider | ck-l3 stage 8 (`tasks-cave.ts:38`) |
| 9 | Sparse route | Pit, spider | ck-l3 stage 9 (`tasks-cave.ts:40`) |
| 10 | Dense board | Multiple spiders, pit | ck-l3 stage 10 (`tasks-cave.ts:42`) |
| 11 | Long route with many spiders | Many spiders, pit | ck-l3 stage 11 (`tasks-cave.ts:44`) |

**Verdict:** our cave has crabs and pits; the reference is spiders + dark cave. Mechanic mismatch is real, not cosmetic.

## World 4 — autumn forest (12/12)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | Small grid patch; queue a program | Dark forest, mushrooms | ck-l4 stage 1 (`tasks-plan.ts:17`) |
| 2 | Program building | Mushroom, leaves | ck-l4 stage 2 (`tasks-plan.ts:18`) |
| 3 | Larger patch | Plants, mushrooms | ck-l4 stage 3 (`tasks-plan.ts:19`) |
| 4 | Push-block action introduced (visible dialog) | Gaps | ck-l4 stage 4 (`tasks-plan.ts:20`) |
| 5 | Push dialog/help visible | Gap tiles | ck-l4 stage 5 (`tasks-plan.ts:21`) |
| 6 | Push across a wider board | Gap | ck-l4 stage 6 (`tasks-plan.ts:22`) |
| 7 | Larger board, gaps | Gaps | ck-l4 stage 7 (`tasks-plan.ts:23`) |
| 8 | Push plus long route | Gaps | ck-l4 stage 8 (`tasks-plan.ts:24`) |
| 9 | Long board with gaps | Gaps | ck-l4 stage 9 (`tasks-plan.ts:25`) |
| 10 | Many gap tiles in a row | Gaps | ck-l4 stage 10 (`tasks-plan.ts:26`) |
| 11 | Wide board, complex gaps | Gaps | ck-l4 stage 11 (`tasks-plan.ts:27`) |
| 12 | Very wide, many gaps | Gaps, red marks | ck-l4 stage 12 (`tasks-plan.ts:28`) |

**Verdict:** mechanic order (queue → Play → push) matches ours; environment and props do not.

## World 5 — volcano / stone monsters (11 captured of 12)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | Lava-red board; short route | Dead trees, rocks | ck-l5 stage 1 (`tasks-guardians.ts:14`) |
| 2 | Program shown | Trees, rocks | ck-l5 stage 2 |
| 3 | Action dialog introduced | Stone creature | ck-l5 stage 3 |
| 4 | Route past a monster | Stone creature | ck-l5 stage 4 |
| 5 | Monster in the path | Stone creature, trees | ck-l5 stage 5 |
| 6 | Multiple monsters | Stone creatures, lava tile | ck-l5 stage 6 |
| 7 | Lava tiles as hazard | Lava, monster | ck-l5 stage 7 |
| 8 | Wider board | Monsters, trees | ck-l5 stage 8 |
| 9 | Dense board | Multiple monsters, lava | ck-l5 stage 9 |
| 10 | Many monsters around lava | Lava, monsters | ck-l5 stage 10 |
| 11 | Crowded board | Monsters, lava, hazards | ck-l5 stage 11 |
| 12 | **NOT CAPTURED** | — | ck-l5 stage 12 |

**Verdict:** our guardians render as ice/rubble in some lessons; the reference is stone monsters in a volcano. Environment, enemy design and hazard visuals need replacement.

## World 6 — frost peaks (11 captured of 12)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | Snow board, short route | Ice ledges, pines | ck-l6 stage 1 (`tasks-frost.ts:57`) |
| 2 | Route through snow | Pines | ck-l6 stage 2 |
| 3 | Ice blocks | Ice ledges | ck-l6 stage 3 |
| 4 | **Repeat-N loop introduced** (yellow block) | Ice, hut | ck-l6 stage 4 |
| 5 | Loop with more steps | Ice, hut, red fence | ck-l6 stage 5 |
| 6 | Loop plus ice | Ice tile | ck-l6 stage 6 |
| 7 | Sword-break dialog | Ice, tower | ck-l6 stage 7 |
| 8 | Loop with sword | Ice | ck-l6 stage 8 |
| 9 | Larger board | Rocks, ice | ck-l6 stage 9 |
| 10 | Nested-looking route | Rocks, ice | ck-l6 stage 10 |
| 11 | Larger route | Rocks, ice | ck-l6 stage 11 |
| 12 | **NOT CAPTURED** | — | ck-l6 stage 12 |

**Verdict:** frost environment exists, but the loop-block presentation and sword-break visual language are not our repeat controls + ice. Ice artwork reads as a cyan tile.

## World 7 — gothic castle (12/12, stage 1 blank)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | **NOT INSPECTED — blank capture** | — | ck-l7 stage 1 (`tasks-castle.ts:36`) |
| 2 | Castle interior; keys on the route | Key, shields, banners | ck-l7 stage 2 |
| 3 | Key pickup | Table, key | ck-l7 stage 3 |
| 4 | Keys across a corridor | Key | ck-l7 stage 4 |
| 5 | Row of keys | Keys | ck-l7 stage 5 |
| 6 | Locks introduced | Keyholes | ck-l7 stage 6 |
| 7 | Multiple keys then locks | Keys, keyholes, chandelier | ck-l7 stage 7 |
| 8 | Chandelier; locks below | Keys, keyholes | ck-l7 stage 8 |
| 9 | Sparse key route | Keys, flag | ck-l7 stage 9 |
| 10 | Wide route | Keys | ck-l7 stage 10 |
| 11 | Very wide route | Keys, keyholes | ck-l7 stage 11 |
| 12 | Dense key/lock puzzle | Keys, keyholes, chandelier | ck-l7 stage 12 |

**Verdict:** mechanic match (keys/locks) is plausible, but our castle art and the reference’s blue gothic interior differ completely.

## World 8 — final tower (12/12)

| Stage | Observed mechanic / new idea | Props / obstacles | Current-build equivalent |
|---|---|---|---|
| 1 | Lava-red tower; short route | Lava pools | ck-l8 stage 1 (`tasks-dragon.ts:37`) |
| 2 | Route with dark pits | Pits | ck-l8 stage 2 |
| 3 | Pits plus green gems | Pits, gems | ck-l8 stage 3 |
| 4 | Gems and pits | Gems, pits | ck-l8 stage 4 |
| 5 | Wide gem field | Gems, pits, lava | ck-l8 stage 5 |
| 6 | Gem maze | Gems | ck-l8 stage 6 |
| 7 | Dragon/insect creature introduced | Large creature | ck-l8 stage 7 |
| 8 | Creature beside the route | Creature, gems | ck-l8 stage 8 |
| 9 | Wide board with creature | Creature, gems | ck-l8 stage 9 |
| 10 | Creature in the path | Creature, gems, lava | ck-l8 stage 10 |
| 11 | Large creature on a wide board | Creature | ck-l8 stage 11 |
| 12 | Finale with creature | Dragon-like creature | ck-l8 stage 12 |

**Verdict:** our dragon art and finale exist as lesson art, but the reference is a red lava tower with a large insect/dragon creature; the scene language and finale presentation need replacement.

## Cross-world observations

- Reference boards use square tiles on a hex-ish grid with painted backgrounds, not our rectangular desert board.
- Reference action buttons change colour/shape per world (lightning pink, torch red, `@` grey).
- Every board shows completed-map markers and a trophy; progression is visible outside the lesson.
- The reference is 2D illustrated, while the Owner requires a **live 3D** product; this plan adapts mechanics and story, not the 2D presentation.

## Not inspected

- All 12 stages of the duplicate `world_1` folder (known duplicate).
- W2 stages 11–12, W5 stage 12, W6 stage 12 (no capture exists).
- W2 stage 1 and W7 stage 1 (captures blank).
- Continuous playback of the three videos (sampled frames only — see asset matrix).
- Exact UI copy in the reference (not transcribed).
