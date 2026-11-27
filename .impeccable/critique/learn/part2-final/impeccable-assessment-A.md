# Impeccable critique - Assessment A: Design Review
Surfaces: `/learn` lobby and `/learn/courses` sea map. Worktree `relief-tester`, HEAD d2a3b06c. Date 2026-11-27.
Reviewer: Assessment A helper. I opened the pictures myself. I did not run the detector, edit source or read other reviewers' output.

## Captures opened (all in `.scratch/part2-capture-r2/` unless noted)
1. `docs/plan/pictures/built/s-courses-sea-old.png` (target)
2. lobby-1440x900-en-light.png
3. lobby-1440x900-th-dark.png
4. lobby-1366x768-en-light.png
5. lobby-1366x768-th-light.png
6. lobby-2560x1440-en-light.png
7. lobby-768x1024-en-light.png (**lobby-768x1024-th-light does not exist**, so I used EN)
8. lobby-390x844-en-light.png (**lobby-390x844-th-light does not exist**, so I used EN)
9. lobby-375x812-en-dark.png
10. courses-1440x900-en-light.png
11. courses-1366x768-th-light.png
12. courses-1920x1080-th-dark.png
13. courses-768x1024-en-light.png
14. courses-390x844-en-light.png
15. courses-375x812-en-dark.png (**courses-375x812-th-dark does not exist**, so I used EN dark)

**Missing from the capture set, which blocks the gate on its own:** no `*-lite.png` exists, and there are no TH captures for lobby 768/390/375 or for courses 768/390/375. Rule 11 needs TH and EN at every size, so the lite (calm) path and Thai on phone are **not checked**.

## Design-specificity verdict
The lobby is **specific to this product.** It uses the Lantern Isles palette, a Midnight-to-amethyst hero stage, a glowing lantern prop, a mascot speech bubble and a stepper with island nodes. It would not pass as a generic SaaS dashboard. The upper stats band (XP, week, My world) is the generic part: three bordered cards inside a bordered card.

The courses map is **less specific than the target.** The target (`s-courses-sea-old.png`) is a hand-drawn sepia chart with an A-F / 1-3 grid, dotted sea routes, numbered course plaques with progress text, a compass and a sandbank. The live map is a low-poly 3D sea with stock-looking green disc islands. On desktop it is richer in depth and motion. It has lost the chart grammar: the grid, the routes between courses, several labelled destinations and the "old sea chart" identity. The brief was "keep the original sea, richer". The live map replaces the original sea instead of enriching it. On phone the sea disappears completely: one island floats on a pale gradient.

## Nielsen's 10 heuristics (0-4)
| # | Heuristic | Score | Note |
|---|---|---|---|
| 1 | Visibility of system status | 3 | XP, week strip, stepper "Island 1 · Level 1 · lesson 1 of 5" and the 6-segment quest bar are all good. On the map, "0 of 12 done" sits in both the callout and the bar (fine). On phone the course card is cut off under the tab bar (390/375). |
| 2 | Match with the real world | 3 | Sail/island/quest metaphors are consistent. "Set sail" vs "Next lesson" are two verbs for nearly the same act. "Hardest 1" is opaque to a child. |
| 3 | User control and freedom | 3 | Pause-motion toggle, drag/rotate hint. There is no visible "back to Home" on the map beyond the nav (the nav is enough). |
| 4 | Consistency and standards | 2 | "My learning" header pill duplicates the "Learn" nav item. The map header button reads "World overview" (EN) / "แผนที่หมู่เกาะ" (TH), which do not say the same thing. "Test Garden" chip (seed name, English in the TH view) sits next to Thai copy. The mascot in the stepper is a green sprout, but the hero says Coding Knight. |
| 5 | Error prevention | n/a | No destructive actions on these screens. |
| 6 | Recognition rather than recall | 3 | The next quest is labelled and its CTA is obvious. On the map only one course is labelled, so the other islands look like they should be tappable but are not explained. |
| 7 | Flexibility and efficiency | 3 | Continue (lobby), Next lesson / Set sail (map) and the bottom tab bar on phone give fast paths. |
| 8 | Aesthetic and minimalist design | 2 | The lobby top band is three nested bordered boxes. The stepper card spends a full-width band on 5 dots (about 110 px tall at 1366). At 2560 the hero is about 500 px of mostly empty gradient, the quest card is pushed into the bottom-right corner, and "My courses" falls below the fold with one card. |
| 9 | Help users recover from errors | n/a | Not exercised in these captures. |
| 10 | Help and documentation | 3 | "?" help button and in-place hints ("Tap an island to circle it on the map, then set sail"). |

