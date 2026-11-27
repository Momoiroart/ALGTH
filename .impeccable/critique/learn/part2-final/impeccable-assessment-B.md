# Impeccable critique - Assessment B (Detector + Browser Evidence)

Worktree: `C:\prototype1\.worktrees\relief-tester` · branch `relief/tester-1120` · HEAD `d2a3b06c` · 2026-11-27
Scope: student Learn pages, `/learn` lobby and `/learn/courses` sea map.

## 1. Detector runs (Impeccable 4.9.0)

Run from the worktree root with
`C:/Users/wee__/.claude/plugins/cache/impeccable/impeccable/4.9.0/skills/impeccable/scripts/impeccable detect --json <file>`

| Target | Exit | JSON |
|---|---|---|
| `platform/apps/web/src/features/student/StudentLobby.tsx` | 0 | `[]` |
| `platform/apps/web/src/features/student/chart/CourseChart.tsx` | 0 | `[]` |
| `platform/apps/web/src/features/student/chart/ModuleIslandScene.tsx` | 0 | `[]` |

Summary: the detector found 0 problems in the 3 markup files. As instructed, the CSS files were not passed to the detector. That means the CSS-level token and contrast problems below were **not** covered by the detector. They come from reading the CSS by hand.

## 2. Browser evidence

**Live overlay injection was not run.** This assessment had no live browser session and no detector-overlay injection tool, so the evidence is the Playwright captures of the signed-in pages already in `.scratch/part2-capture-r2/`. The capture set has TH only at 1920 and 2560. There is no `lobby-390x844-th-light.png`, so I opened `lobby-1920x1080-th-light.png` and `lobby-390x844-en-light.png` in its place. **Phone TH was not checked.**

Captures opened with the Read tool (7):
1. `lobby-1440x900-en-light.png`
2. `lobby-1440x900-en-dark.png`
3. `lobby-375x812-en-dark.png`
4. `lobby-390x844-en-light.png` (stands in for 390 TH light, which is missing)
5. `lobby-1920x1080-th-light.png` (the TH check)
6. `courses-390x844-en-light.png`
7. `courses-1440x900-en-light.png`

Not opened: the remaining 29 PNGs in that folder.

## 3. Findings

1. **P1 - Contrast: white 13px label on an amber gradient.** `.quest-scroll-badge` ("Next quest" / "ภารกิจถัดไป") uses `background: linear-gradient(135deg, #f59e0b, #b8860b); color: #fff; font-size: 0.8125rem`. Estimated contrast is about 2.1:1 at #f59e0b and about 3.3:1 at #b8860b. Both are below the 4.5:1 needed for small text. You can see it in every lobby capture. File: `student-lobby.css` ~466-478.
2. **P1 - Contrast: green text on a pale green fill.** The voyage "done" state uses `background: #e6f4ea; border-color/color: #10b981`, and `color: #10b981` also appears at line 302. Estimated contrast is about 2.4:1. This was not seen in a capture, because no stop is done for this account. File: `student-lobby.css` 273-275, 302.
3. **P1 - Learner touch targets under 48 px (rule: 48 px for learners).** All of these are interactive:
   - `.voyage-stop` is a `<Link>` (StudentLobby.tsx 286-295) at 38x38 (css 259-260), 34x34 on narrow screens (1140-1141), and 46x46 when current (279-280). Captures: the 2/3/4 circles measure about 38 px at 1440.
   - `.lobby-tile-world` is a `<Link>` (tsx 242) with `min-height: 44px` (css 186). It is visually tall in the captures, but the declared minimum is too low.
   - `.side-quest-close-btn` is 44x44 (css 685-686).
   - `.side-quest-link` has `min-height: 44px` (css 773).
   - `.lobby-course-card` has `min-height: 44px` (css 886).
   - `.side-quest-toggle` has `min-height: 46px` (css 576).
   - The header "My learning" pill in the app shell is about 44 px tall at 1440. Its file is outside this scope.
4. **P2 - Raw hex instead of tokens (rule: tokens only).** `student-lobby.css` has raw hex at lines 54, 94, 124, 273-275, 302, 306 and 466-478 (#b8860b, #f59e0b, #10b981, #e6f4ea, #fff). The mask `#000` at 374-375 is acceptable. `course-sea.css`: 0 raw hex.
5. **P2 - Small text (under 16 px) in learner UI.** Sizes of 0.8125-0.86 rem (13-13.8 px) appear at css 88, 107, 145, 310, 477, 497, 519, 932 and 1053. Visible examples are the weekday letters, "Hardest 1", the "Test Garden" chip, the "Next quest" badge and the stepper caption. In TH at 1920, the weekday abbreviations (จ อ พ พฤ ศ ส อา) and "ยากสุด 1" are very small for Thai script.
6. **P2 - Dark mode: the header "My learning" pill has low contrast.** It is purple text on a dark purple fill, about 12-13 px (`lobby-1440x900-en-dark`). Its file is outside the 3 targets (shell).
7. **P2 - Phone lobby (375/390): the hero stage is pushed below the fold.** The first screen shows the stats, the stepper and the quest card. The "Test Garden" chip and the stage start under the bottom nav (`lobby-375x812-en-dark`, `lobby-390x844-en-light`). This is clipped content, but it does not overlap anything: the bottom nav sits above it and the page scrolls. Check it against the mock.
8. **P2 - Courses 1440: the map crops the top islands, and the action rows sit at the fold.** Islands at the top edge of the map are cut off by the map frame (`courses-1440x900-en-light`). The course chips row below the "Stop 1" bar starts at about 890 px, so at 900 px high it is cut off.
9. **P3 - Courses 390: large empty sky, and the second course card is under the bottom nav.** On the phone, the map is mostly empty pale sea above and below one island (`courses-390x844-en-light`). The "1 · Coding Knight" card is half hidden behind the bottom nav at first paint (it scrolls).
10. **P3 - Lobby desktop hero: unbalanced empty space.** At 1440 and 1920 the left half of the stage is empty. Only the chip and the speech bubble sit there, while the quest card hugs the bottom right. This is a layout and composition note, not a mechanical defect.

I saw no text overlap, no z-order fight and no horizontal overflow in the 7 captures I opened. Layout shift risk was not measured (static captures only).
