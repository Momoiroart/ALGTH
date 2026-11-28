# Impeccable Assessment A, r15: Learn pages (/learn lobby, /learn/courses sea map)

Code head under review: `dbdd3eeb` (Coding Knight learner). Reviewer: Assessment A. The review was read-only. Skills loaded: impeccable (critique) and ui-ux-pro-max (checklist sections 1-9).
Design system: `design.md` "Lantern Isles".

## Pictures opened (all opened personally)

Target: `C:/prototype1/docs/plan/pictures/built/s-courses-sea-old.png`

Sheets (all 20; each is 2x2 EN light | EN dark / TH light | TH dark), under `.scratch/part2-capture-r15/sheets/`:
- courses-2560x1440, courses-1920x1080, courses-1440x900, courses-1366x768, courses-768x1024, courses-390x844, courses-375x812, courses-1440x900-lite, courses-390x844-lite, courses-tv3840x2160
- lobby-2560x1440, lobby-1920x1080, lobby-1440x900, lobby-1366x768, lobby-768x1024, lobby-390x844, lobby-375x812, lobby-1440x900-lite, lobby-390x844-lite, lobby-tv3840x2160

Full-size captures, under `.impeccable/critique/learn/part2-final/captures-r15/`:
- courses-768x1024-en-light.png
- courses-1440x900-en-light.png
- lobby-390x844-th-light.png
- lobby-1440x900-th-dark-lite.png
- lobby-tv3840x2160-en-light.png

## r14 open list: status

| # | Item | Status | Picture |
|---|------|--------|---------|
| 1 | 768 EN "You are here" on the row "3" badge | CLOSED (now beside the badge, about 5 px gap; tight but no longer on top, see F7) | captures-r15/courses-768x1024-en-light.png |
| 2 | Lite dark lobby lantern drawn as a hard navy band | CLOSED (framed gold-edged window, matches Lite light) | captures-r15/lobby-1440x900-th-dark-lite.png; sheets/lobby-1440x900-lite.png |
| 3 | "Test Garden" test name on the lobby | CLOSED (now "Lantern Garden"; that chip is untranslated on TH pages, see F3) | sheets/lobby-1920x1080.png |
| 4 | Sea reads empty, one island (taste) | STILL OPEN | sheets/courses-1920x1080.png, courses-1440x900-lite.png |
| 5 | Thai "วันนี้" touching its ring | CLOSED (about 6 px clear at 390) | captures-r15/lobby-390x844-th-light.png |
| 6 | Narrow-chart sign on the lantern top | CLOSED (not present at any map size) | sheets/courses-*.png (all 10) |
| 7 | Phone Side quests count dot outside the pill / EN greeting on two lines at 768 and phone (taste) | STILL OPEN (both parts) | sheets/lobby-390x844.png, lobby-375x812.png, lobby-768x1024.png |
| 8 | Aged-paper edge not visible | CLOSED (faint corner darkening is visible; low contrast but present) | captures-r15/courses-1440x900-en-light.png |

## Frozen finding list (complete)

