# Impeccable Assessment B (r6): Detector + Browser Evidence

- Worktree: C:/prototype1/.worktrees/relief-tester, HEAD ae717859, 2026-11-27
- Scope: StudentLobby.tsx, chart/CourseChart.tsx, chart/ModuleIslandScene.tsx, chart/SeaMapOverlay.tsx (CSS read for context only)
- **Live overlay injection was NOT run** (not available). Browser evidence = existing signed-in captures in `.scratch/part2-capture-r6/`.
- Other reviewers' assessment files were not opened.

## 1. Detector

Run from the worktree root with `C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable detect --json <file>`:

| File | Exit | JSON |
|---|---|---|
| platform/apps/web/src/features/student/StudentLobby.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/CourseChart.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx | 0 | `[]` |

Summary: 0 detector findings in 4 files. Note: the detector reads markup only; it does not see the CSS files, so it cannot catch the raw-hex and size issues below.

## 2. Captures opened (13 of 72, each opened with Read)

lobby-1440x900-en-light, lobby-390x844-th-dark, lobby-375x812-en-light, lobby-768x1024-th-light, lobby-1440x900-th-dark-lite, lobby-2560x1440-en-dark,
courses-1440x900-en-light, courses-390x844-th-dark, courses-1920x1080-th-dark, courses-768x1024-en-dark, courses-390x844-en-light-lite, courses-1366x768-th-light, courses-375x812-en-light.

Covers both pages, EN + TH, light + dark, phone (375/390), tablet (768), desktop (1366/1440/1920/2560) and Lite (1440, 390). Measurements below are estimated from the pictures (pixel reading, not DOM measurement) unless a CSS line is cited.

## 3. Findings

1. **P1: raw hex in learner CSS (27 hits; rule "tokens only, never raw hex").** `student-lobby.css` lines 54, 94, 124, 307, 441, 442, 458, 477, 517, 519, 538, 602, 612, 733, 734, 743, 744, 836, 837, 853, 854, 959 (plus `#000` in mask at 375-376, acceptable for a mask, and token fallbacks at 552, 561). Examples: `.lobby-stage-speaker` `#7a5a00`/`#fff4d6` (441-442), `.quest-chip-hardest` (517-519), `.companion-chip[data-grown]` `#b8860b`/`#fff4d6` (836-837), `.side-quest-icon-wrap.*` `#f59e0b`/`#06b6d4`/`#e6f7f6` (733-744). These do not switch in dark mode: the cream `#fff4d6` "Test Garden" speaker tag and the "Hard step" chip stay light on the dark stage (seen in lobby-1440x900-th-dark-lite, lobby-2560x1440-en-dark). `course-sea.css` has no raw hex (pass), except `border-radius: 8px` literal at line 58 (not the control token 14).
2. **P2: learner text under 16px.** `student-lobby.css` font sizes 0.8125-0.875rem (13-14px) at lines 88/107 (`.lobby-tile-label`), 145 (`.lobby-week-day`, 13.1px), 311, 478, 498, 520 (`.quest-chip-hardest`), 933 (`.lobby-course-count`), 1070. Visible in captures: weekday letters, "No lessons yet this week", "200 XP to Level 2", "Lesson 1 of 5 · Level 1", "Coding Knight · Level 1 · 6 steps" all read about 12-14px at 1440 and 2560 (at 2560 the whole HUD looks small for the canvas). Thai at these sizes (lobby-1440x900-th-dark-lite, "สัปดาห์นี้ยังไม่ได้เรียน", "อีก 200 XP ถึงเลเวล 2") is cramped.
3. **P2: header "My learning" button text about 11-12px and the button is about 44px tall** (lobby/courses 1440 and 1920, EN and TH). This is the learner shell, not a target file. Below the 48px learner target and 16px body. Not checked in DOM.
4. **P2: 768 tablet course map clips and overlaps** (courses-768x1024-en-dark): a decorative island is cut off at the left edge (A1-A2) and right edge (E-F 3), and the compass medallion sits on top of a drawn island at A4. The parchment disc (`course-sea.css:62`) keeps it readable, but the z-order collision looks like a mistake. At 1440/1920/1366 the island cluster also runs under the C/D column letters (letter "C" and "D" covered by islands in courses-1440x900-en-light and courses-1366x768-th-light). `SeaMapOverlay.tsx:35`, `course-sea.css:56-57`.
5. **P2: the course-name plaque covers island art on desktop** (courses-1440/1920/1366): the "1 Coding Knight / 0 of 12 done" plaque sits over the top-row islands (C1-D1). It reads fine but hides the art and the D column letter at 1366 TH.
6. **P3: phone course map has no "All courses" or "Pause the island motion" pills** (courses-390x844-*, courses-375x812-*). On phone the 2D fallback is shown, so the Pause pill is hidden by design (`CourseChart.tsx:261`, `!fallback`); "All courses" also not visible in the phone header. Not checked whether it is reachable elsewhere.
7. **P3: phone lobby bottom nav overlaps the next card at first paint** ("Test Garden" chip cut under the bottom bar in lobby-375x812-en-light, lobby-390x844-th-dark). This is normal scroll content, not clipped content, but the cut line falls right through a chip. Bottom-nav TH labels ("ตารางเรียน", "โลกของฉัน") run edge to edge with almost no gap at 390 (lobby-390x844-th-dark).
8. **P3: next-lesson card on phone drops the hard-step chip and step dots** shown on tablet/desktop (lobby-375x812-en-light vs lobby-768x1024-th-light). This may be on purpose; not checked against the mock.
9. **P3: dark mode Continue / Open course buttons use light lilac with dark text** (lobby-1440x900-th-dark-lite, courses-1920x1080-th-dark). Contrast reads fine by eye; not measured.
10. **P3: desktop 3D sea chart islands render as flat sepia line-art, but phone/Lite islands render in full colour** (compare courses-1440x900-en-light with courses-390x844-en-light-lite). The same page has two looks. Flag for the visual scorer; this is not a mechanical defect.

No horizontal page overflow was seen in any of the 13 pictures. Learner controls in the pictures (Continue, Open course, Play next lesson, stepper circles, bottom-nav tabs, Side quests) look 48px or taller; `course-sea.css:22,39` set `min-height: 48px` (pass). Sub-48 sizes in `student-lobby.css` (week marks 28px at 153-154, avatar 40px at 433/841, badges 26/22px at 608/1068) are on non-interactive or decorative elements (`.lobby-week-mark` is `aria-hidden` in `StudentLobby.tsx:221`). No contrast failure was measured; every contrast note above is by eye.
