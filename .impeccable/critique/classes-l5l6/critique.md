# Critique: admin Classes list, gate classes-640 LOW follow-ups L5 and L6

Branch gpt/classes-low-l5l6 (base gpt/admin-classes-640 1aa2c1d1). Scorer: GPT (builder self-check). Every picture listed was opened by me.
Mode: Operate (admin task screen). Design: design.md "Lantern Isles", staff Forest Scholar Pine.

## What changed
| Item | Before | After | Where |
|---|---|---|---|
| L5 | Phone "classes need you" band: the first card had its fix button full width, the others a small button beside the text (two layouts in one list) | Every card in the Classes band has one layout on a phone: text, then the fix full width under it | `admin-v2/class-page.css` (@media max-width 639px), `ClassAttentionBand.tsx` adds `class-attention-issues` to both lists |
| L6 | EN search placeholder "Code, class name, course, teacher or branch" was cut at 360-375 | "Code, name, teacher or branch"; the label above still says the full "course" words; TH unchanged | `i18n/operational-courses.en.ts` |

Scope: the new rule targets `.class-attention-issues` only (Classes list and Class register). Today and Families keep their gated first-card-large band (the shared `school-today.css` is untouched).

## Measured (capture.cjs, report.json; synthetic admin, read only, 0 writes aborted)
- Phone 375 and 360, EN and TH: all 3 cards `grid-template-columns` one track (275px / 260px); fix width = card inner width (275/275, 260/260); fix sits below the text on every card; fix height 44 px.
- 640, 768, 1440: unchanged look (cards side by side, fix button 101 px EN / 113 px TH, left aligned).
- Placeholder fits its box at every size: EN 217 px text in a 268 px box at 360; TH 249 px in 268 px at 360 (TH was not changed).
- No sideways scroll at any size.
- Today band on 375 could not show the leak check with data: the demo admin has no Today issues (the list was empty). The rule is scoped by a class only the Classes band carries, so it cannot apply there; not checked live.

## Pictures opened
classes-en-375-band, classes-th-360-band, classes-th-375-view, classes-en-375-view, classes-en-360-search, classes-th-360-search, classes-en-768-band, classes-en-1440-view.

## Findings (what is still wrong)
- The band subtitle "Waiting for review first" wraps under the heading at 375 EN (was so before; not in scope).
- TH placeholder at 360 is close to the box edge (249 of 268 px) but fits.

## UI/UX Pro Max checklist
- touch-target-size: fix buttons 44 px high, full width on phone: pass.
- consistency / primary-action: one layout for every card: pass (this is the L5 fix).
- horizontal-scroll: none at 360-1440: pass.
- input-labels: visible label kept, placeholder is a hint only: pass.
- readable-font-size, contrast: unchanged from the gated b96f39eb build; not re-measured.
- keyboard order: unchanged DOM order; not re-walked.

## Not run
e2e, pgTAP, db reset (Relief's). Old | New: needs-you cards on phone; EN placeholder.
