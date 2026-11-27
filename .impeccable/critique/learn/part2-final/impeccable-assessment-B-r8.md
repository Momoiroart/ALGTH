# Impeccable Assessment B (r8): detector + browser evidence

Worktree `C:\prototype1\.worktrees\relief-tester`, code HEAD `30a33c30` (checked with `git rev-parse --short HEAD`).
Scope: student lobby (`/learn` home) and course chart (`/learn` courses), Part 2.

**Live overlay was NOT run** (not available). Evidence is the detector on the four markup files and the saved signed-in captures in `.scratch/part2-capture-r8/`. No pixel colour measurement was possible (Python PIL is not installed), so every contrast note below is by eye and marked "not measured".

## 1. Detector

Command, run from the worktree root for each file:
`"C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable" detect --json <file>`

| File | Exit | JSON |
|---|---|---|
| platform/apps/web/src/features/student/StudentLobby.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/CourseChart.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx | 0 | `[]` |
| platform/apps/web/src/features/student/chart/SeaMapOverlay.tsx | 0 | `[]` |

Summary: 0 detector findings across 4 files. (The sh launcher worked; the .cmd launcher was not needed.)

## 2. CSS read (not run through the detector)

- `student-lobby.css` (1228 lines), `chart/course-sea.css` (74 lines): no raw hex colour found (regex `#[0-9a-fA-F]{3,8}`); all colours are `var(--...)` tokens.
- Sub-48 px sizes found are all non-interactive: `.lobby-week-mark` 28 px (student-lobby.css:153, `aria-hidden` span, StudentLobby.tsx:219), `.voyage-friend-icon` 32 px (:297), `.lobby-stage-speaker` 40 px (:433, image inside a `<p>`, StudentLobby.tsx:307), `.companion-avatar-img` 40 px (:841), `.side-quest-toggle-badge` 26/22 px (:608, :1068, a badge inside the 48 px toggle), map grid labels 22 px (course-sea.css:60). Learner buttons: `.course-sea-next` and `.course-sea-open` `min-height: 48px` (course-sea.css:22, :39); phone side-quest toggle 48x48 (student-lobby.css:1043-1051).
- Smallest text token `--type-small` = 14 px (packages/ui/src/tokens.css:21). Literal sizes 0.875rem (student-lobby.css:478) and 0.9rem (:268, :438, :966) are 14-14.4 px, so no body text under 14 px in these two files.

## 3. Captures opened (18)

lobby-1440x900-en-light, lobby-1440x900-th-dark, lobby-1440x900-en-dark-lite, lobby-1366x768-th-light, lobby-2560x1440-en-light, lobby-768x1024-en-light, lobby-390x844-th-light, lobby-390x844-en-dark-lite, lobby-375x812-en-dark,
courses-1440x900-en-light, courses-1440x900-th-dark, courses-1440x900-en-light-lite, courses-1920x1080-en-dark, courses-2560x1440-th-light, courses-768x1024-th-dark, courses-390x844-en-dark, courses-390x844-th-light-lite, courses-375x812-th-light.

Covers both pages, EN and TH, light and dark, phone / tablet / desktop / 2560, and Lite (desktop and phone).

No horizontal overflow, no clipped learner buttons, no invisible controls and no z-order fault over a control seen in any of the 18.

## 4. Findings

1. **P2 - Developer status strip visible to learners (2560, courses TH light).** Bottom-right "เชื่อมต่อ Supabase แล้ว" plus a tiny "ตรวจสอบอีกครั้ง" button; text is visibly well under 14 px and the button looks under 48 px tall; it names a vendor ("Supabase") in Thai learner UI. Not in the four target files (app shell / connection status), so the owner of the shell must decide; only seen where the page is short enough to show the footer. Size not measured.
2. **P2 - "Test Garden" chip shows English in Thai views** (lobby-1440x900-th-dark, lobby-1366x768-th-light, phone TH). Either seed/course data name or an untranslated string; i18n rule says all UI text TH + EN. Source not traced (likely data, not StudentLobby.tsx).
3. **P3 - Phone lobby: the stage chip and companion bubble sit under the fixed bottom nav at first view** (lobby-390x844-th-light, lobby-375x812-en-dark, lobby-390x844-en-dark-lite). Content scrolls, so it is not lost, but the bubble is cut mid-line at the fold. Continue stays fully above the nav (good).
4. **P3 - Thai bottom-nav labels wrap differently by width.** 375x812 TH: "ตาราง / เรียน" and "โลก / ของฉัน" break to two lines; 390x844 TH: single line but nearly touching neighbours ("ตารางเรียน โลกของฉัน"). Not clipped; uneven tab heights at 375. (Nav is shell, not a target file.)
5. **P3 - Orphan line in Thai XP card at 390** (lobby-390x844-th-light): "อีก 200 XP ถึงเลเวล" / "2" - the level number wraps alone. Cosmetic; a non-breaking space between "เลเวล" and the number would keep it together.
6. **P3 - Header "My learning / การเรียนรู้" pill: light-purple text on light lilac (light theme) reads lower-contrast than its neighbours** (lobby-1440x900-en-light, courses-2560x1440-th-light). By eye it is probably at or above 4.5:1 but not measured; shell, not a target file.
7. **P3 - Desktop camera controls (Move/Turn, arrow pad) sit below the fold at 1440x900 and 1920x1080** (courses-1440x900-en-light, courses-1920x1080-en-dark: only the top edge of the Move/Turn pills shows). The hint line "Drag the map... Press Turn to spin it" points at a control the learner cannot see without scrolling. At 2560 they are visible. Phone captures show no Move/Turn controls and no hint; not checked whether that is by design.
8. **P3 - Map pin label on 390 phone shows course name only** (courses-390x844-en-dark: "1 Coding Knight", no "0 of 12 done"), while the bar below carries progress. Consistent with a compact pin, noted only.

No P0 or P1 found in the target files. Contrast: not measured (no pixel tool); dark-mode text and lilac Continue button with dark label read clearly by eye.
