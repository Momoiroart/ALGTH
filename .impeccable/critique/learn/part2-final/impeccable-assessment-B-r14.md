# Impeccable Assessment B — r14 (detector + evidence measurements)

- Worktree: `C:/prototype1/.worktrees/relief-tester`, branch `relief/tester-1120`, head checked `a290d643` (`git rev-parse --short HEAD`).
- Scope: Student lobby (`/learn` home) and Courses map (`My lessons`), files listed below, captures in `captures-r14/` (73 PNGs, viewport-only, signed in).
- Assessor: independent reviewer B. Read-only; this file is the only write. No other `impeccable-assessment-*` file was read.
- Skills loaded: `impeccable:impeccable` (audit; `impeccable context` ran and loaded PRODUCT.md/DESIGN.md), `ui-ux-pro-max` (Quick Reference §1, §2, §5, §6, §7 used as the checklist).

## 1. Impeccable detector (`impeccable detect --json <file>`, run from worktree root, Git Bash)

| File | Exit | Findings |
|---|---|---|
| platform/apps/web/src/features/student/StudentLobby.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/CourseChart.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/course-sea.css | 0 | `[]` |
| platform/apps/web/src/features/student/student-lobby.css | 0 | 6 × `design-system-font-size` (advisory, category quality) |

student-lobby.css advisory lines: 560 `1.05rem`, 682 `1.3rem`, 877 `1.05rem`, 932 `1.05rem`, 1088 `1.2rem`, 1251 `1.5rem` — "Font size outside DESIGN.md type ramp".

**Detector total: 6 findings, all advisory, 0 errors, 0 warnings; every run exit 0.**

## 2. Code audit (the six named files)

| Check | Result | Evidence |
|---|---|---|
| Raw hex outside tokens.css | PASS | No `#rgb/#rrggbb` literal in any of the 6 files (incl. no hex fallbacks in `var()`). |
| Raw border-radius | PASS (with note) | All radii use `--radius-*` tokens except `50%` circles (student-lobby.css 53, 156, 267, 831, 857) and `inherit` (364). Circles are shape, not a ramp value — accepted. |
| Learner text < 14 px | PASS | Smallest literal is `0.875rem` = 14 px (483, Next-lesson badge); `0.9rem` = 14.4 px (273, 443, 971); all others `--type-small` (14 px) or larger. Map grid letters and the "You are here" caption use `--type-small`. |
| Touch targets < 48 px | PASS for interactive | Controls are 48 px (`min-height:48px` / `width/height:48px`: lobby 51-52, 188, 265-266, 285-286, 552, 582, 691-692, 731-732, 779, 829-830, 892; `.course-sea-open`, `.course-sea-next` 48 px). Sub-48 sizes (week mark 28 px, speaker 40 px, avatar 40 px, friend icon 32 px, growth dot 10 px) are non-interactive (`aria-hidden` span / `FriendArt` image) — verified in StudentLobby.tsx 219, 312, 538. |
| Hard-coded UI strings | **FAIL (1)** | StudentLobby.tsx 417: `{auth.locale === 'th' ? 'บันทึกงาน · Dev blog ↗' : 'Dev blog · Updates ↗'}` — inline TH/EN, not in `student.en.ts` / `student.th.ts`. Shown only when `VITE_DEVBLOG_URL` is set (tester site). Other Thai text in the 4 TSX files is in comments only (231, 403). CourseChart.tsx 178 `"Pong is here"` is inside a comment. |
| Thai คุณ / เธอ / นักเรียน | PASS | `student.th.ts`: no `เธอ`, no `นักเรียน`; `คุณ` appears only inside `คุณครู` (teacher) and `คุณสมบัติ` (property) — lines 33, 44, 73, 118, 129, 145, 155. Not second-person address. |
| Reduced motion | PASS (with P3 note) | `calm = prefs.lite || prefs.reducedMotion || isCalm()` (StudentLobby.tsx 40, gates GSAP at 102/119); CourseChart 126 and ModuleIslandScene 30 fall back to 2D on lite/reducedMotion; course-sea.css 44-45; student-lobby.css 23, 1214-1230. Note: `.side-quest-scrim` keyframe fade (632) is only removed under the OS media query, not under `html[data-motion=calm]`; and `transition: all` remains on `.voyage-stop` (274), `.quest-continue-btn` (562), `.side-quest-close-btn` (698). |

## 3. Evidence on captures

### 3.1 Pictures opened personally (28)

Lobby (14): 1440×900 en-light, en-dark, th-dark, en-dark-lite, th-light-lite; 390×844 en-light, th-dark-lite, en-light-lite; 375×812 th-light, en-dark; 768×1024 en-dark, th-light; 1366×768 th-light; 1920×1080 en-light; 2560×1440 th-dark.
Courses (14): 1440×900 en-light, th-dark, en-dark-lite; 390×844 en-light, th-dark-lite, en-light-lite; 375×812 th-light, en-dark; 768×1024 en-dark, th-light; 1366×768 th-light; 1920×1080 en-dark; 2560×1440 th-light.
Covered: both pages, every size (375, 390, 768, 1366, 1440, 1920, 2560), EN + TH, light + dark, Lite (only 1440 and 390 have Lite captures).

