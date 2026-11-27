# Impeccable critique, Assessment B (detector + browser evidence), Part 2 r10

- Worktree: `C:/prototype1/.worktrees/relief-tester`, code HEAD `6b85e07a` (checked with `git rev-parse --short HEAD`).
- Screens: student lobby (`/learn` home) and course chart (`/learn` My lessons).
- **Live overlay was NOT run.** Evidence = detector JSON + the real signed-in captures in `.scratch/part2-capture-r10/` + reading the two CSS files and the four markup files.
- Read-only: no source was edited. Only this file was written.

## 1. Detector runs

Launcher: `C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable` (sh launcher worked; .cmd not needed). Run from the worktree root.

| Command | Exit | JSON |
|---|---|---|
| `impeccable detect --json platform/apps/web/src/features/student/StudentLobby.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/features/student/chart/CourseChart.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx` | 0 | `[]` |

Summary: 0 detector findings across 4 files. The detector does not check i18n, landmarks, target size or token use, so the findings below come from captures and source reading.

## 2. Captures opened (24, each opened personally)

Lobby: `lobby-1440x900-en-light`, `lobby-1440x900-th-dark`, `lobby-390x844-th-light`, `lobby-375x812-en-dark`, `lobby-375x812-th-light`, `lobby-2560x1440-en-light`, `lobby-1920x1080-th-light`, `lobby-1366x768-en-dark`, `lobby-768x1024-th-dark`, `lobby-768x1024-en-light`, `lobby-1440x900-en-dark-lite`, `lobby-390x844-en-light-lite`.
Courses: `courses-1440x900-en-light`, `courses-1440x900-th-dark`, `courses-390x844-en-light`, `courses-375x812-th-dark`, `courses-375x812-en-light`, `courses-2560x1440-th-dark`, `courses-1920x1080-en-dark`, `courses-1366x768-th-light`, `courses-768x1024-en-light`, `courses-768x1024-th-dark`, `courses-1440x900-th-light-lite`, `courses-390x844-th-dark-lite`.
Coverage: both pages, EN + TH, light + dark, all 7 sizes (2560, 1920, 1440, 1366, 768, 390, 375) and Lite at 1440 and 390. Not opened: the other 50 files in the folder and `sheets/`.

## 3. Measurements (Python PIL on the captures)

Contrast (most common background vs strongest text pixel; WCAG formula; approximate, anti-aliasing lowers real glyph contrast slightly):

| Text | Capture | Ratio |
|---|---|---|
| Map hint "Drag the map..." light / dark | courses-1440 en light / courses-1920 en dark | 6.09 / 8.30 |
| Open course (filled) light / dark | courses-1440 en light / courses-1920 en dark | 5.51 / 6.30 |
| Play next lesson light / dark | same | 15.3 / 12.9 |
| Map label "0 of 12 done" | courses-1440 en light | 5.54 |
| Grid tag "A" | courses-1440 en light | 14.45 |
| Continue light / dark | lobby-1440 en light / th dark | 5.51 / 6.30 |
| Quest meta light / dark | lobby-1440 | 6.09 / 8.30 |
| Next lesson badge (white on gold) | lobby-1440 en light | 5.91 |
| Tile note / week letter light | lobby-1440 en light | 5.75 |
| Voyage stop "2" light / dark | lobby-1440 | 6.09 / 8.30 |
| Header "Learn" pill light / dark | lobby-1440 | 4.74 / 4.78 (passes 4.5 by a thin margin) |

No text contrast failure found in what was measured.

Target heights (edge scan, calibrated on the Pause pill whose CSS is `min-height: 48px` and measured 48):
- Pause pill 48; mode toggle (Pan) 48 x 81 at 2560; pan-arrow panel buttons about 53 wide; voyage stops 48 (CSS); Continue 48 (CSS); phone header help / language / sign-out 48; bottom nav item 61; map course label 83 tall; learner avatar marker about 46-54.
- **Desktop header "Learn" pill 44 and "Sign out" 44** (lobby-1440 en light, y 18-61). See finding 4.

Text size: `--type-small` = 14px (`packages/ui/src/tokens.css:21`). Smallest sizes in the two CSS files are 14px (`--type-small`) and 0.875rem = 14px (`student-lobby.css:479`). None under 14px.

## 4. Findings

