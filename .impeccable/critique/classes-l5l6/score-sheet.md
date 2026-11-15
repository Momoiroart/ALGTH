# Self-score sheet: admin Classes list, gate classes-640 L5 + L6

Scorer: GPT (builder self-score, CLAUDE.md rule 25 step 1). Every live picture below was opened by me.
Mock: no approved Classes-list mock exists in `docs/plan/` (Relief note gate-classes-640-d06bafe7); judged against design.md and the admin-v2 frame, as in the classes-640 sheet.
Live pictures: `.impeccable/critique/classes-l5l6/shots/` (local only; capture source `capture.cjs` beside them). Only the views this change touches are scored; the other sizes are the classes-640 sheet (b96f39eb) and do not change.

| # | View | Mock | Live picture | What is wrong (first) | Score |
|---|---|---|---|---|---|
| 1 | en 375×812 | none (design.md + frame) | classes-en-375-view.png, -band, -search | Band subtitle wraps under the heading (was so before) | 93 |
| 2 | th 375×812 | none | classes-th-375-view.png, -band, -search | Nothing new found | 93 |
| 3 | en 360×740 | none | classes-en-360-view.png, -band, -search | As 1 | 92 |
| 4 | th 360×740 | none | classes-th-360-view.png, -band, -search | TH placeholder close to the box edge (fits, 249/268 px) | 92 |
| 5 | en 768×1024 | none | classes-en-768-band.png | Unchanged (2+1 cards) | 92 |
| 6 | en 1440×900 | none | classes-en-1440-view.png | Unchanged; shorter placeholder | 92 |

Code checks: vitest admin-v2 + i18n + ClassesTab 759/767 in the full batch; the 8 failures were one file (ClassesTabDeclineFocus, not touched) timing out under load (9.5 s first test), and it passes 8/8 run alone. tsc 0. build 0.
