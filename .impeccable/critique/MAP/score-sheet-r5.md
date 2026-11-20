# MAP · course maps + kit MAP-a..f · builder self-score, round 5 (Claude, 2026-11-20 06:20)

Answers Relief REVIEW 20 Nov 03:57 (MAP 261a6f0c, NEEDS WORK 1: the 375 sea with seven courses, sign 3 "HKICO Scratch"
on sign 1 "HKICO Python"). Supersedes `score-sheet-r3.md`. All pictures captured on the final build (after the last code
change), signed in read-only as demo.student.ready (seven courses incl. the Set 6/7 HKICO course); every write held 204,
`blocked` empty in every facts file (no write was tried). App = `vite preview` of this worktree on 5193; kit = vite dev 5194.

Pass marks: `docs/plan/pictures/mock/hk-map.png` (HKICO desert) and `docs/plan/pictures/built/s-courses-sea-old.png` (sea);
no phone or dark mock exists.

## What changed this round
1. Phone room: a fit map under 400 px wide reads its hint out but does not draw it (map.css container rule); the
   course-map page heading has no extra top margin on phones (student.css); at 360-374 the top bar keeps ?, language and
   Sign out on one row (platform-shell.css; at 360 Sign out wrapped to a second row, a 121 px bar). Sea stage at 360:
   191 -> 331 px EN; 375: 258 -> 343 px EN.
2. shortStops (packages/ui map.tsx): signs keep 6 px under the stage's top edge (the circled ring was cut at 390); a last
   repack from an empty stage when sign-by-sign placing still leaves two signs meeting (360 TH desert: circled + current met);
   a far slot clear of islands no longer beats a near slot that only covers part of a neighbouring island (768 EN sea:
   "HKICO Blockly" had dropped 410 px to the stage foot; now 86 px under its island). Tests: map.test.ts 46/46 (+3).

## Measured (capture/shots/facts-<size>-<lang>-r5.json, kit-facts-*-r5.json)
App, both maps, every size 360/375/390/768/1366/1440/1920/2560/3840@200 + dark 1440/390, TH+EN (44 views): sign overlaps 0,
clipped 0, page overflow 0, under-48 0, text under 14 px 0, Set off in view on open everywhere.
Pins on the sea, as measured (never HKICO, never circled/current; number + lock; card row has number + name):
- 360 EN: 6 · 360 TH: 5, 6 · 375 EN: none · 375 TH: 5, 6, 7 · 390 EN: 6 · 390 TH: 5, 6 · 390 dark: as light.
- No pins at 768 and wider, none on the HKICO desert anywhere.
Kit (22 views): overlaps 0, overflow 0, under-48 0, small 0, broken images 0, broken words 0, pins 0.

## Score sheet
| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| Sea + desert | 3840x2160 @200% | EN | `docs/plan/pictures/mock/hk-map.png`, `docs/plan/pictures/built/s-courses-sea-old.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-3840x2160z200-r5.png` | As 1920; sea islands small for the stage, sky above them empty. | 91 |
| Sea + desert | 3840x2160 @200% | TH | same | same sheet | As EN. | 91 |
| Sea + desert | 2560x1440 | EN | same | `.../shots/sheet-app-2560x1440-r5.png` | Map, bar and full card row on one screen; islands small, much empty sea/sand above. | 90 |
| Sea + desert | 2560x1440 | TH | same | same sheet | As EN. | 90 |
| Sea + desert | 1920x1080 | EN | same | `.../shots/sheet-app-1920x1080-r5.png` | Desert close to the mock (5 places, topic + count, Set off bar, card row peeks). Top third of the stage empty. | 92 |
| Sea + desert | 1920x1080 | TH | same | same sheet | As EN; Thai signs whole. | 92 |
| Sea + desert | 1440x900 | EN | same | `.../shots/sheet-app-1440x900-r5.png` | Seven named sea signs with counts; locked ones washed out by design. | 91 |
| Sea + desert | 1440x900 | TH | same | same sheet | As EN. | 91 |
| Sea + desert | 1440x900 dark | EN | same | `.../shots/sheet-app-1440x900d-r5.png` | No dark mock; desert stays light sand, dark signs read. | 90 |
| Sea + desert | 1440x900 dark | TH | same | same sheet | As EN. | 90 |
| Sea + desert | 1366x768 | EN | same | `.../shots/sheet-app-1366x768-r5.png` | Map and Set off in view on open; card row below the fold. | 91 |
| Sea + desert | 1366x768 | TH | same | same sheet | As EN. | 91 |
| Sea + desert | 768x1024 | EN | same | `.../shots/sheet-app-768x1024-r5.png` | Every sign named; HKICO Blockly sits one row under its island (no post when moved). | 90 |
| Sea + desert | 768x1024 | TH | same | same sheet | Every sign named, near its island. | 91 |
| Sea + desert | 390x844 | EN | same | `.../shots/sheet-app-390x844-r5.png` | Hint line not drawn (read out). Sea: POSN code tracing is pin 6; HKICO Blockly stands at the stage foot, far from its island (no post); signs cover island edges. Desert fine. | 90 |
| Sea + desert | 390x844 | TH | same | same sheet | Pins 5, 6; every HKICO sign named near its island. | 91 |
| Sea + desert | 390x844 dark | EN | same | `.../shots/sheet-app-390x844d-r5.png` | As light 390 EN (Blockly at the foot). | 90 |
| Sea + desert | 390x844 dark | TH | same | same sheet | As light 390 TH. | 91 |
| Sea + desert | 375x812 | EN | same | `.../shots/sheet-app-375x812-r5.png` | The 03:57 defect is gone: HKICO Python, Blockly, Scratch whole and apart; no pins, POSN names shown. Signs cover parts of islands. | 90 |
| Sea + desert | 375x812 | TH | same | same sheet | Pins 5, 6, 7 (POSN x2, Luau); HKICO names whole. | 90 |
| Sea + desert | 360x800 | EN | same | `.../shots/sheet-app-360x800-r5.png` | Pin 6; HKICO names whole; dense, signs over island edges. | 90 |
| Sea + desert | 360x800 | TH | same | same sheet | Pins 5, 6; desert five named signs apart (was circled on current). | 90 |
| Kit MAP-a..f | 3840 @200% / 2560 / 1920 / 1440 / 1366 + 1440 dark | EN+TH | `docs/plan/pictures/mock/hk-map.png` | `.../shots/sheet-kit-<size>-<lang>-r5.png` (1440 EN opened full size; the rest opened in `montage-kit-wide-r5.png`) | Unchanged from r3: pieces whole, card row peeks, dots walked vs ahead differ. | 91 |
| Kit MAP-a..f | 768 / 390 / 375 / 360 + 390 dark | EN+TH | `docs/plan/pictures/mock/hk-map.png` | `.../shots/sheet-kit-<size>-<lang>-r5.png` (375 TH full size; the rest in `montage-kit-phone-r5.png`) | Short signs keep names; bar stacks Set off first; kit frames are wider than 400 so their hint still shows. | 91 |

Every view >= 90, no averaging. Lowest 90 (phones, dark, 2560 empty sky, 768/390 EN Blockly moved).

## Look change (Old | New)
- Phones (map under 400 px): the map's hint line is not drawn (screen readers still read it); page heading 24 px higher.
- 360-374 top bar: ?, language and Sign out on one row (Sign out had wrapped under the language at 360).
- Phone sea: pins as listed above; a sign with no room by its island may stand elsewhere on the stage without a post.

## Not checked
Motion clips, FPS, real phone GPU, keyboard after the card row scroll, other courses' own maps (unit-tested only). Blender:
no new art. Craft: none.
