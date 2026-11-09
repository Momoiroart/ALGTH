# HKICO lesson games: one existing game in every Blockly and Python lesson (Q7 re-plan)

Claude, 10 Nov 2026, branch `claude/sleep1109-games` (from `a441612c`: C9 desert cards, C9b desert words, n1, C9c).

## What the Owner asked

Roadmap Q7 (Relief OWNER APPROVAL, TEAM_CHAT 00:14): "B A game for every lesson before publish", with the note
"Use Exist game for now. like Wun or desert Expidition." This replaces "story card now, games later". The 37 desert
story cards (C9) stay; the game is added to them. New rule (00:22): every look change gets an Old|New switch in Relief's
gate deck, and every HANDOFF lists each changed part in EN+TH and what it replaces.

## The choice: Pong's desert trail, on the desert stage we already have

Every HKICO Blockly and Python lesson gets **Pong's desert trail**: the existing 3D desert stage (`blocks/Stage3D.tsx`,
`blocks/desert3d.ts`, `pong.glb`, `desert.glb`) in a new **trail mode**. No new 3D art, no new engine.

Why the desert and not Wun's meadow:

- The C9 story cards are all desert places with Pong (camp, supply tent, oasis, Nana's workshop, sand-boat yard). Wun's
  meadow next to a desert card tells two stories on one screen.
- The desert stage already has the parts of a game: a goal, a walk with footprints, a wrong-stop state, a sandstorm,
  the place that appears when Pong arrives, and Pong's cheer. Wun's meadow has moods and a cheer, but no goal and no
  progress, so it would need more new work to become a game.
- Q5 says all HKICO Scratch games become Pong desert expeditions after tonight; the same stage in Blockly and Python
  keeps the course as one world.
- The Owner can still keep Wun: Relief's gate deck shows Old (Wun's meadow) | New (Pong's trail) for the scene.

POSN lessons keep Wun's meadow. Nothing changes for them.

## How the game plays (every lesson)

| Moment | What the pupil does | What the game shows |
|---|---|---|
| Lesson opens | reads the card | Pong stands at the trail start; the lesson's place (camp, tent, oasis, Nana, yard) waits at the far end under a light sandstorm; one footprint dot per step on the trail |
| A step is right (Check, or Run on a code step) | answers / runs the code | Pong walks one leg; the leg's footprints stay; Party paper as today |
| Not yet | a wrong try | a short sand gust; Pong stays and looks at the trail; no red cross (the cross means "wrong stop" in Scratch only) |
| Show me how | asks for the answer | Pong walks the leg but its footprints are pale (shown, not earned), the same as the step bar's shown mark |
| A code step's Run / "See it run" replay | runs the code | Pong acts each line over the stage (SceneBeat: a box for a variable, a check sign, a lap for a round, a speech bubble for a print, a stumble for an error), as Wun does today |
| Last step done | finishes the lesson | Pong reaches the place; the storm clears from it; the place appears (the oasis grows, the camp lantern lights, Nana waves); Pong cheers |
| Coming back later | reopens a done lesson | Pong already at the place; trail walked; no replayed cheer |

Rules the game keeps:

- **The checker decides.** The trail moves only from the saved step results (right / shown) and the verdict the checker
  gave. The game never reads keys or hashes and never changes a grade.
- **No answer leak.** The game shows progress only: no option, value or line is lit before the pupil answers.
- **No fake win.** Pong reaches the place only when the lesson is complete. Shown legs stay pale.
- **Reduced motion:** Pong is placed at the end of each leg without walking, the storm is off, and the place appears at
  once (`desert3d.ts` already has `reduced`). The same facts are on screen.
- **Lite / no WebGL / phone code steps:** a flat trail, a sand band with the footprint dots, the place icon at the end and
  a Pong still. The still is rendered once from `pong.glb` in Blender (Blender MCP, the Owner's main 3D tool); no Meshy.
- **Screen readers:** the scene stays `aria-hidden`; one short live line says "Pong walked leg 3 of 7 toward the camp" /
  "ป๋องเดินช่วงที่ 3 จาก 7 ไปยังแคมป์".
- **Phone:** the compact stage (`compact`) at the card's width, capped height; a code step on a phone keeps the flat
  badge (today's rule), now Pong's.

## Each lesson: the game and what the pupil does

Place = where the trail ends (C9 card place). Beats = what Pong acts on the code and replay steps.
Each row names the lesson's real topic (its title) and the story header it keeps (C9b, 2f53e7d3).

| Lesson (topic) | Place | What the pupil does in the game |
|---|---|---|
| bl1-l1 Variables: set, change and print | oasis | each right step walks Pong one leg from camp toward the oasis; Run on a block step makes Pong carry the variable as a box and say what `print` shows (var + print beats) |
| bl1-l2 Math blocks | oasis | legs to the oasis; each math block's result lands in Pong's box (var beat) |
| bl1-l3 Text blocks | oasis | legs to the oasis; joined text is Pong's speech bubble on the trail (print beat) |
| bl1-l4 Compare, logic and if | oasis | legs to the oasis; a compare or `if` is Pong checking the sky, yes or no (test beat); a wrong try is a gust |
| py1-l1 Division, remainder and power | camp | legs to camp; `//`, `%` and `**` results land in Pong's box (var beat) |
| py1-l2 True, False and comparisons | camp | legs to camp; each comparison is Pong's yes/no check (test beat); arriving lights the camp lantern |
| py1-l3 Binary, hex and bit operators | camp | legs to camp; a bit result lands in Pong's box and `print` says it (var + print beats) |
| py1-l4 Text: join, repeat and input | camp | legs to camp; joined or repeated text is Pong's speech bubble (print beat) |
| py1-l5 Indexing and slicing | camp | legs to camp; a slice lands in Pong's box and `print` says it (var + print beats) |
| py1-final Module 1 challenge | camp | one leg per question; arriving ends exam day |
| py2-l1 Lists: positions, slices and methods | supply tent | legs to the tent; the list is a box Pong carries, changed by each method (var beat) |
| py2-l2 List traps: same list, sort and sorted | supply tent | legs to the tent; two names, one list: one box changes for both (var beat) |
| py2-l3 Tuples and sets | supply tent | legs to the tent; a set's result lands in Pong's box (var beat); prints are Pong's calls |
| py2-l4 Dictionaries | supply tent | legs to the tent; each key lookup is a labelled box Pong opens (var + print beats) |
| py2-final Module 2 challenge | supply tent | one leg per question |
| py3-l1 for loops and range | oasis | legs to the oasis; each round of the loop is a lap Pong walks (round beat) |
| py3-l2 while loops and running totals | oasis | legs to the oasis; laps until the check says stop, the total in Pong's box (round + test + var beats) |
| py3-l3 break and continue | oasis | legs to the oasis; `break` stops the laps, `continue` skips one (round + test beats) |
| py3-l4 Loops with else | oasis | legs to the oasis; laps, then the `else` line is said only when no `break` came (round + print beats) |
| py3-l5 Nested loops | oasis | legs to the oasis; laps inside laps, both counts shown (round beat) |
| py3-final Module 3 challenge | oasis | one leg per question |
| py4-l1 def, calling and return | Nana | legs to Nana; a call is Pong handing Nana a card, the return comes back in the box (var + print beats) |
| py4-l2 Default and keyword arguments, several return values | Nana | legs to Nana; the values a call gets land in boxes (var beat) |
| py4-l3 Scope and changing a list | Nana | legs to Nana; a list changed inside a function is the same box outside (var beat) |
| py4-l4 lambda, map, filter and sorted | Nana | legs to Nana; the new list lands in Pong's box (var + print beats) |
| py4-l5 Recursion | Nana | legs to Nana; each call is a round inside a round (round beat) |
| py4-final Module 4 challenge | Nana | one leg per question |
| py5-l1 class, __init__ and attributes | yard (Nana + tent until the island build) | legs to the yard; a new object is a new box with its labels (var beat) |
| py5-l2 Methods and objects in a list | yard | legs to the yard; a list of objects is a row of boxes; a method call is Pong's call (var + print beats) |
| py5-l3 Class attributes and instance attributes | yard | legs to the yard; the class attribute is one shared box (var beat) |
| py5-l4 __str__, comparing objects, special methods | yard | legs to the yard; `print(obj)` is Pong's speech bubble; a compare is a yes/no check (print + test beats) |
| py5-l5 Inheritance and super() | yard | legs to the yard; the child object's box carries the parent's labels too (var beat) |
| py5-final Module 5 challenge | yard | one leg per question |

HKICO Scratch (sc1-l1..l4) keeps its own 3D desert expedition stage; this plan does not change it.

The beats are today's SceneBeat kinds (var, test, round, print, error, idle) moved onto the desert. They act what the
code really did on that run (from the runner's steps), never a scripted show.

Gap, said plainly: there is no sand-boat model yet. The py5 trail ends at Nana and the tent with the place name on the
card; the boat yard model comes with the island build after publish (Q6: rename with the island build).

## Build order: six gated parts

Each part is one commit (or a short chain) with its own HANDOFF and Relief gate. The next part starts after the gate,
or in parallel only when it touches other files.

| Part | What | Files (main) | Gate shows |
|---|---|---|---|
| **G1** Trail engine + bl1-l1 pilot | `trekState(steps, results)` in new `pysteps/trek.ts` (legs, walked, shown, arrived; pure, unit-tested); a `game: 'trail'` field and the place on each HKICO lesson in the registry (`islands-hkico.ts`); a `trek` prop on `blocks/Stage3D.tsx` that turns trail mode on in `desert3d.ts` (hides the ruler, the coordinate lines, Nana's x-line and the cross; lays the footprint dots; walks Pong one leg; clears the place on arrival); the flat fallback (sand band, dots, place icon, Pong still from Blender); the live line; only bl1-l1 switched on | `pysteps/trek.ts` (+test), `islands-hkico.ts`, `blocks/Stage3D.tsx`, `blocks/desert3d.ts`, `PyStepsPlayer.tsx` (the scene slot only), one CSS file | bl1-l1 EN/TH at 1440, 1024, 390: open, right, not yet, shown, done, reopen; reduced motion; Lite |
| **G2** Beats on the desert | today's SceneBeat kinds (var, test, round, print, error, idle) acted by Pong at desert anchors, from the runner's real steps | `blocks/desert3d.ts`, the beat adapter | bl1-l1 code step Run and replay, one beat of each kind |
| **G3** Blockly | trail on bl1-l2..l4 | registry entries only (+ tests) | 3 lessons, open / right / done |
| **G4** Python modules 1 + 2 | trail on py1-l1..final, py2-l1..final | registry + places (camp, supply tent) | 12 lessons, sample of 4 deep |
| **G5** Python module 3 | trail on py3-l1..final | registry + place (oasis) | 6 lessons, sample of 2 deep |
| **G6** Python modules 4 + 5 | trail on py4-l1..final, py5-l1..final | registry + places (Nana, yard stand-in) | 12 lessons, sample of 4 deep |

Not in these parts: no new 3D model (the Pong still is a render of `pong.glb`); no Meshy; no change to grading,
keys, hashes, the checker, lesson words or POSN lessons; GPT's 2D SpriteStage is not touched.

## Checks

- Builder (Claude): `npx vitest run --maxWorkers=1` (posn), `npx tsc --noEmit -p .`, `pnpm build` with the placeholder
  env, `git diff --check`. New unit tests: `trekState` (legs from steps, a shown step stays pale, arrival only when all
  steps are right or shown and the lesson is complete, reopen state), the registry (every HKICO Blockly and Python
  lesson has `game: 'trail'` and a place; POSN lessons have none), the live line EN/TH.
- Relief (gate): Playwright on each part's lessons in EN/TH at PC/tablet/phone, reduced motion, Lite/no WebGL, the
  Old|New switch per changed part, and the design gate (UI/UX Pro Max + Impeccable) against the C1 desert stage.

## Estimate

About 22–26 hours of build in all: G1 about 8–10 h (engine, fallback, Blender still), G2 about 5–6 h, G3 about 2 h,
G4 to G6 about 2–3 h each, plus fixes from the gates.

## Look change (for every part)

- Lesson scene / ฉากบทเรียน: Pong's desert trail (ป๋องเดินทางในทะเลทราย) replaces Wun's meadow (ทุ่งของวุ้น) on HKICO
  Blockly and Python lessons. Old|New switch per lesson.
- Footprint trail / รอยเท้าบนทางเดิน: new; one dot per step, walked or pale (shown).
- Arrival / ถึงจุดหมาย: the lesson's place appears and Pong cheers; replaces Wun's cheer.
- Flat trail (Lite / no WebGL / phone code step) / ทางเดินแบบภาพแบน: replaces Wun's flat badge.
- Live line / ข้อความสำหรับโปรแกรมอ่านหน้าจอ: new, read out only (no switch).