### 3.2 WCAG contrast (PIL; per box: background = modal colour, text = pixel with the greatest luminance distance from it)

40 samples measured. Script: `C:/Users/wee__/AppData/Local/Temp/r14b/c.py`.

| Ratio | Capture | Sample | fg / bg |
|---|---|---|---|
| 5.91 | lobby-1440x900-en-dark | Gold "Next lesson" badge | #ffffff / #8a5a12 |
| 5.91 | lobby-1440x900-en-dark | Side quests count "4" | #ffffff / #8a5a12 |
| 5.78 | lobby-1440x900-en-dark | Side quests label | #ad97de / #20283b |
| 5.58 | lobby-1440x900-en-dark | "Test Garden" tag | #8a5a12 / #fff8e7 |
| 13.05 | lobby-1440x900-en-dark | Hint bubble text | #ecf0fb / #1f273b |
| 8.30 | lobby-1440x900-en-dark | Card meta "Coding Knight · Module 1" | #b7c3dc / #20283b |
| 6.30 | lobby-1440x900-en-dark | "Continue" on lavender | #15213a / #ad97de |
| 9.69 | lobby-1440x900-en-dark | Tile note "200 XP to Level 2" | #b7c3dc / #151b2b |
| 9.69 | lobby-1440x900-en-dark | Tile note "No lessons yet this week" | #b7c3dc / #151b2b |
| 6.75 | lobby-1440x900-en-dark | "Today" | #ad97de / #151b2b |
| 10.66 | lobby-1440x900-en-dark | My world tile note | #ecf0fb / #33315a |
| 12.90 | lobby-1440x900-en-dark | "Lesson 1 of 5 · Module 1" | #ecf0fb / #20283b |
| 8.30 | lobby-1440x900-en-dark | "Language" label | #b7c3dc / #20283b |
| 5.91 | lobby-1440x900-en-light | Gold "Next lesson" badge | #ffffff / #8a5a12 |
| 5.91 | lobby-1440x900-en-light | Side quests count | #ffffff / #8a5a12 |
| 6.09 | lobby-1440x900-en-light | Card meta | #5b6275 / #ffffff |
| **5.20** | lobby-1440x900-en-light | "Today" (lowest) | #7652c8 / #fbf8f3 |
| 6.09 | lobby-1440x900-en-light | "Language" label | #5b6275 / #ffffff |
| 5.75 | lobby-1440x900-en-light | Tile note "200 XP to Level 2" | #5b6275 / #fbf8f3 |
| 5.91 | lobby-1440x900-th-dark | TH Next-lesson badge | #ffffff / #8a5a12 |
| 8.30 | lobby-1440x900-th-dark | TH card meta | #b7c3dc / #20283b |
| 5.91 | lobby-1440x900-en-dark-lite | Lite dark Next-lesson badge | #ffffff / #8a5a12 |
| 12.79 | lobby-1440x900-en-dark-lite | Lite dark hint bubble | #ecf0fb / #1f293c |
| 14.45 | courses-1440x900-en-light | Map sign title | #1b2440 / #fff8e7 |
| 5.54 | courses-1440x900-en-light | Map sign "0 of 12 done" | #8a5a2b / #fff8e7 |
| 14.45 | courses-1440x900-en-light | Pong "You are here" caption | #1b2440 / #fff8e7 |
| 14.45 | courses-1440x900-en-light | Grid letter A | #1b2440 / #fff8e7 |
| 14.45 | courses-1440x900-en-light | Grid number 3 | #1b2440 / #fff8e7 |
| 6.09 | courses-1440x900-en-light | "Drag the map to look around." | #5b6275 / #ffffff |
| 5.75 | courses-1440x900-en-light | Course bar "0 of 12 done" | #5b6275 / #fff8e7 |
| 5.54 | courses-1440x900-th-dark | TH map sign sub-line | #8a5a2b / #fff8e7 |
| 14.45 | courses-1440x900-th-dark | TH "อยู่ตรงนี้" caption | #1b2440 / #fff8e7 |
| 8.30 | courses-1440x900-th-dark | TH page subtitle | #b7c3dc / #20283b |
| 8.30 | courses-1440x900-th-dark | TH drag hint | #b7c3dc / #20283b |
| 6.16 | courses-1440x900-th-dark | TH course bar sub-line | #b7c3dc / #2f3e4f |
| 14.45 | courses-1440x900-en-dark-lite | Lite dark "You are here" | #1b2440 / #fff8e7 |
| 5.54 | courses-1440x900-en-dark-lite | Lite dark sign sub-line | #8a5a2b / #fff8e7 |
| 14.45 | courses-375x812-en-dark | 375 dark "You are here" | #1b2440 / #fff8e7 |
| 6.16 | courses-375x812-en-dark | 375 dark bar sub-line (box landed on the course bar, not the sign) | #b7c3dc / #2f3e4f |
| 12.90 | courses-375x812-en-dark | 375 dark Continue (outline) | #ecf0fb / #20283b |

