# Impeccable critique, Assessment B (detector + browser evidence), Part 2 r13

- Date: 2026-11-28 13:22 (PC clock)
- Worktree: C:\prototype1\.worktrees\relief-tester, code HEAD 2fbc5d8f (checked with `git rev-parse --short HEAD`)
- Scope: student lobby (`/learn` home) and courses page (`/learn` My lessons / course sea map)
- **Live overlay was NOT run** (not available). Browser evidence = the signed-in captures in `.scratch/part2-capture-r13/`. Horizontal overflow (scrollWidth) and live hit-box sizes were not measured in a browser; sizes below come from CSS plus pixel reading of captures.
- Read-only: no source file changed. Other reviewers' files not read.

## 1. Detector

Command (from the worktree root, Git Bash, `sh` launcher worked; `.cmd` not needed):

```
"C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable" detect --json <file>
```

| File | Exit | JSON |
|---|---|---|
| platform/apps/web/src/features/student/StudentLobby.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/CourseChart.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx | 0 | `[]` |
| platform/apps/web/src/PlatformApp.tsx | 0 | `[]` |

Summary: 0 findings in 5 files; stderr empty for all five.

## 2. Captures opened (25 of 85, each opened personally)

Lobby: 1440x900-en-light, 1440x900-th-dark, 390x844-th-light, 375x812-en-dark, 2560x1440-en-light, 1920x1080-th-light, 1366x768-en-dark, 768x1024-th-dark, 768x1024-en-light, 1440x900-en-light-lite, 1440x900-th-dark-lite, 390x844-en-dark-lite, 390x844-th-light-lite.

Courses: 1440x900-en-light, 1440x900-th-dark, 390x844-en-light, 375x812-th-dark, 375x812-en-light, 2560x1440-th-dark, 1920x1080-en-dark, 1366x768-th-light, 1366x768-en-dark, 768x1024-en-light, 1440x900-th-dark-lite, 390x844-th-light-lite.

Coverage: both pages; EN and TH; light and dark; every size (2560, 1920, 1440, 1366, 768, 390, 375); Lite at 1440 and 390 on both pages.

## 3. Contrast measured (Python PIL, WCAG ratio; background = most common pixel in the box, text = 2nd-percentile farthest pixel, so anti-aliasing makes these lower bounds)

| Capture | Text | Ratio |
|---|---|---|
| lobby-1440-en-light | Next card subtitle "Coding Knight · Module 1" | 4.87 |
| lobby-1440-en-light | Week "Today" label | 5.20 |
| lobby-1440-en-light | Header "Language" label | 5.71 |
| lobby-1440-en-light | Header "Learn" button (current) | 4.62 |
| lobby-1440-en-light | "Test Garden" chip | 5.58 |
| lobby-1440-en-light | Week day letter | 5.75 |
| lobby-1440-th-dark | Next card subtitle (TH) | 7.64 |
| lobby-1440-th-dark | Continue button (TH) | 6.30 |
| lobby-1440-th-dark | Header Learn button (TH) | 4.63 |
| lobby-1440-th-dark | "Today" label (TH) | 6.75 |
| lobby-1440-th-dark | My world note (TH) | 10.66 |
| lobby-1366-en-dark | Header "Language" label | 8.14 |
| lobby-1366-en-dark | "Lesson 1 of 5 · Module 1" | 12.90 |
| courses-1440-en-light | "Drag the map to look around." | 5.31 |
| courses-1440-en-light | Map plaque "0 of 12 done" | 5.41 |
| courses-1440-en-light | Grid label "A" | 14.45 |
| courses-1440-th-dark | Map hint (TH) | 7.96 |
| courses-1440-th-dark | Map plaque done (TH) | 5.54 |
| courses-1440-th-dark | Move (selected) (TH) | 5.84 |
| courses-1440-th-dark | Open course (TH) | 6.30 |
| courses-1440-th-dark | Course bar subline (TH) | 6.16 |
| courses-1920-en-dark | Move (selected) | 5.48 |
| courses-390-en-light | Course bar subline | 5.75 |

All 23 samples pass 4.5:1. Lowest: header current-page "Learn" button 4.62 (light) / 4.63 (dark), a thin margin.

## 4. Findings

