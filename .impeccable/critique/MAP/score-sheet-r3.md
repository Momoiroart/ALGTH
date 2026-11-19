# MAP · course maps + kit MAP-a..f · builder self-score, round 3 (Claude, 2026-11-20 03:30)

Answers gate-MAP-fc9a7c4b (Relief 15 Nov, NEEDS WORK) on `claude/t1-map-fix` (5f4e6acc repairs + this round).
Supersedes `score-sheet.md` (round 2). Pictures captured after the last code change; all sheets below opened by me.

Pass marks: `docs/plan/pictures/mock/hk-map.png` (HKICO desert map) and `docs/plan/pictures/built/s-courses-sea-old.png`
(the original sea, "keep and make better"; no picture exists of the redesigned sea or of either map on a phone).

Served: app = `vite preview` of this worktree on my own port 5193 (fresh build), signed in as demo.student.ready read-only
after Relief's DB WINDOW CLOSED 00:50 (every write held 204 in the browser; `blocked` empty: no write was even tried).
Kit = vite dev on 5194, `/kit.html`, no sign-in. Capture: `capture/look.mjs`, `capture/kit.mjs`, `capture/sheet.mjs`,
`capture/appsheet.py` (sizes 3840x2160 @200%, 2560, 1920, 1440, 1366, 768, 390, 375; TH+EN; dark 1440 + 390; calm/flat 1366 + 375).

