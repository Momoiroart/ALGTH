# Impeccable critique, Assessment B (detector + browser evidence), Part 2 r11

- Worktree: `C:\prototype1\.worktrees\relief-tester`, code HEAD `d9b1bc11` (checked with `git rev-parse --short HEAD`).
- Screens: student lobby (`/learn` home) and My lessons sea chart (`/learn` courses).
- **Live overlay was NOT run** (not available). Browser evidence = the signed-in captures in `.scratch/part2-capture-r11/`, opened one by one and measured with Python PIL.
- No source files edited. Other reviewers' assessment files were not read.

## 1. Detector commands and results

Launcher: `C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable` (sh launcher worked), run from the worktree root.

| Command | Exit | JSON |
|---|---|---|
| `impeccable detect --json platform/apps/web/src/features/student/StudentLobby.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/features/student/chart/CourseChart.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx` | 0 | `[]` |
| `impeccable detect --json platform/apps/web/src/PlatformApp.tsx` | 0 | `[]` |

JSON summary: 0 findings in all 5 files; stderr empty.

## 2. CSS read (reading only)

- `student-lobby.css` (1242 lines), `chart/course-sea.css` (87 lines).
- Raw colour scan (`#hex`, `rgb()`, `rgba()`, `hsl()`): **0 hits** in both files. Colours are tokens; mixes use `color-mix(... var(--token) ..., transparent)`. The only literal colour words are `black`/`transparent` inside mask gradients (student-lobby.css:376-377), which is a mask, not paint.
- Learner targets in the CSS: voyage stops 48x48 (student-lobby.css:261-262, 281-282), primary/secondary buttons `min-height: 48px` (548, 578, 775, 888, 983), phone side-quest toggle 48 (1048-1049), course-sea buttons 48 (course-sea.css:22, 39). Sub-48 sizes found are all non-interactive (week marks 28, speaker/companion art 40, badges 22-26, dots 10, chain links, grid chips 22).
- `--type-small` = 14px (packages/ui/src/tokens.css:21). Smallest literal size in scope: 0.875rem = 14px (student-lobby.css:479). No text under 14px in these two files.

## 3. Captures opened (20, each opened personally)

| # | Capture | Page / size / lang / theme |
|---|---|---|
| 1 | lobby-1440x900-en-light.png | lobby 1440 EN light |
| 2 | lobby-1440x900-th-dark.png | lobby 1440 TH dark |
| 3 | courses-1440x900-en-light.png | courses 1440 EN light |
| 4 | courses-1440x900-th-dark.png | courses 1440 TH dark |
| 5 | lobby-390x844-th-light.png | lobby 390 TH light |
| 6 | lobby-375x812-en-dark.png | lobby 375 EN dark |
| 7 | courses-390x844-en-light.png | courses 390 EN light |
| 8 | courses-375x812-th-dark.png | courses 375 TH dark |
| 9 | lobby-2560x1440-en-dark.png | lobby 2560 EN dark |
| 10 | courses-2560x1440-th-light.png | courses 2560 TH light |
| 11 | lobby-1920x1080-th-light.png | lobby 1920 TH light |
| 12 | courses-1920x1080-en-dark.png | courses 1920 EN dark |
| 13 | lobby-1366x768-en-dark.png | lobby 1366 EN dark |
| 14 | courses-1366x768-th-light.png | courses 1366 TH light |
| 15 | lobby-768x1024-th-dark.png | lobby 768 TH dark |
| 16 | courses-768x1024-en-light.png | courses 768 EN light |
| 17 | lobby-1440x900-en-light-lite.png | lobby 1440 EN light Lite |
| 18 | courses-1440x900-th-dark-lite.png | courses 1440 TH dark Lite |
| 19 | lobby-390x844-en-dark-lite.png | lobby 390 EN dark Lite |
| 20 | courses-390x844-th-light-lite.png | courses 390 TH light Lite |
| 21 | lobby-390x844-en-light.png | lobby 390 EN light |

Every size (2560, 1920, 1440, 1366, 768, 390, 375), both pages, EN + TH, light + dark and Lite (1440 + 390) are covered. Plus one 3x zoom crop of the 1440 chart island (from capture 3).

## 4. Contrast measurements (PIL, WCAG ratio; bg = most common pixel in the box, fg = the pixel of highest contrast)

