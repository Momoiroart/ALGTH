# Impeccable critique, Assessment B (Detector + Browser Evidence), r9

- Worktree: `C:\prototype1\.worktrees\relief-tester`, code HEAD `1dc38f19`
- Screens: student lobby (`/learn` Home) and course chart (`/learn` My lessons)
- Reviewer scope: read-only; this file is the only output. No other assessment file was read.
- **Live overlay was NOT run** (not available). Evidence = detector JSON + the real signed-in captures in `.scratch/part2-capture-r9/` + reading the two CSS files.
- Contrast was MEASURED with Python PIL 12.3.0 (WCAG relative luminance, sampled bg = most common pixel in the crop, fg = most distant pixel). Measurements are of rendered pixels, so anti-aliasing can lower a reading slightly.

## 1. Detector

Command (from the worktree root, Git Bash `sh` launcher worked; `.cmd` not needed):

```
"C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable" detect --json <file>
```

| File | Exit | JSON |
|---|---|---|
| platform/apps/web/src/features/student/StudentLobby.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/CourseChart.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx | 0 | `[]` |

Summary: 0 detector findings on all 4 markup targets. (The detector reads markup only; it does not check the CSS raw-colour rule below.)

## 2. Captures opened (20, each opened and looked at personally)

Lobby: `lobby-1440x900-en-light`, `lobby-390x844-th-dark`, `lobby-1920x1080-th-dark`, `lobby-375x812-en-light`, `lobby-768x1024-en-dark`, `lobby-2560x1440-en-light`, `lobby-1366x768-th-light`, `lobby-390x844-en-light-lite`, `lobby-1440x900-th-dark-lite`.

Courses: `courses-1440x900-en-light`, `courses-390x844-th-dark`, `courses-1920x1080-en-dark`, `courses-375x812-th-light`, `courses-768x1024-th-light`, `courses-2560x1440-th-dark`, `courses-1366x768-en-dark`, `courses-1440x900-th-dark-lite`, `courses-390x844-en-light-lite`.

Plus one zoomed crop of the 2560 courses map control row (made from `courses-2560x1440-th-dark.png`, temp file only).

Coverage: both pages; EN and TH; light and dark; every size (2560, 1920, 1440, 1366, 768, 390, 375); Lite at 1440 and 390. Captures are viewport-sized (390x844, 375x812, 2560x1440 confirmed), so content below the fold is not visible in them.

## 3. Measurements

| Item | Capture | Ratio | Result |
|---|---|---|---|
| Header "My learning" pill text, dark | courses-1920x1080-en-dark | 4.78:1 | pass AA (thin margin) |
| Header "My learning" pill text, light | courses-1440x900-en-light | 4.74:1 | pass AA (thin margin) |
| Map plaque "0 of 12 done" | courses 1440 light / 1920 dark / 390 TH dark | 5.54:1 | pass |
| Map hint line, dark | courses-1920x1080-en-dark | 8.3:1 | pass |
| Next-lesson meta line, light | lobby-1440x900-en-light | 6.09:1 | pass |
| Next-lesson meta line, dark | lobby-1920x1080-th-dark | 8.3:1 | pass |
| Open course / Continue button, dark | courses-1366 dark, lobby-1920 TH dark | 6.3:1 | pass |
| Weekday labels, dark | lobby-1920x1080-th-dark | 9.69:1 | pass |
| Stage speech bubble text, dark | lobby-1920x1080-th-dark | 13.05:1 | pass |
| Empty weekday mark border vs card, dark | lobby-1920x1080-th-dark | 1.97:1 | FAIL 3:1 non-text |
| Empty weekday mark border vs card, light | lobby-1440x900-en-light | 1.71:1 | FAIL 3:1 non-text |
| Map mode buttons (Pan/Turn) height | courses-2560x1440-th-dark crop | about 48 px | pass (measured from pixels, +/- 2 px) |

Not measured: individual arrow-pad buttons on the map (no visible button edge to measure; size not checked), bottom-nav item sizes, focus rings (no keyboard capture).

## 4. CSS read (student-lobby.css 1228 lines, course-sea.css 76 lines)