| ID | Tag | Sev | Finding | Pictures |
|----|-----|-----|---------|----------|
| F1 | REGRESSION | P2 | At 768, the "Coding Knight · 0 of 12 done" callout sits on top of the column badges C and D, so the grid headers disappear. | captures-r15/courses-768x1024-en-light.png; sheets/courses-768x1024.png (all 4 quadrants) |
| F2 | REGRESSION | P2 | In Lite, the lobby discovery bubble ("Your first discovery is waiting!" / "การค้นพบแรกรออยู่!") runs over the left gold frame of the lantern window. In dark Lite the bubble is dark-on-dark with weak edges. | captures-r15/lobby-1440x900-th-dark-lite.png; sheets/lobby-1440x900-lite.png |
| F3 | MOCK-MISMATCH | P2 | The "Lantern Garden" place chip stays in English on every TH lobby view, which breaks the TH/EN i18n rule. | sheets/lobby-1920x1080.png, lobby-1440x900.png, lobby-768x1024.png, lobby-390x844.png (TH quadrants) |
| F4 | TASTE | P2 | The sea reads empty: one island plus small sandbars, against the target's many inked islands and its desert corner. It is data-driven (one course), but decorative islands are missing. (r14 #4) | target s-courses-sea-old.png vs sheets/courses-1920x1080.png, courses-1440x900.png |
| F5 | TASTE | P2 | Map at 2560: the map card ends about half-way down and the lower ~50% of the viewport is blank. | sheets/courses-2560x1440.png |
| F6 | TASTE | P2 | Map Lite at 1440: the island is small and sits low (rows 3-4), so the top ~60% of the chart is empty water. It reads emptier than the full map. | sheets/courses-1440x900-lite.png |
| F7 | TASTE | P3 | At 768, the "You are here" pill is about 5 px from the row-3 badge, which looks crowded (r14 #1 is fixed, but the spacing is still tight). | captures-r15/courses-768x1024-en-light.png |
| F8 | TASTE | P3 | On phone (390/375, TH and EN), the Side quests count dot sits on the pill's top-right border, half outside it. (r14 #7a) | sheets/lobby-390x844.png, lobby-375x812.png, lobby-390x844-lite.png |
| F9 | TASTE | P3 | The EN greeting "Hello, CK / Learner" wraps to two lines at 768 and on phone; the TH greeting also wraps on phone. (r14 #7b) | sheets/lobby-768x1024.png, lobby-390x844.png, lobby-375x812.png |
| F10 | REGRESSION | P3 | At 768 and on phone, the arrow-key and reset map buttons are hidden, so 768 has only Move/Turn and phone has no map controls. A tablet with a keyboard has no non-drag pan option (WCAG 2.2 dragging alternative). | sheets/courses-768x1024.png, courses-390x844.png |
| F11 | TASTE | P3 | On phone, the map's Continue / Open course buttons lose their play and arrow icons that desktop and 768 show (inconsistent). | sheets/courses-390x844.png vs courses-768x1024.png |
| F12 | TASTE | P3 | Lobby at 1366: the discovery bubble butts against the lantern art's left side. | sheets/lobby-1366x768.png |
| F13 | TASTE | P3 | Lobby at 2560: "My courses" is one small card in a full-width panel, leaving a large empty band. | sheets/lobby-2560x1440.png |
| F14 | TASTE | P3 | Lobby on TV: the meta text ("Coding Knight · Module 1", "200 XP to Level 2") is small for viewing across a classroom. | captures-r15/lobby-tv3840x2160-en-light.png |

Tag counts: REGRESSION 3 (F1, F2, F10), MOCK-MISMATCH 1 (F3), TASTE 10 (F4-F9, F11-F14).
Severity counts: P0 0, P1 0, P2 6, P3 8.

## Scores (0-100 per group, no averaging; pass mark 90)

| Group | Score | Points lost to |
|-------|-------|----------------|
| Map desktop (2560/1920/1440/1366) | 88 | F4 -5, F5 -5, aged edge faint -2 |
| Map tablet 768 | 84 | F1 -6, F4 -4, F7 -3, F10 -3 |
| Map phone 390/375 | 90 | F4 -4, F10 -3, F11 -3 |
| Map Lite | 86 | F6 -6, F4 -5, aged edge faint -3 |
| Map TV | 91 | F4 -5, small control text -4 |
| Lobby desktop | 90 | F3 -4, F12 -3, F13 -3 |
| Lobby tablet 768 | 89 | F3 -4, F9 -4, hero below fold -3 |
| Lobby phone 390/375 | 88 | F3 -4, F8 -4, F9 -4 |
| Lobby Lite | 86 | F2 -6, F3 -4, F8 -4 (phone Lite) |
| Lobby TV | 91 | F3 -4, F14 -5 |

Groups under 90: map desktop, map tablet, map Lite, lobby tablet, lobby phone, lobby Lite.

## Top fixes
1. F1: move or flip the course callout at 768 so it clears the column badges C and D.
2. F2: in Lite, put the discovery bubble outside the window frame, and give it a light surface and a border in dark mode.
3. F3: add a TH string for "Lantern Garden".
4. F4/F6: add decorative inked islands to the sea, and centre and enlarge the island in Lite.
5. F5: let the map fill more height at 2560, or cap the page height.
6. F8/F9: put the phone count dot inside the pill, and fit the greeting on one line (smaller size or the name on its own line by design).