| Element | Capture | Ratio |
|---|---|---|
| Continue, light (white on amethyst) | lobby-1440 EN light | 5.51 |
| Continue, dark (ink on light amethyst) | lobby-1366 EN dark | 6.30 |
| Open course, light / dark | courses-1440 light / 1920 dark | 5.51 / 6.30 |
| Move (active) pill, dark | courses-1920 EN dark | 6.30 |
| Drag hint, light / dark | courses-1440 / 1920 | 6.09 / 8.30 |
| Chart plaque "0 of 12 done" (parchment, both themes) | courses-1440 | 5.54 |
| Chart row label chip | courses-1440 EN light | 14.45 |
| Week labels light / today "S" / dark | lobby-1440 | 5.75 / 5.20 / 9.69 |
| Next lesson badge (white on gold) | lobby-1440 EN light | 5.91 |
| Next-lesson meta line | lobby-1440 EN light | 6.09 |
| Side quests label light / dark | lobby-1440 | 5.51 / 5.78 |
| World badge "Test Garden" | lobby-1440 EN light | 5.58 |
| My courses card Continue link, dark | lobby-2560 EN dark | 4.78 |
| Header "Learn" pill light / dark | lobby-1440 | 4.74 / 4.78 |
| Bottom nav label / active tab | 390 light | 6.09 / 4.74 |

All measured text is at or above 4.5:1. Lowest margins: 4.74-4.78 (header Learn pill, active bottom tab, dark course-card link).

## 5. Findings

No P0 or P1 found.

1. **P2 - z-order: chart grid lines paint over the 3D island.** In the 3D chart the 6x4 ink grid crosses the island body (vertical D line and the row 3/4 line run across the sand and grass; zoom crop of courses-1440x900-en-light.png at x 700-960, y 560-720; also visible in courses-1920 dark, courses-2560 TH light, courses-1366 TH light). In Lite the 2D island sits correctly. Grid source: `CourseChart.tsx:242` (`.course-sea-grid`, `course-sea.css:51`, z-index 0) is layered above the WebGL canvas in 3D mode. A map grid drawn on top of terrain reads as a rendering fault.
2. **P2 - stray render artifact on the 3D island.** A faint ghost ellipse and a small ring decal sit on the island's left flank (same crop, about x 735-760, y 625-665 in courses-1440x900-en-light.png; also visible in courses-1920 dark and 2560 TH light). Likely a marker/billboard from `ModuleIslandScene.tsx` showing through. Not present in Lite.
3. **P2 - learner's own name is clipped on phones.** The greeting truncates to "Hello, CK L..." / "Hello, CK ..." / "สวัสดี CK Lea..." at 390 and 375 (lobby-390 EN light/dark-lite, lobby-375 EN dark, lobby-390 TH light). Cause: `student-lobby.css:1241` (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis` with the Side quests pill sharing the row), markup `StudentLobby.tsx:194`. A child's name should not be cut.
4. **P2 - header "Learn" pill is under the 48 px learner target.** Measured 44-45 px tall at 1440 (pixel edges y 18 to 62 in lobby-1440x900-en-light.png) while Language select and Sign out are 48. Rendered by `AccountControls` from `PlatformApp.tsx:203` (component file `features/shell/AccountControls.tsx`, outside this file list). It also looks "selected" (filled amethyst) while the sidebar says Home, so two navs show different current places on the lobby.
5. **P3 - "Test Garden" world badge shows a test-sounding name to learners** (all lobby captures; `StudentLobby.tsx:307`, value from `auth.student.world_name`). This is seed data, not code, but it reads as debug/test UI on the gate pictures.
6. **P3 - legacy `--surface` token used for text/border colour.** `student-lobby.css:478, 613, 855` use `var(--surface)` (#ffffff in tokens.css:4, not redefined for dark) instead of `--color-*` tokens. It stays readable today (white on gold, 5.91:1) but bypasses the themed token set.
7. **P3 - `transition: all 0.2s ease` on voyage stops** (`student-lobby.css:270`): animates every property including layout; also no calm-motion override visible next to it.
8. **P3 - 3D chart framing at 768 and 1366.** At 768 the right island cluster is cut by the frame edge (courses-768x1024-en-light.png, right side), and at 1366 the camera toolbar ends about 8 px from the island's lower-left edge (courses-1366x768-th-light.png, x ~700, y ~585). No control overlaps text, but the composition feels cramped.
9. **P3 - Lite drops the dotted chain between lesson stops** (lobby-1440 EN light-lite vs lobby-1440 EN light): stops 1-5 float without the connecting dots, so Lite reads less like a path. May be deliberate (decoration dropped); flag for the scorer.

## 6. Mechanical checks with no defect found

- Horizontal overflow: none visible in any opened capture (visual check only; scroll width not measured, live overlay not run).
- Invisible controls: none; dark-mode camera toolbar, Pause, Move/Turn, arrows all visible.
- Overlap/clipping of controls: the side-quest count badge overlapping the pill corner on phones is intentional and does not hide the label. "Test Garden" chip under the phone bottom bar is normal scroll content.
- Developer/debug UI: none beyond item 5.
- Text under 14 px: none in the two CSS files (note: out-of-scope `chart/course-destinations.css:127` has 0.75rem = 12px; not checked whether it renders on these screens).
