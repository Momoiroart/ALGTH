# Impeccable Assessment B, round r15 (detector + evidence measurements)

- Worktree: `C:/prototype1/.worktrees/relief-tester`, code head `dbdd3eeb` (checked with `git rev-parse --short HEAD`).
- Assessor: independent reviewer B, read-only. No source file was edited. No other `impeccable-assessment-*` file was read.
- Tools: Impeccable 4.9.0 `detect --json` + `impeccable:impeccable` audit playbook (context loaded via `impeccable context`), `ui-ux-pro-max` Quick Reference (sec 1 accessibility, sec 2 touch, sec 6 colour, sec 7 motion), Python 3.14 + PIL 12.3.0.
- Measurement scripts (scratch, outside the repo): `%TEMP%/ib15s/m.py` (contrast), `s.py` / `s2.py` (seams), `d.py` (dock past the fold).

## 1. Detector (`impeccable detect --json`)

All 10 runs exited **0**. All findings are `advisory`. None are blocking.

| File | Exit | Findings |
|---|---|---|
| features/student/StudentLobby.tsx | 0 | none |
| features/student/chart/CourseChart.tsx | 0 | none |
| features/student/chart/course-sea.css | 0 | none |
| features/student/student-lobby.css | 0 | 6 × design-system-font-size: L562 1.05rem, L684 1.3rem, L879 1.05rem, L934 1.05rem, L1090 1.2rem, L1253 1.5rem |
| packages/ui/src/gameZone.tsx | 0 | none |
| packages/ui/src/gameZone.css | 0 | none |
| packages/ui/src/grid.css | 0 | 10: bounce-easing ×3 (L24, L34, L52); design-system-radius ×2 (L26 3px, L28 2px); design-system-color ×5 (L128 #064e3b, L129 #14532d, L131 #3b0764, #a855f7, rgba(168,85,247,.35)) |
| packages/ui/src/lesson-shell.css | 0 | 2 × bounce-easing (L43, L49, cubic-bezier(.34,1.56,.64,1)) |
| features/student/players/grid.css | 0 | none |
| packages/ui/src/tokens.css | 0 | 1 × bounce-easing (L101, the token itself) |

Note on bounce easing: design.md / CLAUDE.md ask for an "elastic stepper 420 ms", so the overshoot curve is on-brief. It is reported here as TASTE only.

## 2. Code audit (the 10 files)

| Check | Result |
|---|---|
| Raw hex outside tokens.css | **FAIL (1 file).** `packages/ui/src/grid.css` L128 `color:#064e3b`; L129 (dark) `#14532d / #bbf7d0 / #22c55e`; L131 (dark) `#3b0764 / #f3e8ff / #a855f7 / rgba(168,85,247,.35)`. Every other file has 0 hex. |
| Raw radii | grid.css L26 `3px`, L28 `2px` (these are bridge plank and support details: decorative, not controls). Every other radius uses `var(--radius-*)` or 50%. |
| Learner text under 14 px | None found. The smallest literal is student-lobby.css L485 `0.875rem` = 14 px (quest-scroll-badge). `--type-small` = 14 px. Literal rem sizes in student-lobby.css (0.9rem, 1.05rem, 1.28rem…) are off the ramp (detector) but are not under 14 px. |
| Targets under 48 px (learner) | **`kit-trail-nav`** (grid.css L134) is a `<button>` that is **32 × 48 px**: the width is under 48. It is visible as the ‹ › stage-scroll buttons on 390/375/768 lessons. `kit-step-node` is 48 min ✔. `kit-step-dot` (32 px) sits inside a 48 px node ✔. lobby-week-mark 28 px, side-quest badge 26/22 px and friend/companion images are not separate targets (they sit inside larger controls or are display only). |
| Hard-coded UI strings | None in the 3 TSX files. The only English literals are in comments ("Pong is here", "Stage clear"). The Thai found in StudentLobby.tsx L231 is a comment. The lobby badge "Lantern Garden" comes from data (`auth.student.world_name`), not from i18n. |
| Thai คุณ / เธอ / นักเรียน | 7 hits in student.th.ts, all `คุณครู` (the teacher). No line addresses the learner as คุณ/เธอ/นักเรียน ✔. |
| Reduced motion | gameZone.css (prefers-reduced-motion + `data-motion=calm` for cloud/sun/shimmer/bloom/overlay), grid.css (each animation has both branches), lesson-shell.css (L308 media + L315-326 calm), course-sea.css L44-45, student-lobby.css L24 + L1219 ✔. players/grid.css has no motion. tokens.css calm sets every duration to .01ms ✔. |
| Lite | tokens.css `:root[data-lite]` drops e1-e3 and card shadows. course-sea.css L110 and student-lobby.css L1235-1302 have Lite branches. Lite captures show the course map without the Pause and Move/Turn bar (as intended for the still map: not verified against a spec). |

## 3. Captures opened personally (31)

Lessons: desert 1440 EN light, 1440 EN dark, 1366 EN dark, 375 TH light, 2560 TH light, TV TH dark. Frost 1440 EN dark, 390 TH light, 768 EN light, 1920 TH dark, TV EN light. Star 1440 TH dark, 375 EN dark, 1366 EN light, 2560 EN light, 768 TH dark.
Pages: lobby 1440 EN light, 1440 TH dark, 390 EN light-lite, TV EN dark, 1366 TH light, 768 EN dark, 2560 TH dark. Courses 1440 EN light, 390 TH dark, 1440 TH dark-lite, TV TH light, 768 TH light, 375 EN light, 1440 EN light-lite.

## 4. WCAG contrast (58 samples, PIL: the main background colour of each box vs the 98.5th-percentile contrast pixel)

| Capture | Sample | fg / bg | Ratio | Verdict |
|---|---|---|---|---|
| frost 1440 EN dark | Queued program | #1b2440 / #fff8e7 | 14.45 | pass |
| frost 1440 EN dark | **Play (disabled, 0 queued)** | #293348 / #6d6791 | **2.41** | below 4.5 (disabled = WCAG-exempt) |
| frost 1440 EN dark | Clear (disabled) | #2c344b / #929396 | 4.02 | below 4.5 (exempt) |
| frost 1440 EN dark | 0 queued chip | #1b2440 / #f4e3bc | 12.06 | pass |
| frost 1440 EN dark | Fewest: 6 chip | same | 12.06 | pass |
| frost 1440 EN dark | Saved | #86efac / #20283b | 10.47 | pass |
| frost 1440 EN dark | Stage 1 of 12 | #ecf0fb / #2b3148 | 11.26 | pass |
| frost 1440 EN dark | Sword dock button | #15214f / #ac97de | 6.05 | pass |
| frost 1440 EN dark | Arrow dock button | #15213a / #ad97de | 6.30 | pass |
| frost 1440 EN dark | Repeat count label | #f8fcff / #1b2440 | 14.83 | pass |
| frost 1440 EN light | **Play (disabled)** | #feffff / #c0b0e6 | **1.98** | below 4.5 (exempt) |
| frost 1440 EN light | **Clear (disabled)** | #979ca9 / #fefcf4 | **2.67** | below 4.5 (exempt) |
| frost 1440 EN light | 0 queued chip | | 12.06 | pass |
| frost 1440 EN light | Saved | #166534 / #fff | 7.13 | pass |
| star 1366 EN light | Queued program | | 14.45 | pass |
| star 1366 EN light | **Play (disabled)** | #f0f0f1 / #b1a2d8 | **2.04** | below 4.5 (exempt) |
| star 1366 EN light | **Clear (disabled)** | #898d9b / #f0ede6 | **2.83** | below 4.5 (exempt) |
| star 1366 EN light | 0 queued / Fewest chips | | 12.06 / 12.06 | pass |
| star 1366 EN light | Torch dock | #fff / #9a3412 | 7.31 | pass |
| star 1366 EN light | Saved | | 7.13 | pass |
| star 1366 EN light | Next lesson (locked) | #5b6279 / #fff | 6.02 | pass |
| star 1440 TH dark | **เล่น (disabled)** | #192339 / #5d5782 | **2.35** | below 4.5 (exempt) |
| star 1440 TH dark | ล้าง (disabled) | #1c243c / #838487 | 4.11 | below 4.5 (exempt) |
| star 1440 TH dark | เข้าคิว chip | | 11.98 | pass |
| star 1440 TH dark | คบเพลิง dock | #fff / #9a3412 | 7.31 | pass |
| desert 1440 EN light | 0 taps / Fewest chips | | 12.06 / 12.06 | pass |
| desert 1440 EN light | Stage 1 of 12 | #1b2440 / #f1effb | 13.46 | pass |
| desert 1440 EN light | Pong muted line | #5b629d / #fff | 5.67 | pass |
| desert 1440 EN light | Keyboard hint (dock) | #cbcdd4 / #1b2440 | 9.63 | pass |
| desert 1440 EN light | Stage stars ring (non-text) | #8c8576 / #fff | 3.66 | pass (3:1 UI) |
| desert 1440 EN light | Next lesson locked | | 6.02 | pass |
| desert 1440 EN light | Stepper locked "2" (disabled) | #a7aab2 / #fdfcfa | 2.27 | below (exempt, locked) |
| desert 1440 EN dark | 0 taps chip | | 12.06 | pass |
| desert 1440 EN dark | Stage stars ring | #98a5bf / #20283b | 5.93 | pass |
| desert 1440 EN dark | Arrow dock button | | 6.30 | pass |
| desert 1440 EN dark | Keyboard hint | | 9.63 | pass |
| desert 1440 EN dark | Pong muted line | #b2c3d2 / #20283b | 8.14 | pass |
| desert 1440 EN dark | Stepper locked "2" | #6b758a / #1b2232 | 3.43 | below (exempt) |
| courses 1440 EN light | Map sign title | #1b2440 / #fef7e6 | 14.32 | pass |
| courses 1440 EN light | Map sign "0 of 12 done" | #8a5a2b / #fef7e6 | 5.49 | pass |
| courses 1440 EN light | You are here | | 14.32 | pass |
| courses 1440 EN light | Grid letter A | #22273e / #faf1df | 13.11 | pass |
| courses 1440 TH dark-lite | อยู่ตรงนี้ | | 14.32 | pass |
| courses 1440 TH dark-lite | Map sign TH | | 14.45 | pass |
| lobby 1440 EN light | Next lesson gold badge | #fff / #8a5a12 | 5.91 | pass |
| lobby 1440 EN light | Side quests "4" badge | | 5.91 | pass |
| lobby 1440 EN light | Lantern Garden tag | #8a5a12 / #fff8e7 | 5.58 | pass |
| lobby 1440 EN light | Today | #7652c8 / #faf8f2 | 5.19 | pass |
| lobby 1440 EN light | Continue | #fff / #7652c8 | 5.51 | pass |
| lobby 1440 TH dark | บทเรียนถัดไป gold badge | | 5.91 | pass |
| lobby 1440 TH dark | ไปต่อ | #15213a / #ad97de | 6.30 | pass |
| lobby 1440 TH dark | วันนี้ | #ad97de / #151b2b | 6.75 | pass |
| lobby 1440 TH dark | quests badge | | 5.91 | pass |
| lobby 1440 TH dark | sub text | #b0bdd5 / #20283b | 7.76 | pass |

Every active text sample passes 4.5:1. Every failure is a disabled control (Play/Clear before anything is queued, and locked stepper stops). These are WCAG-exempt, but see finding F3.

## 5. Background seams (any single column/row in the game scene where neighbouring luminance jumps by more than 12)

First pass (whole scene): the highest row share was 60.4% (desert 1440, y=464) and 87.2% (frost 390, y=510). Both are the **top edge of the game tile strip**, not the backdrop. Second pass, with the tile strip and queue bar bands masked:

| Capture | Max column share | Max row share | Baked frame (>50%)? |
|---|---|---|---|
| desert 1440 EN light | 27.0% @x=107 | 37.9% @y=363 | no |
| desert 1440 EN dark | 26.7% @x=107 | 38.0% @y=363 | no |
| frost 1440 EN dark | 34.2% @x=51 | 16.0% @y=603 | no |
| frost 1440 EN light | 34.2% @x=51 | 16.0% @y=603 | no |
| star 1440 TH dark | 24.4% @x=108 | 14.6% @y=725 | no |
| star 1366 EN light | 23.1% @x=100 | 12.3% @y=618 | no |
| desert TV TH dark | 13.7% | 8.4% | no |
| frost TV EN light | 21.5% | 8.4% | no |
| star 2560 EN light | 11.2% | 8.8% | no |
| frost 390 TH light | 43.0% @x=76 | 22.4% @y=414 | no (highest; watch) |

No backdrop has a baked frame line. Desert y=363 (38%) is the far dune ridge, seen on the picture.

## 6. Findings

| # | Sev | Tag | Finding | Evidence |
|---|---|---|---|---|
| F1 | **P1** | MOCK-MISMATCH | In the queue lessons (Frost, Star), the dock runs past the first screen at every desktop size up to 1920 (and TV at 2x = 1920 CSS). The help line under the buttons is cut, and at 1366 the buttons sit on the bottom edge. Desert fits. The 2560 captures fit. Laptop sizes are primary. | `d.py`: light captures frost/star 1366, 1440, 1920, 768, tv all run past the bottom; desert light none. Pictures: lesson-star-1366x768-en-light (hint cut at y≈760), lesson-frost-1920x1080-th-dark, lesson-frost-tv3840x2160-en-light, lesson-star-1440x900-th-dark |
| F2 | P2 | REGRESSION-risk / code | grid.css uses raw hex for the kit-trail done/now states (L128, L129, L131). This breaks "tokens only" (100% code check). | detector + grep |
| F3 | P2 | TASTE | The disabled Play/Clear have very low contrast (1.98-2.83 light, 2.35-4.11 dark). WCAG exempts them, but for Grade 5 learners the Play button reads as missing, not "not yet". Light Clear (#979ca9 on near-white) is close to invisible. | frost-1440 light, star-1366 light, star-1440 TH dark |
| F4 | P2 | MOCK-MISMATCH | `kit-trail-nav` (‹ ›) is 32 px wide (learner rule = 48). | grid.css L134; lesson-frost-390x844-th-light, lesson-star-768x1024-th-dark |
| F5 | P3 | TASTE | In Thai, the stage title leaves a one-word orphan "ธง" on its own line. | lesson-desert-tv3840x2160-th-dark, lesson-desert-2560x1440-th-light |
| F6 | P3 | TASTE | Thai lobby shows the English world name "Lantern Garden" (data value `world_name`, not i18n). | lobby-1440x900-th-dark, lobby-1366x768-th-light |
| F7 | P3 | TASTE | Off-ramp literal font sizes in student-lobby.css (6 detector hits plus other 0.9/1.28rem literals). Not under 14 px. | detector |
| F8 | P3 | TASTE | Bounce curve flagged in tokens/lesson-shell/grid. It is on-brief (elastic stepper), so it is listed only. | detector |
| F9 | P3 | TASTE | At 2560, lobby text in the hero and HUD looks small against the wide stage (layout does not scale up type). | lobby-2560x1440-th-dark |

No P0. No clipping of text inside a control or sign was seen in the 31 opened pictures. The map signs, "You are here", Pong and the compass are all inside the frame at 375-TV.

## 7. Checks NOT run

- No side-by-side comparison with the approved mocks in `docs/plan/mocks/` (that is out of this brief). The MOCK-MISMATCH tags rest on plan rules (one screen per task, 48 px), not on a mock picture.
- No live browser: reduced-motion, calm and Lite behaviour were checked in code only, not run. There are no Lite captures for lessons. Keyboard/focus order and screen reader were not checked.
- School laptop sizes 1366×657, 1280×609, 1536×753 and 110% zoom: no captures in r15.
- Full i18n key parity EN/TH was not run. Only the 3 TSX files were scanned for literals.
- 146 of 177 captures were not opened personally. They were covered only by the scripted dock scan (`d.py`). Dark-theme mobile hits in that scan may be false positives, because the page background is close to the dock colour.
- Contrast is measured from pixels (antialiasing can lower a ratio a little). It is not from computed CSS.