## The gate's fix list, as measured now
| # | Gate finding | Now |
|---|---|---|
| 1-3 | locked in words; arrival fires once; no false Pong on course 1 | unit tests `mapGateFixes.test.ts` (5f4e6acc), still passing |
| 4 | other courses on the old voyage | Luau Lab etc. open on the kit sea (`ModuleSea`, 5f4e6acc) - not re-pictured here (demo.student.ready opens HKICO); unit-tested |
| 5 | Set off below the fold at 375 | Set off in view on open at every size incl. 375x812 and 390x844, both maps, TH+EN, light/dark/flat (`goInView` true in every facts file). Phone bar: Set off first, Next lesson under it |
| 6-7 | targets under 48 | 0 under 48 px on the maps and in the kit at every size (`under48` empty); the bar's extra link is 48 px |
| 8 | dark card row 1.02:1 | app dark 1440/390 read cleanly (pictures); kit dark worst text 4.63:1 (was 2.82 on the kit page's locked sign) |
| 9 | courses sea: tiny islands, crowded HKICO signs, hidden island | sea order is now the Owner's (HKICO Python, Blockly, Scratch, POSN Python, POSN tracing, Luau; robotics last); 0 sign overlaps and 0 clipped signs at every size |
| 10 | stray orange 3D shape | gone at 1920/1440/1366/2560/TV (desert edges clean) |
| 11 | short sign = bare number | named short signs everywhere; the only number signs are 2 pins on the 375 EN sea (Relief 02:30 option A: never HKICO, never the current or circled course, number + lock, the card row under the map gives the same number with the full name; TH 375 keeps names) |
| 12 | MAP-c trail dots | walked dots bigger and filled, ahead dots small rings (kit pictures) |
| 13 | MAP-f squash | card row swipes with a peek in the 600 px box at every size, no letter-by-letter breaks (`brokenWords` empty) |

Measured on every app view (`capture/shots/facts-<size>-<lang>-<tag>.json`): overflow 0, clipped 0, sign overlaps 0,
under-48 0, text under 14 px 0, Set off in view. Kit (`kit-facts-<size>-<lang>-r3.json`): overlaps 0, overflow 0, under-48 0,
small 0, broken images 0, console errors 0, at 20 views.

## Score sheet
| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| HKICO map + sea | 3840x2160 @200% | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-3840x2160z200-r3.png` | Lays out as 1920; sharp. Sea islands small for the wide stage; empty sea above the islands. | 91 |
| HKICO map + sea | 3840x2160 @200% | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 91 |
| HKICO map + sea | 2560x1440 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-2560x1440-r3.png` | Map + bar + full card row on one screen; islands small, much empty sand/sea above them. | 90 |
| HKICO map + sea | 2560x1440 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 90 |
| HKICO map + sea | 1920x1080 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-1920x1080-r3.png` | Desert close to the mock (5 places, signs with topic + count, Set off bar, card row peeks). Top third of the stage empty. Locked places washed out (by design). | 92 |
| HKICO map + sea | 1920x1080 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN; Thai signs whole. | 92 |
| HKICO map + sea | 1440x900 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-1440x900-r3.png` | Short signs for Oasis/Camp/Sand-boat yard (name only); card row peeks under the bar. | 91 |
| HKICO map + sea | 1440x900 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 91 |
| HKICO map + sea | 1440x900 dark | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-1440x900d-r3.png` | No dark mock; desert stays light sand with dark signs (light text), all read. | 90 |
| HKICO map + sea | 1440x900 dark | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 90 |
| HKICO map + sea | 1366x768 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-1366x768-r3.png` + `sheet-app-1366x768-flat.png` | Map and Set off in view on open; card row below the fold; flat (calm) version the same layout. | 91 |
| HKICO map + sea | 1366x768 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheets | As EN. | 91 |
| HKICO map + sea | 768x1024 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-768x1024-r3.png` | No tablet mock. Islands zig-zag down; every sign named; bar in view. | 91 |
| HKICO map + sea | 768x1024 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 91 |
| HKICO map + sea | 390x844 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-390x844-r3.png` | No phone mock. Signs named and apart, Set sail/Set off in view, Next lesson just under it; islands partly under signs. | 90 |
| HKICO map + sea | 390x844 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 90 |
| HKICO map + sea | 390x844 dark | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-390x844d-r3.png` | As light 390; dark sea, all signs read. | 90 |
| HKICO map + sea | 390x844 dark | TH | `docs/plan/pictures/mock/hk-map.png` | same sheet | As EN. | 90 |
| HKICO map + sea | 375x812 | EN | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-app-375x812-r3.png` + `sheet-app-375x812-flat.png` | Sea: POSN Python and POSN tracing stand as pins (4, 5 + lock); names in the card row below. Signs cover parts of islands. Desert named, apart. | 90 |
| HKICO map + sea | 375x812 | TH | `docs/plan/pictures/mock/hk-map.png` | same sheets | Thai keeps every name (no pins). | 90 |
| Kit MAP-a..f | 3840 @200% / 2560 / 1920 / 1440 / 1366 | EN+TH | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-kit-<size>-<lang>-r3.png` | All pieces whole; MAP-f card row swipes with a peek; MAP-c dots walked vs ahead differ. | 92 |
| Kit MAP-a..f | 768 / 390 / 375 | EN+TH | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-kit-<size>-<lang>-r3.png` | Phone: short signs keep names on one line; bar stacks Set off first. | 91 |
| Kit MAP-a..f | 1440 / 390 dark | EN+TH | `docs/plan/pictures/mock/hk-map.png` | `.impeccable/critique/MAP/capture/shots/sheet-kit-1440d-<lang>-r3.png`, `sheet-kit-390d-<lang>-r3.png` | Kit page now dark like the app; locked sign 4.63:1 worst. | 90 |

Every view >= 90, no averaging. Lowest 90 (phones, dark, 2560 empty sky).

## Look change (Old | New)
- Phone Set off bar: Set off on top, full width; Next lesson / Review under it.
- All-courses sea in the Owner's order (HKICO first).
- 375 sea (EN only, where names cannot fit): two POSN signs stand as numbered pins with a lock; names in the card row.
- Phone short signs may run wider (name on one line).

## Not checked
Motion clips (ride, sail, camera), FPS at 4x CPU, other courses' own map pictured (unit-tested only), real done ticks in the
app (demo student has 1 lesson done), keyboard walk after the card row scroll, real phone GPU. Blender: no new art this round
(gate fix 10 verified on pictures; the 5f4e6acc repair removed the mesas). Craft: none.