1. **P1 · Lite lobby stage shows a hard-edged picture box.** lobby-1440x900-en-light-lite: the lantern picture sits on its own dark navy square (about 400x400 px, x 440-840) inside the lilac Lite panel; the square's top and bottom run flush to the stage edge, so it reads as a pasted photo, and the friend's speech bubble straddles the square's left edge. Dark Lite (lobby-1440x900-th-dark-lite) shows the same square as a lighter purple block on the navy stage. Phone Lite (lobby-390x844-th-light-lite) shows the dark square edge inside the lilac panel. Cause: `student-lobby.css:1289-1293` removes the mask (fix pass 10) so the image's own dark ground shows; `:1261-1263` paints the panel lilac around it. The art needs a transparent background in Lite or the panel colour must match the image ground.
2. **P2 · Legacy token names in Lite stage and Side quest badge.** `student-lobby.css:1237` `background: var(--ink)` and `:616` `color: var(--surface)` use the un-prefixed legacy tokens instead of `--color-ink` / `--color-surface`; they do not follow the theme switch the same way (the dark Lite block in finding 1 is partly this).
3. **P3 · Thai "วันนี้" (Today) label touches the today ring.** lobby-1440x900-th-dark and -th-light, lobby-1920x1080-th-light, lobby-390x844-th-light: the Thai upper vowel/tone marks of "วันนี้" meet the outer halo of the today ring (no clear gap); EN "Today" is clear. Week-day gap `student-lobby.css:143` is `gap: 2px`; Thai needs more room above the label.
4. **P3 · Raw corner radii, not tokens.** `student-lobby.css:35, 78, 228, 330, 338, 427, 449, 463, 479, 520, 554, 583` use 28/18/12/24/14/16 px literals; `chart/course-sea.css:60` (6px) and `:63` (8px plaque) differ from design.md control 14 / card 20 / stage 24. Colours are clean: no raw hex/rgb in either CSS file (all `var()` / `color-mix` on tokens; `black` only inside a mask gradient at `student-lobby.css:379-380`).
5. **P3 · Header current-page button contrast is at the edge.** "Learn" current-page button measured 4.62:1 (light) and 4.63:1 (dark) at 1440; passes AA but with almost no margin. (Header lives in PlatformApp/kit shell; not in the two CSS files.)
6. **P3 · Phone map grid labels crowd the corner.** courses-375x812-en-light and -th-dark: row label "1" and column label "A" sit almost on each other in the top-left cell; readable, but the corner is busy.
7. **P3 (adjacent file, not in scope) · Raw colour and sub-14 px text in chart.css.** `chart/chart.css:93` `color:#244b50` (raw hex on camera buttons; overridden to `--color-ink` for `.kit-map` at `:144`); `chart/chart.css:102, 133` set `.voyage-drag-hint` and marker text to `.72rem` (~11.5 px) in containers under 500 px. On the courses page phone captures the drag hint and camera buttons are hidden (`course-sea.css:85`), so this was not seen on these two pages; it may show on other story/voyage scenes.

## 5. Mechanical checks with no defect found

- Learner targets: Continue, Open course, Play next lesson, Move/Turn, Pause, Side quests, header ?/language/sign-out, bottom nav and lesson-path stops all read at about 48 px or more in the captures; CSS sets `min-height: 48px` (`student-lobby.css:187, 551, 581, 778, 891, 986, 1054-1055`; `course-sea.css:22, 39`; kit camera buttons 48x48 at `chart/chart.css:144`; kit map stop `min-height: 48px` at `packages/ui/src/map.css:32`). Sub-48 sizes in the CSS (`:144` 30px, `:153` 28px week marks, `:301` 32px, `:437` 40px, `:612` 26px and `:1070` 22px badge, `:845` 40px) are decorative images/badges inside larger controls, not controls themselves (week marks are `aria-hidden` spans in `<li>`, StudentLobby.tsx:218-219).
- Text size: smallest token `--type-small` = 14px (`packages/ui/src/tokens.css:21`); smallest literal 0.875rem = 14px (`student-lobby.css:482`). No text under 14 px in the two CSS files.
- Overlap / z-order: map plaque sits above grid and clouds; stage callout above picture (`student-lobby.css:1282`); bottom nav overlaps only scrolled content on phones (expected sticky bar). No clipped labels seen except finding 3.
- Horizontal overflow: no content cut at the right edge in any opened capture, incl. 375 header (logo, ?, language, sign-out). scrollWidth not measured (no live browser).
- Invisible controls / debug UI: none seen. Lite correctly hides Pause and Move/Turn (no 3D motion); 768 hides the arrow camera buttons by container rule (`course-sea.css:85`) while Move/Turn stay.