**Total: 25 / 32 on the 8 heuristics that apply, about 78%. Solid but not excellent.**

## Cognitive load
- **Lobby header at desktop has 9+ interactive controls:** help, language select, My learning, Sign out, 5 nav items, Side quests, My world, the week cells (if focusable), the stepper nodes and Continue. The primary decision (Continue) is clear because of colour weight, so the load is acceptable. Still, the top of the page asks a child to parse 3 stat cards and a 5-node stepper before reaching the hero.
- **Week strip:** 7 day cells, which is over 4 options, but they are read-only, so this is not a decision point. If they are focusable, they should not be.
- **Courses map bar:** there are 2 CTAs (Next lesson, Set sail) plus World overview and Pause, so 4 choices visible next to the map. That is the limit. "Next lesson" vs "Set sail" is a real ambiguity (see P1).
- **Stepper:** 5 nodes. The label tells you where you are but not what the nodes mean (lessons or islands?). The label mixes three hierarchy levels, "Island 1 · Level 1 · lesson 1 of 5", which is a lot of wayfinding vocabulary for a 10-year-old.

## Emotional journey
- **Arrival (lobby):** warm greeting with an avatar, then a wall of zeros (0/200 XP, empty week, "No lessons yet this week"). For a first-day learner the top band reads as a report card of nothing. The emotional peak (the glowing lantern and "Your first discovery is waiting!") arrives about 450 px down, after the zeros.
- **Hero:** this is the best moment. It feels magical, inviting and on-brand. On phone (390/375), though, the hero art is pushed below the fold under the quest card, so the phone learner never sees the lantern without scrolling. The emotional hook is lost on the device most kids use.
- **Map:** desktop feels like an adventure with a 3D island, lighthouse, boat and gulls. On phone it feels empty: one small island in fog, a big empty gradient, and the action card cut off by the tab bar. That is a let-down after the lobby.

## Strengths
1. **Hero stage on the lobby** (lobby-1440x900, lobby-1366x768): the dark stage, the glowing lantern prop, the mascot bubble and a strong amethyst Continue make an unmistakable "do this next". This is the clearest "what to do next" in the app.
2. **Thai renders well** (lobby-1366x768-th-light, lobby-1440x900-th-dark, courses-1366x768-th-light): Sarabun headings have room, no clipped ascenders or descenders in "ด่านที่ 1 · จุดไฟให้แคมป์", and the Thai labels are short and natural ("ไปต่อ", "ออกเรือ").
3. **Dark mode is coherent** (lobby-1440x900-th-dark, courses-1920x1080-th-dark): tokens carry through, the gold outline on the quest card keeps focus, and the light lavender CTA keeps contrast.

## Priority issues
**P0 - Courses map on phone is not a sea map and its action is cut off** (courses-390x844-en-light, courses-375x812-en-dark).
The view shows one island on a pale mint/teal gradient with no water, no other islands, no routes and no grid. The "Stop 1" card's Next lesson / Set sail row sits just above the tab bar, and the list card below is clipped by the tab bar. The plan requires the map in view on open at 375x812. The island is in view, but the "sea" is not there, and the target's sea-chart identity is gone. Fix: use the same sea surface (and at least a cropped grid/route layer) on phone, and reserve tab-bar height so the action card is never overlapped.

**P1 - Desktop map has drifted from the target's chart grammar** (courses-1440x900-en-light vs s-courses-sea-old.png).
The target has a grid (A-F/1-3), dotted routes, 5 labelled course plaques with progress, a compass and a sandbank. The live map has one labelled island and about 9 unlabelled decorative green discs that look tappable but are not explained. "Richer than the original" should mean the original layers plus depth, not a replacement. Fix: bring back the grid, the route lines and the plaque-style labels as an overlay on the 3D sea. Mark the decorative islands as clearly locked/"coming soon", or make them visually distinct (fogged).

