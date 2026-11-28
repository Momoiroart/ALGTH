# Impeccable critique, Assessment B (detector + browser evidence), r12

- Worktree: `C:\prototype1\.worktrees\relief-tester`, code HEAD `cb7703df` (checked with `git rev-parse --short HEAD`).
- Date: 2026-11-28. Read-only review; this file is the only file written.
- **Live overlay was NOT run** (not available). Browser evidence = the signed-in captures in `.scratch/part2-capture-r12/`.

## 1. Detector

Command, run from the worktree root for each target:

`"C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable" detect --json <file>`

| File | Exit code | JSON |
|---|---|---|
| platform/apps/web/src/features/student/StudentLobby.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/CourseChart.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx | 0 | `[]` |
| platform/apps/web/src/PlatformApp.tsx | 0 | `[]` |

Summary: 5 files, 0 detector findings, all exit 0 (the sh launcher worked; the .cmd launcher was not needed).

## 2. Captures opened (22, each opened and looked at)

Lobby: `lobby-1440x900-en-light`, `lobby-390x844-th-dark`, `lobby-1920x1080-th-light`, `lobby-375x812-en-light`, `lobby-768x1024-en-dark`, `lobby-2560x1440-en-dark`, `lobby-1366x768-th-dark`, `lobby-1440x900-th-dark-lite`, `lobby-390x844-en-light-lite`, `lobby-375x812-th-dark`, `lobby-768x1024-th-light`.

Courses: `courses-1440x900-en-light`, `courses-390x844-th-dark`, `courses-1920x1080-en-dark`, `courses-375x812-en-light`, `courses-768x1024-th-light`, `courses-2560x1440-th-light`, `courses-1366x768-en-light`, `courses-1440x900-en-light-lite`, `courses-390x844-th-dark-lite`, `courses-768x1024-en-dark`, `courses-375x812-th-dark`.

Coverage: both pages; EN and TH; light and dark; every size (2560, 1920, 1440, 1366, 768, 390, 375); Lite at 1440x900 and 390x844 on both pages. Two zoom crops made for checking (2560 course card, 768 voyage ribbon), kept in a temp folder outside the repo.

## 3. Contrast (measured, Python PIL 12.3)

Method: crop each text run, background = most common pixel, foreground = pixel with the largest luminance gap, WCAG ratio. 34 samples. All pass 4.5:1.

| Sample | Capture | bg / fg | Ratio |
|---|---|---|---|
| Header role chip "Learn" (lowest, light) | lobby-1440x900-en-light | #f0ecf9 / #7652c8 | 4.74 |
| Header role chip "Learn" (lowest, dark) | courses-1920x1080-en-dark | #33315a / #ad97de | 4.78 |
| Today label | lobby-1440x900-en-light | #fbf8f3 / #7652c8 | 5.20 |
| Continue / Open course / Move (light) | lobby + courses 1440 light | #7652c8 / #ffffff | 5.51 |
| Plaque "0 of 12 done" | courses 1440 light, 1920 dark | #fff8e7 / #8a5a2b | 5.54 |
| Test Garden chip | lobby-1440x900-en-light | #fff8e7 / #8a5a12 | 5.58 |
| Muted text (Language, subtitles, drag hint) light | several | #ffffff / #5b6275 | 6.09 |
| Lavender buttons, dark | several dark | #ad97de / #15213a | 6.30 (5.78 on phone) |
| Muted text dark (subtitles, nav, hint) | several dark + Lite | #20283b / #b7c3dc | 8.30 |
| Ink body / grid chips | several | 14.45 to 15.30 |

The rendered primary is #7652c8, not the design token #663bc4. Source: the student's own theme colour (`Avatar.tsx:12` outfits, `Onboarding.tsx:16` default). This is the per-student theme by design, not a raw colour in the reviewed CSS. Scorers comparing with the mock should expect it.

## 4. CSS read (student-lobby.css 1263 lines, course-sea.css 89 lines)