1. **P1 - Hard-coded English accessible names (i18n product must).** `StudentLobby.tsx:189` `aria-label="Explorer status"` and `StudentLobby.tsx:238` `aria-label="Voyage ribbon"`. A Thai screen reader user hears English, and "Voyage ribbon" is a concept/developer name, not learner words. Both must come from the i18n files (TH + EN).
2. **P1 - Second banner landmark.** `StudentLobby.tsx:189` puts `role="banner"` on the lobby HUD inside the page, while the app shell already has a top header. Two banner landmarks; the HUD is not site-wide. Drop the role (a `section` with a translated label is enough).
3. **P2 - Voyage stops with no real text name.** `StudentLobby.tsx:246-281`: the current, done and last (star) stops render only an icon/art with `aria-hidden` and rely on `title` for the name; the locked stop (`:264-270`) is a non-focusable `div` whose lesson name is only in a hover tooltip, so touch and keyboard users never get it. Give each stop a translated `aria-label` (lesson number + name + state).
4. **P2 - Learner header targets at 44px (outside the 4 target files).** Lobby and courses at 1440/1920/1366: the header "Learn" pill and "Sign out" measure 44px tall; learners need 48. The header lives in the student shell, not in these files; route to its owner. The "Learn" pill also looks selected on the Home page (lobby-1440 en light, lobby-1440 th dark), which says the wrong "where you are".
5. **P2 - Thai bottom nav wraps at 375.** courses-375x812-th-dark and lobby-375x812-th-light: "ตาราง/เรียน" and "โลก/ของฉัน" break onto two lines while the others stay on one; at 390 TH (lobby-390x844-th-light, courses-390x844-th-dark-lite) the labels touch with almost no gap. Shell nav, not these files.
6. **P2 - Raw colour values in CSS (tokens only rule).** `student-lobby.css` lines 38, 57, 228, 286, 426, 444, 461, 481, 519, 557, 564, 590, 597, 625, 645 use raw `rgba(...)` (shadows, borders, scrim). They also do not follow dark mode (e.g. `rgba(35,20,56,...)` shadows on the dark page, scrim `rgba(23,21,31,.4)` at :625). `course-sea.css`: no raw colours found.
7. **P3 - Mixed token names.** `student-lobby.css:478` and `:613` use `var(--surface)` while the rest uses `var(--color-surface)`; one of the two is a different token family. Confirm it resolves in both themes (captures show white text on gold in both, so it works today, but it is fragile).
8. **P3 - Raw radii, not the corner tokens.** `student-lobby.css` uses 28px (:35, :225, :327), 18px (:78, :424), 12-16px chips/buttons (:446, :476, :517, :551) instead of control 14 / card 20 / stage 24 tokens. `course-sea.css:60` grid tags use `border-radius: 6px`.
9. **P3 - Dead CSS for removed placeholders.** `student-lobby.css:504-540` (`.quest-chips`, `.quest-chip-hardest`, `.quest-step-dot`) and `:1099-1103` (phone hide rule plus a comment that calls them "still the concept's placeholders") style markup that `StudentLobby.tsx:325-326` says is gone. Remove to avoid confusion.
10. **P3 - Map art clipped at the stage edges.** courses-1440 en light, courses-1366 th light, courses-1920 en dark, courses-768 (both): the decorative green islands at C1-D1 are cut by the top edge of the map, and at 768 a partial island sits on the left edge (A2). At 768 the row tag "4" sits on top of a cloud. Decorative only, but it reads as a framing slip.
11. **P3 - Seed data shows as an English "Test Garden" chip.** Every lobby capture (also TH) shows the `world_name` chip "Test Garden" (`StudentLobby.tsx:307`). It is the demo account's data, not debug UI, but on a gate picture it reads like a test label and is English inside the Thai page.
12. **P3 - Lite dark: callout bubble blends into the stage.** lobby-1440x900-en-dark-lite: the friend's speech bubble background is almost the stage colour, so the bubble edge disappears (text itself is 12.9:1).
13. **P3 - Wide screens are sparse.** lobby-2560-en-light: the week row spreads seven small marks across about 700px and "My courses" is one 210px card in a 1770px row. Not a defect at the mechanical level; flag for the looks score.
14. **P3 - 768 greeting wraps.** lobby-768x1024-en-light: "Hello, CK Learner" breaks onto two lines beside the Side quests pill.

Not found: no horizontal overflow visible in any opened capture (page `scrollWidth` not measured: not checked), no invisible controls, no developer/debug panels, no z-order fault (quest card, map label and badges sit above the art in every opened capture), no learner control under 48px inside the four target files' own CSS.

## 5. What was not checked
- Live overlay / DOM measurement (not available).
- Keyboard focus order and focus rings (captures show no focus state).
- The 50 unopened captures and the `sheets/` folder.