**Contrast minimum: 5.20:1** ("Today", lobby light). Every sample ≥ 4.5:1. Gold badge and Side-quests count in dark = 5.91:1 (pass).

### 3.3 Overflow, clipping, frame edge, map overlap

- Horizontal overflow: none seen in any opened picture; right-most pixel column of lobby-390 en-light, courses-390 th-dark, courses-375 th-light is a single page-background colour (no scrollbar, no spill). Captures are viewport-only, so content below the fold was not checked.
- Clipped text: none seen (Thai tone marks on วันนี้ / ภารกิจเสริม / บทเรียนถัดไป intact at every opened size).
- Map grid letters / sign / pin / compass: sign, pin and compass clear at 1366, 1440, 1920, 2560, 390, 375. **At 768×1024 EN (light and dark) Pong's "You are here" caption merges with the row-number "3" disc** — measured: cream pixels form one continuous run x 214→311 at y 601-604 (the "3" disc spans x 213-234, y ~586-612; caption top at y ~599). TH at 768 keeps a 12-14 px gap (disc ends x 231-234, caption starts x 245), so this is EN-only (caption is wider).
- Frame edge: at 768×1024 the drawn birds/gull marks are cut by the map frame at the right edge (x ≈ 722-735, y ≈ 470-610). Decoration only.
- Lite dark lobby: the lantern picture sits in a hard-edged rectangle — measured step #1c2e47 → #282551 at x 436→440 and back at x 840→844 (y 800), spanning the full stage height, with no frame or rounding. Lite light shows the same picture as a framed, rounded square with a gold edge, so the two themes disagree.

## 4. Findings

| # | Sev | Tag | Where | Finding |
|---|---|---|---|---|
| 1 | P2 | REGRESSION (suspect) | courses-768x1024-en-light.png, courses-768x1024-en-dark.png; CourseChart.tsx (here-caption placement) | Pong's "You are here" caption touches/overlaps the grid row number "3" at 768 EN (continuous cream run x 214-311, y 601-604). The brief says nothing covers the grid letters/numbers. TH is clear. |
| 2 | P2 | REGRESSION (suspect) / MOCK-MISMATCH | lobby-1440x900-en-dark-lite.png, lobby-1440x900-th-dark-lite.png; student-lobby.css 1233-1300 | Lite dark: the lantern picture shows as a hard-edged, unframed rectangle (x 440-840, full stage height) on the navy stage. Commit b2a04389 aims for "no hard square"; Lite light frames it properly. I did not open the mock, so the mock match is not checked. |
| 3 | P2 | MOCK-MISMATCH (product must: i18n) | StudentLobby.tsx 417 | Dev-blog link text is hard-coded inline TH/EN, not in student.en.ts / student.th.ts. Tester site only, but it breaks the "all UI text through i18n" must. |
| 4 | P3 | TASTE | student-lobby.css 560, 682, 877, 932, 1088, 1251 | Six font sizes off the DESIGN.md ramp (detector advisory). |
| 5 | P3 | TASTE | student-lobby.css 274, 562, 698; 632 | `transition: all` on three controls; the scrim fade is removed only under the OS reduced-motion query, not under `html[data-motion=calm]`. Low impact (short opacity fade). |
| 6 | P3 | TASTE | courses-768x1024-*.png | The map frame cuts the bird marks at the right edge. Decorative. |
| 7 | P3 | TASTE | lobby-2560x1440-th-dark.png, lobby-1920x1080-en-light.png | At wide sizes the week strip spreads 7 dots across ~700 px, and the Next-lesson card is small inside a very wide, mostly empty stage. The hierarchy weakens; nothing is broken. |

No P0 or P1 found.

## 5. Checks NOT run

- No live browser: no keyboard/focus order, hover/press states, real motion or reduced-motion behaviour, actual tap-target hit areas (sizes come from the CSS only), or `scrollWidth` overflow measurement. Captures are viewport-only, so content below the fold (e.g. lobby "My courses" tiles at most sizes) was not checked.
- Approved mock pictures were not opened, so this is not a mock-vs-live score. MOCK-MISMATCH tags rest on the brief/product musts only.
- The school-laptop sizes (1366×657, 1280×609, 1536×753, 110% zoom) and 1440/390 Lite in TH light courses were not captured or not opened, except as listed in 3.1.
- Contrast is measured on the rendered pixels with a modal-background method. It does not check text over the 3D map water (no such text was found) or non-text contrast beyond the step in finding 2.