- Raw hex: **none** in either file.
- Raw colour literals (rgba) instead of tokens: 15 in student-lobby.css (lines 38, 57, 227, 285, 425, 443, 460, 480, 518, 556, 563, 589, 596, 624, 644). None in course-sea.css.
- Learner controls under 48 px: none found among interactive rules. Small sizes found are non-interactive: week mark 28 px (153-154), stage speaker 40 px (433-434), companion avatar 40 px (841-842), side-quest badge 26/22 px (608-609, 1068-1069), map grid chips 22 px (course-sea.css:60). Buttons use `min-height: 48px` (186, 547, 577, 774, 887, 982; course-sea.css:22, 39) and 48x48 icon buttons (51-52, 260-261, 280-281, 686-687, 726-727, 824-825, 1046-1049).
- Text under 14 px: none. `--type-small` = 14px (packages/ui/src/tokens.css:21); smallest literal is 0.875rem = 14px (student-lobby.css:478).

## 5. Findings (numbered, P0-P3)

No P0. No horizontal overflow, no z-order breakage, no invisible controls and no clipped primary buttons seen in any of the 20 captures.

1. **P2 - Raw colour literals instead of tokens.** 15 `rgba(...)` values in shadows/borders/overlay: student-lobby.css:38, 57, 227, 285, 425, 443, 460, 480, 518, 556, 563, 589, 596, 624, 644. Rule is "tokens only". Several are amethyst/gold shadows (`rgba(106,68,194,...)`, `rgba(184,134,11,...)`) that will not follow a token or theme change; line 624 `rgba(23,21,31,0.4)` is a scrim.
2. **P2 - Empty weekday marks below 3:1 non-text contrast.** Border vs card measured 1.97:1 dark, 1.71:1 light. The marks are the only visual of the "done this week" state (the check icon fills them). student-lobby.css:151-158 (`.lobby-week-mark` border `var(--color-border)`); StudentLobby.tsx:219.
3. **P2 - Thai/EN map plaque wraps mid-phrase on phones.** courses-375x812-th-light: "ทำแล้ว 0 / จาก 12" split across lines; courses-390x844-th-dark: "ทำแล้ว 0 จาก / 12"; courses-390x844-en-light-lite: "Coding / Knight". The plaque is narrow and breaks the progress phrase in the middle. Plaque style course-sea.css:63 (`.kit-map-stop[data-plaque]`), markup in CourseChart.tsx / SeaMapOverlay.tsx.
4. **P2 - No Pause control visible on phone course map (non-Lite).** At 1366-2560 and 768 the map has a Pause pill (CourseChart.tsx:270-271); in courses-390x844-th-dark and courses-375x812-th-light (non-Lite) neither the Pause pill nor the hint line is in view, while clouds/birds animate on desktop. Whether the phone view is the still fallback or the toolbar is hidden was NOT checked; needs a live check.
5. **P2 - Thai bottom-nav labels crowd or wrap on phones.** lobby-390x844-th-dark / courses-390x844-th-dark: "ตารางเรียน" and "โลกของฉัน" run into each other with almost no gap; courses-375x812-th-light: "ตาราง/เรียน" and "โลก/ของฉัน" wrap to two lines while the other tabs stay on one. Nav is in the app shell, not in the four target files (file:line not checked).
6. **P3 - "Test Garden" label on the lobby stage.** Shown in every lobby capture, EN and TH (lobby-1440x900-en-light, lobby-1920x1080-th-dark, etc.). It is the account's `world_name` data (StudentLobby.tsx:306), so it is seed data, not debug UI, but it reads like a developer label and is untranslated on the Thai view. Seed name should be a real-looking world name.
7. **P3 - Map controls the hint refers to sit below the fold.** Hint "Drag the map to look around. Press Turn to spin it." (courses 1366/1440/1920/768) refers to the Pan/Turn buttons and arrow pad, which are cut off at the bottom of the first view; only 2560 shows them (courses-2560x1440-th-dark). A learner reads an instruction for a control they cannot see yet.
8. **P3 - Header "My learning" pill contrast is at the edge.** 4.74:1 light, 4.78:1 dark: passes AA but with under 0.3 margin; the pill also reads as a secondary/disabled button next to the bordered Sign out.
9. **P3 - Stage speech bubble blends in dark mode.** lobby-1920x1080-th-dark / lobby-1440x900-th-dark-lite: the dark bubble behind "การค้นพบแรกรออยู่!" has little separation from the stage background (text itself 13:1). By eye; bubble edge contrast not cleanly measurable.
10. **P3 - Lesson-stepper caption has a dotted underline** ("Lesson 1 of 5 · Module 1 · Light the camp", all lobby captures) that looks like a link or abbreviation; whether it is interactive was not checked.

## 6. Not checked

Live overlay; keyboard focus order and focus rings; hover/pressed states; motion and the calm/Lite switch in motion; arrow-pad button sizes; bottom-nav source lines; content below the fold.
