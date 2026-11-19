# Impeccable critique: admin new-look Classes list (gate classes-640 follow-ups)

Surface mode: Operate (admin tool). Design file: design.md "Lantern Isles", staff palette Forest Scholar Pine. Base: gpt/admin-classes-640 rebased onto P4 round 4 (5755dbf1).

## What changed (Relief gate classes-640 d06bafe7: F1, L1-L4)
- **F1 side links 44 px.** The shell's short-screen rule set 40 px menu links under 850 px tall; the admin-v2 frame now keeps them at 44 px (workspace.css). Measured 44 px at 1366×657, 1280×609, 1536×753 and 110% zoom.
- **L1 table box Tab stop only when it scrolls.** New `ScrollRegion` (ClassRowParts.tsx): a ResizeObserver gives the box `tabIndex=0` only when its content is wider than the box, so keyboard users can scroll it then, and never land on a box that does nothing. Named region with the group label.
- **L2 empty dates cell.** Once meeting dates are loaded and a class has none, the cell says "No meetings booked" / "ยังไม่ได้จองคาบเรียน" (existing i18n key `classPage.noMeetings`); while loading it stays empty.
- **L3 search takes the whole filter row**, up to 720 px (it had one of four columns and clipped its placeholder at 1024 px).
- **L4 no text under 14 px** in the table (head, small lines, stacked labels) and in the "Go to" cards on this page (scoped to `.admin-classes-list`).

## Heuristics (Nielsen, 0-4)
| Heuristic | Score | Note |
|---|---|---|
| Visibility of status | 4 | Count line, "need you" band, page x of y, "No meetings booked" |
| Match with the real world | 4 | Plain staff words, TH reads naturally |
| User control | 3 | Branch chips + search; pager; no undo needed (read only) |
| Consistency | 3 | Same frame, chips, buttons as Today; first "need you" card has the wide button by design (school-today.css), the others compact |
| Error prevention | 4 | Read only list |
| Recognition over recall | 4 | Visible label above search, labelled stacked rows |
| Flexibility | 3 | Search across code/name/course/teacher/branch |
| Minimal design | 3 | Short screens push the table below the band |
| Error recovery | n/a | No errors on this page in the capture |
| Help | 3 | Help button in the bar |

## Still wrong or not mine
- `.ops-badge` status pill stays 13 px (design.md allows 13-14 px badges).
- Shell role switcher "School admin"/"Teaching" is 13 px and the EN top bar wraps at 1280×609 and at 110% zoom: Claude's shell files (Claude fix 11). Not changed here.
- EN phone search placeholder clipped at 375/360; the visible label carries the full words. Shorter EN placeholder is a copy choice; left as is.
- Wide sizes: the "need you" band with 3 cards leaves space on the right (before this change).
- 768/800: branch chips 5+1 leave one chip alone on a row (before this change).

## UI/UX Pro Max checklist
- Accessibility: contrast ≥ 4.5 (min 4.71) PASS; focus/keyboard: Tab never lands on a non-scrolling box PASS; labels visible PASS; region names PASS.
- Touch: all targets ≥ 44 px (0 under) PASS; spacing ≥ 8 px PASS.
- Layout: no sideways scroll at 13 sizes × TH/EN PASS; stacked table under 760 px box PASS.
- Type: body 16 px, small text 14 px (badge 13 allowed), Thai line height 1.6 PASS.
- Forms: visible label, helper text under search PASS.
- Not checked: screen reader output, real touch device, dark mode.

Kit pieces used: none. Craft tools: not applicable (no images or motion in this job).
