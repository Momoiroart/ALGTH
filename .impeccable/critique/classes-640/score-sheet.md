# Self-score sheet: admin new-look Classes list, gate classes-640 follow-ups F1, L1-L4

Scorer: GPT (builder self-score, CLAUDE.md rule 25 step 1). Every live picture below was opened by me.
Mock: no approved Classes-list mock exists in `docs/plan/` (Relief note `docs/design-library/notes/gate-classes-640-d06bafe7.md`); each view is judged against design.md (Lantern Isles, staff Forest Scholar Pine) and the admin-v2 frame, as Relief did.
Live pictures: `.impeccable/critique/classes-640/shots/` (local only, not committed; capture source `capture.cjs` beside them, also local). `-view` = first screen, plain = full page.
Note on phone full-page pictures: the fixed bottom tabs show part-way down the page; that is how a full-page shot draws a fixed bar, not a layout fault (the `-view` pictures show it at the bottom).

| # | View | Mock | Live picture | What is wrong (first) | Score |
|---|---|---|---|---|---|
| 1 | en 1920×1080 | none (design.md + frame) | classes-en-1920.png / -view | Nothing new; "need you" band leaves empty space on the right with 3 cards (was so before) | 93 |
| 2 | th 1920×1080 | none | classes-th-1920.png / -view | Same as 1 | 93 |
| 3 | en 1536×753 | none | classes-en-1536x753.png / -view | Same band space | 92 |
| 4 | th 1536×753 | none | classes-th-1536x753.png / -view | Same band space | 92 |
| 5 | en 1440×900 | none | classes-en-1440.png / -view | "Go to" card text wraps to 2 lines | 92 |
| 6 | th 1440×900 | none | classes-th-1440.png / -view | TH "Go to" lines wrap to 2 lines | 92 |
| 7 | en 1366×768 | none | classes-en-1366.png / -view | As 5 | 92 |
| 8 | th 1366×768 | none | classes-th-1366.png / -view | As 6 | 92 |
| 9 | en 1366×657 | none | classes-en-1366x657.png / -view | Short screen: table starts below the fold (band + overview first) | 91 |
| 10 | th 1366×657 | none | classes-th-1366x657.png / -view | As 9 | 91 |
| 11 | en 1280×609 | none | classes-en-1280x609.png / -view | Top bar on 2 rows (shell, Claude fix 11); table below the fold | 90 |
| 12 | th 1280×609 | none | classes-th-1280x609.png / -view | Table below the fold | 91 |
| 13 | en 1366×657 @110% | none | classes-en-1366x657z110.png / -view | Top bar puts "Sign out" on a second row (shell, Claude); pager note wraps | 90 |
| 14 | th 1366×657 @110% | none | classes-th-1366x657z110.png / -view | Pager note wraps | 91 |
| 15 | en 1024×768 | none | classes-en-1024.png / -view | Menu is a 4-column grid; "Go to" 2+1 leaves a gap (was so before); pager note on its own line | 91 |
| 16 | th 1024×768 | none | classes-th-1024.png / -view | As 15 | 91 |
| 17 | en 800×1000 | none | classes-en-800.png / -view | "need you" cards 2+1; branch chips 5+1 leave "No branch" alone on a row (was so before); top bar icon-only | 90 |
| 18 | th 800×1000 | none | classes-th-800.png / -view | As 17 | 90 |
| 19 | en 768×1024 | none | classes-en-768.png / -view | As 17 | 90 |
| 20 | th 768×1024 | none | classes-th-768.png / -view | As 17 | 90 |
| 21 | en 640×900 | none | classes-en-640.png / -view | Chips 4+2; table stacked (14 px labels); "Go to" 2+1 | 90 |
| 22 | th 640×900 | none | classes-th-640.png / -view | As 21 | 90 |
| 23 | en 375×812 | none | classes-en-375.png / -view | Search placeholder clipped (312 px text in 283 px box; the visible label above carries the full words) | 90 |
| 24 | th 375×812 | none | classes-th-375.png / -view | TH "no weekly time" wraps to 2 lines beside the button | 90 |
| 25 | en 360×740 | none | classes-en-360.png / -view | As 23 | 90 |
| 26 | th 360×740 | none | classes-th-360.png / -view | As 24; band subtitle wraps | 90 |

Lowest view: 90. No view under 90. No averaging.

## Measured (capture.cjs, report.json, all 26 views)

| Check | Result |
|---|---|
| Sideways page scroll | none in 26/26 (scrollWidth = clientWidth) |
| F1 side links (desktop + school laptop sizes) | 44 px each; phone bottom tabs 55 px |
| Targets under 44 px (main + nav) | 0 in 26/26 |
| Lowest text contrast | 4.71:1 |
| L1 table box Tab stop | tabindex absent while the table box does not scroll (26/26 not overflowing); Tab from search goes button → button → button, never a box |
| L2 dates cell, no meetings | "No meetings booked" / "ยังไม่ได้จองคาบเรียน" |
| L3 search | whole filter row, max 720 px; label on 1 line from 640 px up, 2 lines on phones; placeholder fits except en-375/en-360 |
| L4 text size | table head, small lines, stacked labels and "Go to" lines 14 px. Left at 13 px: `.ops-badge` pill (design.md allows 13-14 px badges) and the shell role switcher (Claude's file) |
| Data left behind | 0 writes (every non-GET table call aborted; 0 aborted, so none tried). RPCs read: platform_health, my_fee_access, get_teaching_context, staff_password_pending, class_meeting_dates, list_parent_registrations |

Not checked: screen reader output, real touch device, Thai-locale native select controls, dark mode.