**P1 - Two competing CTAs on the map bar** (courses-1440x900, courses-1366x768-th-light).
"Next lesson" (outline) and "Set sail" (filled) both appear to start learning, and the hint says "Tap an island ... then set sail". A child will not know which to press. Fix: one primary action. If "Next lesson" skips the course page, make it the primary action and turn "Set sail" into "Open course", or drop one of them.

**P2 - Lobby phone order hides the hero** (lobby-390x844-en-light, lobby-375x812-en-dark).
On phone the stack is: stats → stepper → quest card → "Test Garden" chip → hero (below the fold). The lantern and mascot (the emotional hook) never show on first view. Fix: put a compact hero strip with the quest card overlaid (as on desktop), or move the stats band below the quest.

**P2 - Wide-screen lobby is empty** (lobby-2560x1440-en-light).
The hero is about 500 px tall and mostly blank gradient. The quest card is wedged bottom-right, far from the lantern. "My courses" shows one 210 px card in a full-width panel, and the week strip spreads 7 cells across about 700 px. Fix: cap the content width (about 1440-1600 px) or scale the hero composition, and keep the quest card anchored beside the prop.

**P3 - Stats band density** (lobby-1440x900, lobby-1366x768).
There are three bordered cards inside a bordered card, plus a separate bordered stepper card. That is 5 card edges before the hero. Fix: flatten it to one band with dividers, and merge the stepper into the hero header.

## Persona red flags
**A 10-year-old Thai learner (TH, school laptop 1366x768):**
- "Test Garden" (English seed text) sits above a Thai mascot line. Untranslated product text breaks trust and the i18n must. Check whether this is seed data or a hard-coded label.
- "เกาะ 1 · ด่านที่ 1 · บทที่ 1 จาก 5" uses three hierarchy words (island, level, lesson). A child will not build that mental model. "ยากสุด 1" (Hardest 1) is meaningless without a tooltip.
- On the map, the header button "แผนที่หมู่เกาะ" (archipelago map) is a label-styled pill. It reads as a tag, not a button.
- The day-of-week letters "จ อ พ พฤ ศ ส อา" are fine. The empty-week line "สัปดาห์นี้ยังไม่ได้เรียน" is slightly scolding for day one. Consider a positive starter line.

**A learner on a school phone (375x812, maybe low-end, dark):**
- Header row: logo, help, language select and sign-out all fit, but the language select is the largest header control, bigger than anything about learning.
- The courses map is a WebGL scene on a weak phone. No lite capture exists, so the calm/lite fallback is not checked.
- The action card is cut off by the bottom tab bar on both lobby and courses (390, 375). The tab bar labels (Home, Learn, Schedule, World, Me) fit, but "Schedule" is tight at 375.
- The Side-quests badge becomes an icon-only button with a "4" badge (390). A child may not know what the sparkle means.

## Minor observations
- The "My learning" pill in the header uses small lavender text with a lavender border. Its contrast looks low (about 3:1 by eye) and it duplicates "Learn" in the nav.
- In the dark theme the Continue CTA turns light lavender with dark text, while light uses amethyst with white text. That is fine, but the CTA loses its glow and some weight in dark.
- Stepper node 1 shows a green sprout mascot. The course hero is a lantern and the course is Coding Knight. Three different identity cues appear for one course.
- Map callout "1 · Coding Knight / 0 of 12 done" is good, but its pointer tail points at empty water above the lighthouse (1440, 1366): the anchor is offset upward.
- The "Drag the map to explore. Switch to Rotate to turn the view." hint mentions a Rotate switch that is not visible in any capture (it may be below the fold or missing).
- The courses list card below the map is visible only as a sliver ("1 · Coding Knight") at every size. At 1366x768 the bar sits at the fold edge.
- Gulls and clouds are nice ambient touches. The clouds cover the top-right island cluster at 1440.

## Provocative questions
1. If the target is a sea **chart**, why is the live map a 3D diorama? Could the 3D sea render under a paper-chart overlay (grid, routes, plaques), so the "old sea" stays the hero and depth is the enrichment?
2. With one course, does a child need a map at all on day one, or should the map unlock when a second island appears? What do the nine unlabelled islands promise, and when do they keep that promise?
3. The lobby's best moment is the lantern. Why does the page open with a scoreboard of zeros instead of that moment?