- Raw colours: none. Every colour is `var(--…)` or `color-mix(…)` of tokens.
- Smallest font size: `var(--type-small)` = 14px (`packages/ui/src/tokens.css:21`), plus `0.875rem` (14px) at `student-lobby.css:482`. Nothing under 14px.
- Learner controls under 48px: none found. Interactive pieces hold 48px: voyage stop `student-lobby.css:264-265`, caption link `:986`, side quests `:1051-1052`, CTAs `:551`, `:581`, `:891`, course-sea buttons `course-sea.css:22`, `:39`. Items under 48px are non-interactive indicators: week marks 28px (`student-lobby.css:153-154`), badge 26/22px (`:612-613`, `:1067-1068`), grid chips 22px (`course-sea.css:60`), speaker art 40px (`:437-438`).
- In the captures, header controls measure about 48px tall at 390 (help 47x48, language 86x48). The map toolbar measures 48px tall at 1440.

## 5. Findings

1. **P2: Tablet voyage ribbon hides the 5th (star) stop and clips the current ring.** At 768 (EN dark and TH light), the row shows stops 1-4 and then a dotted link that leads nowhere. The star stop is scrolled out of a horizontal scroll area that has no visible scroll cue. The current stop's ring touches and is cut by the left edge. At 1366+ and on phones all 5 stops show. Cause: `.voyage-chain { overflow-x: auto }` at `student-lobby.css:234-244`, plus `padding-inline: 0; flex: 0 1 auto` from 640px up (`student-lobby.css:1259-1262`). The caption then takes the width and squeezes the chain. Evidence: `lobby-768x1024-en-dark.png`, `lobby-768x1024-th-light.png` (zoom crop confirmed).
2. **P3: Header role chip "Learn" / "บทเรียน" looks selected while the learner is on Home.** It sits in the lavender active style at 1366 to 2560 on the lobby, while the sidebar says Home is current. It is hidden at 768 and on phones, so it is also inconsistent. Source: `AccountControls` mounted in the top bar, `PlatformApp.tsx:203`. Evidence: `lobby-1440x900-en-light`, `lobby-1366x768-th-dark`, `lobby-2560x1440-en-dark`.
3. **P3: Seeded world name "Test Garden" shows as English test text in Thai captures.** It is data, not hard-coded (`StudentLobby.tsx:311` renders `auth.student.world_name`). Reviewers will still read it as a debug label. Re-seed the capture account with a learner-style synthetic name (TH + EN). Evidence: `lobby-1920x1080-th-light`, `lobby-1366x768-th-dark`, `lobby-1440x900-th-dark-lite`.
4. **P3: Paper clouds on the course chart are cut by the map frame.** They are cut at the top edge (columns D-E) at 1366, 1440, 1920 and 2560, and at the right edge at 768. Hard cut-offs on a drawn chart read as a mistake. Source: the cloud layer in `CourseChart.tsx` / `ModuleIslandScene.tsx` (non-Lite only; Lite has no clouds). Evidence: `courses-1440x900-en-light`, `courses-768x1024-en-dark`, `courses-768x1024-th-light`.
5. **P3: Compass "N" is hard-coded and not visible.** `SeaMapOverlay.tsx:38` `<text>N</text>` bypasses i18n (the svg has an i18n `aria-label`, so this is visual only). In no capture is the "N" readable at the needle tip. Either drop it or style it so it shows.
6. **P3: Off-token radii in course-sea.css.** The grid chip is `border-radius: 6px` (`course-sea.css:60`) and the plaque is `border-radius: 8px` (`course-sea.css:63`), instead of the radius tokens (control 14 / card 20 / stage 24).
7. **P3: Ultra-wide layout has no content max width.** At 2560 the hero and the My courses panel stretch about 1770px. The single course card (about 270px) leaves a large empty panel, and the next-lesson card floats mid-stage. Evidence: `lobby-2560x1440-en-dark`, `courses-2560x1440-th-light`.

Not defects (checked):
- Phone and Lite course maps drop Pause and Move/Turn on purpose (`course-sea.css:85` container query).
- The bottom nav overlays scrolled content correctly (z-order).
- No overlap of grid chips with the toolbar at 1366 or 1440.
- No horizontal scroll bars in any capture.
- No dev or debug panels (no Leva/Stats/console UI found in the markup targets or the captures).
- `classic-courses-1440x900-en.png` in the folder is a comparison capture, not product UI.

Not checked: real DOM horizontal overflow (the captures are viewport-only), focus order and keyboard states, motion and reduced motion. The live overlay was not run.
